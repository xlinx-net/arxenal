package net.arxenal

import net.arxenal.math.Mark
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** The decisions 117 to 129 where the cases of the catalogue say nothing. */
class NinthRoundTest {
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

    // --- 121

    @Test
    fun aChoiceSaysAllOfThemOrIsAList() {
        val wheel = put(ArxWheelState(3), ArxWheelOptions("Hour", items = List(24) { "$it" }, resetTo = "nobody"))
        assertEquals(Kind.Choice, one("hour").kind)
        assertEquals("", one("hour").defaultOption)
        assertEquals(24, one("hour").items.size)
        assertEquals(Outcome.BadArguments, stage.registry.operate("hour", Operation.Choose("")))
        assertEquals(Outcome.Done, stage.registry.operate("hour", Operation.Choose("7")))
        assertEquals(7, wheel.chosen)
        wheel.take(ArxWheelOptions("Hour", items = List(300) { "$it" }), Values.Own)
        assertEquals(Kind.List, one("hour").kind)
        assertEquals(Outcome.Unsupported, stage.registry.operate("hour", Operation.Choose("7")))
        assertEquals(Outcome.Done, stage.registry.operate("hour", Operation.Select("8")))
    }

    // --- 122

    @Test
    fun aControlThatIsMovedOnIsNotTakenForOneThatWasRecalled() {
        fun options(value: Float, at: Float?) = ArxFaderOptions("Volume", value = value, pickup = at, onChange = { told += it })
        val fader = put(ArxFaderState(), options(40f, 40f), Values.Said)
        // The app hears of each step, says the value with the next place of the control, and is late by one
        fader.take(options(40f, 39f), Values.Said)
        fader.take(options(39f, 37f), Values.Said)
        fader.take(options(37f, 36f), Values.Said)
        assertEquals(listOf<Any?>(39f, 37f, 36f), told)
        // Another value is one that nobody turned to
        fader.take(options(80f, 20f), Values.Said)
        assertEquals(80f to 20f, fader.value to one("volume").control)
        assertEquals(3, told.size)
        fader.setValueAndControl(30f, null)
        assertEquals(30f to null, fader.value to one("volume").control)
    }

    // --- 123 and 124

    @Test
    fun aSpringRestsBetweenTwoSteps() {
        val fader = put(ArxFaderState(), ArxFaderOptions("Bend", min = -7f, max = 7f, step = 2f, sprung = true, defaultValue = 0.3f, onChange = { told += it }))
        put(ArxButtonState(), ArxButtonOptions("Next"))
        assertEquals(0.3f to true, one("bend").run { default to passing })
        stage.focus(fader, 0, true)
        stage.turn(1)
        stage.press()
        assertEquals(listOf<Any?>(1f, 0.3f), told)
        stage.focus(fader, 0, true)
        stage.turn(-1)
        assertEquals(-1f, fader.value)
    }

    @Test
    fun aPadThatWasTurnedElsewhereIsNotSwitched() {
        val pad = put(ArxCellState(), ArxCellOptions("Kick", amountMarks = listOf(Mark(0.5f)), onChange = { told += it }, onAmount = { told += "amount" }))
        put(ArxButtonState(), ArxButtonOptions("Next"))
        stage.turnTo(pad)
        stage.pressDown()
        pad.nudge(1) // By a dial of its own. It is what the pad is held for
        stage.pressUp()
        assertEquals(listOf<Any?>("amount"), told)
        stage.pressDown()
        stage.pressUp()
        assertEquals(listOf("amount", true), told)
        pad.nudge(9)
        pad.nudge(1) // One more, which the mark takes
        assertEquals(0.5f, pad.amount, 0.001f)
        pad.nudge(99)
        assertEquals(1f, pad.amount, 0.001f)
        assertEquals("Kick: on, 100%", pad.reads)
    }

    @Test
    fun aPadWhoseRowIsGoneIsNotHeldAnyMore() {
        val rows = listOf(Choice("Kick"), Choice("Snare"))
        fun options(rows: List<Choice>) = ArxCellGridOptions("Beat", rows = rows, columns = listOf(Choice("1")), onHold = { row, column, held -> told += "$row $column $held" })
        val grid = put(ArxCellGridState(), options(rows))
        stage.turnTo(grid, 1)
        stage.pressDown()
        grid.take(options(rows.take(1)), Values.Own)
        assertEquals(listOf<Any?>("snare 1 true", "snare 1 false"), told)
        stage.pressUp()
        assertEquals(2, told.size)
    }

    // --- 118

