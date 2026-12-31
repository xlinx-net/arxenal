package net.arxenal.a2ui

import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** What the renderer goes by says the same as the catalog that an agent gets. */
class TablesTest {
    private val catalog = Catalogue.read("a2ui/arxenal.catalog.json").getValue("components").jsonObject.mapValues { it.value.jsonObject }

    @Test
    fun everyComponentHasThePropertiesOfTheCatalog() {
        assertEquals(catalog.keys, Tables.components.keys.map(::pascal).toSet())
        for ((name, shape) in Tables.components) {
            val whole = catalog.getValue(pascal(name))
            val parts = listOf(whole) + whole["allOf"].all.map { it.jsonObject }
            val wanted = parts.flatMap { (it["properties"] as? JsonObject)?.keys.orEmpty() } + if (parts.any { "\$ref" in it }) listOf("@checks") else emptyList()
            assertEquals(name, wanted.toSet() - "component", shape.properties.map { it.key }.toSet())
            assertEquals(name, parts.flatMap { it["required"].all.mapNotNull { one -> one.asText } }.toSet() - "component", shape.properties.filter { it.required }.map { it.key }.toSet())
        }
    }

    // A person goes by the mark of the dial when they press, so an agent has none to give
    @Test
    fun anAgentCantMarkAPart() {
        val out = mutableListOf<JsonObject>()
        val renderer = A2uiRenderer(send = { message, _ -> out += message })
        fun strip(more: String) = """{"version":"1.0","createSurface":{"surfaceId":"s${out.size}","catalogId":"$ARXENAL","components":[{"id":"root","component":"Transport"$more}]}}"""
        renderer.receive(strip(""))
        assertEquals(emptyList<JsonObject>(), out)
        for (more in listOf(""","markedPart":"play"""", ""","marked_part":"play"""", ""","markedPartHeld":true""")) {
            val before = out.size
            renderer.receive(strip(more))
            assertEquals(more, 1, out.size - before)
        }
        assertTrue(Tables.components.getValue("dial").properties.any { it.key == "letsThrough" })
    }

    @Test
    fun whatACallbackChangesIsThere() {
        for ((name, all) in Tables.writes) for (write in all) {
            val shape = Tables.components.getValue(name)
            val args = checkNotNull(shape.of(write.on)) { "$name.${write.on}" }.args
            val into = write.into?.let { shape.of(it)!!.fields.mapNotNull { field -> field.option } } ?: shape.properties.mapNotNull { it.option }
            assertTrue(name, into.containsAll(write.puts.keys + write.where.keys + listOfNotNull(write.orders["option"], write.inOrOut["option"])))
            assertTrue(name, args.containsAll(write.puts.values + write.where.values + listOfNotNull(write.orders["ids"], write.inOrOut["id"], write.inOrOut["in"], write.optionNamedBy, write.fieldNamedBy)))
        }
    }

    @Test
    fun theLimitsAreThoseOfTheCatalogue() {
        val own = A2uiLimits().run {
            mapOf(
                "surfaces" to surfaces, "components" to components, "drawn" to drawn, "depth" to depth, "items" to items, "text" to text, "values" to values, "message_depth" to messageDepth,
                "message_values" to messageValues, "index" to index, "errors" to errors, "pattern" to pattern, "matched" to matched,
                "pattern_steps" to patternSteps, "pattern_work" to patternWork, "patterns_work" to patternsWork,
            )
        }
        assertEquals(Tables.limits, own)
    }

    @Test
    fun theAgentIsToldBothCatalogs() {
        assertEquals(json("""{"1.0": {"supportedCatalogIds": ["$ARXENAL", "$BASIC"]}}"""), A2uiRenderer.capabilities)
    }

    @Test
    fun whatIsMissingHasAReason() {
        val known = Catalogue.cases.flatMap { (file, all) -> all.map { "a2ui/$file/${it.text("name")}" } }
        for ((name, reason) in Catalogue.missing) if (name.startsWith("a2ui/")) assertTrue(name, name in known && reason.isNotBlank())
    }
}
