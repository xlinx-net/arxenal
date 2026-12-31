package net.arxenal

import net.arxenal.math.DateOrder
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** The decisions 40 to 56, where the cases of the catalogue don't say enough. Every clock here is handed in. */
class FourthRoundTest {
    private var clock = 1000L
    private val stage = Stage().apply { clock = { this@FourthRoundTest.clock } }
    private var done = 0

    private fun <O : Any, S : ComponentState<O>> put(state: S, options: O, values: Values = Values.Said): S {
        state.stage = stage
        state.take(options, values)
        stage.add(state)
        return state
    }

    // As it was laid out on a screen
    private fun <S : Component> laid(one: S): S {
        val size = one.measure(null)
        one.wide = size.w
        one.tall = size.h
        return one
    }

    private fun json(text: String) = Json.parseToJsonElement(text).jsonObject

    // --- 43, 44: what can't be undone

    @Test
    fun d43_aHoldIsAsLongAsTheClockSays() {
        val erase = put(ArxHoldToConfirmState(), ArxHoldToConfirmOptions("Erase", onConfirm = { done++ }))
        stage.turnTo(erase)
        fun hold(ms: Long) {
            stage.pressDown(clock)
            clock += ms
            stage.pressUp(clock)
        }
        hold(1499)
        assertEquals(0 to "hold_longer", done to erase.refused?.id)
        hold(1500)
        assertEquals(1 to null, done to erase.refused)
        assertEquals(0f, erase.share)
        // Halfway twice isn't once
        hold(800)
        hold(800)
        assertEquals(1, done)
        // A clock that somebody turned back doesn't count
        hold(-9000)
        assertEquals(1, done)
    }

    @Test
    fun d43_whateverElseHappensEndsAHold() {
        val erase = laid(put(ArxHoldToConfirmState(), ArxHoldToConfirmOptions("Erase", onConfirm = { done++ })))
        val next = put(ArxButtonState(), ArxButtonOptions("Next"))
        val ends = listOf<() -> Unit>(
            { stage.turn(1) },
            { stage.turnTo(next) },
            { erase.enabled = false },
            { erase.hidden = true },
            { stage.remove(erase) },
        )
        for (end in ends) {
            stage.turnTo(erase)
            stage.pressDown()
            clock += 1000
            assertEquals(0f, erase.share) // Nobody looked at the clock in between
            end()
            clock += 9000
            stage.pressUp()
            assertEquals(0 to 0f, done to erase.share)
            erase.enabled = true
            erase.hidden = false
        }
        // A press of everything else is one, however long it is
        stage.turnTo(put(ArxToggleState(), ArxToggleOptions("Lamp", onChange = { done++ })))
        stage.pressDown()
        clock += 9000
        stage.pressUp()
        assertEquals(1, done)
    }

    @Test
    fun d43_aFingerSlidesItToTheEnd() {
        val off = laid(put(ArxSlideToConfirmState(), ArxSlideToConfirmOptions("Off", onConfirm = { done++ })))
        val way = off.wide - off.tall
        fun slide(vararg to: Float, end: Touch.Phase = Touch.Phase.Up) {
            off.touch(Touch(Touch.Phase.Down, 10f, 10f))
            to.forEachIndexed { i, share -> off.touch(Touch(Touch.Phase.Drag, 10f + share * way, 10f, share * way, 0f, i > 0)) }
            off.touch(Touch(end, 10f + to.last() * way, 10f, to.last() * way, 0f, true))
        }
        slide(0.5f, 0.99f)
        assertEquals(0 to "slide_further", done to off.refused?.id)
        slide(0.9f, end = Touch.Phase.Cancel) // The system took it away
        assertEquals(0 to 0f, done to off.at)
        slide(0.3f, 1.2f)
        assertEquals(1 to null, done to off.refused)
        slide(1f, 0.4f, 1f) // The end was the yes (62), and one is all that comes of one finger
        assertEquals(2 to null, done to off.refused)
        slide(1f, end = Touch.Phase.Cancel)
        assertEquals(3, done)
    }

    @Test
    fun d43_onlyConfirmWithTheKeyThatWasSeenDoesIt() {
        put(ArxHoldToConfirmState(), ArxHoldToConfirmOptions("Erase", onConfirm = { done++ }))
        put(ArxButtonState(), ArxButtonOptions("Next", onPress = { done += 10 }))
        val registry = stage.registry
        val key = registry.key
        assertEquals(Outcome.Unsupported, registry.operate("erase", Operation.Invoke(), key))
        assertEquals(Outcome.BadArguments, registry.operate("erase", Operation.Confirm))
        assertEquals(Outcome.BadArguments, registry.operate("erase", json("""{"op":"confirm"}""")))
        assertEquals(Outcome.BadArguments, registry.operate("erase", json("""{"op":"confirm","option":"x","key":"$key"}""")))
        assertEquals(Outcome.Unsupported, registry.operate("next", Operation.Confirm, key))
        assertEquals(0, done)
        assertEquals(Outcome.Done, registry.operate("erase", json("""{"op":"confirm","key":"$key"}""")))
        assertEquals(1, done)
        stage.newPage()
        assertEquals(Outcome.Stale, registry.operate("erase", Operation.Confirm, key))
        stage.find("erase")!!.enabled = false
        assertEquals(Outcome.NoEffect, registry.operate("erase", Operation.Confirm, registry.key))
        assertEquals(1, done)
    }

