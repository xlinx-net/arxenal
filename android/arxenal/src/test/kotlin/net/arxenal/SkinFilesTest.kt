package net.arxenal

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

// What comes of a file of skins that an app reads while it runs: cases/skin_files.json of the catalogue, which all platforms read
class SkinFilesTest {
    private val cases = Catalogue.read("cases/skin_files.json")

    private fun refusal(text: String): String? = runCatching { Skin.allFrom(text) }.exceptionOrNull()?.also { assertTrue("$it", it is IllegalArgumentException) }?.message

    // With something else at that place, or with nothing there
    private fun JsonObject.with(way: List<String>, value: JsonElement?): JsonObject = when {
        way.size > 1 -> JsonObject(this + (way[0] to getValue(way[0]).jsonObject.with(way.drop(1), value)))
        value == null -> JsonObject(this - way[0])
        else -> JsonObject(this + (way[0] to value))
    }

    // That each has the colours of its file is in CatalogueTest
    @Test
    fun filesAreRead() {
        for (one in cases.records("read")) {
            val file = Catalogue.read(one.text("file"))
            val text = one["only"]?.let { file.records("skins")[it.jsonPrimitive.int] } ?: file
            val wanted = one.getValue("skins").jsonArray.map { it.jsonPrimitive.content }
            val given = Skin.allFrom(text.toString())
            assertEquals(one.text("name"), wanted, given.map { it.id })
            assertEquals(one.text("name"), file.records("skins").filter { it.text("id") in wanted }.map(Skin::from), given)
        }
    }

    @Test
    fun whatIsWrongIsSaid() {
        val skins = Catalogue.read(cases.text("file")).records("skins")
        val at = cases.text("changed").toInt()
        for (one in cases.records("refused")) {
            val changed = skins.toMutableList().also { it[at] = it[at].with(one.text("at").split("."), one["value"]) }
            val said = refusal(JsonObject(mapOf("skins" to JsonArray(changed))).toString())
            val wanted = one.getValue("refused").jsonObject
            for (part in listOf("skin", "wrong")) assertTrue("${one.text("name")}: $said", said != null && wanted.text(part) in said)
        }
        for (text in cases.getValue("no_skins").jsonArray) assertTrue("$text", refusal(text.jsonPrimitive.content) != null)
    }
}
