package net.arxenal

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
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

    // What a system decides about a skin: cases/system.json, which all platforms read
    @Test
    fun theSystemSaysWhichForm() {
        for (one in Catalogue.read("cases/system.json").records("form")) {
            val all = Skin.allFrom(Catalogue.read(one.text("file")).toString())
            val given = one.getValue("skins").jsonArray.map { id -> all.first { it.id == id.jsonPrimitive.content } }
            assertEquals(one.text("name"), listOf(one.text("dark"), one.text("light")), listOf(given.fit(true).id, given.fit(false).id))
        }
    }

    @Test
    fun moreContrastIsAsInTheCatalogue() {
        val places = mapOf<String, (Ground) -> Color>(
            "text" to { it.text }, "muted" to { it.muted }, "outline" to { it.outline }, "outline_faint" to { it.outlineFaint }, "outline_faintest" to { it.outlineFaintest },
            "dividing_line" to { it.dividingLine }, "picker_line" to { it.pickerLine }, "cell.off.line" to { it.pads.off.line },
        )
        val boxes = mapOf<String, (Ground) -> Look>("card" to { it.card }, "controls.soft.neutral.normal" to { it.control(Variant.Soft, Tone.Neutral).normal })
        val more = Catalogue.read("cases/system.json").getValue("more_contrast").jsonObject
        fun theme(skin: Skin, more: Boolean) = PlainFace(20f).let { Theme(skin, Metrics(466.dp, 466.dp, moreContrast = more), it, it, it, it) }
        for (skin in Skins.all) {
            val plain = theme(skin, false)
            val asked = theme(skin, true)
            for (ground in skin.grounds) {
                assertEquals(skin.on(ground.color), plain.on(ground.color))
                val was = plain.on(ground.color)
                val strong = asked.on(ground.color)
                for ((path, same) in more.getValue("as").jsonObject) assertEquals("${skin.id}: $path", places.getValue(same.jsonPrimitive.content)(was), places.getValue(path)(strong))
                for (path in more.getValue("lined").jsonArray.map { it.jsonPrimitive.content }) {
                    val box = boxes.getValue(path)(strong)
                    assertTrue("${skin.id}: $path", box.fill == Color.Unspecified || box.line == was.outline)
                }
            }
        }
        assertEquals(listOf(false, false, true, true), listOf(-1f, 0f, 0.5f, 1f).map(::asksForMore))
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