    @Test
    fun d44_anotherTextHasToBeReadAgainAlsoAfterTheActivityWasMadeAgain() {
        val long = "Bring the boat back. ".repeat(60)
        fun options(text: String) = ArxReadFirstOptions(text = text, button = "Yes", onConfirm = { done++ })
        val terms = laid(put(ArxReadFirstState(), options(long)))
        assertFalse(terms.isRead)
        stage.focus(terms, 0, true)
        stage.turn(10_000)
        assertTrue(terms.isRead)
        fun again(text: String) = laid(ArxReadFirstState().apply {
            restore(terms.save()!!)
            restored = true
            stage = this@FourthRoundTest.stage
            take(options(text))
        })
        assertTrue(again(long).isRead)
        assertFalse(again("$long.").isRead)
        val key = stage.registry.key
        terms.take(options("$long."))
        laid(terms)
        assertFalse(terms.isRead)
        assertEquals(Outcome.Stale, stage.registry.operate("yes", Operation.Confirm, key))
        assertEquals(0, done)
    }

    // --- 55: dates, and what counts time

    @Test
    fun d55_theDayThatWasWantedComesBackAlsoIfTheAppHasTheDate() {
        var date = "2026-01-31"
        val told = mutableListOf<String>()
        fun options() = ArxDateFieldOptions("Day", value = date, order = DateOrder.YearMonthDay, onChange = { text, _ ->
            date = text
            told += text
        })
        val day = put(ArxDateFieldState(), options())
        stage.focus(day, 1, true)
        repeat(2) {
            stage.turn(1)
            day.take(options()) // As each composition does
        }
        assertEquals(listOf("2026-02-28", "2026-03-31"), told)
        // Another date from the app is another one
        date = "2026-02-28"
        day.take(options())
        stage.turn(1)
        assertEquals("2026-03-28", day.value)
    }

    @Test
    fun d55_anEmptyDateIsSetToWhatOthersSay() {
        val day = put(ArxDateFieldState(), ArxDateFieldOptions("Day", today = "2026-12-28", allowEmpty = true), Values.Own)
        assertEquals("", day.value)
        assertEquals(Outcome.Done, stage.registry.operate("day-day", Operation.Set(5f)))
        assertEquals("2026-12-05", day.value)
        day.clear()
        assertEquals("" to null, day.value to day.whyNot())
    }

    @Test
    fun d55_aYearThatIsTypedShowsBeforeItIsOne() {
        val day = put(ArxDateFieldState("2026-12-28"), ArxDateFieldOptions("Day"), Values.Own)
        stage.focus(day, 2, true)
        fun year() = day.pieces(true).last().text
        for (letter in listOf("1", "9", "8")) assertTrue(stage.type(letter))
        assertEquals("198" to "2026-12-28", year() to day.value)
        assertTrue(stage.erase())
        assertEquals("19", year())
        stage.type("8")
        stage.type("7")
        assertEquals("1987" to "1987-12-28", year() to day.value)
    }

    @Test
    fun d55_whatCountsTimeGoesByTheClockThatItWasGiven() {
        val told = mutableListOf<String>()
        val given = { clock }
        val tea = put(ArxCountdownState(), ArxCountdownOptions("Tea", length = 5000, clock = given, onDone = { told += "tea" }))
        val lap = put(ArxStopwatchState(), ArxStopwatchOptions("Lap", clock = given))
        val still = put(ArxStopwatchState(), ArxStopwatchOptions("Still"))
        clock += 4999
        listOf(tea, lap, still).forEach { it.tick() }
        assertEquals(Triple(1L, 4999L, 0L), Triple(tea.remaining, lap.elapsed, still.elapsed))
        assertEquals("Tea, 1 second left" to "Lap, 4 seconds", tea.reads to lap.reads)
        clock += 100_000
        repeat(3) { tea.tick() }
        assertEquals(listOf("tea") to "Tea, time is up", told to tea.reads)
        lap.stop()
        clock += 5000
        lap.tick()
        assertEquals(104_999L to "Lap, 1 minute, 44 seconds, paused", lap.elapsed to lap.reads)
        tea.setLength(200_000)
        assertEquals(90_001L, tea.remaining)
        tea.reset()
        assertEquals(200_000L, tea.remaining)
        // Made with nothing left, it was over before
        put(ArxCountdownState(), ArxCountdownOptions(length = 5, elapsed = 5, clock = given, onDone = { told += "late" })).tick()
        assertEquals(1, told.size)
    }

