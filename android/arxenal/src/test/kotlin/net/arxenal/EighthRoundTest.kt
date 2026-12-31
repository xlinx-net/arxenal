package net.arxenal

import net.arxenal.math.RangeScale
import net.arxenal.math.WaveShape
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

/** What the reviews of the original and of the web kit found, looked for here: without a screen. The letters and numbers are those of docs/review. */
class EighthRoundTest {
    private val stage = Stage()
    private val told = mutableListOf<Any?>()
    private var clock = 1_000_000L

    init {
        stage.clock = { clock }
    }

    private fun <O : Any, S : ComponentState<O>> put(state: S, options: O): S {
        state.stage = stage
        state.take(options)
        stage.add(state)
        val size = state.measure(null)
        state.wide = size.w
        state.tall = size.h
        return state
    }

    private fun S(id: String) = stage.registry.list().first { it.id == id }

    // --- Callbacks that do something to what calls them (original 1 to 4, web A8)

    @Test
    fun whatLetsGoMayTakeAwayWhatIsPressedNext() {
        val bend = ArxFaderState()
        val save = ArxButtonState()
        put(bend, ArxFaderOptions("Bend", min = -1f, max = 1f, step = 0.1f, sprung = true, defaultValue = 0f, onChange = { if (it == 0f) stage.remove(save) }))
        put(save, ArxButtonOptions("Save", onPress = { told += "save" }))
        stage.turnTo(bend)
        stage.press()
        stage.turn(5)
        save.tapped(5f, 5f)
        assertEquals(emptyList<Any?>(), told)
        assertEquals(null, stage.find("save"))
        assertFalse(stage.held)
    }

    @Test
    fun whatLetsGoMayCoverOrDisableWhatIsPressedNext() {
        for (does in listOf<(ArxButtonState) -> Unit>({ it.enabled = false }, { it.hidden = true }, { stage.show(ArxDialogState(ArxDialogOptions("Oh"))) })) {
            val save = ArxButtonState()
            val bend = put(ArxFaderState(), ArxFaderOptions("Bend", min = -1f, max = 1f, step = 0.1f, sprung = true, onChange = { if (it == 0f) does(save) }))
            put(save, ArxButtonOptions("Save", onPress = { told += "save" }))
            stage.turnTo(bend)
            stage.press()
            stage.turn(5)
            save.tapped(5f, 5f)
            assertEquals(emptyList<Any?>(), told)
            stage.closeTop()
            stage.remove(save)
            stage.remove(bend)
        }
    }

    @Test
    fun aCallbackMayGiveItsOwnComponentAnother() {
        val slider = ArxSliderState()
        fun options(times: Int): ArxSliderOptions = ArxSliderOptions("V$times", max = 10f, onChange = {
            told += times to it
            slider.take(options(times + 1))
        })
        put(slider, options(0))
        stage.turnTo(slider)
        stage.press()
        stage.turn(1)
        stage.turn(1)
        assertEquals(listOf<Any?>(0 to 1f, 1 to 1f), told) // It says 0 again each time
        assertEquals("V2", slider.label)
    }

    @Test
    fun aRemovedOneTellsNobodyAnything() {
        val pad = ArxPadState()
        put(pad, ArxPadOptions("Pan", onChange = { x, _ ->
            told += x
            stage.remove(pad)
        }))
        stage.turnTo(pad)
        stage.press()
        stage.turn(1)
        pad.nudge(1, 1)
        assertEquals(1, told.size)
        assertEquals(null, stage.focused)
    }

    // --- Holds and slides (original 6, 7, 9, web A1 to A3)

    private fun erase() = put(ArxHoldToConfirmState(), ArxHoldToConfirmOptions("Erase", ms = 1000, onConfirm = { told += "erased" }))

    @Test
    fun aShortPressOfWhichABusyProgramHearsLateIsShort() {
        stage.turnTo(erase())
        stage.pressDown(at = 5000)
        clock += 2000 // Nothing ran
        stage.pressUp(at = 5060)
        assertEquals(emptyList<Any?>(), told)
        stage.pressDown(at = 8000)
        clock += 1
        stage.pressUp(at = 9000)
        assertEquals(listOf<Any?>("erased"), told)
    }

