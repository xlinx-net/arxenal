package net.arxenal

import androidx.compose.ui.geometry.Size as Area
import androidx.compose.ui.graphics.Canvas
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.drawscope.CanvasDrawScope
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import net.arxenal.math.Mode
import net.arxenal.math.Quantity
import java.io.File
import kotlin.math.ceil
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

/** The decisions 28 to 39, where the cases of the catalogue don't say enough: words, and what is typed and pasted. */
@RunWith(RobolectricTestRunner::class)
class ThirdRoundTest {
    private val stage = Stage()

    private fun <O : Any, S : ComponentState<O>> put(state: S, options: O, values: Values = Values.Said): S {
        state.stage = stage
        state.take(options, values)
        stage.add(state)
        return state
    }

    // --- 37: words

    @Test
    fun d37_wordsAreFilledInAsTheCatalogueSays() {
        val file = Catalogue.read("cases/words.json")
        assertEquals(file.records("words").map { it.text("id") }, Word.entries.map { it.id })
        for (one in file.records("filled_in")) {
            val word = Word.entries.first { it.id == one.text("id") }
            val with = one.getValue("with").jsonObject
            assertEquals(one.text("gives"), word.inEnglish(word.values.map { with.text(it) }))
        }
        assertEquals(listOf(0, 1, 254, 1_967_294, 100), listOf("0", "1", "254", "4294967294", "2^64").map(::quantityOf))
    }

    // Writes down what is drawn
    private class Written(size: Float, private val all: MutableList<String>) : Face(size * 0.7f) {
        private val size = size

        override fun width(text: String): Float = text.length * size * 0.1f // So that nothing is cut

        override fun DrawScope.write(text: String, left: Float, baseline: Float, color: Color, alpha: Float) {
            all += text
        }
    }

    private fun texts(of: JsonElement): List<String> = when (of) {
        is JsonObject -> of.values.flatMap(::texts)
        is JsonArray -> of.flatMap(::texts)
        is JsonPrimitive -> listOf(of.content)
    }

    // All that a component says, on the screen and to others, in every state that the dial gives it
    private fun saidBy(stage: Stage, one: Component, drawn: List<String>): List<String> {
        val all = mutableListOf<String>()
        fun look() {
            all += stage.registry.list().flatMap { listOf(it.label, it.unit, it.now) + it.items.map(Item::label) }
            for (part in stage.inOrder(true)) {
                all += (listOfNotNull(part.voice()) + part.voices()).flatMap { voice -> listOf(voice.label, voice.state.orEmpty()) + voice.actions.map { it.first } }
                val size = part.measure(null)
                part.wide = size.w
                part.tall = size.h
                val picture = ImageBitmap(ceil(size.w).toInt().coerceAtLeast(1), ceil(size.h).toInt().coerceAtLeast(1))
                CanvasDrawScope().draw(Density(1f), LayoutDirection.Ltr, Canvas(picture), Area(size.w, size.h)) {
                    val pen = Pen(this, stage.theme)
                    part.paint(pen)
                    part.paintAfter(pen)
                }
            }
        }
        look()
        for (stop in 0 until one.stops.coerceAtMost(9)) {
            stage.turnTo(one, stop)
            look()
            stage.focus(one, stop, true)
            look()
            if (one is ArxColorPickerState || one is ArxTimePickerState) repeat(3) {
                stage.press()
                look()
            }
        }
        return all + drawn
    }

    // With and without a name, with each switch the other way, and with each word that it can be told
    private fun variants(one: JsonObject): List<JsonObject> {
        val most = Catalogue.most(one)
        val others = one.records("options").flatMap { option ->
            val values = when (option.text("type")) {
                "bool" -> listOf(JsonPrimitive(true), JsonPrimitive(false))
                "enum" -> option.getValue("values").jsonArray
                "int" -> if (option.text("name") in setOf("saturation", "alpha")) listOf(JsonPrimitive(50)) else emptyList()
                else -> emptyList()
            }
            values.map { JsonObject(most - "id" + (option.text("name") to it)) }
        }
        return (listOf(most, Catalogue.least(one), JsonObject(most - "id")) + others).distinct()
    }

