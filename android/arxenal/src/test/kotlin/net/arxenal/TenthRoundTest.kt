package net.arxenal

import net.arxenal.math.TakesHold
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

/** The decisions 130 to 139 where the cases of the catalogue say nothing. */
class TenthRoundTest {
    private val stage = Stage()
    private val told = mutableListOf<Any?>()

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

    // --- 130 to 132

    @Test
    fun onlyPickupShowsAWay() {
        val fader = put(ArxFaderState(70f), ArxFaderOptions("Volume", value = 70f, pickup = 20f))
        val dial = put(ArxDialState(70f), ArxDialOptions("Mix", value = 70f, pickup = 20f))
        assertEquals(listOf<Any?>(20f, 20f), listOf("volume", "mix").map { one(it).control })
        for (how in listOf(TakesHold.Jump, TakesHold.Scaled)) {
            fader.takesHold = how
            dial.takesHold = how
            assertEquals(listOf<Any?>(null, null), listOf("volume", "mix").map { one(it).control })
            assertEquals("" to "", fader.reads to dial.reads)
        }
        // What the options said before is no news
        fader.take(ArxFaderOptions("Volume", value = 70f, pickup = 20f, unit = "%"), Values.Own)
        assertEquals(TakesHold.Scaled, fader.takesHold)
        fader.take(ArxFaderOptions("Volume", value = 70f, pickup = 20f, takesHold = TakesHold.Jump), Values.Own)
        assertEquals(TakesHold.Jump, fader.takesHold)
    }

    @Test
    fun anAppThatAnswersWithAnotherValueHasTheLastWord() {
        lateinit var fader: ArxFaderState
        fader = put(
            ArxFaderState(),
            ArxFaderOptions(id = "a", value = 40f, pickup = 10f, takesHold = TakesHold.Jump, onChange = {
                told += it
                fader.setValue(minOf(it, 50f))
            }),
            Values.Said,
        )
        for (at in listOf(30f, 70f)) fader.controlAt(at)
        assertEquals(listOf<Any?>(30f, 70f) to 50f, told to fader.value)
        fader.controlAt(71f) // It has lost it, so it has to be moved again
        assertEquals(2, told.size)
        fader.controlAt(80f)
        assertEquals(listOf<Any?>(30f, 70f, 80f) to 50f, told to fader.value)
    }

    @Test
    fun anAppThatSaysItDoesNotKnowTheValueIsStillFollowed() {
        lateinit var fader: ArxFaderState
        fader = put(
            ArxFaderState(null),
            ArxFaderOptions(id = "a", value = null, pickup = 0f, onChange = {
                told += it
                fader.setUnknown()
            }),
        )
        for (at in listOf(20f, 20.2f, 21f)) fader.controlAt(at)
        assertEquals(listOf<Any?>(20f, 21f) to false, told to fader.known)
    }

    // The app has both in its state, hears of each step, and says the last value with the next place
    @Test
    fun aValueThatComesBackLateDoesNotTakeTheControlAway() {
        fun options(value: Float?, at: Float?) = ArxDialOptions("Mix", value = value, pickup = at, takesHold = TakesHold.Scaled, step = 0.5f, onChange = { told += it })
        val dial = put(ArxDialState(), options(25f, 50f), Values.Said)
        dial.take(options(25f, 75f), Values.Said)
        dial.take(options(62.5f, 25f), Values.Said)
        dial.take(options(12.5f, 75f), Values.Said)
        assertEquals(listOf<Any?>(62.5f, 12.5f, 62.5f), told)
        // Another value and another place at once is what somebody recalled: nothing went past anything, and nobody is told
        dial.take(options(10f, 90f), Values.Said)
        assertEquals(10f to 3, dial.value to told.size)
        dial.controlAt(91f)
        assertEquals(3, told.size)
        // The same, and nobody knows it
        dial.take(options(null, 30f), Values.Said)
        assertEquals(false, dial.known)
    }