    @Test
    fun whatIsGoneIsOwedItsEnd() {
        val keys = put(ArxKeysState(), ArxKeysOptions("Keys", onNote = { note, _, on -> told += "$note $on" }))
        val bed = put(ArxMpeKeysState(), ArxMpeKeysOptions("Bed", onStart = { told += "on ${it.note}" }, onEnd = { told += "off ${it.note}" }))
        val surface = put(ArxXyzSurfaceState(), ArxXyzSurfaceOptions("Pads", onStart = { told += it.on }, onEnd = { told += "end ${it.on}" }))
        stage.turnTo(keys, 1)
        stage.pressDown()
        bed.fingerDown(Finger(1, 0.5f, 0.1f))
        bed.fingerDown(Finger(2, 0.03f, 0.1f))
        surface.fingerDown(Finger(1, 0.01f, 0.99f))
        told.clear()
        listOf(keys, bed, surface).forEach(stage::remove)
        assertEquals(listOf<Any?>("48 false", "off 60", "off 48", "end pad-1"), told)
        bed.fingerDown(Finger(3, 0.5f, 0.1f)) // It isn't there any more
        assertEquals(4, told.size)
    }

    // --- 125 and 127: events that change what plays

    @Test
    fun aCallbackMayEndWhatItIsToldOf() {
        lateinit var bed: ArxMpeKeysState
        bed = put(ArxMpeKeysState(), ArxMpeKeysOptions(onStart = { note ->
            told += "on ${note.finger}"
            if (note.finger == 1) bed.enabled = false
        }, onEnd = { told += "off ${it.finger}" }))
        bed.fingerDown(Finger(1, 0.5f, 0.1f))
        bed.fingerDown(Finger(2, 0.1f, 0.1f))
        assertEquals(listOf<Any?>("on 1", "off 1"), told)
        assertEquals(emptyList<MpeNote>(), bed.sounding)
        for (odd in listOf(Float.NaN, Float.POSITIVE_INFINITY, -1f, 2f)) {
            bed.enabled = true
            bed.fingerDown(Finger(3, odd, 0.1f))
            bed.fingerDown(Finger(3, 0.1f, odd))
        }
        assertEquals(2, told.size)
        bed.fingerDown(Finger(3, 0.1f, 0.1f, Float.NaN, Float.NaN))
        assertEquals(null to 100, bed.sounding.single().run { pressure to velocity })
        bed.fingerMove(Finger(3, Float.NaN, 0.5f))
        bed.fingerMove(Finger(3, 5f, 0.1f))
        assertTrue(bed.sounding.single().bend <= 48f)
    }

    @Test
    fun aSurfaceGoesOnWithItsPadsInAnotherOrder() {
        fun options(vararg names: String) = ArxXyzSurfaceOptions("Pads", pads = names.map { SurfacePad(it, it) }, columns = 2, rows = 1, onEnd = { told += it.on })
        val surface = put(ArxXyzSurfaceState(), options("a", "b"))
        surface.fingerDown(Finger(1, 0.1f, 0.5f))
        surface.take(options("b", "a"), Values.Own)
        surface.fingerUp(1)
        assertEquals(listOf<Any?>("a"), told)
        assertTrue(surface.light("a", true))
        assertFalse(surface.light("c", true))
        assertEquals(listOf("a"), one("pads").items.filter { it.chosen }.map { it.id })
        // Drums are those of the kit, with what the app says of some
        surface.setMode(SurfaceMode.Drums)
        assertEquals(listOf(49, 50, 45, 51, 42, 38, 46, 36), surface.pads.map { it.note })
        assertTrue(surface.light("kick", true))
        surface.setMode(SurfaceMode.Free)
        assertEquals(0, surface.stops)
    }

    // --- 126

    @Test
    fun theValueIsTheTruth() {
        val targets = listOf(XyTarget("a", "A", 10f), XyTarget("b", "B", 20f), XyTarget("c", "C", 30f))
        fun options(targets: List<XyTarget>, x: String = "", y: String = "") = ArxXyFieldOptions("Two", targets = targets, x = x, y = y, onChange = { id, value -> told += "$id $value" }, onChoose = { x, y -> told += "$x $y" })
        val field = put(ArxXyFieldState(), options(targets), Values.Said)
        assertEquals("a" to "b", field.x to field.y)
        // What the axes are for stays what the person took, as long as the app doesn't say it
        stage.registry.operate("two-x-target", Operation.Invoke("c"))
        field.take(options(targets.map { it.copy(value = it.value + 1) }), Values.Said)
        assertEquals("c" to "b", field.x to field.y)
        assertEquals(listOf(11f, 21f, 31f), field.targets.map { it.value })
        field.take(options(targets, "b", "a"), Values.Said)
        assertEquals("b" to "a", field.x to field.y)
        // One whose target is gone is for the first that is free
        field.take(options(targets.drop(1)), Values.Said)
        assertEquals("b" to "c", field.x to field.y)
        assertFalse(field.set("a", 1f))
        assertEquals(null, field.value("a"))
        assertEquals(listOf<Any?>("c b"), told)
    }

    // --- 128

    private val some = listOf(RollNote("a", 60, 0f, 1f), RollNote("b", 62, 1f, 1f), RollNote("c", 64, 2f, 1f))

    private fun roll(options: ArxPianoRollOptions = ArxPianoRollOptions("Lead", notes = some, length = 4f, snap = 0.5f, tools = true)) =
        put(ArxPianoRollState(), options.copy(onChange = { told.add(it) }, onEdit = { told.add(it) }, onSelect = { told.add(it) }), Values.Said)