    @Test
    fun d37_nothingIsSaidThatCantBeTranslated() {
        val wrong = mutableListOf<String>()
        for (one in Catalogue.built) {
            for (data in variants(one)) {
                for (metrics in listOf(Metrics(466.dp, 466.dp, true), Metrics(128.dp, 64.dp))) {
                    val drawn = mutableListOf<String>()
                    val ids = listOf(false, true).map { translated ->
                        val stage = Stage(metrics = metrics)
                        fun face(size: Float) = Written(size, if (translated) drawn else mutableListOf())
                        stage.letters = Letters(face(20f), face(26f), face(34f), face(64f))
                        if (translated) {
                            stage.words = { _, with -> "\u00AB${with.joinToString("\u00B7")}\u00BB" }
                            stage.reasonWords = { id -> if (id == "changed_elsewhere") "\u00AB{now}\u00BB" else "\u00AB\u00BB" }
                        }
                        val made = Blueprint.of(data).on(stage, null) {}
                        val known = texts(data).flatMap { it.split(Regex("[^A-Za-z]+")) }.map(String::lowercase).toSet()
                        if (translated) {
                            for (text in saidBy(stage, made, drawn).distinct()) {
                                // Not what the app gave, nor numbers, colours and single letters
                                val words = Regex("[A-Za-z]{2,}").findAll(text.replace(Regex("#[0-9a-f]{6,8}\\b|#?\\b(?=[0-9a-f]*\\d)[0-9a-f]+\\b"), "")).map { it.value }
                                val own = words.filter { it.lowercase() !in known && it !in NUMBERS }.toList()
                                if (own.isNotEmpty()) wrong += "${one.text("name")}: \"$text\""
                            }
                        }
                        stage.inOrder(true).map { it.id } to stage.registry.list().map { it.id }
                    }
                    if (ids[0] != ids[1]) wrong += "${one.text("name")}: ids ${ids[0]} and ${ids[1]}"
                }
            }
        }
        assertEquals("", wrong.distinct().joinToString("\n"))
    }

    // What looks like words between quotes, but for what is said to whoever writes an app
    @Test
    fun d37_noWordsAreInTheSource() {
        val main = File("src/main/kotlin/net/arxenal")
        assertTrue("$main", main.isDirectory)
        val found = main.listFiles().orEmpty().flatMap { file ->
            val text = file.readText().replace(Regex("/\\*.*?\\*/", RegexOption.DOT_MATCHES_ALL), "")
            // What is put into a text may have quotes in it
            val put = Regex("\\$\\{(?:[^{}\"]|\"[^\"]*\"|\\{[^{}]*\\})*\\}")
            text.lines().map { it.replace(Regex("(^|\\s)//.*"), "").replace(put, "") }.filterNot { line -> FOR_DEVELOPERS.any { it in line } }.flatMap { line ->
                Regex("\"((?:[^\"\\\\]|\\\\.)*)\"").findAll(line).map { it.groupValues[1] }
                    .map { it.replace(Regex("\\$\\w+|\\\\u[0-9A-Fa-f]{4}|\\\\."), "") }
                    .filter { Regex("[A-Z][A-Za-z]|[a-z] [a-z]").containsMatchIn(it) }
                    .map { "${file.name}: $it" }
            }
        }
        assertEquals(emptyList<String>(), found - KNOWN)
        // Nor what stands between two parts that are read out
        val between = main.listFiles().orEmpty().flatMap { file ->
            file.readLines().filterNot { line -> FOR_DEVELOPERS.any { it in line } }.filter { line ->
                Regex("\"((?:[^\"\\\\]|\\\\.)*)\"").findAll(line).any { Regex("^[,.] $|(\\}|\\$\\w+)[,.] \\$").containsMatchIn(it.groupValues[1]) }
            }.map { "${file.name}: $it" }
        }
        assertEquals(emptyList<String>(), between)
        // One word in small letters looks like data. None that the kit has is used as one, where it isn't an id too
        val sources = main.listFiles().orEmpty().joinToString("\n") { it.readText() }
        for (word in listOf("not set", "in use", "secured", "hours", "minutes", "first digit", "found", "hosts", "addresses", "ok")) {
            assertFalse(word, "\"$word\"" in sources)
        }
    }

