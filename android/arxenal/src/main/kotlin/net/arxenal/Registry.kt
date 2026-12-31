package net.arxenal

import androidx.compose.runtime.Immutable
import net.arxenal.math.Mark
import net.arxenal.math.RangeScale
import net.arxenal.math.Travel
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonObjectBuilder
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonObject
import kotlin.math.abs
import kotlin.math.floor

/** What something on the screen is to others. */
public enum class Kind {
    /** Something to do once. */
    Action,

    /** On or off. */
    Toggle,

    /** A number between two others. */
    Range,

    /** Things to move through and pick from. */
    List,

    /**
     * Several things of which one is what is set, such as radio buttons and tabs. All of them are in [Affordance.items], and the one that is set is
     * [chosen][Item.chosen]. With more than 256, or with more than a document has room for, it is a [List], and so it is with none.
     */
    Choice,

    /** A value to look at: a number, a text, or nothing that anybody knows. Nobody can do anything with it. */
    Reading,
}

/** What a person has to do here for something that can't be undone. */
public enum class Confirming {
    /** Hold it until it is full. */
    Hold,

    /** Slide it all the way across. */
    Slide,

    /** Read all of [Affordance.readFirst]. */
    Read,
}

/** Why something won't do. */
@Immutable
public data class Reason(
    /** What it is in data, such as `required`: one of `reasons.json` in the catalogue, or an app's own. */
    val id: String,
    /** Words for a person. An app can translate them, as the string resources `arxenal_reason_required` and so on. */
    val words: String,
) {
    // What is still missing isn't wrong yet
    internal val isWrong: Boolean get() = id != "required" && id != "incomplete" && id != "not_known"
}

/** One thing in a list. */
@Immutable
public data class Item(
    /** Its id, which [Operation.Select] and [Operation.Invoke] take. */
    val id: String,
    /** What it is called. */
    val label: String,
    /** Not the same as focused: a list can be on one item while another is chosen. */
    val chosen: Boolean = false,
)