    @Test
    fun allNotesThatAreNamedOrNone() {
        val roll = roll()
        assertFalse(roll.split(listOf("a", "nobody")))
        assertFalse(roll.removeNotes(listOf("nobody", "a")))
        for (text in listOf("a b: at +1, velocity x", "a: at 0", "a b", ": at 1", "a: at 1f", "a: at +", "a: note C9", "a: velocity 0", "a: length 0", "a: colour 3", "a: at 1 2", "a: note +1.5")) {
            assertEquals(text, Outcome.BadArguments, stage.registry.operate("lead-change", Operation.Invoke(text)))
        }
        assertEquals(emptyList<Any?>(), told)
        assertEquals(some, roll.notes)
        assertTrue(roll.removeNotes(listOf("a", "c")))
        assertEquals(RollEdit(listOf("a", "c"), listOf(some[0], some[2]), emptyList()), told.last())
        assertEquals(1, told.count { it is RollEdit })
    }

    @Test
    fun anotherDivisionLeavesNotesWhereTheyAre() {
        val short = listOf(RollNote("a", 60, 0.25f, 0.25f), RollNote("b", 62, 1f, 1f))
        val roll = roll(ArxPianoRollOptions("Lead", notes = short, snap = 0.25f, tools = true))
        roll.setSnap(1f)
        stage.registry.operate("lead-change", Operation.Invoke("b: note +1"))
        assertEquals(listOf(short[0], short[1].copy(note = 63)), roll.notes)
    }

    @Test
    fun whatTheAppSaysInTheMiddleIsWhereTheEditBegins() {
        val options = ArxPianoRollOptions("Lead", notes = some, length = 4f, snap = 0.5f, onEdit = { told += it })
        val roll = put(ArxPianoRollState(), options, Values.Said)
        put(ArxButtonState(), ArxButtonOptions("Next"))
        stage.focus(roll, 2, true)
        stage.turn(1)
        val moved = roll.notes
        roll.take(options.copy(notes = moved), Values.Said) // Only what it was told
        val other = moved.map { if (it.id == "a") it.copy(note = 50) else it }
        stage.turn(-1)
        roll.take(options.copy(notes = other), Values.Said)
        stage.turn(-1)
        stage.press()
        stage.press()
        stage.press()
        val edit = told.single() as RollEdit
        assertEquals(listOf("c"), edit.ids)
        assertEquals(2.5f to 2f, edit.before.single().at to edit.after.single().at)
    }

    // --- 129

    @Test
    fun anIdNeverFollowsACardThatLiesFaceDown() {
        val hand = put(ArxCardHandState(), ArxCardHandOptions(cards = listOf("QH", "9S", "2C").map { HandCard(card = it) }))
        val ids = hand.cards.map { it.id }
        // Whoever sorts what can be seen takes nothing from anybody
        hand.setCards(listOf("2C", "QH", "9S").map { HandCard(card = it) })
        assertEquals(listOf(ids[2], ids[0], ids[1]), hand.cards.map { it.id })
        // Turned over where they lie, everybody still knows which is which
        hand.setCards(listOf("2C", "QH", "9S").map { HandCard(card = it, faceUp = false) })
        val down = hand.cards.map { it.id }
        assertEquals(listOf(ids[2], ids[0], ids[1]), down)
        // But not any more once they were shuffled
        hand.setCards(listOf("QH", "9S", "2C").map { HandCard(card = it, faceUp = false) })
        assertEquals(emptySet<String>(), hand.cards.map { it.id }.toSet() intersect down.toSet())
        // One that is played leaves the others as they are
        val now = hand.cards.map { it.id }
        hand.setCards(listOf("QH", "2C").map { HandCard(card = it, faceUp = false) })
        assertEquals(listOf(now[0], now[2]), hand.cards.map { it.id })
    }

    @Test
    fun nothingThatIsWrittenDownSaysWhatLiesFaceDown() {
        val options = listOf(
            ArxPlayingCardOptions("QH", "Trump", faceUp = false),
            ArxCardPileOptions("Stock", count = 3, top = "QH"),
            ArxCardHandOptions("Hand", cards = listOf(HandCard("one", "QH", false), HandCard("two", "9S"))),
        )
        for (one in options) assertFalse("$one", "QH" in "$one")
        assertTrue("9S" in "${options[2]}")
        val pile = put(ArxCardPileState(), ArxCardPileOptions("Stock", count = 1, top = "nonsense", faceUp = true, onPress = {}))
        assertEquals("Stock: 1 card, face down", pile.reads)
        assertNotEquals("", one("stock").label)
    }

    // --- 119 and 111

    @Test
    fun aSecretKeypadPressesNoKeyThatNobodyNamed() {
        val keys = put(ArxKeypadState(), ArxKeypadOptions("Code", digits = 2, onDone = { told += it }))
        stage.turnTo(keys, 4)
        assertEquals(Outcome.UnknownOption, stage.registry.operate("code", Operation.Select()))
        assertEquals("", keys.entered)
    }
}