    @Test
    fun d55_timeThatWentWhileTheActivityWasMadeAgainCounts() {
        val options = ArxStopwatchOptions("Lap", clock = { clock })
        val lap = put(ArxStopwatchState(), options)
        clock += 3000
        val saved = lap.save()!!
        fun again() = ArxStopwatchState().apply {
            restore(saved)
            restored = true
            take(options)
        }
        clock += 2000
        assertEquals(5000L, again().elapsed)
        clock = 7 // The device was started again
        assertEquals(3000L, again().elapsed)
    }

    @Test
    fun d55_lengthsAreReadOutAsTheCatalogueSays() {
        val lap = put(ArxStopwatchState(), ArxStopwatchOptions())
        for (one in Catalogue.read("cases/dates.json").records("shown")) assertEquals(one.text("read"), lap.spoken(one.text("ms").toLong() / 1000))
    }

    // --- 45, 46: charts and logs

    @Test
    fun d45_aChartThatWasOnItsLastPointFollows() {
        val told = mutableListOf<Int>()
        fun points(vararg names: String) = names.map { ChartPoint(it, 1f) }
        val heat = put(ArxBarChartState(), ArxBarChartOptions("Heat", points = points("a", "b"), onChange = { told += it }), Values.Own)
        heat.setPoints(points("a", "b", "c"))
        assertEquals(2, heat.point)
        stage.focus(heat, 0, true)
        stage.turn(-1)
        // It is by the id that it stays, also after the activity was made again
        val again = ArxBarChartState().apply {
            restore(heat.save()!!)
            restored = true
            take(ArxBarChartOptions("Heat", points = points("0", "a", "b", "c")), Values.Own)
        }
        assertEquals("b" to listOf(1), again.points[again.point].label to told)
        // What isn't a number is a hole, and counted as one
        heat.setPoints(listOf(ChartPoint("a", 2f), ChartPoint("b", Float.NaN)))
        assertEquals("Heat: 1 point, 2, 1 not known", heat.reads)
    }

    @Test
    fun d46_anAppCanKeepTheLinesItself() {
        fun options(vararg lines: String) = ArxLogViewOptions("Log", lines = lines.asList(), rows = 2)
        val log = put(ArxLogViewState(), options("a", "b", "c"))
        fun ids() = stage.registry.list().single().items.map { it.id }
        log.take(options("a", "b", "c", "d"))
        assertEquals(listOf("line-1", "line-2", "line-3", "line-4"), ids())
        stage.focus(log, 0, true)
        stage.turn(-1)
        log.take(options("c", "d", "e")) // The oldest went
        assertEquals(listOf("line-3", "line-4", "line-5") to 1, ids() to log.unseen)
        log.take(options("x"))
        assertEquals(listOf("line-6") to true, ids() to log.follows)
        log.take(options())
        assertEquals(0, log.count)
    }

    // --- 52, 56: what nobody else gets

    @Test
    fun d52_nothingSaysWhatIsEnteredNorHowMuch() {
        val told = mutableListOf<String>()
        val door = put(ArxPinPadState(), ArxPinPadOptions("Door", digits = 4, tries = 2, onDone = { told += it }))
        stage.registry.operate("door", Operation.Invoke())
        fun all() = listOf(
            stage.registry.document(About("door")).toString(),
            "${door.voice()} ${door.voices().map { it.label to it.state }} ${door.save()} $door ${door.options}".replace(Regex("@[0-9a-f]+|Function\\w*<[^>]*>|\\$\\\$Lambda[^,)]*"), ""),
        )
        val before = all()
        for (digit in listOf("7", "3", "7")) {
            assertTrue(stage.type(digit))
            assertEquals(before, all())
        }
        stage.turn(5)
        assertEquals(before, all())
        stage.type("1")
        assertEquals(listOf("7371"), told)
        assertTrue(ArxPinPadState::class.members.none { it.name == "entered" })
    }

    @Test
    fun d52_triesAreKeptAndNoTimeUnlocksIt() {
        val door = put(ArxPinPadState(), ArxPinPadOptions("Door", tries = 2))
        door.wrong()
        assertEquals(1, door.triesLeft)
        val again = ArxPinPadState().apply {
            restore(door.save()!!)
            take(door.options)
        }
        again.wrong()
        assertTrue(again.isLocked)
        again.unlock()
        assertEquals(2, again.triesLeft)
    }

