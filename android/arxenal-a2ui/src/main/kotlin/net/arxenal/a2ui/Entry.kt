package net.arxenal.a2ui

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import net.arxenal.Verdict

/** What a callback of a component does, with what it is given. */
internal typealias Call = (List<JsonElement>) -> Unit

internal class Page(val label: String, val children: List<Entry>)

/** A component of the kit with its options, in the form of the catalogue's pages. `in_a_row` and `in_a_column` are for what is beside or below each other, and the only ones that aren't components. */
internal class Entry(
    /** What it is known by among all that a surface shows, however its options change. */
    val key: String,
    val component: String,
    /** By their names in the catalogue. A callback is true, also one of a record in a list. */
    val options: Map<String, JsonElement> = emptyMap(),
    /** What the callbacks do: `on_press`, or `items/0/on_press` for one of a record. */
    val calls: Map<String, Call> = emptyMap(),
    /** For a field with checks. */
    val validate: ((String) -> Verdict)? = null,
    val children: List<Entry>? = null,
    val pages: List<Page>? = null,
    /** Which component an option means, by its key. */
    val points: Map<String, String> = emptyMap(),
    /** Another one each time that it was closed: then it is a new one that opens. */
    val round: Int = 0,
    /** It is open because a person did something. */
    val askedFor: Boolean = true,
) {
    val isLayout: Boolean get() = component == ROW || component == COLUMN
    val text: String get() = options["value"].asText.orEmpty()

    fun copy(
        options: Map<String, JsonElement> = this.options,
        calls: Map<String, Call> = this.calls,
        children: List<Entry>? = this.children,
        pages: List<Page>? = this.pages,
        points: Map<String, String> = this.points,
        round: Int = this.round,
        askedFor: Boolean = this.askedFor,
    ): Entry = Entry(key, component, options, calls, validate, children, pages, points, round, askedFor)

    /** As the cases of the catalogue have it. */
    fun written(): JsonObject = buildJsonObject {
        put("component", component)
        options.forEach(::put)
        validate?.invoke(text)?.let { said ->
            put("validate", buildJsonObject {
                put("valid", said.valid)
                if (!said.valid) put("why", said.why)
            })
        }
        children?.let { all -> put("children", JsonArray(all.map(Entry::written))) }
        pages?.let { all ->
            put("pages", JsonArray(all.map { page ->
                buildJsonObject {
                    put("label", page.label)
                    put("children", JsonArray(page.children.map(Entry::written)))
                }
            }))
        }
    }

    companion object {
        const val ROW = "in_a_row"
        const val COLUMN = "in_a_column"
        val YES = JsonPrimitive(true)
    }
}