    @Test
    fun aHoldEndsWhereNobodyCanSeeIt() {
        val ends = listOf<(ArxHoldToConfirmState) -> Unit>(
            { stage.show(ArxDialogState(ArxDialogOptions("Help"))) },
            { it.hidden = true },
            { it.enabled = false },
        )
        for (end in ends) {
            val erase = erase()
            stage.turnTo(erase)
            stage.pressDown(at = clock)
            clock += 500
            end(erase)
            clock += 5000
            stage.pressUp(at = clock)
            assertEquals(emptyList<Any?>(), told)
            stage.closeTop()
            stage.remove(erase)
        }
    }

    // --- Ids (original 11 and 15, web A9)

    @Test
    fun longLabelsThatAreAlikeHaveIdsOfTheirOwn() {
        val long = "All the pictures that somebody took on a very long holiday by the sea in the year "
        val nodes = listOf("2023", "2024").flatMap { listOf(TreeNode(id = "holiday-".repeat(12) + it, label = it), TreeNode(id = "p$it", label = "One", parent = "holiday-".repeat(12) + it)) }
        put(ArxTreeState(), ArxTreeOptions(nodes = nodes, label = long))
        val ids = stage.registry.list().map { it.id }
        assertEquals(ids.distinct(), ids)
        assertTrue("$ids", ids.all { it.length <= 64 })
        val toggles = stage.registry.list().filter { it.kind == Kind.Toggle }
        assertEquals(2, toggles.size)
        assertEquals(Outcome.Done, stage.registry.operate(toggles[1].id, Operation.Flip(true)))
        assertEquals(listOf(false, true), stage.registry.list().filter { it.kind == Kind.Toggle }.map { it.on })
    }

    @Test
    fun aDialogHasItsIdsWhereverItIsOpenedFrom() {
        fun ask(title: String, onPress: () -> Unit = {}) = ArxDialogState(ArxDialogOptions(title, buttons = listOf(ArxDialogButton("Cancel"), ArxDialogButton("Ok", onPress = onPress))))
        stage.show(ask("One") { stage.show(ask("Two")) })
        assertEquals(listOf("cancel", "ok", "back"), stage.registry.list().map { it.id })
        stage.registry.operate("ok", Operation.Invoke())
        assertEquals(listOf("cancel", "ok", "back"), stage.registry.list().map { it.id })
    }

    // --- What isn't a number (original 12 and 16, web C1 and C2)

    @Test
    fun aValueThatIsntANumberChangesNothing() {
        val heat = put(ArxDialState(), ArxDialOptions("Heat", value = 21f, min = 5f, max = 30f))
        val some = listOf(Float.NaN, Float.POSITIVE_INFINITY, Float.NEGATIVE_INFINITY)
        for (value in some) {
            heat.setValue(value)
            assertEquals(21f, heat.value)
            heat.take(heat.options.copy(value = value))
            assertEquals(21f, heat.value)
            assertEquals(Outcome.BadArguments, stage.registry.operate("heat", Operation.Set(value)))
        }
        // One that is said first is the lowest
        for (value in some) assertEquals(5f, put(ArxDialState(), ArxDialOptions("Cold", value = value, min = 5f, max = 30f)).value)
        for (scale in listOf(null, RangeScale.Log)) {
            val one = put(ArxFaderState(), ArxFaderOptions("F", value = Float.NaN, min = 5f, max = 30f, scale = scale))
            assertEquals(5f, one.value)
            assertFalse(stage.registry.document(About("t")).toString().contains("NaN"))
        }
    }

    // --- A spring (original 14) and whole numbers that are large (web A14)