    // --- 28: choices

    @Test
    fun d28_whatWasMeantForAKeyThatIsGoneIsRefused() {
        fun three(vararg names: String) = ArxSegmentedOptions("Size", choices = names.map { Choice(it) })
        val size = put(ArxSegmentedState(1), three("S", "M", "L"), Values.Own)
        put(ArxButtonState(), ArxButtonOptions("Next"))
        stage.turnTo(size, 2)
        val key = stage.registry.key
        size.take(three("L", "S", "M"), Values.Own)
        assertEquals(0 to 2, stage.focusedStop to size.chosen)
        assertEquals(key, stage.registry.key)
        size.take(three("S", "M"), Values.Own)
        assertEquals(0, stage.focusedStop) // At the number
        assertEquals(Outcome.Stale, stage.registry.operate("size", Operation.Select(), key))
    }

    @Test
    fun d28_aWheelThatIsHeldSaysThatSomethingElseIsThere() {
        val brew = put(ArxWheelState(2), ArxWheelOptions("Brew", items = listOf("Filter", "Espresso", "Lungo")), Values.Own)
        val key = stage.registry.key
        brew.take(ArxWheelOptions("Brew", items = listOf("Lungo", "Filter")), Values.Own)
        assertEquals(0 to key, brew.chosen to stage.registry.key)
        brew.take(ArxWheelOptions("Brew", items = listOf("Filter", "Espresso")), Values.Own)
        assertEquals(0, brew.chosen)
        assertTrue(key != stage.registry.key)
    }

    @Test
    fun d28_choicesThatComeLaterAlsoAfterTheActivityWasMadeAgain() {
        val before = ArxSelectState(1).apply { take(ArxSelectOptions(choices = listOf(Choice("A"), Choice("B"))), Values.Own) }
        val theme = ArxSelectState().apply {
            restore(before.save()!!)
            restored = true
        }
        put(theme, ArxSelectOptions("Theme"), Values.Own)
        assertEquals(-1, theme.chosen)
        theme.take(ArxSelectOptions("Theme", choices = listOf(Choice("A"), Choice("B"))), Values.Own)
        assertEquals(1, theme.chosen)
        // But not one that was there and is gone
        theme.take(ArxSelectOptions("Theme"), Values.Own)
        theme.take(ArxSelectOptions("Theme", choices = listOf(Choice("A"), Choice("B"))), Values.Own)
        assertEquals(-1, theme.chosen)
    }

    // --- 30: half a code

    @Test
    fun d30_anAppHasACodeLikeAnyOtherValue() {
        var code = ""
        val told = mutableListOf<String>()
        fun options() = ArxCodeFieldOptions(
            "Code",
            value = code,
            digits = 3,
            onChange = { text, valid ->
                code = text
                told += "$text $valid"
            },
            onDone = { told += "done $it" },
        )
        val field = put(ArxCodeFieldState(), options())
        stage.focus(field, 0, true)
        for (letter in listOf("4", "0", "7")) {
            stage.type(letter)
            field.take(options())
        }
        assertEquals(listOf("4 false", "40 false", "407 true", "done 407"), told)
        // The app says the same again, and it stays wrong
        field.wrong("No such code")
        code = ""
        repeat(2) { field.take(options()) }
        assertEquals("No such code" to "", field.whyNot()?.words to field.entered)
        code = "1-3"
        field.take(options())
        assertEquals(Triple("1-3", "", "incomplete"), Triple(field.entered, field.value, field.whyNot()?.id))
    }

    // --- 31: a form