/** One thing that can be used, as plain data. The words are those of xlinx's affordance documents. */
@Immutable
public data class Affordance(
    /** Letters, digits, - and _, at most 64. Unique among those on the screen. */
    val id: String,
    /** What it is called. */
    val label: String = "",
    /** What kind of thing it is. */
    val kind: Kind = Kind.Action,
    /** Whether it can be used now. */
    val enabled: Boolean = true,
    /** The one a plain press should do, if there is one. */
    val primary: Boolean = false,
    /** Action: the id of the list that its option comes from, or empty. */
    val chooseFrom: String = "",
    /** Toggle: whether it is on. False while it is [unknown]. */
    val on: Boolean = false,
    /** Range: where it is. The lowest value while it is [unknown]. Reading: the number, if it has no [text]. */
    val value: Float = 0f,
    /** Range: the lowest value. */
    val min: Float = 0f,
    /** Range: the highest value. */
    val max: Float = 100f,
    /** Range: how far one step goes. */
    val step: Float = 1f,
    /** Range and reading: what is written after the value. */
    val unit: String = "",
    /** List: all items, or a part around the focus. */
    val items: List<Item> = emptyList(),
    /** List: where the first of [items] is in the whole list. */
    val itemsStart: Int = 0,
    /** List: the focused item in the whole list, or -1. */
    val focused: Int = -1,
    /** List: how many items there are. */
    val total: Int = 0,
    /** Why it is disabled, if the app said so. */
    val whyDisabled: String = "",
    /** A field that has to have something in it. */
    val required: Boolean = false,
    /** What it is set to wasn't sent yet. */
    val changed: Boolean = false,
    /** Why what is in the field won't do. */
    val whyNot: Reason? = null,
    /** What it is elsewhere by now, if that is something else. */
    val now: String = "",
    /** It can't be undone, and only [Operation.Confirm] does it. This is what a person has to do for it here. */
    val confirm: Confirming? = null,
    /** All that a person has to have read before they confirm it. */
    val readFirst: String = "",
    /**
     * Range: what is written in place of the number and its unit, if somebody says it. Empty: the app has words for it, and none for this value, so nobody writes a number, as that means nothing.
     * Null: whoever draws it writes the number.
     */
    val says: String? = null,
    /**
     * Range: more than 0 if it has a scale, and then so many whole steps. [step] says nothing then, and a nudge goes from [at].
     */
    val steps: Int = 0,
    /** Range with a scale: the step that [value] is on, or nearest to. */
    val at: Int = 0,
    /** Range: which values its steps have, for who wants to draw the way. Null without a scale. */
    val scale: RangeScale? = null,
    /** Range: what it is put back to, or null. */
    val default: Float? = null,
    /** Toggle: how it begins, or is put back to. Null: nobody knows, which isn't off. */
    val defaultOn: Boolean? = null,
    /** Choice: the id of the one that it is put back to, or empty. */
    val defaultOption: String = "",
    /** Toggle and range: it is of the moment, such as how far a song is, and everything that springs back. Who keeps how a page is leaves it out. */
    val passing: Boolean = false,
    /** Range: values that matter, from the lowest on. A dial stops on them. */
    val marks: List<Mark> = emptyList(),
    /** Range: it goes back to [default] when a hand lets go of it. What others set stays. */
    val sprung: Boolean = false,
    /** Range: where the control in the hand stands, while it has to reach the value. It counts from where it meets it on. */
    val control: Float? = null,
    /**
     * Range, toggle and reading: nobody knows the value. A range can be set, and not nudged, and a toggle can be told which way. In a document the value is null then, and a
     * toggle has no `on`.
     */
    val unknown: Boolean = false,
    /**
     * Toggle, and an action that counts for as long as somebody presses it: somebody has it, or keeps it. Turning the dial on a toggle changes its amount
     * then.
     */
    val held: Boolean = false,
    /**
     * The id of the component that it is a part of, if that offers several that belong together, such as the stages of an envelope or a pad and
     * its amount. The same on all of them, and nothing to read. It isn't what xlinx calls a `group`, which is a section of a page.
     */
    val together: String = "",
    /** It waits to be given a control somewhere else, such as a dial that sends MIDI. */
    val learning: Boolean = false,
    /** Which control it has, in the words of the app. */
    val assigned: String = "",
    /** Range: a jump would do harm here, so a control with a place of its own has to reach the value before it changes it. In a document that is `takes_hold`. */
    val mustReach: Boolean = false,
    /** Reading: what is there in place of a number. */
    val text: String = "",
) {
    // All of them are there to be said, and one of them is what is set. Otherwise it stays a list
    internal fun asChoice(default: String = ""): Affordance =
        if (total !in 1..MOST_OPTIONS || items.size != total) this else copy(kind = Kind.Choice, defaultOption = default.takeIf { id -> items.any { it.id == id } }.orEmpty())

    /** Its way, as a [Range][Kind.Range]. */
    internal val way: Travel get() = Travel(min, max, step, scale, steps, marks)

    private companion object {
        const val MOST_OPTIONS = Registry.MOST_OPTIONS
    }
}

/** Something to do with an [Affordance]. */
@Immutable
public sealed interface Operation {
    /**
     * Does an action. The [option] is one of the list in [Affordance.chooseFrom], or a text for a field. Without one, a
     * list opens on the screen, and a field gets the focus. With [none] the option is there and is the empty text: there is to be none in a field that may be empty.
     */
    public data class Invoke(val option: String = "", val none: Boolean = false) : Operation

    /**
     * Sets a range or a field: to a number, or to a text as [option]. For a toggle, 1 is on and 0 is off. A range with a scale takes the
     * step [at] in place of the value, and refuses both at once. With [none] the option is there and is the empty text, so a field that may be empty has none then. One that says nothing at all is refused.
     */
    public data class Set(val value: Float = Float.NaN, val option: String = "", val at: Int? = null, val none: Boolean = false) : Operation {
        /** To a text. The empty one says that there is none. */
        public constructor(option: String) : this(Float.NaN, option, none = option.isEmpty())
    }

    /** Switches a toggle to what it should be. If it is so already, nothing changes. */
    public data class Flip(val on: Boolean) : Operation

    /** Changes a range by so many steps. */
    public data class Nudge(val steps: Int) : Operation

    /** Moves the focus of a list by so many items. */
    public data class Move(val by: Int) : Operation

    /** Picks an item of a list by its id, or the focused one. On a choice it does what [Choose] does. */
    public data class Select(val option: String = "") : Operation

    /** Sets a [choice][Kind.Choice] to one of its options, which has to be said by its id. */
    public data class Choose(val option: String) : Operation

    /** Moves the focus of a list to an item. For an action with [Affordance.chooseFrom]: someone starts choosing. */
    public data class Focus(val index: Int = -1) : Operation

