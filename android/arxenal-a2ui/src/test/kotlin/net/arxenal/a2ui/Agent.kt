package net.arxenal.a2ui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.junit4.ComposeContentTestRule
import androidx.compose.ui.unit.dp
import java.io.File
import java.time.Instant
import kotlin.math.abs
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.put
import net.arxenal.Affordance
import net.arxenal.ArxStage
import net.arxenal.Blueprint
import net.arxenal.Kind
import net.arxenal.Outcome
import net.arxenal.Stage

/** What all platforms share, as the catalogue next to this project has it. */
internal object Catalogue {
    val directory = File(System.getProperty("arxenal.catalogue") ?: error("arxenal.catalogue isn't set"))

    fun read(name: String): JsonObject = Json.parseToJsonElement(File(directory, name).readText()).jsonObject

    /** What isn't built, each with its reason. */
    val missing: Map<String, String> = Json.parseToJsonElement(File(System.getProperty("arxenal.missing") ?: error("arxenal.missing isn't set")).readText())
        .jsonObject.getValue("missing").jsonArray.associate { it.jsonObject.text("name") to it.jsonObject.text("reason") }

    /** The files of `a2ui/cases` but `functions.json` and `patterns.json`. */
    val cases: Map<String, List<JsonObject>> = File(directory, "a2ui/cases").listFiles().orEmpty().map { it.nameWithoutExtension }.sorted()
        .filter { it != "functions" && it != "patterns" }.associateWith { read("a2ui/cases/$it.json").records("cases") }
}

internal fun JsonObject.text(name: String): String = checkNotNull(get(name).asText) { "$name of $this" }

internal fun JsonObject.records(name: String): List<JsonObject> = getValue(name).jsonArray.map { it.jsonObject }

/** How many came out as they should. Written down too, as a test that passes says nothing. */
internal fun tally(what: String, all: Int, wrong: List<String>) {
    val line = "$what: ${all - wrong.size} of $all"
    println(line)
    val file = File(System.getProperty("arxenal.tally") ?: error("arxenal.tally isn't set"))
    val before = if (file.exists()) file.readLines().filterNot { it.startsWith("$what: ") } else emptyList()
    file.absoluteFile.parentFile?.mkdirs()
    file.writeText((before + line).sorted().joinToString("\n", postfix = "\n"))
    if (wrong.isNotEmpty()) throw AssertionError("$line\n" + wrong.joinToString("\n"))
}

/** The same, whatever a number looks like. The catalogue writes seven digits of a float. */
internal fun same(a: JsonElement, b: JsonElement): Boolean = when {
    a is JsonObject && b is JsonObject -> a.keys == b.keys && a.keys.all { same(a.getValue(it), b.getValue(it)) }
    a is JsonArray && b is JsonArray -> a.size == b.size && a.indices.all { same(a[it], b[it]) }
    else -> a.asNumber?.let { x -> b.asNumber?.let { abs(x - it) <= 1e-6 * maxOf(1.0, abs(x)) } } ?: (a == b)
}

/** An agent, an app that shows its surfaces, and a person, as the cases of the catalogue have them. */
internal class Agent(private val rule: ComposeContentTestRule, app: JsonObject = JsonObject(emptyMap())) {
    val sent = mutableListOf<JsonObject>()
    val opened = mutableListOf<String>()
    val stages = HashMap<A2uiSurface, Stage>()
    private val keys = HashMap<String, String>()
    private val before = HashMap<String, String>()
    private val pictures = app["pictures"].all.mapNotNull { it.asText }

    val renderer = A2uiRenderer(
        send = { message, along ->
            sent += buildJsonObject {
                put("message", message)
                if (along != null) put("data_model", along)
            }
        },
        clock = { Instant.parse("2026-12-29T12:00:00Z").toEpochMilli() },
        allowsPicture = { address -> pictures.any(address::startsWith) },
        openUrl = if (app["opens_links"].asYesNo == true) { address -> opened += address } else null,
        limits = limitsOf(app["limits"] as? JsonObject ?: JsonObject(emptyMap())),
    )

    fun stage(id: String): Stage = stages.getValue(checkNotNull(renderer.surface(id)) { "No surface $id" })

    /** By its id in A2UI, with what it has after that. */
    fun entry(surface: String, id: String): Entry {
        fun look(all: List<Entry>): Entry? = all.firstNotNullOfOrNull { one ->
            if (one.key.replace('/', '-') == id) one else look(one.children.orEmpty() + one.pages.orEmpty().flatMap { it.children })
        }
        return checkNotNull(look(renderer.surface(surface)?.entries.orEmpty())) { "No component $id on $surface" }
    }

    /** Does a step, and gives all that a case may say of what came of it. */
    fun step(step: JsonObject): JsonObject {
        var gives: String? = null
        rule.runOnIdle {
            sent.clear()
            opened.clear()
            step["send"]?.let(renderer::receive)
            (step["do"] as? JsonObject)?.let { gives = act(it) }
        }
        return came(gives)
    }