    @Test
    fun d31_whatAFormSaysIsHeardAndNotKeptFromAnybodyButASecret() {
        val pump = put(ArxToggleState(), ArxToggleOptions("Pump", now = "off", changed = true))
        val one = stage.registry.list().single()
        assertEquals(true to "off", one.changed to one.now)
        assertEquals("Changed, Is off now", with(pump) { voice()!!.withNow().state })
        pump.now = ""
        pump.changed = false
        assertEquals(null, with(pump) { voice()!!.withNow().state })
        // The options are the same as before, so nobody says it again
        pump.take(ArxToggleOptions("Pump", now = "off", changed = true))
        assertEquals("", pump.now)
        put(ArxSecretFieldState("a"), ArxSecretFieldOptions("Password", now = "hunter2"))
        assertTrue(stage.registry.list().none { it.now.isNotEmpty() })
    }

    // --- 39: what is pasted

    @Test
    fun d39_aRefusalGoesAwayWithWhateverHappensNext() {
        val told = mutableListOf<FieldNumber>()
        val port = put(ArxPortFieldState(80), ArxPortFieldOptions("Port", onChange = { told += it }), Values.Own)
        val next = put(ArxButtonState(), ArxButtonOptions("Next"))
        fun refused(): Boolean {
            stage.focus(port, 0, true)
            assertFalse(stage.paste("70000"))
            return port.refused == Reason("not_a_port", "Not a port") && port.across == "Not a port" && port.isValid && port.whyNot() == null
        }
        assertTrue(refused() && told.isEmpty() && port.value == FieldNumber(80))
        stage.paste(" \n") // Nothing was pasted
        assertTrue(port.refused != null)
        for (what in listOf<() -> Any>({ stage.type("9") }, { stage.erase() }, { stage.turn(1) }, { stage.press() }, { stage.turnTo(next) }, { port.setValue(22) })) {
            assertTrue(refused())
            what().let { assertEquals(null, port.refused) }
        }
        assertTrue(refused() && stage.paste("443") && port.refused == null && told.last() == FieldNumber(443))
        port.enabled = false
        assertFalse(stage.paste("70000"))
        assertEquals(null, port.refused)
    }

    @Test
    fun d39_aFieldForTextTakesAllOfItOrNothing() {
        val told = mutableListOf<String>()
        val name = put(ArxTextFieldState("ab"), ArxTextFieldOptions("Name", maxLength = 4, onChange = { told += it }), Values.Own)
        stage.turnTo(name, 1)
        assertFalse(stage.paste("xyz"))
        assertEquals("too_long", name.refused?.id)
        assertTrue(stage.paste(" xy\n"))
        assertEquals(listOf("axyb") to 3, told to stage.focusedStop)
        // What the app wants of a text is for when it is done
        name.take(ArxTextFieldOptions("Name", validate = { Verdict("@" in it) }), Values.Own)
        assertTrue(stage.paste("z"))
        assertEquals("axyzb" to "not_valid", name.value to name.whyNot()?.id)
    }

    // --- What a real keyboard does elsewhere

    @Test
    fun digitsAreForAKeypadThatHasTheDial() {
        val done = mutableListOf<String>()
        val pin = put(ArxKeypadState(), ArxKeypadOptions("Pin", digits = 3, onDone = { done += it }))
        assertFalse(stage.type("1")) // The dial isn't there yet
        stage.turnTo(pin)
        assertTrue(stage.type("1") && stage.type("2") && stage.erase() && stage.type("3") && stage.type("4"))
        assertFalse(stage.type("x"))
        assertEquals(listOf("134"), done)
    }

    private companion object {
        // Names of numbers, which are the same everywhere
        val NUMBERS = setOf("HTTP", "HTTPS", "dBm", "dB", "ms", "Hz", "kHz") + Mode.entries.flatMap { it.id.split('_') } + Quantity.entries.flatMap { it.units }.flatMap { it.label.split('/', ' ') } + AirKind.entries.map { it.unit } + LightKind.entries.map { it.unit }

        val FOR_DEVELOPERS = listOf("require", "error(", "IllegalArgumentException", "requireNotNull", "hard(c.", "The grounds of")

        // Names in data, and what is only seen while an app is made
        val KNOWN = setOf("Choose.kt: carousel page", "Keyboard.kt: typed line", "Icon.kt: Icon()", "ReadSkin.kt: #[0-9A-Fa-f]{6}", "Addresses.kt:  dBm", "Cards.kt: HandCard(id=, card=)", "Cards.kt: AS")
    }
}