    /** Undoes [Focus]. */
    public data object Blur : Operation

    /**
     * Does what can't be undone: an action that says [Affordance.confirm]. Whoever sends it says that a person meant it, and
     * that they had [Affordance.readFirst] before them. It has to come with the key of what they saw: see [Registry.operate].
     */
    public data object Confirm : Operation

    public companion object {
        /**
         * Reads an operation from data, in the words of xlinx: `{ "op": "nudge", "delta": 1 }`. Null if it makes no
         * sense: a number that isn't one, or a flip that doesn't say which way.
         */
        public fun of(data: JsonObject): Operation? {
            fun one(name: String) = data[name] as? JsonPrimitive
            fun number(name: String) = one(name)?.takeUnless { it.isString }?.doubleOrNull?.takeIf { it.isFinite() }
            fun whole(name: String) = number(name)?.takeIf { it == floor(it) && abs(it) <= Int.MAX_VALUE }?.toInt()
            val option = one("option")?.takeIf { it.isString }?.content.orEmpty()
            if ("option" in data && one("option")?.isString != true) return null
            return when (one("op")?.content) {
                "invoke" -> Invoke(option, "option" in data && option.isEmpty())
                "set" -> {
                    val value = if ("value" in data) number("value")?.toFloat() ?: return null else Float.NaN
                    val at = if ("at" in data) whole("at") ?: return null else null
                    if (at != null && !value.isNaN()) null else if (option.isNotEmpty()) Set(Float.NaN, option, at) else Set(value, at = at, none = "option" in data && value.isNaN() && at == null)
                }
                "flip" -> one("on")?.takeUnless { it.isString }?.booleanOrNull?.let(::Flip)
                "nudge" -> whole("delta")?.let(::Nudge)
                "move" -> whole("delta")?.let(::Move)
                "select" -> Select(option)
                "choose" -> Choose(option)
                "focus" -> if ("index" in data) whole("index")?.let(::Focus) else Focus()
                "blur" -> Blur
                "confirm" -> Confirm.takeIf { option.isEmpty() }
                else -> null
            }
        }
    }
}

/** What came of an [Operation]. */
public enum class Outcome(
    /** How xlinx names it, or null for [Done]. */
    public val errorKey: String?,
) {
    /** It was done. */
    Done(null),

    /** Not something this kind does. */
    Unsupported("op.unsupported"),

    /** No such affordance on the screen. */
    Unknown("op.unknown_affordance"),

    /** It got something it can't use. */
    BadArguments("op.bad_args"),

    /** There is no such option. */
    UnknownOption("op.unknown_option"),

    /** It is disabled or busy, or already at its end. */
    NoEffect("op.no_effect"),

    /** It was meant for another page, or for something that was open and isn't any more. */
    Stale("op.stale_context"),
}

/** What came of an [Operation], and after a nudge or a set that was done on a range, where that led. */
@Immutable
public data class Answer(
    /** What came of it. */
    val outcome: Outcome,
    /** The step that the range is on now, if it has a scale. */
    val at: Int? = null,
    /** The mark that it is on, if it is on one. Whoever has a dial somewhere else can stop there. */
    val mark: Mark? = null,
)

/** Something open over the rest, such as a dialog. */
@Immutable
public data class Context(
    /** What it is. */
    val id: String,
    /** This appearance of it. Another page on the same stage has another one. */
    val key: Int,
    /** The affordance that opened it for its own use, or empty. */
    val owner: String = "",
    /** Whether a person can go back from it. If not, it has to be answered. */
    val canLeave: Boolean = true,
)

/**
 * A section of a page, such as "Filter": a device with few controls looks at one of them. Only a document says it, as `groups` and `group`. On the page, to a screen
 * reader and in [Registry.list] a control keeps its whole name, such as "Filter, Cutoff", as whoever hears it there has nothing else to go by. It isn't what is one
 * component: that is [Affordance.together].
 */
@Immutable
public data class DocumentGroup(
    /** Its id. */
    val id: String,
    /** What it is called. Without it, its id is. */
    val label: String = "",
    /** What is in it: the id of each, and what that is called there, without the section: `mapOf("cutoff" to "Cutoff")`. An empty name leaves the whole one. */
    val has: Map<String, String> = emptyMap(),
)