    @Test
    fun aHandOnAnotherWayHasToMoveAgain() {
        val fader = put(ArxFaderState(25f), ArxFaderOptions("Volume", value = 25f, pickup = 50f, takesHold = TakesHold.Scaled, onChange = { told += it }))
        fader.controlAt(75f)
        assertEquals(listOf<Any?>(63f), told) // 62.5, and a step is a whole one
        fader.setRange(0f, 200f, 1f)
        fader.controlAt(76f)
        assertEquals(1, told.size)
        fader.controlAt(100f)
        assertEquals(2, told.size)
    }

    // --- 133

    @Test
    fun whatNobodyKnowsIsNotTheLowestValue() {
        val fader = put(ArxFaderState(null), ArxFaderOptions("Volume", value = null, min = 5f, sprung = true, onChange = { told += it }, says = { "says $it" }))
        val dial = put(ArxDialState(null), ArxDialOptions("Mix", value = null, endless = true, steps = 10, onChange = { told += it }))
        assertEquals(Triple(false, 5f, "--"), Triple(fader.known, fader.value, fader.shownWords))
        assertEquals("Volume: not known", fader.reads)
        assertEquals(true to null, one("volume").run { unknown to says })
        assertEquals(null to null, one("volume").run { control to whyNot })
        val state = stage.registry.document(About("x")).getValue("affordances").jsonArray.map { it.jsonObject.getValue("state").jsonObject }
        assertEquals(listOf<JsonElement?>(JsonNull, null), listOf(state[0]["value"], state[0]["says"]))
        assertEquals(listOf<JsonElement?>(JsonNull, JsonNull, JsonPrimitive(10)), listOf(state[1]["value"], state[1]["at"], state[1]["steps"]))
        // Nobody turns it, and one that springs has nothing to go back from
        stage.focus(fader, 0, true)
        stage.turn(3)
        stage.letGo()
        fader.nudge(1)
        stage.focus(dial, 0, true)
        stage.turn(3)
        stage.letGo()
        assertEquals(Outcome.NoEffect, stage.registry.operate("mix", Operation.Nudge(1)))
        assertEquals(emptyList<Any?>() to false, told to (fader.known || dial.known))
        fader.setValue(Float.NaN)
        assertFalse(fader.known)
        fader.setValue(5f) // The lowest one is one
        assertEquals(Triple(true, "says 5.0", ""), Triple(fader.known, fader.shownWords, fader.reads))
        dial.setAt(5)
        assertEquals(50f to true, dial.value to dial.known)
        assertEquals(emptyList<Any?>(), told)
    }

    @Test
    fun whatNobodyKnowsIsKeptAsThat() {
        fun kept(value: Float?) = ArxFaderState().apply { restore(ArxFaderState(value).save()!!) }
        assertEquals(false to 0f, kept(null).run { known to this.value })
        assertEquals(true to 0f, kept(0f).run { known to this.value })
        val strip = put(ArxMixerStripState(null), ArxMixerStripOptions("Drums", level = null, onLevel = { told += it }))
        assertEquals(Triple(false, -60f, "Drums: not known"), Triple(strip.known, strip.level, strip.reads))
        assertFalse(ArxMixerStripState().apply { restore(strip.save()!!) }.known)
        strip.setLevel(-3f)
        strip.takesHold = TakesHold.Scaled
        strip.setPan(10f) // Its parts are made again
        assertEquals(Triple(true, "Drums: -3 dB", TakesHold.Scaled), Triple(strip.known, strip.reads, strip.takesHold))
        strip.setUnknown()
        assertEquals(false, strip.known)
    }

    @Test
    fun leftOutInDataIsNotNull() {
        fun fader(text: String) = Blueprint.of(Json.parseToJsonElement(text).jsonObject).on(Stage(), null) {} as ArxFaderState
        assertEquals(true, fader("""{"component":"fader","label":"A","min":-10}""").known)
        assertEquals(false, fader("""{"component":"fader","label":"A","min":-10,"value":null}""").known)
    }

    // --- 134

