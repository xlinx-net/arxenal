package net.arxenal

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.listSaver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import net.arxenal.math.Colour
import net.arxenal.math.RangeScale
import net.arxenal.math.ScalePoint
import net.arxenal.math.WordsFor
import java.time.LocalDate
import java.time.format.DateTimeParseException
import kotlin.math.floor
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.addJsonObject
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.floatOrNull
import kotlinx.serialization.json.longOrNull

/** Something that a person did with a component that was made from data. */
@Immutable
public data class Event(
    /** The id of the component. */
    val component: String,
    /** The callback of the catalogue that it stands for, such as `on_change`, or `items.on_press` for one of several. */
    val option: String,
    /** What the callback is given. For one of several, which one it was comes first. */
    val args: List<JsonElement>,
)

/**
 * A component as data: its name in the catalogue and its options, in the words of the catalogue. What is in it is in its
 * `children`, and the pages of a carousel are in `pages`, each with a `label` and `children`.
 *
 * ```
 * { "component": "slider", "label": "Brightness", "value": 60, "unit": "%", "on_change": true }
 * ```
 *
 * A callback is `true` if the app wants to be told, and comes as an [Event]. What a callback would have to answer is
 * given as data instead: `items` for a list and a wheel, and `marked` for a calendar as a list of days. What a popover and
 * a hint are about, and the `list` of a search field, are ids.
 */