    fun came(gives: String? = null): JsonObject {
        rule.waitForIdle()
        fun draw(all: List<Entry>): Unit = all.forEach { one -> // What can't be drawn is left out there, and nobody would hear of that
            if (!one.isLayout) Blueprint.of(drawable(one))
            draw(one.children.orEmpty() + one.pages.orEmpty().flatMap { it.children })
        }
        renderer.surfaces.forEach { draw(it.entries) }
        return rule.runOnIdle {
            val now = renderer.surfaces.associate { it.id to stage(it.id).registry.key }
            val another = now.filter { (id, key) -> before[id] != null && before[id] != key }.keys
            before += now
            buildJsonObject {
                gives?.let { put("gives", it) }
                put("sends", JsonArray(sent.toList()))
                put("opened", JsonArray(opened.map(::JsonPrimitive)))
                put("another_key", JsonArray(another.map(::JsonPrimitive)))
                put("shows", JsonObject(renderer.surfaces.associate { it.id to JsonArray(it.entries.map(Entry::written)) }))
                put("offers", JsonObject(renderer.surfaces.associate { it.id to JsonArray(stage(it.id).registry.list().map(::offer)) }))
            }
        }
    }

    private fun act(what: JsonObject): String? {
        val on = what.text("on")
        val stage = stage(on)
        (what["operate"] as? JsonObject)?.let { one ->
            val meant = one["key"]?.let { JsonObject(one + ("key" to JsonPrimitive(keys[it.asText]))) } ?: one
            return stage.registry.operate(one.text("id"), meant).word
        }
        (what["tell"] as? JsonObject)?.let { one ->
            val call = entry(on, one.text("id")).calls[one.text("call")]
            checkNotNull(call) { "No callback $one" }(one.getValue("with").all)
        }
        if ("press" in what) stage.press()
        what["turn"].asNumber?.let { stage.turn(it.toInt()) }
        what["remember_key"].asText?.let { keys[it] = stage.registry.key }
        return null
    }

    private fun limitsOf(data: JsonObject): A2uiLimits {
        val all = Tables.limits + data.mapValues { it.value.asNumber!!.toInt() }
        return A2uiLimits(
            all.getValue("surfaces"), all.getValue("components"), all.getValue("drawn"), all.getValue("depth"), all.getValue("items"), all.getValue("text"), all.getValue("values"),
            all.getValue("message_depth"), all.getValue("message_values"), all.getValue("index"), all.getValue("errors"), all.getValue("pattern"), all.getValue("matched"),
            all.getValue("pattern_steps"), all.getValue("pattern_work"), all.getValue("patterns_work"),
        )
    }
}

internal val Outcome.word: String get() = errorKey?.removePrefix("op.") ?: "done"

/** Shows whichever agent there is now, each surface on a round screen of 466. */
internal class Screen(private val rule: ComposeContentTestRule, private val systemKeyboard: Boolean? = null) {
    private var agent by mutableStateOf<Agent?>(null)

    init {
        rule.setContent {
            val agent = agent ?: return@setContent
            key(agent) {
                for (one in agent.renderer.surfaces) key(one) {
                    val stage = rememberA2uiStage(one).also { agent.stages[one] = it }
                    Box(Modifier.requiredSize(466.dp)) {
                        if (systemKeyboard == null) ArxA2uiSurface(one, stage = stage, round = true)
                        else ArxStage(stage = stage, page = one.id, round = true, animate = false, systemKeyboard = systemKeyboard, takesFocus = false) { ArxA2uiContent(one) }
                    }
                }
            }
        }
    }

    fun agent(app: JsonObject? = null): Agent = Agent(rule, app ?: JsonObject(emptyMap())).also { rule.runOnIdle { agent = it } }
}

/** The part of an affordance that a step of a case has. What isn't chosen isn't said there, so that is left out here as well. */
internal fun offer(one: Affordance): JsonObject = buildJsonObject {
    put("id", one.id)
    put("kind", one.kind.name.lowercase())
    put("label", one.label)
    if (!one.enabled) put("enabled", false)
    if (one.whyDisabled.isNotEmpty()) put("why", one.whyDisabled)
    one.whyNot?.let { put("why_not", it.id) }
    one.confirm?.let { put("confirm", it.name.lowercase()) }
    if (one.readFirst.isNotEmpty()) put("read_first", one.readFirst)
    if (one.passing) put("passing", true)
    when (one.kind) {
        Kind.Action -> Unit
        Kind.Toggle -> {
            put("on", if (one.unknown) JsonNull else JsonPrimitive(one.on))
            one.defaultOn?.let { put("default", it) }
        }
        Kind.Range -> {
            put("value", if (one.unknown) JsonNull else JsonPrimitive(one.value))
            put("min", one.min)
            put("max", one.max)
            if (one.steps > 0) {
                put("steps", one.steps)
                put("at", if (one.unknown) JsonNull else JsonPrimitive(one.at))
            }
            one.default?.let { put("default", it) }
            if (one.says != null) put("says", one.says)
            if (one.mustReach) put("takes_hold", "pickup")
        }
        Kind.Reading -> {
            put("value", if (one.unknown) JsonNull else if (one.text.isNotEmpty()) JsonPrimitive(one.text) else JsonPrimitive(one.value))
            if (one.unit.isNotEmpty()) put("unit", one.unit)
        }
        Kind.List, Kind.Choice -> {
            put("items", JsonArray(one.items.map { JsonPrimitive(it.id) }))
            val chosen = one.items.filter { it.chosen }.map { JsonPrimitive(it.id) }
            if (chosen.isNotEmpty()) if (one.kind == Kind.Choice) put("selected", chosen.single()) else put("chosen", JsonArray(chosen))
            if (one.defaultOption.isNotEmpty()) put("default", one.defaultOption)
            put("focused", if (one.focused >= 0) JsonPrimitive(one.focused) else JsonNull)
        }
    }
}