    @Test
    fun aSectionIsOnlyInTheDocument() {
        val far = "x".repeat(70)
        put(ArxSliderState(), ArxSliderOptions("Filter, Cutoff", id = "cutoff"))
        put(ArxSliderState(), ArxSliderOptions("Drive"))
        put(ArxSliderState(), ArxSliderOptions("Far", id = far))
        put(ArxButtonState(), ArxButtonOptions("Save"))
        fun says(vararg groups: DocumentGroup) = stage.registry.document(About("x", groups = groups.asList()))
        fun named(of: JsonObject) = of.getValue("affordances").jsonArray.map { it.jsonObject }.map { (it["label"] as JsonPrimitive).content to (it["group"] as JsonPrimitive?)?.content }
        val none = DocumentGroup("none", "None", mapOf("nobody" to "Nobody"))
        assertEquals(says(), says(none, DocumentGroup("empty", "Empty")))
        val some = says(DocumentGroup("filter", "Filter", mapOf("cutoff" to "Cutoff", "drive" to "", far to "Near")), none)
        assertEquals("""[{"id":"filter","label":"Filter","context":"main"}]""", some.getValue("groups").toString())
        // An empty name leaves the whole one
        assertEquals(listOf("Cutoff" to "filter", "Drive" to "filter", "Near" to "filter", "Save" to null), named(some))
        assertEquals("Filter, Cutoff", one("cutoff").label)
        // One that two name is in the last, and a section without a label is called by its id, which is cut as all are
        val two = says(DocumentGroup("a", "A", mapOf("drive" to "D")), DocumentGroup(far, has = mapOf("drive" to "E")))
        assertEquals("""[{"id":"${fittedId(far)}","label":"${fittedId(far)}","context":"main"}]""", two.getValue("groups").toString())
        assertEquals("E" to fittedId(far), named(two)[1])
        stage.find("cutoff")!!.hidden = true
        assertNull(says(DocumentGroup("filter", "Filter", mapOf("cutoff" to "Cutoff")))["groups"])
    }

    // --- 135

    @Test
    fun aCardThatIsTurnedUpDoesNotSayWhereItWas() {
        fun cards(vararg all: String) = all.map { HandCard(card = it.trimEnd('?'), faceUp = !it.endsWith("?")) }
        val hand = put(ArxCardHandState(), ArxCardHandOptions("Hand", cards = cards("QH", "9S", "6D"), picks = true))
        fun after(vararg all: String): List<String> {
            hand.setCards(cards(*all))
            return hand.cards.map { it.id.removePrefix("card-") }
        }
        assertEquals(listOf("1", "2", "3"), after("QH?", "9S?", "6D?"))
        hand.pick(listOf("card-1"))
        assertEquals(listOf("4", "5", "6"), after("6D?", "QH?", "9S?"))
        assertEquals(emptyList<String>(), hand.picked)
        assertEquals(listOf("4", "6"), after("6D?", "9S?"))
        assertEquals(listOf("7", "8"), after("9S", "6D?"))
        // Those that everybody sees keep theirs wherever they go, and take none from the others
        assertEquals(listOf("9", "7", "8", "10"), after("QH", "9S", "6D?", "KD?"))
        assertEquals(listOf("8", "7", "10", "9"), after("6D?", "9S", "KD?", "QH"))
    }

    // --- 137

    @Test
    fun theGridSaysNothingAboutNotes() {
        val some = listOf(RollNote("a", 60, 0f, 0.25f), RollNote("b", 62, 1.25f, 0.5f), RollNote("c", 64, 3.75f, 0.25f))
        val roll = put(ArxPianoRollState(), ArxPianoRollOptions("Lead", notes = some, length = 4f, snap = 1f, onChange = { told.add(it) }), Values.Said)
        assertEquals(some, roll.notes)
        roll.setNotes(some.map { it.copy() })
        stage.focus(roll, 0, true) // Somebody only looked at one
        stage.letGo()
        assertEquals(some to emptyList<Any?>(), roll.notes to told)
        val at = one("lead-c-at")
        val length = one("lead-c-length")
        assertTrue(at.value == 3.75f && at.value in at.min..at.max && length.value == 0.25f && length.value in length.min..length.max)
        // One without a length gets a whole one
        roll.setNotes(listOf(RollNote("x", 60, 0f, 0f)))
        assertEquals(1f, roll.notes.single().length)
    }