    @Test
    fun aSpringComesBackToExactlyWhereItWas() {
        val bend = put(ArxFaderState(), ArxFaderOptions("Bend", min = -2f, max = 2f, step = 0.1f, sprung = true, onChange = { told += it }))
        for (steps in 1..20) {
            stage.turnTo(bend)
            stage.press()
            stage.turn(steps)
            stage.press()
            assertEquals(0f, bend.value, 0f)
        }
        assertEquals(0f, told.last())
    }

    @Test
    fun largeWholeNumbersAreToldAsTheyAre() {
        put(ArxNumberState(), ArxNumberOptions("Serial", value = 12_345_678f, max = 99_999_999f))
        assertEquals("""{"value":12345678,""", stage.registry.document(About("t")).toString().substringAfter("\"state\":").take(18))
        assertEquals("12345678", numberText(12_345_678f, 1f))
    }

    // --- Secrets (original 5c, web A10 and A11)

    private fun secret(value: String = "") = put(ArxSecretFieldState(), ArxSecretFieldOptions("Password", value = value))

    @Test
    fun nobodyCanCountTheLettersOfASecret() {
        val password = secret("a")
        stage.turnTo(password)
        stage.type("b")
        val before = stage.registry.seq
        val document = stage.registry.document(About("t")).toString()
        var heard = 0
        stage.registry.onChange { heard++ }
        for (letter in "cdefg") stage.type("$letter")
        stage.erase()
        assertEquals("bcdefa", password.value)
        assertEquals(before to 0, stage.registry.seq to heard)
        assertEquals(document, stage.registry.document(About("t")).toString())
        assertEquals("set", password.voice().state)
        assertFalse("$password ${password.options}".contains("bcd"))
    }

    @Test
    fun aSecretThatIsShownHidesAgain() {
        val password = secret("old")
        val ends = listOf<() -> Unit>(
            { password.setValue("new") },
            { password.clear() },
            { password.take(password.options.copy(value = "newer")) },
            { password.enabled = false },
            { password.hidden = true },
            { stage.turnTo(password); stage.turnTo(put(ArxButtonState(), ArxButtonOptions("Next"))) },
        )
        for ((i, end) in ends.withIndex()) {
            password.enabled = true
            password.hidden = false
            password.show(true)
            end()
            assertFalse("$i", password.shows)
        }
        // While the same person types it stays
        password.show(true)
        stage.turnTo(password)
        stage.type("x")
        assertTrue(password.shows)
    }

    @Test
    fun whatASecretIsElsewhereIsNotDrawn() {
        val password = put(ArxSecretFieldState(), ArxSecretFieldOptions("Password", value = "a", now = "hunter2"))
        assertFalse(password.across, "hunter2" in password.across)
        assertTrue(password.across.isNotEmpty())
        assertFalse("hunter2" in "${with(password) { voice().withNow() }.state}")
    }

    @Test
    fun aKeyboardForASecretSaysNothing() {
        val password = secret()
        password.type()
        stage.type("H")
        val before = stage.registry.seq
        stage.type("e")
        stage.type("i")
        stage.turn(3)
        stage.press()
        assertEquals(before, stage.registry.seq)
        password.show(true)
        stage.closeTop()
        assertFalse(password.shows)
    }

    @Test
    fun aKeypadForASecretDoesntSayWhereTheDialIs() {
        for ((secret, wanted) in listOf(true to -1, false to 4)) {
            val pad = put(ArxKeypadState(), ArxKeypadOptions("Code", digits = 4, secret = secret))
            stage.turnTo(pad, 4)
            assertEquals(wanted, S("code").focused)
            stage.press()
            assertEquals(wanted, S("code").focused)
            stage.remove(pad)
        }
    }

    // --- What can't be used any more has nothing open (original 10, web A7 and C3)