    @Test
    fun d56_aCodeSaysThatItIsOneAndNotWhatIsInIt() {
        val wifi = put(ArxQrCodeState(), ArxQrCodeOptions("Guests", text = "WIFI:T:WPA;S:Attic;P:hunter2;;"))
        assertEquals("Guests, QR code", wifi.reads)
        assertFalse("${wifi.options} $wifi ${wifi.voice()} ${wifi.save()}".contains("hunter2"))
        assertFalse(wifi.setText("x".repeat(300)))
        assertEquals("Guests, Too long" to null, wifi.reads to wifi.code)
    }

    // --- 48, 49, 51: values that an app has

    @Test
    fun anAppThatDoesntTakeOverAChangeUndoesIt() {
        val units = listOf(StepperUnit("C"), StepperUnit("F", factor = 0.5555556f, offset = -17.77778f))
        val heat = put(ArxStepperState(), ArxStepperOptions("Heat", value = 20f, units = units))
        val play = put(ArxTransferListState(), ArxTransferListOptions("Play", items = listOf(TransferItem(label = "A"))))
        val tags = put(ArxTagFieldState(), ArxTagFieldOptions("Tags", tags = listOf("a")))
        val tree = put(ArxTreeState(), ArxTreeOptions("Tree", nodes = listOf(TreeNode(label = "A"), TreeNode(label = "B", parent = "a"))))
        fun operate(id: String, operation: Operation) = assertEquals(id, Outcome.Done, stage.registry.operate(id, operation))
        operate("heat", Operation.Nudge(1))
        operate("heat-unit", Operation.Select("f"))
        operate("play-available", Operation.Select("a"))
        operate("tags-add", Operation.Invoke("b"))
        operate("tree-open-a", Operation.Flip(true))
        operate("tree", Operation.Select("b"))
        assertEquals("b", tree.chosen)
        for (one in listOf(heat, play, tags, tree)) sayAgain(one)
        assertEquals(20f, heat.value)
        assertEquals("f", heat.unit) // Nothing was said about the unit, nor about what is open
        assertTrue(tree.isOpen("a"))
        assertEquals(Triple(emptyList<String>(), listOf("a"), ""), Triple(play.chosen, tags.tags, tree.chosen))
    }

    private fun <O : Any> sayAgain(one: ComponentState<O>) = one.take(one.options)

    // --- 54: what stands between two parts

    @Test
    fun d54_partsAreJoinedByWords() {
        val one = put(ArxStatState(), ArxStatOptions("Outside", "7", unit = "\u00B0", change = "+2"))
        assertEquals("Outside, 7\u00B0, +2", one.reads)
        assertEquals("Delete it? It is gone. Yes", one.sentences("Delete it?", "", "It is gone", "Yes"))
        assertEquals("", one.joined())
        stage.words = { word, with -> if (word == Word.Joined) "${with[1]} / ${with[0]}" else word.inEnglish(with) }
        assertEquals("+2 / 7\u00B0 / Outside", one.reads)
    }

    // --- Skins

    @Test
    fun aSkinThatWasMadeCanBeLoaded() {
        val file = Catalogue.read("seeds/examples/harbour.skin.json")
        val skins = Skin.allFrom(file.toString())
        assertEquals(listOf("harbour_dark", "harbour_light"), skins.map { it.id })
        for (skin in skins) assertEquals(null, hardToRead(skin))
        // One that was made before the fourth round lacks something, and says what
        val first = file.records("skins").first()
        val anywhere = first.getValue("anywhere").jsonObject
        val old = JsonObject(first + ("anywhere" to JsonObject(anywhere - "focus_glow")))
        assertEquals("harbour_dark.anywhere.focus_glow is missing. An older arxenal-skin made this file: make it again with that of this kit", runCatching { Skin.from(old) }.exceptionOrNull()?.message)
        val none = JsonObject(first + ("anywhere" to JsonObject(anywhere + ("focus_glow" to JsonNull))))
        assertEquals(null, Skin.from(none).anywhere.focusGlow)
    }

    @Test
    fun dataSaysWhatIsNew() {
        fun options(text: String) = (Blueprint.of(json(text)).on(Stage(), null) {} as ComponentState<*>).options
        val clock = options("""{"component":"countdown","length":5000,"at":7}""") as ArxCountdownOptions
        assertEquals(5000L to 7L, clock.length to clock.clock?.invoke())
        assertEquals(DateOrder.MonthDayYear, (options("""{"component":"date_field","order":"month_day_year"}""") as ArxDateFieldOptions).order)
        val told = mutableListOf<Event>()
        Blueprint.of(json("""{"component":"tag_field","label":"T","on_change":true}""")).on(stage, null, told::add)
        stage.registry.operate("t-add", Operation.Invoke("x"))
        assertEquals(JsonArray(listOf(JsonPrimitive("x"))), told.single().args.single())
    }
}
