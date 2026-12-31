package net.arxenal

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject
import net.arxenal.math.EnvelopeStage
import net.arxenal.math.Ipv4Kind
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** The decisions 260 to 278 where the cases of the catalogue say nothing. */
class FifteenthRoundTest {
    private val stage = Stage()

    private fun <O : Any, S : ComponentState<O>> put(state: S, options: O, values: Values = Values.Own, on: Stage = stage): S {
        state.stage = on
        state.take(options, values)
        on.add(state)
        val size = state.measure(null)
        state.wide = size.w
        state.tall = size.h
        return state
    }

    private fun next() = put(ArxButtonState(), ArxButtonOptions("Next"))

    private fun type(text: String) = text.forEach { assertTrue(stage.type("$it")) }

    // --- 262: what is set is what would be made

    // Everything of one that somebody could notice, without a screen
    private fun seen(stage: Stage, one: Component): List<Any?> {
        // Numbers of what nobody gave an id are never given again. Only in which order they are is the same
        val numbers = HashMap<String, String>()
        // One keeps the id that was made of its first words, so that is another one than in one that is made with others
        fun plain(text: String?) = text?.replace(Regex("(Affordance\\(id|together|chooseFrom)=${one.id}\\b"), "$1=its")?.let { GIVEN.replace(it) { found -> numbers.getOrPut(found.value) { "${found.groupValues[1]}-n${numbers.size}" } } }
        val all = stage.inOrder(true).filter { inside -> generateSequence(inside) { it.parent }.any { it === one } }
        return all.flatMap { part ->
            listOf(part.name, part.stops, part.label, part.enabled, part.away, part.width, part.measure(354f), plain((part as? ArxReads)?.reads)) +
                // But for where the dial and the lists are
                part.describe().map { plain("${it.copy(focused = -1)}") } + (listOfNotNull(part.voice()) + part.voices()).map { listOf(it.label, it.part, it.on, it.selected, plain(it.state), it.enabled, it.why) }
        }
    }

    private fun entries(): Set<JsonObject> {
        val all = LinkedHashSet<JsonObject>()
        fun find(some: List<JsonElement>): Unit = some.map { it.jsonObject }.forEach { one ->
            find(one.some("children"))
            one.some("pages").forEach { find(it.some("children")) }
            all += JsonObject(one - "children" - "pages")
        }
        Catalogue.pages.forEach { find(it.records("options")) }
        return all
    }

    private fun <O : Any> Maker<O>.make(on: Stage, data: JsonObject): Component = on(on, null) { who -> Reader(data, on, who, {}, { null }, { _, _ -> Verdict() }) }

    @Suppress("UNCHECKED_CAST")
    private fun <O : Any> Maker<O>.set(one: Component, data: JsonObject, before: JsonObject) {
        if ("value" !in data && beginsWith(data) != beginsWith(before)) (one as ComponentState<O>).unsay()
        val from = Reader(data, one.stage, { one.id }, {}, { null }, { _, _ -> Verdict() })
        val reach = reach(from)
        (one as ComponentState<O>).take(options(from))
        one.whyDisabled = reach.whyDisabled
        one.enabled = reach.enabled
        one.hidden = reach.hidden
        one.learning = reach.learning
        one.call(reach.called)
        // Which of its parts are there is for a composition to say
        val on = one.stage!!
        if (one is ArxSheetState) one.opening()
        val parts = one.parts
        on.inOrder(true).filter { it.parent === one && it !in parts }.forEach(on::remove)
        parts.filter { it !in on.inOrder(true) }.forEach { on.add(it, one) }
        on.arrange(parts)
    }

    // The same as what an agent says is in :arxenal-a2ui, with what others do to it. Here is also what is read out, how large it is and where the dial stops
    @Test
    fun whatIsSetIsWhatWouldBeMade() {
        val tally = Tally("set as it would be made")
        val names = mutableSetOf<String>()
        for (entry in entries()) {
            val name = entry.text("component")
            names += name
            val maker = makers.getValue(name)
            val ways = (entry.keys - "component" - "id").flatMap { key ->
                listOf("without $key" to JsonObject(entry - key)) + if ((entry.getValue(key) as? JsonArray).isNullOrEmpty()) emptyList() else listOf("with an empty $key" to JsonObject(entry + (key to JsonArray(emptyList()))))
            }
            for ((what, other) in ways) {
                val required = runCatching { Blueprint.of(other) }.isFailure
                if (required) continue
                val on = Stage()
                val one = maker.make(on, entry)
                val wrong = mutableListOf<String>()
                var before = entry
                for ((when_, data) in listOf("" to other, " and then with it" to entry, " and then so again" to other)) {
                    maker.set(one, data, before)
                    before = data
                    val new = Stage()
                    val (is0, wanted) = seen(on, one) to seen(new, maker.make(new, data))
                    if (is0 != wanted) wrong += "$what$when_:\n        it is   ${is0.filterIndexed { i, each -> each != wanted.getOrNull(i) }.take(3)}\n        made it ${wanted.filterIndexed { i, each -> each != is0.getOrNull(i) }.take(3)}"
                }
                tally.check(name, wrong)
            }
        }
        assertEquals(Blueprint.names, names)
        tally.done()
    }

