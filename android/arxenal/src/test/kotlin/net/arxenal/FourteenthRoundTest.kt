package net.arxenal

import androidx.compose.ui.unit.dp
import kotlin.math.floor
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import net.arxenal.math.WordsFor
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** The decisions 231 to 259 where the cases of the catalogue say nothing. */
class FourteenthRoundTest {
    private val stage = Stage()

    private fun <O : Any, S : ComponentState<O>> put(state: S, options: O, values: Values = Values.Own): S {
        state.stage = stage
        state.take(options, values)
        stage.add(state)
        val size = state.measure(null)
        state.wide = size.w
        state.tall = size.h
        return state
    }

    private fun one(id: String) = stage.registry.list().first { it.id == id }

    // --- 242, 259: a tempo and a level

    @Test
    fun aTempoIsOneAtLeastAndHasTheUnitOfTheApp() {
        val player = put(ArxTransportState(tempo = 0f), ArxTransportOptions(slowest = 0f, onTempo = {}, tempoUnit = "BPM"))
        assertEquals(1f, player.tempo)
        assertEquals(1f to "BPM", one("player-tempo").run { min to unit })
        assertEquals("1 BPM", player.reads)
        player.tempoSays = WordsFor(0f to "half")
        player.setTempo(0f)
        assertEquals(0f to "", one("player-tempo").run { value to unit })
        assertEquals("half", player.reads)
        player.tempoSays = null // By the state as well as by the options
        assertEquals(1f, player.tempo)
        assertEquals("1 BPM", player.reads)
        player.take(player.options.copy(tempoUnit = ""), Values.Own)
        assertEquals("1", player.reads)
        player.take(player.options.copy(tempoUnit = null), Values.Own)
        assertEquals("1 bpm", player.reads)
    }

    @Test
    fun aPlaceHasNoUnitWhateverWasGiven() {
        val strip = put(ArxMixerStripState(-6f), ArxMixerStripOptions("Drums", levelUnit = "dBFS"))
        assertEquals("Drums: -6 dBFS", strip.reads)
        assertEquals("dBFS" to 0f, one("drums-level").run { unit to default })
        strip.take(strip.options.copy(levelUnit = ""), Values.Own)
        assertEquals("Drums: -6", strip.reads)
        strip.take(strip.options.copy(levelUnit = "dBFS", min = 0f, max = 1f, levelSteps = 100), Values.Own)
        assertEquals("", one("drums-level").unit)
    }

    // --- 248: whole sizes

    @Test
    fun eachSizeIsWholeBeforeAnythingIsWorkedOutFromIt() {
        assertEquals(354.dp, Metrics(390.dp, 844.dp).column)
        for (wide in 130..900 step 7) {
            val now = Metrics(wide.dp, 844.dp)
            for (size in listOf(now.gap, now.pad, now.thumb, now.column.value, now.px(1), now.px(3)) + Size.entries.flatMap { listOf(now.control(it), now.icon(it)) }) {
                assertTrue("$wide: $size", size >= 1 && size == floor(size))
            }
        }
        assertEquals(0f, Metrics(390.dp, 844.dp).px(0), 0f)
    }

    // --- 255: what an app reads from the kit

    @Test
    fun theRoundAndTheLengthsOfListsAreThoseOfTheCatalogue() {
        val file = Catalogue.read("shown_as.json")
        assertEquals(file.getValue("v").jsonPrimitive.int, ArxCatalogue.VERSION)
        val most = file.getValue("components").jsonObject.mapNotNull { (name, one) -> one.jsonObject["most"]?.let { name to it.jsonPrimitive.int } }.toMap()
        assertEquals(most, ArxCatalogue.most)
        assertEquals(most["card_hand"], ArxCatalogue.CARD_HAND_MOST)
        val ring = put(ArxRadialState(), ArxRadialOptions("Tools", items = List(20) { ArxListItem("$it") }))
        assertEquals(ArxCatalogue.RADIAL_MOST, ring.stops)
        assertEquals(JsonPrimitive(ShownAs.version), file["v"])
    }

    // --- 256: a mark that somebody else gives

    @Test
    fun aMarkIsOnlyAMark() {
        var heard = 0
        stage.registry.onChange { heard++ }
        val head = put(ArxPadState(), ArxPadOptions("Head", disabledParts = listOf(DisabledPart("x")), markedPart = "x", markedPartHeld = true))
        assertEquals("x" to true, head.markedPart to head.markedPartHeld) // One that is dim can have it, too
        assertTrue(head.givenMark != null)
        heard = 0
        val seq = stage.registry.seq
        head.setMarkedPart("y")
        assertEquals("y" to false, head.markedPart to head.markedPartHeld)
        head.setMarkedPart("depth", held = true)
        assertNull(head.givenMark)
        head.setMarkedPart("", held = true)
        assertEquals("" to false, head.markedPart to head.markedPartHeld)
        assertEquals(0 to seq, heard to stage.registry.seq)
        assertNull(stage.focused)
        // What the options say is so until they say something else
        head.setMarkedPart("y")
        head.take(head.options.copy(unit = "cm"), Values.Own)
        assertEquals("y", head.markedPart)
        head.take(head.options.copy(markedPart = "y"), Values.Own)
        head.take(head.options.copy(markedPart = ""), Values.Own)
        assertEquals("", head.markedPart)
    }

    // By the names of the table, and by what else has a name of its own. Nothing else
    @Test
    fun everyPartOfTheTableCanBeMarked() {
        val table = ShownAs.table.getValue("together").jsonObject
        assertEquals(10, table.size)
        val more = mapOf(
            "mixer_strip" to ""","on_pan":true,"on_mute":true,"on_solo":true,"on_arm":true""",
            "transport" to ""","tempo":100,"on_tempo":true,"on_previous":true,"on_next":true,"on_stop":true,"on_record":true,"on_loop":true,"on_metronome":true""",
            "color_picker" to ""","saturation":50,"alpha":50""",
            "channels" to ""","alpha":true""",
            "time_picker" to ""","second":0""",
            "envelope" to ""","stages":[{"id":"attack","time":1},{"id":"hold","time":1},{"id":"decay","time":1},{"id":"sustain","level":1},{"id":"release","time":1}]""",
        )
        for ((name, one) in table) {
            val on = Stage()
            Blueprint.of(kotlinx.serialization.json.Json.parseToJsonElement("""{"component":"$name"${more[name].orEmpty()}}""").jsonObject).on(on, null) {}
            val component = on.inOrder(false).first { it is ArxPartsState }
            for (part in one.jsonObject.getValue("parts").jsonObject.keys) assertTrue("$name.$part", component.partMark(part) != null)
            for (part in listOf("", "nothing", "loop_from", "meter", "-play")) assertNull("$name.$part", component.partMark(part))
        }
    }
}
