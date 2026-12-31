package net.arxenal.a2ui

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject

/** What a property can be. Those from [PlainText] on are only written there, and never a path or a call. */
internal enum class Type {
    Text, Picture, Color, Number, Whole, YesNo, Texts, YesNos, Any,
    Numbers, Wholes, Rows, Records, Icon, BasicIcon, Scale, // A path, and no call
    PlainText, PlainNumber, PlainWhole, PlainYesNo, PlainObject, PlainRecords,
    One, Several, Width, Component, Child, Children,
    Options, Args, Action, Checks, Condition, Values, Metadata, Components, Anything,
}

internal class Property(
    /** As A2UI calls it. */
    val key: String,
    val type: Type,
    /** As the catalogue calls it. Null for what is in it, and what isn't an option. */
    val option: String? = null,
    val required: Boolean = false,
    /** Nothing in the data means that nobody knows it. For a field it is one that nobody has filled in yet, and this is false. */
    val nullable: Boolean = false,
    /** A number for which the empty text says that there is none. */
    val canBeNone: Boolean = false,
    val holes: Boolean = false,
    val values: List<String> = emptyList(),
    val fields: List<Property> = emptyList(),
    val least: Int? = null,
    /** Which component these are the options of. */
    val of: String = "",
    /** What a callback is told. */
    val args: List<String> = emptyList(),
    val isDate: Boolean = false,
)

/** A component of the kit. */
internal class Shape(
    val name: String,
    val hasId: Boolean,
    val isOver: Boolean,
    /** All that it takes in A2UI. */
    val properties: List<Property>,
) {
    fun of(option: String): Property? = properties.find { it.option == option }
}

/** What a callback changes: `writes` in renderer.json. */
internal class Write(data: JsonObject) {
    val on: String = data.getValue("on").asText!!
    val puts: Map<String, String> = data.texts("puts")
    val into: String? = data["into"].asText
    val where: Map<String, String> = data.texts("where")
    val adds: JsonObject? = data["adds"] as? JsonObject
    val fieldNamedBy: String? = data["field_named_by"].asText
    val optionNamedBy: String? = data["option_named_by"].asText
    val value: String = data["value"].asText.orEmpty()
    val inOrOut: Map<String, String> = data.texts("in_or_out")
    val orders: Map<String, String> = data.texts("orders")

    /** The records that the component has where the list says none. A change to one of these is kept with all of them. */
    val without: List<JsonObject> = data["without"].objects
    val onlyIfSaid: Boolean = data["only_if_said"].asYesNo == true

    /** The options that it changes. */
    val options: List<String> = (if (into == null) puts.keys.toList() else emptyList()) + listOfNotNull(into, inOrOut["option"], orders["option"])
}

internal enum class Catalog { Arxenal, Basic }

/** `components.json` and `a2ui/renderer.json`, as the build put them into one file. */
internal object Tables {
    private val all: JsonObject = checkNotNull(Tables::class.java.getResourceAsStream("/net/arxenal/a2ui/tables.json")) { "tables.json isn't in this app: a rule of its build takes it out" }
        .use { Json.parseToJsonElement(it.readBytes().decodeToString()).jsonObject }
    private val renderer: JsonObject = all.getValue("renderer").jsonObject
    private val common: Map<String, List<JsonObject>> = all.getValue("common").jsonObject.mapValues { it.value.objects }
    private val raw: Map<String, JsonObject> = all.getValue("components").jsonObject.mapValues { it.value.jsonObject }

    val icons: Set<String> = all.getValue("icons").jsonArray.mapNotNull { it.asText }.toSet()
    val catalogs: Map<Catalog, String> = renderer.texts("catalogs").let { mapOf(Catalog.Arxenal to it.getValue("arxenal"), Catalog.Basic to it.getValue("basic")) }
    val limits: Map<String, Int> = renderer.getValue("limits").jsonObject.mapValues { it.value.asNumber!!.toInt() }
    val fillsTheScreen: Set<String> = renderer.getValue("fills_the_screen").texts.toSet()
    val secret: Map<String, String> = renderer.texts("secret")
    val nobodyDid: Map<String, List<String>> = renderer.getValue("nobody_did").jsonObject.mapValues { it.value.texts }
    val closes: Map<String, String> = renderer.texts("closes")
    val email: String = renderer.getValue("email").asText!!
    val words: Map<String, String> = renderer.texts("words")
    val errors: Map<String, String> = renderer.texts("errors")
    val what: Map<String, String> = renderer.texts("what")
    val basicIcons: Map<String, String> = renderer.texts("icons")

