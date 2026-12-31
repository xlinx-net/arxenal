package net.arxenal

import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** `shown_as.json` and `cases/shown_as.json` of the catalogue: what a device is told of what an app asked for. */
class ShownAsTest {
    @Test
    fun everyCase() {
        val file = Catalogue.read("cases/shown_as.json")
        val tally = Tally("shown as")
        for (one in file.records("asked")) {
            tally.check(one.text("name"), one.getValue("gets"), ShownAs.ofControl(one.getValue("control").jsonObject, one.getValue("device").jsonObject))
        }
        for (one in file.records("together")) {
            tally.check(one.text("name"), one.getValue("gets"), ShownAs.ofPage(one.getValue("page").jsonObject, one.getValue("device").jsonObject))
        }
        for (one in file.records("typed")) {
            tally.check(one.text("name"), one.getValue("gets"), ShownAs.ofField(one.getValue("field").jsonObject, one.getValue("device").jsonObject))
        }
        for (one in file.records("entered")) {
            val takes = one.getValue("kit").jsonObject["takes"]?.jsonPrimitive?.content
            tally.check(one.text("name"), one.getValue("engine"), ShownAs.entered(one.getValue("field").jsonObject, one.getValue("entered").jsonObject, takes) ?: JsonNull)
        }
        tally.done()
    }

    // What the kit's own fields make of what was typed, and that all that they give back is in the form of its type
    @Test
    fun theFieldsOfTheKitSayWhatTheTableSays() {
        val tally = Tally("shown as, by the kit's fields")
        for (one in Catalogue.read("cases/shown_as.json").records("entered")) {
            val (field, entered, kit) = listOf("field", "entered", "kit").map { one.getValue(it).jsonObject }
            val name = entered.text("component")
            val limits = mapOf("empty" to JsonPrimitive(false)) + field["limits"]?.jsonObject.orEmpty() // Without the word nobody may leave it empty
            val takes = Catalogue.components.first { it.text("name") == name }.getValue("shows").jsonObject["typed"]?.jsonObject?.get("takes")?.jsonObject.orEmpty()
            val options = limits.entries.mapNotNull { (word, limit) ->
                val option = (takes[word] ?: return@mapNotNull null).jsonObject.text("option") // Not of one that only the engine refuses
                when {
                    field.text("type") == "note" && word in setOf("min", "max") -> option to JsonPrimitive(limit.jsonPrimitive.content.toInt())
                    word == "version" -> option to JsonPrimitive(if (limit == JsonPrimitive(6)) "v6" else "v4")
                    field.text("type") == "duration" && word !in setOf("empty", "step") -> option to JsonPrimitive(ShownAs.secondsOf(limit.jsonPrimitive.content)!!)
                    "not" in takes.getValue(word).jsonObject -> option to JsonPrimitive(!limit.jsonPrimitive.boolean)
                    else -> option to limit
                }
            }.toMap() + (if (name == "time_field" && "step" !in limits) mapOf("step" to JsonPrimitive(if (field["value"]?.jsonPrimitive?.content.orEmpty().count { it == ':' } == 2) 1 else 60)) else emptyMap()) + (if (field.text("type") == "text" && "max_length" !in limits) mapOf("max_length" to JsonPrimitive(200)) else emptyMap()) +
                if (field["alpha"]?.jsonPrimitive?.boolean == true) mapOf("alpha" to JsonPrimitive(true)) else emptyMap()
            val stage = Stage()
            val made = Blueprint.of(JsonObject(mapOf("component" to JsonPrimitive(name)) + options)).on(stage, null) {}
            val typed = entered.text("typed")
            val why = when (made) {
                is FieldState<*, *> -> made.whyNot(typed)
                is ArxColorWellState -> made.whyNot(typed)
                else -> null // It has no reason to give
            }
            tally.check(one.text("name"), JsonPrimitive(kit["why"]?.jsonPrimitive?.contentOrNull), JsonPrimitive(why?.id))
            if (why != null) continue
            val isTaken = when (made) {
                is FieldState<*, *> -> made.take(typed)
                is PickedState<*> -> made.takeWhole(typed)
                is ArxScaleChooserState -> stage.registry.operate(made.id, Operation.Set(typed)) == Outcome.Done
                else -> continue // Nobody enters anything there
            }
            tally.check(one.text("name") + ", whether it takes it", JsonPrimitive("takes" in kit), JsonPrimitive(isTaken))
            if (!isTaken) continue
            val gives = when (made) {
                is ArxDurationFieldState -> made.value.number?.let(ShownAs::lengthText).orEmpty()
                is ArxNoteFieldState -> made.value.text.orEmpty()
                is FieldState<*, *> -> made.text
                is PickedState<*> -> made.value
                else -> (made as ArxScaleChooserState).value
            }
            tally.check(one.text("name") + ", what it gives", kit.getValue("takes"), JsonPrimitive(gives))
        }
        tally.done()
    }

    @Test
    fun aLengthOfTimeIsWrittenInOneWay() {
        for ((seconds, text) in listOf(0 to "0:00:00", 5400 to "1:30:00", 360000 to "100:00:00", 59 to "0:00:59", Int.MAX_VALUE to "596523:14:07")) {
            assertEquals(text, ShownAs.lengthText(seconds))
            assertEquals(seconds, ShownAs.secondsOf(text))
        }
        for (text in listOf("", "5400", "01:30:00", "1:30", "1:60:00", "1:3:00", "-1:00:00", "596523:14:08", "99999999999999999999:00:00", "1:30:00 ")) assertEquals(text, null, ShownAs.secondsOf(text))
    }

    @Test
    fun theTableIsThatOfTheCatalogue() {
        assertEquals(JsonObject(Catalogue.read("shown_as.json") - "generated_by"), ShownAs.table)
        assertEquals(18, ShownAs.version)
        // It has only what this kit has, too
        val names = ShownAs.table.getValue("together").jsonObject
        assertTrue(Blueprint.names.containsAll(names.keys))
        fun way(min: Int, max: Int, says: Boolean = false) = JsonObject(mapOf("min" to JsonPrimitive(min), "max" to JsonPrimitive(max.toFloat()), "has_says" to JsonPrimitive(says)))
        assertTrue(ShownAs.fits(way(0, 255), "red", "channels"))
        assertFalse(ShownAs.fits(way(0, 200), "red", "channels"))
        assertFalse(ShownAs.fits(way(0, 255, says = true), "red", "channels")) // It needs the value itself
        assertTrue(ShownAs.fits(way(0, 200, says = true), "attack", "envelope"))
        assertFalse(ShownAs.fits(way(0, 200, says = true), "attack", "envelope", version = 12)) // An older one had no words for it
        assertFalse(ShownAs.fits(way(0, 1), "nothing", "envelope"))
    }
}
