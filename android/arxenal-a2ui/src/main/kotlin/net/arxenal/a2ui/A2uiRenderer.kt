package net.arxenal.a2ui

import androidx.compose.runtime.Stable
import androidx.compose.runtime.mutableStateListOf
import java.time.Instant
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/**
 * Keeps the surfaces that an agent describes in messages of A2UI 1.0, and says in such messages what a person does there. [ArxA2uiSurface] draws one.
 *
 * ```
 * val renderer = A2uiRenderer(send = { message, along -> connection.send(message, along) })
 * connection.onMessage = renderer::receive
 * ```
 *
 * It sends nothing over a network, waits for nothing and never throws for what an agent says. How messages come and go is the app's to say. One renderer is for one
 * agent: with two of them, neither gets the data of the other. It isn't kept when the process ends. For an activity that is made again, keep it where that doesn't take it away, such as in a `ViewModel`.
 *
 * An agent, or whoever writes what it reads, may mean harm. It gets what a person typed only with an action, and what is in a secret field only with one that names that very place. It can still write
 * "Password" on a plain field, or look like another app: show whose surface it is, outside of it.
 *
 * For the main thread only.
 *
 * @param send is called with each message for the agent, in their order, once everything is as it says. `along` is A2UI's data model of the renderer, which goes with an action for whatever the transport has a place for: null if
 * the agent didn't ask for that. It may call [receive]: what comes of that goes out after the rest.
 * @param clock the time of day in milliseconds since 1970, for the `timestamp` of an action. Nothing goes by it.
 * @param allowsPicture whether a picture may be loaded from this address. Loading one tells whoever has that address, and there may be something in it that a person typed. Without this only those are shown that are in the message themselves.
 * @param openUrl opens an address of http or https, after a person did something that asks for it. Without this nothing is opened.
 * @param language which language numbers, dates and plurals are written in.
 * @param words other words for what it says itself, by their ids in `words` of the catalogue's `a2ui/renderer.json`: another language.
 * @param limits lower ones for a small device.
 * @param boot another one for each start of the app, if others use what is on the surfaces: see `Registry.boot`.
 */