    /** Those that A2UI names as well, and the kit has no picture for. */
    val otherIcons: Set<String> = renderer.getValue("icons_without_a_picture").texts.toSet()
    val writes: Map<String, List<Write>> = renderer.getValue("writes").jsonObject.mapValues { (_, some) -> some.objects.map(::Write) }

    /** Which arguments of its callbacks a component doesn't tell, and which option says that it is so. */
    val keepsToItself: Map<String, Pair<List<String>, String?>> =
        renderer.getValue("keeps_to_itself").jsonObject.mapValues { it.value.jsonObject.run { getValue("args").texts to get("while").asText } }

    private val pictures = Regex(renderer.getValue("pictures").asText!!)
    private val links = Regex(renderer.getValue("links").asText!!, RegexOption.IGNORE_CASE)

    fun isPicture(address: String): Boolean = pictures.containsMatchIn(address)

    fun isLink(address: String): Boolean = links.containsMatchIn(address)

    val basic: Map<String, List<Property>> = renderer.getValue("basic").jsonObject.mapValues { it.value.objects.map(::ofRenderer) }
    val functions: Map<String, List<Property>> = renderer.getValue("functions").jsonObject.mapValues { it.value.objects.map(::ofRenderer) }

    // What is in more than one message, by its name
    private val pieces: Map<String, JsonElement> = renderer.getValue("pieces").jsonObject
    private val read = HashMap<String, List<Property>>()

    fun piece(name: String): List<Property> = read[name] ?: pieces.getValue(name).objects.map(::ofRenderer).also { read[name] = it }

    /** A call with what the function takes. */
    fun call(args: List<Property>): List<Property> = piece("call").map { if (it.type == Type.Args) Property(it.key, Type.Args, required = it.required, fields = args) else it }

    /** The body of each message that an agent can send. */
    val messages: Map<String, List<Property>> = renderer.getValue("messages").jsonObject.mapValues { it.value.objects.map(::ofRenderer) }

    /** What every component can say beside its own. Its id was looked at before. */
    val everyComponent: List<Property> = piece("every_component").map { if (it.key == "id") Property(it.key, Type.Anything) else it }

    /** The components of the kit, by their names in the catalogue. */
    val components: Map<String, Shape> = raw.mapValues { (name, one) -> shape(name, one) }
    private val named: Map<String, Shape> = components.mapKeys { pascal(it.key) }

    /** By its name in A2UI. */
    fun arxenal(name: String): Shape? = named[name]

    fun catalog(id: String?): Catalog? = catalogs.entries.find { it.value == id }?.key

    private fun ofRenderer(data: JsonObject): Property {
        val type = when (val name = data.getValue("type").asText) {
            "string" -> Type.Text
            "number" -> Type.Number
            "bool" -> Type.YesNo
            "strings" -> Type.Texts
            "bools" -> Type.YesNos
            "any" -> Type.Any
            "plain_string" -> Type.PlainText
            "plain_number" -> Type.PlainNumber
            "plain_int" -> Type.PlainWhole
            "plain_bool" -> Type.PlainYesNo
            "plain_records" -> Type.PlainRecords
            "enum" -> Type.One
            "child" -> Type.Child
            "children" -> Type.Children
            "checks" -> Type.Checks
            "action" -> Type.Action
            "basic_icon" -> Type.BasicIcon
            "object" -> Type.PlainObject
            "components" -> Type.Components
            "anything" -> Type.Anything
            "metadata" -> Type.Metadata
            "condition" -> Type.Condition
            "values" -> Type.Values
            "args", "index_args", "accessibility" -> Type.Args
            else -> error("No type $name")
        }
        return Property(
            data.getValue("key").asText!!,
            type,
            required = data.has("required"),
            values = data["values"].texts,
            fields = data["type"].asText.takeIf { it == "index_args" || it == "accessibility" }?.let(::piece) ?: data["fields"].objects.map(::ofRenderer),
            least = data["least"].asNumber?.toInt(),
        )
    }