    @Test
    fun aValueThatCantBeShownStaysAndNoneIsWhatItBeginsWith() {
        val key = put(ArxHexFieldState(), ArxHexFieldOptions("Key", value = "00c0ffee", bytes = 4), Values.Said)
        key.take(key.options.copy(value = "nonsense"))
        assertEquals("00c0ffee", key.value) // As before
        key.take(key.options.copy(value = ""))
        assertEquals("00c0ffee", key.value) // An app that says an empty one has said nothing that it can show
        key.unsay() // As data does that says none any more
        key.take(key.options.copy(value = ""))
        assertEquals("00000000", key.value)
        val prefix = put(ArxPrefixFieldState(), ArxPrefixFieldOptions("Prefix", value = FieldNumber(30)), Values.Said)
        prefix.take(prefix.options.copy(value = FieldNumber(-1)))
        assertEquals(24, prefix.value.number) // And this is what -1 stands for
        // With one of its own nobody says any, and that isn't none
        val own = put(ArxHexFieldState("00c0ffee"), ArxHexFieldOptions("Other", bytes = 4))
        own.take(own.options.copy(label = "Another"), Values.Own)
        assertEquals("00c0ffee", own.value)
    }

    // --- 274 to 277: when a person is done

    @Test
    fun whoIsToldOfThatMayDoAnything() {
        for (how in 0..3) {
            val done = mutableListOf<String>()
            lateinit var field: ArxIpv4FieldState
            val other = next()
            field = put(ArxIpv4FieldState("10.0.0.1"), ArxIpv4FieldOptions("Gateway", onDone = {
                done += it
                when (how) {
                    0 -> stage.remove(field)
                    1 -> stage.focus(field, 0, true)
                    2 -> field.enabled = false
                    else -> field.setValue("10.0.0.9")
                }
            }))
            stage.focus(field, 3, true)
            type("7")
            assertEquals(how != 1, stage.focus(other))
            assertEquals("$how", listOf("10.0.0.7"), done)
            if (how != 1) stage.focus(other) // There it is held once more
            stage.turn(1)
            assertEquals("$how", 1, done.size)
            listOf(field, other).forEach(stage::remove)
        }
    }

    @Test
    fun enterIsAPressWhereNobodyCanBeDone() {
        assertFalse(stage.enter())
        val done = mutableListOf<String>()
        val sky = put(ArxGradientFieldState(), ArxGradientFieldOptions("Sky")) // It says nothing of being done with
        val secret = put(ArxSecretFieldState(), ArxSecretFieldOptions("Password", onDone = { done += it }))
        val port = put(ArxPortFieldState(80), ArxPortFieldOptions("Port", onDone = { done += "$it" }))
        stage.focus(sky, 0, true)
        assertFalse(stage.enter())
        assertTrue(stage.held)
        stage.focus(port, 0) // Nothing is held there
        assertFalse(stage.enter())
        stage.turnTo(secret, 0)
        type("a")
        stage.turnTo(port, 0)
        assertEquals(emptyList<String>(), done) // Who only goes elsewhere has signed nobody in
        stage.turnTo(secret, 1)
        assertTrue(stage.enter())
        assertEquals(listOf("a"), done)
        stage.turnTo(secret, secret.stops - 1) // The eye
        assertFalse(stage.enter())
        // The key itself is a press then
        stage.turnTo(port, 0)
        stage.enterDown()
        assertTrue(stage.held)
        stage.enterDown()
        assertFalse(stage.held)
        assertEquals(listOf("a", "80"), done)
    }

    @Test
    fun elsewhereIsAlsoBeyondTheLastOne() {
        val done = mutableListOf<String>()
        val field = put(ArxDateFieldState("2026-12-28"), ArxDateFieldOptions("Day", onDone = { done += it }))
        assertTrue(stage.tab(1))
        type("30") // And on to the month
        repeat(2) { stage.tab(1) }
        assertNull(stage.focused)
        assertEquals(listOf(field.value), done)
        assertEquals("2026-12-30", field.value)
    }