@Immutable
public class Blueprint private constructor(
    private val maker: Maker<*>,
    private val data: JsonObject,
    private val pictures: (String) -> Painter?,
    private val validate: (id: String, text: String) -> Verdict,
    internal val children: List<Blueprint>,
    internal val pages: List<Pair<String, List<Blueprint>>>,
) {
    /** The name of the component. */
    public val component: String get() = maker.name

    @Composable
    internal fun Make(
        modifier: Modifier,
        enabled: Boolean,
        values: Values,
        told: (Event) -> Unit,
        content: (@Composable () -> Unit)?,
        askedFor: Boolean = true,
        between: List<Pair<String, @Composable () -> Unit>>? = null,
        saysAllAnew: Boolean = false,
    ) {
        val inside = content ?: if (children.isEmpty()) null else ({ MakeAll(children, values, told, saysAllAnew) })
        val beside = between ?: pages.takeIf { it.isNotEmpty() }?.map { (label, some) -> label to @Composable { MakeAll(some, values, told, saysAllAnew) } }
        key(maker.name) { Make(maker, modifier, enabled, values, told, inside, askedFor, beside, saysAllAnew) }
    }

    @Composable
    private fun MakeAll(all: List<Blueprint>, values: Values, told: (Event) -> Unit, saysAllAnew: Boolean) {
        val same = rememberSaveable(saver = SameOnes.saver) { SameOnes() }
        val keys = same.keysOf(all)
        all.forEachIndexed { i, one -> key(keys[i]) { one.Make(Modifier, true, values, told, null, saysAllAnew = saysAllAnew) } }
    }

    private val id: String get() = (data["id"] as? JsonPrimitive)?.content.orEmpty()

    // As it was before
    private fun says(other: Blueprint): Boolean =
        data == other.data && children.size == other.children.size && children.indices.all { children[it].says(other.children[it]) }

    // Which of those that data says now are the ones that it said before. One is while its id is. Without one it is by what kind it is and
    // its place among those, and never by its words, as those change and are translated. But first those are found that didn't change at all,
    // so that taking one away doesn't make the next one of it.
    private class SameOnes(private var kept: List<String> = emptyList()) {
        private var before = emptyList<Blueprint>()

        fun keysOf(all: List<Blueprint>): List<String> {
            if (before.isEmpty() && kept.size == all.size && all.indices.all { kept[it].substringBefore(BETWEEN) == all[it].component }) before = all
            if (before.size == all.size && all.indices.all { before[it] === all[it] }) return kept
            val left = before.zip(kept).toMutableList()
            val found = arrayOfNulls<String>(all.size)
            fun find(fits: (Blueprint, Blueprint) -> Boolean) = all.forEachIndexed { i, one ->
                val same = if (found[i] != null) null else left.firstOrNull { (last, _) -> last.component == one.component && last.id == one.id && fits(last, one) }
                if (same != null) {
                    left -= same
                    found[i] = same.second
                }
            }
            find { last, _ -> last.id.isNotEmpty() }
            find { last, one -> last.says(one) }
            find { _, _ -> true }
            val taken = (kept + found.filterNotNull()).toMutableSet()
            kept = found.mapIndexed { i, key -> key ?: generateSequence(1) { it + 1 }.map { "${all[i].component}$BETWEEN$it" }.first(taken::add) }
            before = all
            return kept
        }

        companion object {
            private const val BETWEEN = '#'
            val saver = listSaver<SameOnes, String>({ it.kept }) { SameOnes(it) }
        }
    }

    @Composable
    private fun <O : Any> Make(
        maker: Maker<O>,
        modifier: Modifier,
        enabled: Boolean,
        values: Values,
        told: (Event) -> Unit,
        content: (@Composable () -> Unit)?,
        askedFor: Boolean,
        beside: List<Pair<String, @Composable () -> Unit>>?,
        saysAllAnew: Boolean,
    ) {
        val stage = LocalStage.current
        val now by rememberUpdatedState(told)
        val state = rememberState(maker.create, maker.create)
        val ref = (data["ref"] as? JsonPrimitive)?.content.orEmpty()
        remember(state, ref) {
            state.ref = ref
            true
        }
        // Made again when another component that they name comes or goes
        val made by remember(this, stage) {
            derivedStateOf {
                val reader = Reader(data, stage, { state.id }, { now(it) }, pictures, validate)
                val reach = maker.reach(reader)
                Triple(maker.options(reader), reach, reader.lacks)
            }
        }
        val (options, reach, lacks) = made
        if (lacks && state is Floating<*>) return // What it is about isn't there yet
        val all = if (enabled) reach else reach.copy(enabled = false)
        // What it begins with where the data says no value: for a date that can be today
        val begins = maker.beginsWith(data).takeIf { values == Values.Said } ?: data.saysValue.toString()
        val lost = if (saysAllAnew && values == Values.Said && !state.canShow(options)) data["value"] ?: data["date"] else null
        remember(state, begins, lost) {
            if (state.begun && (!data.saysValue || lost != null)) state.unsay()
            true
        }
        if (state is Floating<*>) {
            state.askedFor = askedFor
            SideEffect { state.call(reach.called) }
        }
        if (state is ArxCarouselState && options is ArxCarouselOptions && beside != null) {
            state.Pages(options, modifier, all, values, beside)
        } else {
            state.Present(options, modifier, all, values, content)
        }
    }

    // Without a screen
    internal fun on(stage: Stage, parent: Component?, told: (Event) -> Unit): Component {
        val one = maker.on(stage, parent) { Reader(data, stage, it, told, pictures, validate) }
        val inside = if (one is ArxSheetState) one.parts.first() else one
        children.forEach { it.on(stage, inside, told) }
        if (one is ArxCarouselState) one.take(pages.map { it.first })
        pages.forEach { (_, children) -> children.forEach { it.on(stage, inside, told) } }
        return one
    }

    public companion object {
        /** The names of all components that there are. */
        public val names: Set<String> get() = makers.keys

        /**
         * Reads one component, with all that is in it.
         *
         * Two names are none of the catalogue's options. `called` is what it is called to others and to who doesn't see it, whatever is drawn. `ref` is
         * what `about` and `list` of others name it by, if that isn't its id.
         *
         * @param pictures finds the picture that an option names.
         * @param validate judges a text for each field whose `validate` is true: its `ref`, or else its `id`, and the text.
         * @throws IllegalArgumentException if there is no such component, or if it has no such option.
         */
        public fun of(
            data: JsonObject,
            pictures: (String) -> Painter? = { null },
            validate: (id: String, text: String) -> Verdict = { _, _ -> Verdict() },
        ): Blueprint {
            val name = (data["component"] as? JsonPrimitive)?.content
            val maker = requireNotNull(makers[name]) { "There is no component $name" }
            fun inside(from: JsonObject) = (from["children"] as? JsonArray).orEmpty().map { of(it as? JsonObject ?: wrong("children"), pictures, validate) }
            val pages = (data["pages"] as? JsonArray).orEmpty().map { page ->
                val one = page as? JsonObject ?: wrong("pages")
                (one["label"] as? JsonPrimitive)?.content.orEmpty() to inside(one)
            }
            val children = inside(data)
            require(children.isEmpty() || maker.name in holders) { "$name can't have children" }
            require(pages.isEmpty() || maker.name == "carousel") { "$name can't have pages" }
            val own = JsonObject(data - "children" - "pages")
            val reader = Reader(own, null, { "" }, {}, pictures, validate)
            maker.reach(reader)
            maker.options(reader)
            return Blueprint(maker, own, pictures, validate, children, pages)
        }

        private fun wrong(name: String): Nothing = throw IllegalArgumentException("$name aren't objects")
    }
}

// A calendar has a date in place of a value
private val JsonObject.saysValue: Boolean get() = "value" in this || "date" in this

// Those that an app puts components in
private val holders = setOf("page", "card", "accordion", "sheet", "popover")

/**
 * Puts a component on the screen that is described as data, with what is in it. The [content] goes in it in place of its
 * children.
 *
 * @param keepsChanges what a person did stays, and the values in the data are only where it starts. Otherwise they are
 * what is so, and whoever takes an [onEvent] has to give a [blueprint] with the new value, or the change is undone.
 * @param askedFor whether what lies over the rest opens because a person did something: see [Stage.show].
 * @param saysAllAnew whoever has the data says all options again each time, as an agent does. So with a value that a component can't show at all, such as note 100000, it has made another one: that begins as without a value. Otherwise such a value
 * changes nothing, as that of an app does.
 * @param pages the pages of a carousel, in place of those in its data.
 */