/** Who the document of [Registry.document] is about. */
@Immutable
public data class About(
    /** The id of the app. */
    val app: String,
    /** What people call it. */
    val title: String = "",
    /** Its version. Left out if 0. */
    val version: Int = 0,
    /** Marks the chosen items of lists with `"on": true`, which xlinx's schema doesn't describe yet. */
    val chosen: Boolean = false,
    /**
     * The sections of the page, in their order. One is left out while nothing that it has is there. What is in none is there whichever a device looks at, and what
     * several name is in the last of them.
     */
    val groups: List<DocumentGroup> = emptyList(),
)

/** What everything on a [Stage] offers, so that something else can use it: another device, a voice, a test. */
public class Registry internal constructor(private val stage: Stage) {
    private var told: (() -> Unit)? = null

    /** Rises with every change. */
    public var seq: Int = 0
        private set

    /** Makes the keys of contexts differ from those before a restart. Set it once, before anything reads them. */
    public var boot: String = ""

    // The action that someone chooses an option for, and what offers it
    private var chosenFor = ""
    private var chosenIn: Component? = null

    /** The id of the action that someone is choosing an option for, or empty. Only while that is offered. */
    public val entered: String get() = chosenFor.takeIf { chosenIn in sources() }.orEmpty()

    /** What is open, the bottom one first. */
    public val contexts: List<Context> get() = stage.contexts().map { it.copy(id = fittedId(it.id), owner = fittedId(it.owner)) }

    /**
     * The key of the context that [list] belongs to, as [document] has it. Whoever uses something names the one that it
     * saw, for [operate].
     */
    public val key: String get() = keyOf(contexts.last { it.owner.isEmpty() })

    private fun keyOf(context: Context) = "${context.id}#${if (boot.isEmpty()) "" else "$boot."}${context.key}"

    private val canGoBack: Boolean get() = contexts.run { size > 1 && last().canLeave }

    /** Sets what is called soon after something changed, once for many changes together. */
    public fun onChange(told: (() -> Unit)?) {
        this.told = told
    }

    /** What is on top now can do. What a dialog covers isn't offered. */
    public fun list(): List<Affordance> = buildList {
        sources().forEach { one -> addAll(one.describe().map(::told)) }
        if (canGoBack) add(Affordance(BACK, stage.word(Word.Back)))
    }

    // Somebody who only hears of it has nothing else to go by than what it is called
    private fun told(one: Affordance): Affordance = one.copy(
        id = fittedId(one.id),
        label = one.label.ifEmpty { stage.word(NAMES.getValue(one.kind)) },
        chooseFrom = fittedId(one.chooseFrom),
        together = fittedId(one.together),
    )

    /**
     * Uses the affordance [id] as a person would.
     *
     * @param key the [Registry.key] that it is meant for. If something else is there by now, nothing is done. Left out, it
     * is for whatever is there, but for an [Operation.Confirm], which always needs one.
     */
    public fun operate(id: String, operation: Operation, key: String? = null): Outcome = use(id, operation, key)

    /** The same, and says where a nudge or a set of a range led. */
    public fun answer(id: String, operation: Operation, key: String? = null): Answer = ledTo(id, operation, use(id, operation, key))

    /** The same with an operation as data. */
    public fun answer(id: String, operation: JsonObject): Answer = ledTo(id, Operation.of(operation), operate(id, operation))

    private fun ledTo(id: String, operation: Operation?, outcome: Outcome): Answer {
        if (outcome != Outcome.Done || operation !is Operation.Nudge && operation !is Operation.Set) return Answer(outcome)
        val one = list().find { it.id == id && it.kind == Kind.Range } ?: return Answer(outcome)
        return Answer(outcome, one.at.takeIf { one.steps > 0 }, one.way.markAt(one.value))
    }

    /** The same with an operation as data, which may have its `key` in it. See [Operation.of]. */
    public fun operate(id: String, operation: JsonObject): Outcome =
        use(id, Operation.of(operation), (operation["key"] as? JsonPrimitive)?.contentOrNull)