    @Test
    fun whatWontDoOrIsTakenAwayIsntDoneWith() {
        val done = mutableListOf<String>()
        val other = next()
        val field = put(ArxIpv4FieldState("192.168.1.5"), ArxIpv4FieldOptions("Gateway", kind = Ipv4Kind.Private, onDone = { done += it }))
        stage.focus(field, 0, true)
        type("8")
        assertFalse(field.isValid)
        assertTrue(stage.enter()) // It says why, and somebody goes on with it
        assertTrue(stage.held)
        stage.focus(other)
        assertEquals(emptyList<String>(), done)
        field.setValue("192.168.1.5")
        for (gone in listOf<() -> Unit>({ field.enabled = false }, { field.hidden = true }, { stage.show(ArxDialogState(ArxDialogOptions("Really?"))) })) {
            stage.focus(field, 3, true)
            stage.turn(1)
            gone()
            stage.focus(other)
            assertEquals(emptyList<String>(), done)
            stage.closeTop()
            field.enabled = true
            field.hidden = false
            stage.focus(other)
            field.setValue("192.168.1.5")
            stage.focus(field, 0)
            stage.focus(other)
            assertEquals(emptyList<String>(), done)
        }
    }

    @Test
    fun aWellThatIsTakenAwayWhileItsPickerIsOpenIsntDoneWith() {
        val told = mutableListOf<String>()
        val lamp = put(ArxColorWellState("#ff0000"), ArxColorWellOptions("Lamp", onChange = { text, _ -> told += text }, onDone = { text, rgba -> told += "done $text ${rgba.toString(16)}" }))
        lamp.open()
        stage.turn(30)
        lamp.enabled = false
        assertEquals(1, told.size)
        assertEquals(1, stage.registry.contexts.size)
        lamp.enabled = true
        told.clear()
        lamp.open()
        assertTrue(stage.registry.operate("lamp-picker-hue", Operation.Set(240f)) == Outcome.Done)
        assertTrue(stage.closeTop())
        assertEquals(listOf("#0000ff", "done #0000ff ffff"), told)
        lamp.open()
        stage.closeTop()
        assertEquals(2, told.size)
    }

    // --- 278: a time with seconds

    @Test
    fun theWheelForTheSecondsComesAndGoes() {
        val told = mutableListOf<String>()
        val wake = put(ArxTimePickerState(7, 59, 59), ArxTimePickerOptions("Wake", onChange = { hour, minute -> told += "$hour:$minute" }, onTime = { hour, minute, second -> told += "$hour:$minute:$second" }))
        val wide = wake.measure(null).w
        assertEquals(59, wake.second)
        stage.focus(wake, 0, true)
        repeat(2) { stage.press() }
        stage.turn(1)
        assertEquals(listOf("7:59:0"), told)
        assertTrue(stage.held)
        wake.setSecond(null) // The one that is held goes away
        assertFalse(stage.held)
        assertNull(wake.second)
        assertNull(wake.partMark("second"))
        assertTrue(wake.measure(null).w < wide)
        assertEquals(Outcome.Unknown, stage.registry.operate("wake-second", Operation.Set(5f)))
        stage.press()
        stage.turn(1)
        assertEquals(listOf("7:59:0", "8:59"), told)
        // Kept with and without
        for (second in listOf(null, 12)) {
            wake.setSecond(second)
            val again = ArxTimePickerState().apply { restore(wake.save()!!) }
            assertEquals(Triple(8, 59, second), Triple(again.hour, again.minute, again.second))
        }
        val old = ArxTimePickerState().apply { restore(arrayListOf(6, 45)) }
        assertEquals(Triple(6, 45, null), Triple(old.hour, old.minute, old.second))
        // What the app has is so
        wake.take(wake.options.copy(hour = 6, minute = 45, second = 30))
        assertEquals(Triple(6, 45, 30), Triple(wake.hour, wake.minute, wake.second))
        wake.take(wake.options.copy(second = null))
        assertNull(wake.second)
    }

    // Also on the smallest screens there is room for each
    @Test
    fun threeWheelsAreWholeOnEveryScreen() {
        for ((width, height, round) in listOf(Triple(466, 466, true), Triple(240, 240, true), Triple(240, 135, false), Triple(172, 320, false), Triple(128, 64, false), Triple(72, 40, false), Triple(64, 32, false))) {
            for (twelve in listOf(false, true)) {
                if (twelve && width < 100) continue // Two have no room there either, beside AM and PM
                val on = Stage(metrics = Metrics(androidx.compose.ui.unit.Dp(width.toFloat()), androidx.compose.ui.unit.Dp(height.toFloat()), round))
                if (width < 200) PlainFace(9f).let { on.letters = Letters(it, it, it, it) } else if (width < 400) on.letters = Letters(PlainFace(10f), PlainFace(13f), PlainFace(18f), PlainFace(33f))
                val one = put(ArxTimePickerState(22, 48, 58), ArxTimePickerOptions(twelve = twelve), on = on)
                assertTrue("$width: ${one.wide}", one.wide <= width)
                var right = 0f
                for (part in listOf("hour", "minute", "second")) {
                    val box = one.partMark(part)!!.box
                    assertTrue("$width $part: $box", box.x >= right && box.w > 0 && box.right <= one.wide + 0.01f)
                    right = box.right
                }
            }
        }
    }