@Composable
public fun ArxFromData(
    blueprint: Blueprint,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    keepsChanges: Boolean = false,
    onEvent: (Event) -> Unit = {},
    askedFor: Boolean = true,
    saysAllAnew: Boolean = false,
    pages: (ArxCarouselPages.() -> Unit)? = null,
    content: (@Composable () -> Unit)? = null,
) {
    blueprint.Make(modifier, enabled, if (keepsChanges) Values.Start else Values.Said, onEvent, content, askedFor, pages?.let(::listed), saysAllAnew)
}

internal class Maker<O : Any>(val name: String, val create: () -> ComponentState<O>, private val read: Reader.() -> O) {
    fun options(reader: Reader): O = reader.read().also { reader.done(name) }

    // What all controls can have. Read before the options, which end with what nobody knows.
    fun reach(reader: Reader): Reach = reader.run {
        text("ref")
        val called = text("called")
        if (name !in controls) return Reach(called = called)
        Reach(!flag("disabled"), flag("hidden"), text("why_disabled"), flag("learning"), called)
    }

    // Another one says that it begins anew, as long as the data says no value. Null: it says one
    fun beginsWith(data: JsonObject): String? = if (data.saysValue) null else "without ${data["today"]}"

    fun on(stage: Stage, parent: Component?, reader: (who: () -> String) -> Reader): Component {
        val one = create()
        val from = reader { one.id }
        val reach = reach(from)
        one.stage = stage
        one.take(options(from))
        one.whyDisabled = reach.whyDisabled
        one.enabled = reach.enabled
        one.hidden = reach.hidden
        one.learning = reach.learning
        one.otherName = reach.called
        if (one is Floating<*>) stage.show(one) else stage.add(one, parent)
        return one
    }
}