    // --- 138

    @Test
    fun aChoiceSaysUpTo256() {
        for ((count, kind) in listOf(102 to Kind.Choice, 256 to Kind.Choice, 257 to Kind.List)) {
            val wheel = put(ArxWheelState(), ArxWheelOptions(id = "w$count", count = count, item = { "$it" }, chosen = count / 2), Values.Said)
            val one = one("w$count")
            assertEquals(kind, one.kind)
            assertEquals(if (kind == Kind.Choice) listOf(count, 0, count / 2) else listOf(101, 78, count / 2), listOf(one.items.size, one.itemsStart, one.focused))
            assertEquals(count / 2, one.itemsStart + one.items.indexOfFirst { it.chosen })
            val gives = if (kind == Kind.Choice) Outcome.Done else Outcome.Unsupported
            assertEquals(gives, stage.registry.operate("w$count", Operation.Choose("${count - 1}")))
            if (kind == Kind.Choice) assertEquals(count - 1, wheel.chosen)
        }
        // What one only goes through is still sent in part
        put(ArxListState(), ArxListOptions(id = "rows", count = 200, item = { ArxListItem("$it") }))
        assertEquals(Kind.List to 101, one("rows").run { this.kind to items.size })
    }

    // --- 139

    @Test
    fun aFileOfSkinsSaysWhichOneWillNotDo() {
        val file = Catalogue.read("seeds/examples/harbour.skin.json")
        val skins = file.records("skins")
        fun JsonObject.without(vararg way: String): JsonObject =
            if (way.size == 1) JsonObject(this - way[0]) else JsonObject(this + (way[0] to getValue(way[0]).jsonObject.without(*way.drop(1).toTypedArray())))
        fun says(vararg all: JsonElement) =
            assertThrows(IllegalArgumentException::class.java) { Skin.allFrom(JsonObject(mapOf("skins" to kotlinx.serialization.json.JsonArray(all.asList()))).toString()) }.message.orEmpty()
        val light = skins.first { it.text("id") == "harbour_light" }
        val old = says(skins.first(), light.without("derived", "surface", "cards"))
        for (part in listOf("harbour_light", "derived.surface.cards", "missing", "arxenal-skin")) assertTrue(old, part in old)
        assertTrue(says(skins.first(), light.without("id")).startsWith("skin 2.id is missing"))
        assertTrue(says(JsonPrimitive(1)).startsWith("skin 1 "))
        // Each thing that is derived is looked for when the file is read
        for (name in light.getValue("derived").jsonObject.getValue("raised").jsonObject.keys) {
            val why = says(light.without("derived", "raised", name))
            assertTrue(why, why.startsWith("harbour_light.derived.raised") && "$name is missing" in why)
        }
    }

    // --- And the rest

    @Test
    fun rowsOfStepsHaveADistanceOfTheirOwn() {
        fun make(gap: Int, rowGap: Int) = Blueprint.of(
            Json.parseToJsonElement("""{"component":"step_sequencer","rows":[{"label":"A"},{"label":"B"}],"steps":4,"width":300,"gap":$gap,"row_gap":$rowGap}""").jsonObject,
        ).on(stage, null) {}.also {
            it.wide = 300f
        } as ArxStepSequencerState
        fun apart(one: ArxStepSequencerState) = one.run { listOf(stopBox(1).x - stopBox(0).right, stopBox(4).y - stopBox(0).bottom, measure(300f).h) }
        val own = apart(make(-1, -1))
        assertEquals(own[0], own[1], 0.01f)
        val both = apart(make(9, -1))
        val rows = apart(make(9, 20))
        val beside = apart(make(-1, 0))
        assertEquals(listOf(9f, 9f, 9f, 20f, own[0], 0f), listOf(both[0], both[1], rows[0], rows[1], beside[0], beside[1]).map { Math.round(it * 100) / 100f })
        assertEquals(both[2] + 22, rows[2], 0.01f)
    }
}