    // --- 271, 272: what the app calls the parts

    // Every part of the table, by the same words. One that is left out is heard by the kit's word, and ids stay
    @Test
    fun everyPartOfTheTableHasTheNameOfTheApp() {
        val more = mapOf(
            "mixer_strip" to ""","on_pan":true,"on_mute":true,"on_solo":true,"on_arm":true""",
            "transport" to ""","tempo":100,"on_tempo":true,"on_previous":true,"on_next":true,"on_stop":true,"on_record":true,"on_loop":true,"on_metronome":true""",
            "color_picker" to ""","saturation":50,"alpha":50""",
            "channels" to ""","alpha":true""",
            "time_picker" to ""","second":0""",
            "envelope" to ""","stages":[{"id":"attack","time":1},{"id":"hold","time":1},{"id":"decay","time":1},{"id":"sustain","level":1},{"id":"release","time":1}]""",
        )
        val table = ShownAs.table.getValue("together").jsonObject
        assertEquals(10, table.size)
        for ((name, one) in table) for (part in one.jsonObject.getValue("parts").jsonObject.keys) {
            val on = Stage()
            Blueprint.of(kotlinx.serialization.json.Json.parseToJsonElement("""{"component":"$name"${more[name].orEmpty()}}""").jsonObject).on(on, null) {}
            val component = on.inOrder(false).first { it is ArxPartsState } as ArxPartsState
            fun labels() = on.registry.list().associate { it.id to it.label }
            val kits = labels()
            component.partNames = listOf(PartName(part, "Anna"), PartName(part, "Otto"))
            assertEquals("$name.$part", kits.keys, labels().keys)
            assertEquals("$name.$part", 1, labels().values.count { "Anna" in it }) // The first counts
            // Of a cell a screen reader has one thing, whose amount has no word there
            if (part != "amount") assertTrue("$name.$part", (component as Component).run { listOfNotNull(voice()) + voices() + parts.flatMap { listOfNotNull(it.voice()) + it.voices() } }.any { "Anna" in it.label })
            for (names in listOf(listOf(PartName(part)), listOf(PartName("nothing", "Anna")), emptyList())) {
                component.partNames = names
                assertEquals("$name.$part $names", kits, labels())
            }
        }
    }

    @Test
    fun aLetterIsTheFirstOfTheNameOrTheOneThatTheAppSays() {
        val pad = put(ArxPadState(), ArxPadOptions("Head", partNames = listOf(PartName("x", "\uD83C\uDFB9 Tasten"), PartName("y", letter = "Z"), PartName("z"))))
        assertEquals(listOf("\uD83C\uDFB9", "Z", "K", "K"), listOf("x", "y", "z", "none").map { pad.letterFor(it, "K") })
        assertEquals(listOf("\uD83C\uDFB9 Tasten", "", "", "kit"), listOf("x", "y", "z", "none").map { pad.writtenName(it, "kit") })
        assertEquals(listOf("\uD83C\uDFB9 Tasten", "kit", "kit", "kit"), listOf("x", "y", "z", "none").map { pad.heardName(it, "kit") })
    }

    // The app's name goes before the label of a stage or of a target, and callbacks have the word that they had
    @Test
    fun aNameGoesBeforeALabel() {
        val told = mutableListOf<String>()
        val amp = put(ArxEnvelopeState(), ArxEnvelopeOptions("Amp", stages = listOf(EnvelopeStage("rise", "Rise", time = 50f, level = 1f), EnvelopeStage("fall", time = 100f)), onChange = { stage, part, _ -> told += "$stage $part" }), Values.Said)
        amp.partNames = listOf(PartName("rise", "Anstieg"), PartName("rise-level", "Höhe"))
        assertEquals(listOf("Amp, Anstieg", "Amp, Anstieg, Höhe", "Amp, fall"), stage.registry.list().map { it.label })
        stage.registry.operate("amp-rise", Operation.Nudge(1))
        assertEquals(listOf("rise time"), told)
        // Others stay when the stages are others
        amp.take(amp.options.copy(stages = listOf(EnvelopeStage("rise", "Up", time = 50f))))
        assertEquals("Amp, Anstieg", stage.registry.list().first().label)
        assertNotEquals("", amp.reads)
    }

    private companion object {
        val GIVEN = Regex("(line|card|note|color)-[0-9]+")
    }
}