// Reads options by their names in the catalogue
internal class Reader(
    private val data: JsonObject,
    private val stage: Stage?,
    private val who: () -> String,
    private val told: (Event) -> Unit,
    private val pictures: (String) -> Painter?,
    private val validate: (id: String, text: String) -> Verdict,
    private val path: String = "",
    private val first: List<JsonElement> = emptyList(),
) {
    private val seen = mutableSetOf("component")

    // Something that it names isn't on the stage
    var lacks = false
        private set

    private fun find(name: String): JsonElement? {
        seen += name
        return data[name].takeIf { it != JsonNull }
    }

    fun done(what: String) {
        val more = data.keys - seen
        require(more.isEmpty()) { "$what has no option ${more.joinToString()}" }
    }

    private fun wrong(name: String): Nothing = throw IllegalArgumentException("$path$name is ${data[name]}")

    private fun <T> value(name: String, otherwise: T, read: (JsonPrimitive) -> T?): T {
        val one = find(name) ?: return otherwise
        return (one as? JsonPrimitive)?.let(read) ?: wrong(name)
    }

    fun text(name: String, otherwise: String = ""): String = value(name, otherwise) { it.takeIf(JsonPrimitive::isString)?.content }

    // Left out it is that, and only null is null: nobody knows it
    fun textOrNull(name: String, otherwise: String): String? = if (name in data) perhaps(name) { it.takeIf(JsonPrimitive::isString)?.content } else otherwise

    // The same for a number, of which the empty text says that there is none
    fun fieldNumber(name: String, otherwise: Int): FieldNumber = when {
        name !in data -> FieldNumber(otherwise)
        find(name) == null -> FieldNumber.Unknown
        else -> value(name, FieldNumber.None) { if (it.isString) FieldNumber.None.takeIf { _ -> it.content.isEmpty() } else it.whole?.let { number -> FieldNumber(number) } }
    }

    // Null, if the kit has words for it in the language of the app
    fun words(name: String): String? = if (find(name) == null) null else text(name)

    fun flag(name: String, otherwise: Boolean = false): Boolean = value(name, otherwise) { it.booleanOrNull }

    fun int(name: String, otherwise: Int = 0): Int = value(name, otherwise) { it.whole }

    fun long(name: String, otherwise: Long = 0): Long = value(name, otherwise) { it.wholeLong }

    // 20.0 and 2E1 are whole numbers as well. One that is too large is the largest that there is
    private val JsonPrimitive.whole: Int? get() = wholeLong?.coerceIn(Int.MIN_VALUE.toLong(), Int.MAX_VALUE.toLong())?.toInt()

    private val JsonPrimitive.wholeLong: Long? get() = if (isString) null else longOrNull ?: doubleOrNull?.takeIf { it == floor(it) && it.isFinite() }?.toLong()

    // Whether a text will do, as whoever has the data says
    fun verdict(name: String): ((String) -> Verdict)? = on(name) { { text: String -> validate(text("ref").ifEmpty { text("id") }, text) } }

    // What a clock says, given beforehand: it stands still
    fun clock(name: String): (() -> Long)? = if (find(name) == null) null else long(name).let { { it } }

    // Null isn't 0, but that nobody knows it
    private fun <T : Any> perhaps(name: String, read: (JsonPrimitive) -> T?): T? = if (find(name) == null) null else value<T?>(name, null, read)

    fun flagOrNull(name: String): Boolean? = perhaps(name) { it.booleanOrNull }

    fun flagOrNull(name: String, otherwise: Boolean): Boolean? = if (name in data) flagOrNull(name) else otherwise

    fun intOrNull(name: String): Int? = perhaps(name) { it.whole }

    fun floatOrNull(name: String): Float? = perhaps(name) { it.floatOrNull }

    // Left out it is that, and only null is null
    fun floatOrNull(name: String, otherwise: Float): Float? = if (name in data) floatOrNull(name) else otherwise

    fun double(name: String, otherwise: Double = 0.0): Double = value(name, otherwise) { it.doubleOrNull }

    fun float(name: String, otherwise: Float = 0f): Float = value(name, otherwise) { it.floatOrNull }

    // 0 and less are what the catalogue says for "of the skin's own choice"
    fun size(name: String): Dp = float(name).dp

    fun gap(name: String): Dp = float(name, -1f).let { if (it < 0) Dp.Unspecified else it.dp }

    fun width(name: String, otherwise: Width): Width = value(name, otherwise) {
        when {
            it.content == "fill" -> Width.Fill
            it.content == "natural" -> Width.Natural
            else -> it.floatOrNull?.let { wide -> Width.of(wide.dp) }
        }
    }

    inline fun <reified E : Enum<E>> words(name: String): List<E> = all(name) { one ->
        enumValues<E>().find { it.name.lowercase() == (one as? JsonPrimitive)?.content }
    }

    inline fun <reified E : Enum<E>> wordOrNull(name: String): E? = if (find(name) == null) null else word(name, enumValues<E>().first())

    inline fun <reified E : Enum<E>> word(name: String, otherwise: E): E = oneOf(name, otherwise, enumValues<E>().toList())

    fun <E : Enum<E>> oneOf(name: String, otherwise: E, all: List<E>): E =
        value(name, otherwise) { text -> all.find { it.name.lowercase() == text.content.replace("_", "") } }

    fun icon(name: String): Icon? = find(name)?.let { Icons.named((it as? JsonPrimitive)?.content.orEmpty()) ?: wrong(name) }

    fun picture(name: String): Painter? = find(name)?.let { pictures((it as? JsonPrimitive)?.content ?: wrong(name)) }

    // Left out it is that. Null: nobody knows it, and the empty text: there is none
    fun fieldDate(name: String, otherwise: LocalDate): FieldDate = when {
        name !in data -> FieldDate(otherwise)
        find(name) == null -> FieldDate.Unknown
        else -> value(name, FieldDate.None) { if (it.content.isEmpty()) FieldDate.None else day(it)?.let(::FieldDate) }
    }

    private fun day(one: JsonPrimitive): LocalDate? = try {
        LocalDate.parse(one.content)
    } catch (_: DateTimeParseException) {
        null
    }

    fun <T : Any> all(name: String, read: (JsonElement) -> T?): List<T> {
        val one = find(name) ?: return emptyList()
        return (one as? JsonArray)?.map { read(it) ?: wrong(name) } ?: wrong(name)
    }

    fun texts(name: String): List<String> = all(name) { (it as? JsonPrimitive)?.content }

    fun floats(name: String): List<Float> = all(name) { (it as? JsonPrimitive)?.floatOrNull }

    // Null is a hole: nobody knew it then
    fun holes(name: String): List<Float?> {
        val one = find(name) ?: return emptyList()
        return (one as? JsonArray)?.map { if (it == JsonNull) null else (it as? JsonPrimitive)?.floatOrNull ?: wrong(name) } ?: wrong(name)
    }

    fun rows(name: String): List<List<String>> =
        all(name) { row -> (row as? JsonArray)?.map { (it as? JsonPrimitive)?.content ?: wrong(name) } }

    // One with a fraction is the nearest, and up from the middle
    fun ints(name: String): List<Int> = all(name) { one ->
        (one as? JsonPrimitive)?.let { it.whole ?: it.takeUnless(JsonPrimitive::isString)?.doubleOrNull?.takeIf(Double::isFinite)?.let { number -> floor(number + 0.5).toInt() } }
    }

    // "even", "log", or points
    fun scale(name: String): RangeScale? = when (val one = find(name)) {
        null -> null
        is JsonArray -> RangeScale.of(records(name) { ScalePoint(double("at"), double("value")) })
        else -> listOf(RangeScale.Even, RangeScale.Log).find { it.name == (one as? JsonPrimitive)?.content } ?: wrong(name)
    }

    // The app's words for some values. An empty list isn't none: it says that there are words, and none yet
    fun says(name: String): ((Float) -> String)? = if (find(name) == null) null else WordsFor(records(name) { requiredFloat("value") to required("text") })

    fun partNames(): List<PartName> = records("part_names") { PartName(required("part"), text("name"), text("letter")) }

    fun disabledParts(): List<DisabledPart> = records("disabled_parts") { DisabledPart(required("part"), text("why")) }

    fun colorOrNull(name: String): Color? = if (find(name) == null) null else color(name, Color.Unspecified)

    fun aligns(name: String): List<Align> =
        all(name) { one -> Align.entries.find { it.name.lowercase() == (one as? JsonPrimitive)?.content } }

    fun <T : Any> records(name: String, otherwise: List<T> = emptyList(), read: Reader.() -> T): List<T> {
        val one = find(name) ?: return otherwise
        return (one as? JsonArray)?.mapIndexed { i, each -> inside(name, each, listOf(JsonPrimitive(i)), read) } ?: wrong(name)
    }

    fun <T : Any> options(name: String, otherwise: T, read: Reader.() -> T): T =
        find(name)?.let { inside(name, it, emptyList(), read) } ?: otherwise

    private fun <T : Any> inside(name: String, one: JsonElement, first: List<JsonElement>, read: Reader.() -> T): T {
        val reader = Reader(one as? JsonObject ?: wrong(name), stage, who, told, pictures, validate, "$path$name.", first)
        return reader.read().also { reader.done("$path$name") }
    }

    fun component(name: String): Component {
        val id = text(name)
        require(id.isNotEmpty()) { "$path$name is missing" }
        return stage?.named(id) ?: ArxSpinnerState().also { lacks = stage != null }
    }

    fun listOf(name: String): ArxListState? = text(name).takeIf { it.isNotEmpty() }?.let { id ->
        (stage?.named(id) as? ArxListState).also { if (it == null) lacks = stage != null }
    }

    fun color(name: String, otherwise: Color): Color =
        value(name, otherwise) { one -> Colour.parse(one.content)?.let { Colour.rgbOf(it.first).color } }

    fun required(name: String): String {
        require(name in data) { "$path$name is missing" }
        return text(name)
    }

    fun requiredFloat(name: String): Float = requireNotNull(floatOrNull(name)) { "$path$name is missing" }

    fun requiredLong(name: String): Long = requireNotNull(perhaps(name) { it.wholeLong }) { "$path$name is missing" }

    fun send(name: String, vararg args: JsonElement): Unit = told(Event(who(), path + name, first + args))

    // The callback, if the app wants to be told
    fun <F> on(name: String, callback: () -> F): F? = if (flag(name)) callback() else null

    fun json(value: String): JsonPrimitive = JsonPrimitive(value)

    fun json(value: Boolean): JsonPrimitive = JsonPrimitive(value)

    // Null: nobody knows it
    fun json(value: Number?): JsonPrimitive = JsonPrimitive(value)

    // None is the empty text
    fun json(value: FieldNumber): JsonPrimitive = if (value.isNone) JsonPrimitive("") else value.number?.let(::JsonPrimitive) ?: JsonNull

    fun json(value: FieldDate): JsonPrimitive = value.text?.let(::JsonPrimitive) ?: JsonNull

    fun json(value: List<String>): JsonArray = JsonArray(value.map(::JsonPrimitive))

    fun jsonOf(value: List<RollNote>): JsonArray = buildJsonArray {
        for (one in value) addJsonObject {
            put("id", one.id)
            put("note", one.note)
            put("at", one.at)
            put("length", one.length)
            put("velocity", one.velocity)
        }
    }

    fun jsonOf(value: RollEdit): JsonObject = buildJsonObject {
        put("ids", json(value.ids))
        put("before", jsonOf(value.before))
        put("after", jsonOf(value.after))
    }

    // A pressure that nobody knows isn't there
    fun jsonOf(value: MpeNote): JsonObject = buildJsonObject {
        put("finger", value.finger)
        put("note", value.note)
        put("channel", value.channel)
        put("velocity", value.velocity)
        put("bend", value.bend)
        put("slide", value.slide)
        value.pressure?.let { put("pressure", it) }
        put("lift", value.lift)
    }

    fun jsonOf(value: SurfaceTouch): JsonObject = buildJsonObject {
        put("finger", value.finger)
        if (value.on.isNotEmpty()) put("on", value.on)
        if (value.note >= 0) put("note", value.note)
        put("x", value.x)
        put("y", value.y)
        value.pressure?.let { put("pressure", it) }
        value.speed?.let { put("speed", it) }
    }

    fun json(value: Enum<*>): JsonPrimitive = JsonPrimitive(value.name.lowercase())

    fun json(value: Color): JsonPrimitive = JsonPrimitive("#%06X".format(value.rgb))

    fun press(name: String): (() -> Unit)? = on(name) { { send(name) } }

    fun onFlag(name: String): ((Boolean) -> Unit)? = on(name) { { it: Boolean -> send(name, json(it)) } }

    fun onInt(name: String): ((Int) -> Unit)? = on(name) { { it: Int -> send(name, json(it)) } }

    fun onInts(name: String): ((Int, Int) -> Unit)? = on(name) { { a: Int, b: Int -> send(name, json(a), json(b)) } }

    fun onFloat(name: String): ((Float) -> Unit)? = on(name) { { it: Float -> send(name, json(it)) } }

    fun onFloats(name: String): ((Float, Float) -> Unit)? = on(name) { { a: Float, b: Float -> send(name, json(a), json(b)) } }

    fun onText(name: String): ((String) -> Unit)? = on(name) { { it: String -> send(name, json(it)) } }

    fun onDate(name: String): ((FieldDate) -> Unit)? = on(name) { { it: FieldDate -> send(name, json(it)) } }

    // What a callback would answer, given beforehand
    fun days(name: String): ((LocalDate) -> Boolean)? {
        val days = all(name) { one -> (one as? JsonPrimitive)?.let(::day) }.toSet()
        return if (days.isEmpty()) null else days::contains
    }

    fun choices(name: String): List<Choice> = records(name) { Choice(text("label"), text("id"), icon("icon")) }

    fun items(name: String): List<ArxListItem> = records(name) {
        ArxListItem(text("label"), text("detail"), icon("icon"), word("tone", Tone.Neutral), flag("chosen"), text("id"))
    }

    fun list(): ArxListOptions {
        val items = items("items")
        return ArxListOptions(
            text("title"),
            text("id"),
            int("count", items.size),
            { items.getOrElse(it) { ArxListItem() } },
            int("focused"),
            onInt("on_pick"),
            onInt("on_focus"),
        )
    }
}