    @Test
    fun whatIsDisabledClosesWhatItOpened() {
        val three = listOf(Choice("A"), Choice("B"), Choice("C"))
        val all = listOf<() -> ComponentState<*>>(
            { put(ArxSelectState(), ArxSelectOptions("S", choices = three)).also { it.open() } },
            { put(ArxMenuState(), ArxMenuOptions("M", items = listOf(ArxMenuItem("A")))).also { it.open() } },
            { put(ArxComboBoxState(), ArxComboBoxOptions("C", choices = three)).also { it.open() } },
            { put(ArxTextFieldState(), ArxTextFieldOptions("T")).also { it.type() } },
            { put(ArxSecretFieldState(), ArxSecretFieldOptions("P")).also { it.type() } },
            { put(ArxHexFieldState(), ArxHexFieldOptions("H")).also { it.open(0) } },
        )
        for (make in all) for (end in listOf<(Component) -> Unit>({ it.enabled = false }, { it.hidden = true })) {
            val one = make()
            assertTrue(one.name, stage.floating.isNotEmpty())
            one.whyDisabled = "Not now"
            end(one)
            assertTrue(one.name, stage.floating.isEmpty())
            assertEquals("Not now", one.whyDisabled)
            stage.remove(one)
        }
    }

    // --- What nobody named (web B5)

    @Test
    fun nothingIsCalledNothing() {
        for (one in Catalogue.built.filter { "control" in it["also"].toString() }) {
            val stage = Stage()
            val made = Blueprint.of(Catalogue.least(one)).on(stage, null) {}
            val name = one.text("name")
            for (each in stage.registry.list()) assertTrue("$name ${each.id}", each.label.isNotBlank())
            val said = (listOfNotNull(made.voice()) + made.voices()).map { with(made) { it.named() } }
            for (each in said) if (each.press != null || each.put != null) assertTrue("$name says nothing", each.label.isNotBlank())
        }
    }

    // --- A skin from anywhere (original 5a)

    @Test
    fun aSkinHasNotMoreThan32ThingsWithinEachOther() {
        val deep = """{"skins":[${"""{"a":""".repeat(40)}1${"}".repeat(40)}]}"""
        val why = assertThrows(IllegalArgumentException::class.java) { Skin.allFrom(deep) }
        assertTrue("${why.message}", "within each other" in why.message.orEmpty())
        // In quotes they are letters
        val other = assertThrows(IllegalArgumentException::class.java) { Skin.allFrom("""{"skins":["${"[".repeat(100)}"]}""") }
        assertFalse("within each other" in other.message.orEmpty())
    }

    // --- Keys (84, 101): each note that began ends

    @Test
    fun everyNoteThatBeganEnds() {
        val ends = listOf<(ArxKeysState) -> Unit>(
            { it.enabled = false },
            { it.hidden = true },
            { stage.show(ArxDialogState(ArxDialogOptions("Oh"))) },
            { stage.remove(it) },
            { stage.turn(1) },
        )
        for (end in ends) {
            told.clear()
            val keys = put(ArxKeysState(), ArxKeysOptions(onNote = { note, velocity, on -> told += Triple(note, velocity, on) }))
            stage.turnTo(keys, 1)
            stage.pressDown(1)
            assertEquals(48, keys.sounding)
            keys.setOctave(1)
            end(keys)
            assertEquals(listOf<Any?>(Triple(48, 100, true), Triple(48, 0, false)), told)
            stage.pressUp(2)
            assertEquals(2, told.size)
            stage.closeTop()
            stage.remove(keys)
        }
    }

    @Test
    fun aNoteIsNeverPlayedByOthers() {
        put(ArxKeysState(), ArxKeysOptions(onNote = { note, _, _ -> told += note }))
        assertEquals(listOf("keys-octave"), stage.registry.list().map { it.id })
        assertEquals(Outcome.Unknown, stage.registry.operate("keys", Operation.Invoke("60")))
        assertEquals(emptyList<Any?>(), told)
    }

    @Test
    fun aWaveIsAsManySamplesOrAShape() {
        val wave = put(ArxWaveformState(), ArxWaveformOptions("Wave", shape = WaveShape.Saw))
        val before = wave.reads
        wave.setSamples(listOf(0f, Float.NaN, 1f))
        assertFalse(before == wave.reads)
        assertFalse("NaN" in wave.reads)
    }
}