@Stable
public class A2uiRenderer(
    private val send: (message: JsonObject, along: JsonObject?) -> Unit,
    private val clock: () -> Long = System::currentTimeMillis,
    allowsPicture: (address: String) -> Boolean = { false },
    openUrl: ((address: String) -> Unit)? = null,
    language: Locale = Locale.ENGLISH,
    words: Map<String, String> = emptyMap(),
    limits: A2uiLimits = A2uiLimits(),
    private val boot: String = "",
) {
    private val says = Says(limits, words, allowsPicture, openUrl, language)
    private val limits: A2uiLimits get() = says.limits
    private val there = mutableStateListOf<A2uiSurface>()
    private val out = ArrayDeque<Pair<JsonObject, JsonObject?>>()
    private var sending = false
    private var made = 0

    // A person causes what changes now, and not the agent
    private var byPerson = false

    /** What there is now, in the order in which it was made. In a composition a change is noticed. */
    public val surfaces: List<A2uiSurface> get() = there

    /** The one that the agent calls so, or null. */
    public fun surface(id: String): A2uiSurface? = there.find { it.id == id }

    // --- What the agent says ----------------------------------------------------------------------------------------------

    /** Takes a message, or a list of them, as text. */
    public fun receive(message: String) {
        val data = try {
            Json.parseToJsonElement(message)
        } catch (_: SerializationException) {
            JsonNull // Which is told as what it is: no object
        }
        receive(data)
    }

    /** Takes a message, or a list of them. What is wrong with it goes to the agent. */
    public fun receive(message: JsonElement) {
        for (one in message as? JsonArray ?: listOf(message)) {
            byPerson = false
            take(one)
            flush()
        }
    }

    private fun flush() {
        if (sending) return // The app does something while it is told. What comes of that goes after the rest
        sending = true
        try {
            while (true) (out.removeFirstOrNull() ?: return).let { (message, along) -> send(message, along) }
        } finally {
            sending = false
        }
    }

    private fun tell(kind: String, what: Map<String, JsonElement>, along: JsonObject? = null) {
        out += JsonObject(mapOf("version" to words(VERSION), kind to JsonObject(what))) to along
    }

    private fun error(code: String, surfaceId: String, message: String, path: String? = null) =
        tell("error", listOfNotNull("code" to code, "surfaceId" to surfaceId, path?.let { "path" to it }, "message" to message).associate { it.first to words(it.second) })

    private fun refuse(problems: List<Problem>, surfaceId: String) =
        problems.take(limits.errors).forEach { error(it.code, surfaceId, says.error(it.id, it.values), it.path) }

    private fun take(untidy: JsonElement) {
        val kinds = (untidy as? JsonObject)?.keys.orEmpty() - "version"
        val kind = kinds.firstOrNull().orEmpty()
        val surfaceId = ((untidy as? JsonObject)?.get(kind) as? JsonObject)?.get("surfaceId").asText.orEmpty()
        when (measure(untidy, limits.messageDepth, limits.messageValues)) {
            Large.Deep -> return error("RECURSION_LIMIT_EXCEEDED", surfaceId, says.error("deep_message", mapOf("n" to "${limits.messageDepth}")))
            Large.Many -> return error(LIMIT_EXCEEDED, surfaceId, says.error("too_large", mapOf("n" to "${limits.messageValues}")))
            null -> Unit
        }
        val message = try {
            tidy(untidy) as? JsonObject
        } catch (_: NoJson) {
            null
        }
        val checker = Checker()
        when {
            message == null -> checker.add("/", "not_an_object")
            message["version"].asText != VERSION -> checker.add("/version", "version")
            kinds.size != 1 || kind !in Tables.messages -> checker.add("/", "kind")
        }
        if (message == null || checker.problems.isNotEmpty()) return refuse(checker.problems, surfaceId)
        val body = message.getValue(kind)
        checker.check(body, "", Tables.messages.getValue(kind))
        if (kind == "callRendererFunction" || kind == "agentFunctionResponse") return called(kind, body as? JsonObject, checker.problems)
        if (checker.problems.isNotEmpty() || body !is JsonObject) return refuse(checker.problems, surfaceId)
        if (kind == "createSurface") return create(surfaceId, body)
        val surface = surface(surfaceId)
        when {
            kind == "deleteSurface" -> surface?.let(::delete)
            surface == null -> error("INTEGRITY_ERROR", surfaceId, says.error("no_surface", mapOf("name" to surfaceId)))
            kind == "updateComponents" -> {
                components(surface, body["components"].all)
                make(surface)
            }
            else -> {
                put(surface, body.getValue("value")) { wayTo(body["path"].asText.orEmpty()) }
                make(surface)
            }
        }
    }

    // No function of the two catalogs can be called by an agent, and none of an agent is called from here
    private fun called(kind: String, body: JsonObject?, problems: List<Problem>) {
        val call = body?.get("functionCallId").asText ?: return refuse(problems, "")
        fun bad(message: String) = tell("error", mapOf("code" to words(INVALID_CALL), "functionCallId" to words(call), "message" to words(message)))
        if (kind == "agentFunctionResponse") return bad(says.error("no_call", mapOf("name" to call)))
        problems.firstOrNull()?.let { return bad(says.error(it.id, it.values)) }
        val function = body?.get("callFunction") as? JsonObject
        val name = function?.get("@call").asText ?: return bad(says.error("missing", mapOf("name" to "@call")))
        val catalogId = function?.get("catalogId").asText ?: return bad(says.error("missing", mapOf("name" to "catalogId")))
        val catalog = Tables.catalog(catalogId)
        val why = when {
            catalog == null -> says.error("no_catalog", mapOf("name" to catalogId))
            name == "@index" || catalog == Catalog.Basic && name in Tables.functions -> says.error("agent_call", mapOf("name" to name))
            else -> says.error("no_function", mapOf("name" to name))
        }
        tell("rendererFunctionResponse", mapOf("functionCallId" to words(call), "error" to JsonObject(mapOf("code" to words(INVALID_CALL), "message" to words(why)))))
    }

    private fun create(id: String, body: JsonObject) {
        val catalogId = body["catalogId"].asText
        when {
            surface(id) != null -> return error("INTEGRITY_ERROR", id, says.error("surface_there", mapOf("name" to id)))
            catalogId != null && Tables.catalog(catalogId) == null -> return error(CATALOG_NOT_FOUND, id, says.error("no_catalog", mapOf("name" to catalogId)), "/catalogId")
            there.size >= limits.surfaces -> return error(LIMIT_EXCEEDED, id, says.error("too_many_surfaces", mapOf("n" to "${limits.surfaces}")))
        }
        val surface = A2uiSurface(id, "$boot${++made}", catalogId, body["sendDataModel"].asYesNo == true)
        there += surface
        body["dataModel"]?.let { data -> put(surface, data) { emptyList() } }
        components(surface, body["components"].all)
        make(surface)
    }

    private fun delete(surface: A2uiSurface) {
        there -= surface
        surface.isThere = false
        surface.entries = emptyList()
    }

    // Each by itself, in order. One that won't do is as if it hadn't been sent, and the others are taken
    private fun components(surface: A2uiSurface, all: List<JsonElement>) {
        val problems = mutableListOf<Problem>()
        var full = false
        all.forEachIndexed { i, raw ->
            val path = "/components/$i"
            val checker = Checker(surface.catalogId)
            val said = component(surface, raw, path, checker)
            problems += checker.problems
            when {
                said == null -> Unit
                said.id in surface.components || surface.components.size < limits.components -> surface.take(said)
                !full -> {
                    full = true
                    problems += Problem(LIMIT_EXCEEDED, path, "too_many_components", mapOf("n" to "${limits.components}"))
                }
            }
        }
        refuse(problems, surface.id)
    }

    private fun component(surface: A2uiSurface, raw: JsonElement, path: String, checker: Checker): Said? {
        if (raw !is JsonObject) {
            checker.wrong(path, "object")
            return null
        }
        val name = raw["component"].asText
        val own = raw["@catalogId"]
        if (name == null || own != null && own.asText == null) {
            // In the words for what isn't there, as the specification has it that way
            if (name == null) checker.wrong("$path/component", "string")
            if (own != null && own.asText == null) checker.wrong("$path/@catalogId", "string")
            return null
        }
        if (!isId(raw["id"])) checker.wrong("$path/id", "id")
        val catalogId = own.asText ?: surface.catalogId
        val catalog = Tables.catalog(catalogId)
        if (catalog == null) {
            checker.add(if (own == null) "$path/component" else "$path/@catalogId", if (catalogId == null) "no_default_catalog" else "no_catalog", mapOf("name" to catalogId.orEmpty()), CATALOG_NOT_FOUND)
            return null
        }
        val shape = if (catalog == Catalog.Arxenal) Tables.arxenal(name) else null
        val properties = shape?.properties ?: Tables.basic[name].takeIf { catalog == Catalog.Basic }
        if (properties == null) {
            checker.add("$path/component", "no_component", mapOf("name" to name))
            return null
        }
        checker.check(raw, path, Tables.everyComponent + properties)
        if (checker.problems.isNotEmpty()) return null
        val said = Said(raw["id"].asText.orEmpty(), catalog, name, properties, shape, raw)
        val above = surface.above(said.id)
        for ((child, at) in childrenOf(said)) {
            if (child in above) checker.add(path + at, "circle", mapOf("name" to said.id))
            else if (surface.components[child]?.isPage == true) checker.add(path + at, "parent", code = UNALLOWED_PARENT)
        }
        if (said.isPage && said.id != "root" && surface.isInSomething(said.id)) checker.add("$path/component", "parent", code = UNALLOWED_PARENT)
        return said.takeIf { checker.problems.isEmpty() }
    }

    // Puts something into the data, and tells the agent if that can't be
    private inline fun put(surface: A2uiSurface, value: JsonElement, where: () -> Way) {
        try {
            val way = where()
            val large = if (way.size > limits.messageDepth) Large.Deep else null
            val after = if (large != null) JsonNull else if (way.isEmpty()) (if (value === JsonNull) JsonObject(emptyMap()) else value) else put(surface.data, way, value, limits.index)
            when (large ?: measure(after, limits.messageDepth, limits.values)) {
                Large.Deep -> return error(LIMIT_EXCEEDED, surface.id, says.error("deep_message", mapOf("n" to "${limits.messageDepth}")))
                Large.Many -> return error(LIMIT_EXCEEDED, surface.id, says.error("too_many_values", mapOf("n" to "${limits.values}")))
                null -> Unit
            }
            surface.data = after
            if (byPerson) surface.typed += way else surface.typed.removeAll { it.isIn(way) }
        } catch (wrong: Wrong) {
            error("DATA_ERROR", surface.id, says.error(wrong))
        }
    }

    // --- What is shown ----------------------------------------------------------------------------------------------------

    private fun make(surface: A2uiSurface) {
        val before = surface.secrets.size
        fun made() = Making(surface, says, hands).let { it to it.make() }
        says.begin() // Whatever a person did before that
        // What stands before a new secret was put together with it
        val (making, entries) = says.again({ made().takeIf { surface.secrets.size == before } }, ::made)
        surface.open = entries.filter { Tables.components[it.component]?.isOver == true }.associate { it.key to (surface.open[it.key] ?: byPerson) }
        surface.entries = entries.map { one -> surface.open[one.key]?.let { one.copy(askedFor = it) } ?: one }
        surface.shown = making.shown
        if (surface.lists.size > limits.drawn) { // An agent that makes ever new lists in lists
            surface.floor = maxOf(surface.floor, surface.lists.values.maxOf { it.last })
            surface.lists.clear()
        }
        surface.lists += making.lists // One that isn't shown just now keeps its numbers
        // What was made from a list and is gone is another one if it comes again
        surface.own.keys.removeAll { it !in making.shown && '/' in it }
        surface.closed.removeAll { it !in making.shown && '/' in it }
        // Each once, for as long as it is so
        (making.told - surface.told).take(limits.errors).forEach { error(it.code, surface.id, says.error(it.id, it.values)) }
        // Whether that is right now goes by what a person typed. To be told again after that would say so
        surface.told = making.told + surface.told.filter { it in making.hushed || it.isAbout(making.byTyped) }
    }

    // --- What a person does -----------------------------------------------------------------------------------------------

    private val hands = object : Hands {
        // What they had before them may not be there any more. One that they just closed may still tell what they closed it with
        override fun person(one: Shown, surface: A2uiSurface, does: () -> Unit) {
            if (!surface.isThere || surface.shown[one.key]?.said !== one.said) return
            byPerson = true
            says.begin()
            does()
            make(surface)
            flush()
        }

        override fun callback(one: Shown, surface: A2uiSurface, option: String, args: List<String>, action: JsonElement?): Call = { given ->
            person(one, surface) {
                val told = args.mapIndexed { i, name -> name to (given.getOrNull(i)?.let(::plain) ?: JsonNull) }.toMap()
                val component = one.said.shape?.name.orEmpty()
                val part = option.substringBefore('/')
                val of = one.said.properties.find { it.option == part }?.of.orEmpty().takeIf { '/' in option }
                if (!of.isNullOrEmpty()) {
                    val raw = one.said.raw[camel(part)] as? JsonObject
                    for (write in Tables.writes[of].orEmpty().filter { it.on == option.substringAfter('/') }) {
                        for ((each, arg) in write.puts) keep(one, surface, "$part/$each", raw?.get(camel(each)), told[arg] ?: JsonNull)
                    }
                }
                Tables.writes[component].orEmpty().filter { it.on == option }.forEach { write(one, surface, it, told) }
                if (Tables.closes[component] == option) {
                    surface.closed += one.key
                    surface.close(one.key)
                }
                if (action != null) {
                    // It makes the data what it is by then, and what is closed closed
                    val (silent, only) = Tables.keepsToItself[component] ?: (emptyList<String>() to null)
                    val keeps = only == null || one.said.raw[camel(only)].asYesNo == true
                    act(one, surface, action, told.filterKeys { !keeps || it !in silent }.entries.associate { (name, value) -> camel(name) to toAgent(value) })
                }
            }
        }

        // In the data where the agent bound it to that, and else here
        override fun keep(one: Shown, surface: A2uiSurface, option: String, raw: JsonElement?, value: JsonElement) {
            val path = (raw as? JsonObject)?.get("@path").asText
            if (path != null) put(surface, toAgent(value)) { wayTo(path, one.scope) } else surface.own.getOrPut(one.key, ::LinkedHashMap)[option] = value
        }

        override fun act(one: Shown, surface: A2uiSurface, action: JsonElement, more: Map<String, JsonElement>) {
            val working = Working(surface, says)
            val sight = working.sight(one).copy(byPerson = true)
            try {
                val call = (action as JsonObject)["functionCall"]
                if (call != null) {
                    working.find(call, sight)
                    return
                }
                val event = action["event"] as JsonObject
                val context = working.deep(event["context"] ?: JsonObject(emptyMap()), sight.copy(sees = Sees.IfAsked)) as JsonObject
                val message = event["userMessage"]?.let { words(textOf(working.find(it, sight))) }
                val catalogId = Tables.catalogs.getValue(one.said.catalog)
                val sent = listOfNotNull(
                    "name" to event.getValue("name"),
                    "surfaceId" to words(surface.id),
                    "sourceComponentId" to words(one.said.id),
                    if (catalogId == surface.catalogId) null else "catalogId" to words(catalogId),
                    "timestamp" to words(TIMESTAMP.format(Instant.ofEpochMilli(clock()).atOffset(ZoneOffset.UTC))),
                    message?.let { "userMessage" to it },
                    "context" to JsonObject(more + context),
                )
                tell("action", sent.toMap(), along())
            } catch (wrong: Wrong) {
                error("EXECUTION_ERROR", surface.id, says.error("bound", mapOf("name" to one.said.id, "why" to says.error(wrong))))
            }
        }
    }

    private fun write(one: Shown, surface: A2uiSurface, write: Write, told: Map<String, JsonElement>) {
        val raw = one.said.raw
        fun arg(name: String?) = told[name] ?: JsonNull
        fun now(option: String) = Making(surface, says, hands).now(one, option)
        fun data(path: JsonElement?) = (path as? JsonObject)?.get("@path").asText?.let { at -> Working(surface, says).run { read(at, sight(one, Sees.All)) } }
        fun keep(option: String, bound: JsonElement?, value: JsonElement) = hands.keep(one, surface, option, bound, value)
        val into = write.into
        when {
            write.optionNamedBy != null -> arg(write.optionNamedBy).asText?.let { keep(it, raw[camel(it)], arg(write.value)) }
            write.inOrOut.isNotEmpty() -> {
                val option = write.inOrOut.getValue("option")
                val id = arg(write.inOrOut["id"])
                val others = now(option).value.all - id
                keep(option, raw[camel(option)], JsonArray(if (arg(write.inOrOut["in"]).asYesNo == true) others + id else others))
            }
            write.orders.isNotEmpty() -> {
                val option = write.orders.getValue("option")
                val bound = raw[camel(option)]
                val now = now(option)
                val ids = idsOf(now.value.all)
                // Each as the data has it, with all that the component doesn't know
                val all = if (isPath(bound)) data(bound).all else null
                keep(option, bound, JsonArray(arg(write.orders["ids"]).all.map { id ->
                    val at = ids.indexOf(id.asText)
                    val kept = if (all == null) now.value.all.getOrNull(at) else now.at.getOrNull(at)?.let(all::getOrNull)
                    JsonObject((kept as? JsonObject).orEmpty() + ("id" to id))
                }))
            }
            into != null -> part(one, surface, write, into, now(into), told)
            else -> write.puts.forEach { (option, arg) -> keep(option, raw[camel(option)], arg(arg)) }
        }
    }

    // One record of a list
    private fun part(one: Shown, surface: A2uiSurface, write: Write, into: String, now: Made, told: Map<String, JsonElement>) {
        val bound = one.said.raw[camel(into)]
        val path = (bound as? JsonObject)?.get("@path").asText
        // Where the list says none it is one that the component made up. And that is kept as a whole from then on, as with this change alone the others would be gone
        val whole = surface.own[one.key]?.get(into)?.takeIf { path == null }
        val made = now.value.all.isEmpty() && write.without.isNotEmpty()
        val records = if (made) write.without else now.value.all.map { it as JsonObject }
        val ids = if ("id" in write.where) idsOf(records, if (one.said.shape?.name == "xyz_surface") "fader" else "item") else emptyList()
        val at = records.indices.firstOrNull { i ->
            write.where.all { (field, arg) ->
                val is_ = if (field == "id") words(ids[i]) else records[i][field] ?: if (field == "step") JsonPrimitive(1L) else words("")
                is_ == told[arg]
            }
        }
        val changes = write.fieldNamedBy?.let { by -> mapOf(told[by].asText.orEmpty() to (told[write.value] ?: JsonNull)) } ?: write.puts.mapValues { told[it.value] ?: JsonNull }
        if (at != null && (made || whole != null)) {
            val all = JsonArray(records.mapIndexed { i, each -> if (i == at) JsonObject(each + changes) else each })
            hands.keep(one, surface, into, bound, all)
            return
        }
        if (at != null && path == null && at >= now.at.size) { // One that a person added. It is kept with those, and goes to none of the agent's places
            val added = surface.own[one.key]?.get("$into/+").all
            hands.keep(one, surface, "$into/+", null, JsonArray(added.mapIndexed { i, each -> if (i == at - now.at.size) JsonObject(each as JsonObject + changes) else each }))
            return
        }
        if (at != null) {
            val there = now.at.getOrElse(at) { at }
            for ((field, value) in changes) {
                if (path != null) put(surface, value) { wayTo(path, one.scope) + "$there" + camel(field) }
                else hands.keep(one, surface, "$into/$there/$field", (bound.all.getOrNull(there) as? JsonObject)?.get(camel(field)), value)
            }
            return
        }
        val adds = write.adds ?: return
        val more = JsonObject(write.where.mapValues { told[it.value] ?: JsonNull } + adds + changes)
        if (path != null) {
            put(surface, toAgent(more)) { wayTo(path, one.scope).let { it + "${lookUp(surface.data, it).all.size}" } }
        } else if (whole != null) {
            hands.keep(one, surface, into, null, JsonArray(records + more))
        } else {
            val all = surface.own[one.key]?.get("$into/+").all
            hands.keep(one, surface, "$into/+", null, JsonArray(all + more))
        }
    }

    // As an event of the component has it, and numbers as they are everywhere else
    private fun plain(value: JsonElement): JsonElement = try {
        tidy(value)
    } catch (_: NoJson) {
        JsonNull // A number that isn't one
    }

    // The data of all surfaces that were made with sendDataModel
    private fun along(): JsonObject? = there.filter { it.sendsData }.takeIf { it.isNotEmpty() }?.let { all ->
        buildJsonObject {
            put("version", VERSION)
            put("surfaces", JsonObject(all.associate { one -> one.id to (Working(one, says).run { read("/", sight(Place.ROOT)) } ?: JsonNull) }))
        }
    }

    public companion object {
        private const val VERSION = "1.0"
        private const val INVALID_CALL = "INVALID_FUNCTION_CALL"
        private const val UNALLOWED_PARENT = "UNALLOWED_PARENT"
        private val TIMESTAMP = DateTimeFormatter.ofPattern("uuuu-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.ROOT)

        /** What this can show, for the agent to be told wherever the transport has a place for `a2uiRendererCapabilities`. */
        public val capabilities: JsonObject by lazy {
            JsonObject(mapOf(VERSION to JsonObject(mapOf("supportedCatalogIds" to JsonArray(listOf(Catalog.Arxenal, Catalog.Basic).map { words(Tables.catalogs.getValue(it)) })))))
        }
    }
}

// Names as A2UI has them
private fun toAgent(value: JsonElement): JsonElement = when (value) {
    is JsonObject -> JsonObject(value.entries.associate { (name, one) -> camel(name) to toAgent(one) })
    is JsonArray -> JsonArray(value.map(::toAgent))
    else -> value
}