    // Null is an operation that makes no sense, whatever it is for
    private fun use(id: String, operation: Operation?, key: String?): Outcome {
        stage.follow()
        // Before anything else: even what has the same id isn't what was meant
        if (key != null && key != this.key) return Outcome.Stale
        if (id == BACK && canGoBack) {
            // As every other action: what it can't do without comes first
            return refused(operation, Affordance(BACK), key) ?: when {
                operation !is Operation.Invoke -> Outcome.Unsupported
                operation.option.isNotEmpty() -> Outcome.BadArguments
                stage.closeTop() -> Outcome.Done
                else -> Outcome.NoEffect
            }
        }
        for (source in sources()) {
            val one = source.describe().find { it.id == id || fittedId(it.id) == id } ?: continue
            if (operation is Operation.Blur) { // Also when it was disabled meanwhile
                if (chosenFor == id) {
                    leave()
                    stage.changed()
                }
                return Outcome.Done
            }
            if (!one.enabled) return Outcome.NoEffect
            refused(operation, one, key)?.let { return it }
            if (one.chooseFrom.isNotEmpty() && operation is Operation.Focus) {
                chosenFor = id
                chosenIn = source
                stage.changed()
                return Outcome.Done
            }
            if (operation == null) return Outcome.BadArguments
            val outcome = source.perform(one.id, if (operation is Operation.Choose) Operation.Select(operation.option) else operation)
            if (outcome == Outcome.Done && chosenFor == id) {
                leave()
                stage.changed()
            }
            return outcome
        }
        return Outcome.Unknown
    }

    // Whatever it is on: first what an operation can't do without, and then whether something of this kind does that at all. Null: it may
    private fun refused(operation: Operation?, one: Affordance, key: String?): Outcome? = when {
        operation == null || operation is Operation.Confirm && key == null -> Outcome.BadArguments
        operation is Operation.Set && !fits(operation, one) || operation is Operation.Choose && operation.option.isEmpty() -> Outcome.BadArguments
        operation is Operation.Choose && one.kind != Kind.Choice -> Outcome.Unsupported
        // An invoke isn't enough either: who sends that may not know what it is
        (operation is Operation.Confirm) != (one.confirm != null) -> Outcome.Unsupported
        else -> null
    }

    // It says what to set it to, a range and a toggle with a number, and a step only where there are some
    private fun fits(operation: Operation.Set, one: Affordance) = when {
        operation.at != null -> one.steps > 0 && operation.value.isNaN() && operation.option.isEmpty()
        operation.value.isInfinite() -> false
        else -> one.kind != Kind.Range && one.kind != Kind.Toggle || !operation.value.isNaN() || operation.option.isNotEmpty() || operation.none
    }

    // Nobody chooses any more
    internal fun leave() {
        chosenFor = ""
        chosenIn = null
    }

    /** All of it as one of xlinx's affordance documents, for whoever sends it. */
    public fun document(about: About): JsonObject {
        val all = list()
        val open = contexts
        // What is offered belongs to the topmost context that nothing else opened for itself
        val top = open.last { it.owner.isEmpty() }
        val entered = entered
        val choosing = all.find { it.id == entered }?.chooseFrom.orEmpty()
        val forChoosing = all.mapNotNull { it.chooseFrom.ifEmpty { null } }.toSet()
        // Which section each is in, and what it is called there
        val sections = buildMap { for (group in about.groups) for ((id, name) in group.has) put(fittedId(id), fittedId(group.id) to name) }
        val there = all.mapNotNullTo(HashSet()) { sections[it.id]?.first }
        val groups = about.groups.filter { fittedId(it.id) in there }
        return buildJsonObject {
            put("v", 1)
            put("seq", seq)
            if (about.title.isNotEmpty()) put("title", about.title)
            putJsonObject("source") {
                put("kind", "app")
                put("id", about.app)
                if (about.version > 0) put("version", about.version)
            }
            put("contexts", buildJsonArray {
                for (context in open) {
                    add(buildJsonObject {
                        put("id", context.id)
                        put("key", keyOf(context))
                        if (context.owner.isNotEmpty()) put("owner", context.owner)
                        if (context == top) {
                            all.find { it.primary }?.let { put("primary", it.id) }
                            put("focused", if (entered.isEmpty()) JsonNull else JsonPrimitive(entered))
                        }
                    })
                }
            })
            if (groups.isNotEmpty()) put("groups", JsonArray(groups.map { group ->
                buildJsonObject {
                    put("id", fittedId(group.id))
                    put("label", group.label.ifEmpty { fittedId(group.id) })
                    put("context", top.id)
                }
            }))
            put("affordances", JsonArray(all.map { one ->
                val whole = one.kind != Kind.List || one.id == choosing || one.id !in forChoosing
                val (group, name) = sections[one.id] ?: (null to "")
                write(one.copy(label = name.ifEmpty { one.label }), top.id, whole, about.chosen, group)
            }))
        }
    }