    private fun shape(name: String, data: JsonObject): Shape {
        val also = data["also"].texts
        val options = data["options"].objects + also.flatMap { common[it].orEmpty() }
        val inside = when (data["children"].asText) {
            "any" -> listOf(Property("children", Type.Children))
            "pages" -> listOf(Property("pages", Type.PlainRecords, fields = listOf(Property("label", Type.Text, required = true), Property("children", Type.Children))))
            else -> emptyList()
        }
        val checks = if ("field" in also) listOf(Property("@checks", Type.Checks)) else emptyList()
        return Shape(name, options.any { it["name"].asText == "id" }, data.has("over"), optionsOf(options) + inside + checks)
    }

    // As tools/a2ui.py does it: its own id is A2UI's, items are counted, and what gives something back is data
    private fun optionsOf(options: List<JsonObject>): List<Property> {
        val found = LinkedHashMap<String, Property>()
        val data = options.any { it.keys.containsAll(listOf("as_data", "fields")) }
        for (one in options) {
            val name = one["name"].asText
            if (name == "id" || name == "count" && (data || "items" in found)) continue
            val made = property(one) ?: continue
            found.putIfAbsent(made.key, made)
        }
        return found.values.toList()
    }

    private fun property(data: JsonObject): Property? {
        val given = data["as_data"] as? JsonObject
        val name = (given ?: data)["name"].asText!!
        val fields = data["fields"].objects.mapNotNull(::property)
        val kind = data["type"].asText
        val type = when {
            kind == "callback" && "returns" !in data -> Type.Action
            kind == "callback" -> when {
                given == null -> return null // Only code can answer that. The checks stand for it
                data["returns"].asText in setOf("int", "float") -> if (data["returns"].asText == "int") Type.Whole else Type.Number
                fields.isNotEmpty() -> Type.Records
                else -> Type.Texts
            }
            else -> when (kind) {
                "string", "date" -> Type.Text
                "picture" -> Type.Picture
                "color" -> Type.Color
                "int" -> Type.Whole
                "float" -> Type.Number
                "bool" -> Type.YesNo
                "enum" -> Type.One
                "width" -> Type.Width
                "icon" -> Type.Icon
                "scale" -> Type.Scale
                "component" -> Type.Component
                "options" -> Type.Options
                "list<string>" -> Type.Texts
                "list<int>" -> Type.Wholes
                "list<float>" -> Type.Numbers
                "list<list<string>>" -> Type.Rows
                "list<enum>" -> Type.Several
                "list<record>" -> Type.Records
                else -> error("No type $kind")
            }
        }
        return Property(
            camel(name),
            type,
            name,
            required = data.has("required"),
            nullable = data.has("nullable") && data["null_for_agents"].asYesNo != false,
            canBeNone = data.has("can_be_none"),
            holes = data.has("holes"),
            values = data["values"].texts,
            fields = fields,
            of = data["of"].asText.orEmpty(),
            args = data["args"].objects.map { it["name"].asText!! },
            isDate = kind == "date" || given?.get("type").asText == "list<date>",
        )
    }
}

private fun JsonObject.has(name: String): Boolean = get(name).asYesNo == true

private val JsonElement?.objects: List<JsonObject> get() = (this as? JsonArray).orEmpty().map { it.jsonObject }

private val JsonElement?.texts: List<String> get() = (this as? JsonArray).orEmpty().mapNotNull { it.asText }

private fun JsonObject.texts(name: String): Map<String, String> = (get(name) as? JsonObject).orEmpty().filterValues { it != JsonNull }.mapValues { it.value.asText!! }