// Every component of the catalogue. What isn't given has the default of its options.
internal val makers: Map<String, Maker<*>> = listOf(
    Maker("page", ::ArxPageState) { ArxPageOptions(text("title"), gap("gap"), flag("centered"), size("height")) },
    Maker("button", ::ArxButtonState) {
        ArxButtonOptions(
            text("label"),
            text("id"),
            icon("icon"),
            word("variant", Variant.Solid),
            word("tone", Tone.Primary),
            word("size", Size.Medium),
            width("width", Width.Natural),
            flag("primary"),
            press("on_press"),
            flag("loading"),
        )
    },
    Maker("icon_button", ::ArxIconButtonState) {
        ArxIconButtonOptions(
            requireNotNull(icon("icon")) { "icon is missing" },
            required("label"),
            press("on_press"),
            word("variant", Variant.Soft),
            word("size", Size.Medium),
        )
    },
    Maker("segmented", ::ArxSegmentedState) {
        ArxSegmentedOptions(
            text("label"),
            text("id"),
            choices("choices"),
            int("chosen"),
            word("size", Size.Medium),
            width("width", Width.Natural),
            onInt("on_change"),
            flag("changed"),
            text("now"),
            text("reset_to"),
        )
    },
    Maker("toggle", ::ArxToggleState) {
        ArxToggleOptions(
            text("label"),
            text("id"),
            flagOrNull("on", false),
            flag("shows_label", true),
            width("width", Width.Natural),
            onFlag("on_change"),
            flag("changed"),
            text("now"),
            flagOrNull("reset_to"),
            flag("passing"),
        )
    },
    Maker("checkbox", ::ArxCheckboxState) {
        ArxCheckboxOptions(
            text("label"),
            text("id"),
            flag("on"),
            width("width", Width.Natural),
            onFlag("on_change"),
            flag("changed"),
            text("now"),
            flagOrNull("reset_to"),
            flag("passing"),
        )
    },
    Maker("radio", ::ArxRadioState) {
        ArxRadioOptions(
            text("label"),
            text("id"),
            choices("choices"),
            int("chosen"),
            width("width", Width.Fill),
            onInt("on_change"),
            flag("changed"),
            text("now"),
            text("reset_to"),
        )
    },
    Maker("chip", ::ArxChipState) {
        ArxChipOptions(
            text("label"),
            text("id"),
            icon("icon"),
            flag("on"),
            onFlag("on_change"),
            flag("changed"),
            text("now"),
            flagOrNull("reset_to"),
            flag("passing"),
            width("width", Width.Natural),
        )
    },
    Maker("range_slider", ::ArxRangeSliderState) {
        ArxRangeSliderOptions(
            text("label"),
            text("id"),
            float("low", 25f),
            float("high", 75f),
            float("min"),
            float("max", 100f),
            float("step", 1f),
            text("unit"),
            width("width", Width.Fill),
            onFloats("on_change"),
            flag("changed"),
            text("now"),
            says("low_says"),
            says("high_says"),
            disabledParts(),
            text("marked_part"),
            flag("marked_part_held"),
            partNames(),
        )
    },
    Maker("rating", ::ArxRatingState) {
        ArxRatingOptions(text("label"), text("id"), int("value"), int("max", 5), icon("icon"), onInt("on_change"), flag("changed"), text("now"))
    },
    Maker("progress", ::ArxProgressState) {
        ArxProgressOptions(text("label"), float("value"), word("tone", Tone.Primary), width("width", Width.Fill))
    },
    Maker("progress_ring", ::ArxProgressRingState) {
        ArxProgressRingOptions(float("value"), text("text"), word("tone", Tone.Primary), size("size"))
    },
    Maker("gauge", ::ArxGaugeState) {
        ArxGaugeOptions(
            text("label"),
            float("value"),
            float("min"),
            float("max", 100f),
            float("step", 1f),
            text("unit"),
            records("bands") { Band(float("to"), word("tone", Tone.Primary)) },
            size("size"),
        )
    },
    Maker("spinner", ::ArxSpinnerState) { ArxSpinnerOptions(word("size", Size.Medium)) },
    Maker("skeleton", ::ArxSkeletonState) {
        required("shape")
        ArxSkeletonOptions(word("shape", ArxSkeletonShape.Line), width("width", Width.Fill), size("height"))
    },
    Maker("stat", ::ArxStatState) {
        ArxStatOptions(
            text("label"),
            text("value"),
            text("unit"),
            text("change"),
            word("change_tone", Tone.Success),
            icon("icon"),
            width("width", Width.Natural),
            word("trend", Trend.None),
        )
    },
    Maker("sparkline", ::ArxSparklineState) {
        ArxSparklineOptions(
            holes("values"),
            flag("bars"),
            word("tone", Tone.Primary),
            width("width", Width.Fill),
            size("height"),
            text("label"),
            int("marked", -1),
            float("step", 1f),
            text("unit"),
            floatOrNull("least_step"),
        )
    },
    Maker("badge", ::ArxBadgeState) {
        ArxBadgeOptions(text("text"), word("tone", Tone.Primary), word("variant", Variant.Solid))
    },
    Maker("avatar", ::ArxAvatarState) {
        ArxAvatarOptions(
            text("name"),
            icon("icon"),
            picture("picture"),
            word("size", Size.Medium),
            word("tone", Tone.Primary),
            flag("dot"),
        )
    },
    Maker("card", ::ArxCardState) {
        ArxCardOptions(text("title"), text("text"), icon("icon"), text("id"), gap("gap"), flag("flush"), press("on_press"))
    },
    Maker("row", ::ArxRowState) {
        ArxRowOptions(
            text("label"),
            text("detail"),
            text("value"),
            text("id"),
            icon("icon"),
            text("avatar"),
            word("tone", Tone.Neutral),
            word("trailing", Trailing.None),
            flag("on"),
            press("on_press"),
            onFlag("on_change"),
            flag("changed"),
            text("now"),
        )
    },
    Maker("section", ::ArxSectionState) { ArxSectionOptions(required("label"), text("value")) },
    Maker("divider", ::ArxDividerState) { ArxDividerOptions(text("label")) },
    Maker("text", ::ArxTextState) {
        ArxTextOptions(
            text("text"),
            flag("muted"),
            flag("title"),
            word("align", Align.Center),
            int("max_lines"),
            width("width", Width.Fill),
        )
    },
    Maker("alert", ::ArxAlertState) {
        ArxAlertOptions(
            text("title"),
            text("text"),
            text("id"),
            word("tone", Tone.Primary),
            icon("icon"),
            flag("can_close"),
            press("on_close"),
        )
    },
    Maker("empty", ::ArxEmptyState) { ArxEmptyOptions(icon("icon"), text("title"), text("text"), text("action"), press("on_action")) },
    Maker("timeline", ::ArxTimelineState) {
        ArxTimelineOptions(
            records("moments") {
                Moment(text("title"), text("detail"), text("time"), word("tone", Tone.Primary), flag("done", true))
            },
        )
    },
    Maker("steps", ::ArxStepsState) { ArxStepsOptions(texts("steps"), int("now")) },
    Maker("breadcrumb", ::ArxBreadcrumbState) { ArxBreadcrumbOptions(required("label"), choices("path"), onInt("on_change")) },
    Maker("table", ::ArxTableState) {
        ArxTableOptions(texts("head"), rows("rows"), aligns("align"), width("width", Width.Fill))
    },
    Maker("tabs", ::ArxTabsState) {
        ArxTabsOptions(
            text("label"),
            text("id"),
            choices("choices"),
            int("chosen"),
            width("width", Width.Fill),
            onInt("on_change"),
        )
    },
    Maker("dots", ::ArxDotsState) { ArxDotsOptions(int("count"), int("now")) },
    Maker("carousel", ::ArxCarouselState) {
        ArxCarouselOptions(text("label"), text("id"), width("width", Width.Fill), size("height"), onInt("on_change"), int("chosen"))
    },
    Maker("list", ::ArxListState) { list() },
    Maker("wheel", ::ArxWheelState) {
        val items = texts("items")
        ArxWheelOptions(
            text("label"),
            text("id"),
            items,
            int("count"),
            null,
            int("chosen"),
            int("rows", 3),
            flag("loops"),
            width("width", Width.Natural),
            onInt("on_change"),
            flag("changed"),
            text("now"),
            texts("ids"),
            text("reset_to"),
        )
    },
    Maker("select", ::ArxSelectState) {
        ArxSelectOptions(
            text("label"),
            text("id"),
            choices("choices"),
            int("chosen"),
            words("hint"),
            width("width", Width.Fill),
            onInt("on_change"),
            flag("changed"),
            text("now"),
        )
    },
    Maker("menu", ::ArxMenuState) {
        ArxMenuOptions(
            text("label"),
            text("id"),
            icon("icon"),
            records("items") {
                ArxMenuItem(text("label"), icon("icon"), word("tone", Tone.Neutral), text("id"), press("on_press"))
            },
            flag("radial"),
            word("variant", Variant.Soft),
            flag("shows_label", true),
        )
    },
    Maker("radial", ::ArxRadialState) {
        ArxRadialOptions(text("label"), text("id"), items("items"), size("size"), flag("lets_through"), onInt("on_pick"))
    },
    Maker("accordion", ::ArxAccordionState) {
        ArxAccordionOptions(
            text("label"),
            text("id"),
            icon("icon"),
            text("text"),
            flag("open"),
            flag("alone", true),
            onFlag("on_change"),
        )
    },
    Maker("dialog", { ArxDialogState() }) {
        ArxDialogOptions(
            text("title"),
            text("text"),
            text("id", "dialog"),
            icon("icon"),
            word("tone", Tone.Primary),
            records("buttons") {
                ArxDialogButton(text("label"), word("tone", Tone.Primary), text("id"), press("on_press"))
            },
            flag("can_leave", true),
            press("on_closed"),
        )
    },
    Maker("sheet", { ArxSheetState() }) { 
        ArxSheetOptions(text("title"), text("id", "sheet"), size("height"), flag("centered"), press("on_closed"))
    },
    Maker("popover", { ArxPopoverState() }) { ArxPopoverOptions(component("about"), size("width"), press("on_closed")) },
    Maker("chooser", { ArxChooserState() }) {
        ArxChooserOptions(text("id"), text("owner"), options("list", ArxListOptions()) { list() }, flag("radial"), press("on_closed"))
    },
    Maker("toast", { ArxToastState() }) {
        ArxToastOptions(
            text("text"),
            icon("icon"),
            word("tone", Tone.Neutral),
            text("action"),
            press("on_action"),
            int("ms", 3500),
            text("id"),
        )
    },
    Maker("hint", { ArxHintState() }) { ArxHintOptions(component("about"), required("text"), int("ms", 2500)) },
    Maker("keypad", ::ArxKeypadState) {
        ArxKeypadOptions(text("label"), text("id"), int("digits", 4), flag("secret", true), onText("on_done"))
    },
    Maker("time_picker", ::ArxTimePickerState) {
        ArxTimePickerOptions(
            text("label"),
            text("id"),
            int("hour"),
            int("minute"),
            int("step", 1),
            flag("twelve"),
            intOrNull("second"),
            onInts("on_change"),
            on("on_time") { { hour: Int, minute: Int, second: Int -> send("on_time", json(hour), json(minute), json(second)) } },
            flag("changed"),
            text("now"),
            disabledParts(),
            text("marked_part"),
            flag("marked_part_held"),
            partNames(),
        )
    },
    Maker("color_picker", ::ArxColorPickerState) {
        ArxColorPickerOptions(
            text("label"),
            text("id"),
            int("hue"),
            int("light", 50),
            size("size"),
            on("on_change") {
                { rgb: Color, hue: Int, saturation: Int, light: Int, alpha: Int ->
                    send("on_change", json(rgb), json(hue), json(saturation), json(light), json(alpha))
                }
            },
            int("saturation", -1),
            int("alpha", -1),
            word("layout", ColorLayout.Ring),
            flag("empty_middle"),
            on("on_rgba") { { it: Long -> send("on_rgba", json(it)) } },
            flag("changed"),
            text("now"),
            disabledParts(),
            text("marked_part"),
            flag("marked_part_held"),
            partNames(),
        )
    },
    Maker("calendar", { ArxCalendarState() }) {
        ArxCalendarOptions(
            text("label"),
            text("id"),
            fieldDate("date", LocalDate.of(2000, 1, 1)),
            flag("allow_empty"),
            text("first"),
            text("last"),
            text("today"),
            int("first_weekday", 1),
            texts("months"),
            texts("weekdays"),
            days("marked"),
            onDate("on_change"),
            onDate("on_done"),
            flag("changed"),
            text("now"),
        )
    },
    Maker("now_playing", ::ArxNowPlayingState) {
        ArxNowPlayingOptions(
            text("title"),
            text("artist"),
            picture("picture"),
            float("seconds"),
            float("at"),
            onFloat("on_seek"),
            options("transport", ArxTransportOptions()) { transport() },
        )
    },
).plus(laterMakers).associateBy { it.name }