    private fun write(one: Affordance, context: String, whole: Boolean, chosen: Boolean, group: String?): JsonObject = buildJsonObject {
        put("id", one.id)
        put("kind", one.kind.name.lowercase())
        put("context", context)
        if (one.label.isNotEmpty()) put("label", one.label)
        if (group != null) put("group", group)
        if (one.primary) put("emphasis", "primary")
        if (one.passing) put("passing", true)
        if (one.chooseFrom.isNotEmpty()) put("choose_from", one.chooseFrom)
        putJsonObject("state") {
            when (one.kind) {
                Kind.Action -> Unit
                Kind.Toggle -> {
                    if (!one.unknown) put("on", one.on) // Neither on nor off, as xlinx has it
                    one.defaultOn?.let { put("default", it) }
                }
                Kind.Range -> {
                    if (one.unknown) put("value", JsonNull) else number("value", one.value)
                    number("min", one.min)
                    number("max", one.max)
                    if (one.steps > 0) {
                        put("steps", one.steps)
                        put("at", if (one.unknown) JsonNull else JsonPrimitive(one.at))
                    } else {
                        number("step", if (one.step > 0) one.step else 1f)
                    }
                    one.default?.let {
                        number("default", it)
                        if (one.steps > 0) put("default_at", one.way.at(it))
                    }
                    if (one.says != null) put("says", one.says) // Also an empty one: don't write a number
                    if (one.unit.isNotEmpty()) put("unit", one.unit)
                    if (one.mustReach) put("takes_hold", "pickup")
                    if (one.marks.isNotEmpty()) put("marks", JsonArray(one.marks.take(MOST_MARKS).map(::written)))
                }
                Kind.Reading -> {
                    if (one.unknown) put("value", JsonNull) else if (one.text.isNotEmpty()) put("value", one.text) else number("value", one.value)
                    if (one.unit.isNotEmpty()) put("unit", one.unit)
                }
                Kind.Choice -> {
                    put("options", JsonArray(one.items.map { item ->
                        buildJsonObject {
                            put("id", item.id)
                            put("label", item.label.ifEmpty { item.id })
                        }
                    }))
                    put("selected", one.items.find { it.chosen }?.let { JsonPrimitive(it.id) } ?: JsonNull)
                    if (one.defaultOption.isNotEmpty()) put("default", one.defaultOption)
                }
                Kind.List -> {
                    val items = if (whole) one.items.take(WINDOW) else emptyList()
                    val start = if (whole) one.itemsStart else 0
                    put("items", JsonArray(items.map { item ->
                        buildJsonObject {
                            put("id", item.id)
                            put("label", item.label)
                            if (chosen && item.chosen) put("on", true)
                        }
                    }))
                    put("items_start", start)
                    put("focused_index", if (whole && one.focused >= 0) JsonPrimitive(one.focused) else JsonNull)
                    put("total", one.total)
                    put("more", start + items.size < one.total)
                }
            }
            if (one.kind == Kind.Action || !one.enabled) put("enabled", one.enabled)
        }
    }

    private fun written(mark: Mark) = buildJsonObject {
        number("value", mark.value ?: 0f)
        mark.at?.let { put("at", it) }
        if (mark.word.isNotEmpty()) put("word", mark.word)
    }

    private fun JsonObjectBuilder.number(name: String, value: Float) {
        when {
            !value.isFinite() -> put(name, 0)
            value == value.toLong().toFloat() -> put(name, value.toLong())
            else -> put(name, JsonPrimitive(value))
        }
    }

    private fun sources(): List<Component> {
        val top = contexts.last { it.owner.isEmpty() }.key
        return stage.inOrder(forDial = false).filter { stage.scopeOf(it) == top && it.offered }
    }

    internal fun changed() {
        seq++
    }

    internal fun removed(one: Component) {
        if (one === chosenIn) leave()
    }

    internal fun tell() {
        told?.invoke()
    }

    internal companion object {
        const val WINDOW = 101

        // With more than this it isn't a choice. Of a choice others get all of them
        const val MOST_OPTIONS = 256

        // As many as a document takes
        const val MOST_MARKS = 16

        // Leaves what is open. Nothing else can have this id.
        const val BACK = "back"

        // What has no label is called by what it is
        private val NAMES = mapOf(Kind.Action to Word.Button, Kind.Toggle to Word.Switch, Kind.Range to Word.Value, Kind.List to Word.Choices, Kind.Choice to Word.Choices, Kind.Reading to Word.Value)
    }
}
