package net.arxenal

import androidx.compose.ui.graphics.Color
import net.arxenal.math.Ipv4Kind
import net.arxenal.math.KeyLayout
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * The decisions 16 to 27 of `docs/catalogue-round-2.md`, and the same kind of fault elsewhere: what is known by its number
 * and not by what it is, what is told back rounded, what can't come back, and what can leave its range.
 */
class SecondRoundTest {
    private val stage = Stage()
    private val all get() = stage.registry

    private fun <O : Any, S : ComponentState<O>> put(state: S, options: O, values: Values = Values.Said): S {
        state.stage = stage
        state.take(options, values)
        stage.add(state)
        val extent = state.measure(if (state.width == Width.Natural) null else stage.metrics.column.value)
        state.wide = extent.w
        state.tall = extent.h
        return state
    }

    private fun find(id: String) = all.list().find { it.id == id }

    private fun data(text: String) = Json.parseToJsonElement(text).jsonObject

    @Test
    fun d16_aFlipSaysWhichWayAlsoAsData() {
        val pump = put(ArxToggleState(), ArxToggleOptions("Pump"))
        assertEquals(Outcome.BadArguments, all.operate("pump", data("""{"op":"flip"}""")))
        assertEquals(Outcome.BadArguments, all.operate("pump", data("""{"op":"flip","on":"true"}""")))
        assertEquals(Outcome.Done, all.operate("pump", data("""{"op":"flip","on":true}""")))
        assertEquals(Outcome.Done, all.operate("pump", data("""{"op":"flip","on":true}""")))
        assertTrue(pump.on)
        assertEquals(Outcome.Stale, all.operate("pump", data("""{"op":"flip","on":false,"key":"main#77"}""")))
        assertTrue(pump.on)
    }

    @Test
    fun d17_onlyTheLastToastWaits() {
        put(ArxButtonState(), ArxButtonOptions("Under"))
        val closed = mutableListOf<String>()
        fun toast(name: String) = ArxToastState(ArxToastOptions(name, action = name)).also { it.onClosed { closed += name } }
        stage.show(toast("One"))
        stage.turn(1)
        stage.turn(1)
        stage.show(toast("Two"))
        stage.show(toast("Three"))
        assertEquals(listOf("Two"), closed) // Nobody will see it, and whoever showed it hears that
        assertEquals(listOf("under", "one"), all.list().map { it.id })
        stage.turn(-1) // Leaves it
        assertEquals(listOf("under", "three"), all.list().map { it.id })
        assertEquals(listOf("Two", "One"), closed)
    }

    @Test
    fun d18_aPickerThatIsToldWhatItSaidKeepsItsFinerNumbers() {
        var told = listOf<Int>()
        val picker = ArxColorPickerState()
        fun options(hue: Int, saturation: Int, light: Int, alpha: Int) = ArxColorPickerOptions(
            "Accent",
            hue = hue,
            light = light,
            saturation = saturation,
            alpha = alpha,
            layout = ColorLayout.Square,
            onChange = { _, h, s, l, a -> told = listOf(h, s, l, a) },
        )
        put(picker, options(210, 60, 60, 80))
        picker.setRgba(0x3D9BFFCC)
        val exact = picker.rgba
        assertEquals(0x3D9BFFCCL, exact)
        picker.take(options(picker.hue, picker.saturation, picker.light, picker.alpha))
        assertEquals(exact, picker.rgba)
        // Step by step it doesn't stand still, whatever is rounded on the way
        stage.turn(1)
        stage.press()
        for (i in 1..10) {
            stage.turn(-1)
            picker.take(options(told[0], told[1], told[2], told[3]))
        }
        assertEquals(56f, find("accent-saturation")!!.value)
        picker.take(options(10, 20, 30, 40)) // Something else is so at once
        assertEquals(listOf(10, 20, 30, 40), listOf(picker.hue, picker.saturation, picker.light, picker.alpha))
    }

    @Test
    fun d19_thePageIsAnotherOnlyWhenNothingIsLeft() {
        val page = put(ArxPageState(), ArxPageOptions("One"))
        val beside = put(ArxButtonState(), ArxButtonOptions("Beside"))
        val key = all.key
        stage.remove(page)
        assertEquals(key, all.key)
        stage.remove(beside)
        assertFalse(key == all.key)
        // An app that says which page it is does so alone
        stage.newPage()
        val told = put(ArxButtonState(), ArxButtonOptions("Two"))
        val now = all.key
        stage.remove(told)
        assertEquals(now, all.key)
    }

    @Test
    fun d20_backOfOthersClosesAlsoWhatIsHeldAndSaysSoOnlyThen() {
        val stays = ArxDialogState(ArxDialogOptions("Sure?", buttons = listOf(ArxDialogButton("Yes")), canLeave = false))
        stage.show(stays)
        assertEquals(Outcome.Unknown, all.operate("back", Operation.Invoke()))
        assertTrue(stays in stage.floating)
        stays.close()
        var closed = 0
        stage.show(ArxColorWellState().let { well -> ArxSheetState(ArxSheetOptions("Lamp", onClosed = { closed++ }), listOf(well)) })
        assertEquals(Outcome.Done, all.operate("back", Operation.Invoke()))
        assertEquals(1, closed)
        // The picker of a colour well is held from the start
        val well = put(ArxColorWellState(), ArxColorWellOptions("Glow"))
        well.open()
        assertTrue(stage.held)
        assertEquals(Outcome.Done, all.operate("back", Operation.Invoke()))
        assertEquals(1, all.contexts.size)
    }

    @Test
    fun d22_aLatePauseDoesntPlay() {
        val told = mutableListOf<Boolean>()
        val song = put(ArxNowPlayingState(), ArxNowPlayingOptions("Song", transport = ArxTransportOptions(playing = true, onPlay = { told += it })))
        assertTrue(find("player-play")!!.on)
        song.setPlaying(false)
        assertEquals(Outcome.Done, all.operate("player-play", Operation.Flip(false)))
        assertEquals(Outcome.Unsupported, all.operate("player-play", Operation.Invoke()))
        assertTrue(told.isEmpty() && !song.transport.playing)
    }

    @Test
    fun d23_whatIsChosenAndWhatTheDialIsOnStayWhatTheyAre() {
        fun three(vararg names: String) = names.map { Choice(it) }
        // Of a component that has its own value
        val period = put(ArxSegmentedState(1), ArxSegmentedOptions("Period", choices = three("Day", "Week")), Values.Own)
        stage.focus(period, 1)
        period.take(ArxSegmentedOptions("Period", choices = three("Hour", "Day", "Week")), Values.Own)
        assertEquals(2, period.chosen)
        assertEquals(2, stage.focusedStop)
        val output = put(ArxSelectState(0), ArxSelectOptions("Output", choices = three("Speaker")), Values.Own)
        output.take(ArxSelectOptions("Output", choices = three("Phone", "Speaker")), Values.Own)
        assertEquals(1, output.chosen)
        val brew = put(ArxWheelState(1), ArxWheelOptions("Brew", items = listOf("Filter", "Lungo")), Values.Own)
        brew.take(ArxWheelOptions("Brew", items = listOf("Cold", "Filter", "Lungo")), Values.Own)
        assertEquals(2, brew.chosen)
        val rooms = put(ArxCarouselState(1), ArxCarouselOptions("Rooms"), Values.Own)
        rooms.take(listOf("Kitchen", "Hall"))
        rooms.take(listOf("Attic", "Kitchen", "Hall"))
        assertEquals(2, rooms.now)
        // A button that comes before the one that the dial is on
        var skipped = 0
        val player = put(ArxTransportState(), ArxTransportOptions(onPlay = {}))
        stage.focus(player, 0)
        player.take(ArxTransportOptions(onPlay = {}, onPrevious = { skipped++ }))
        stage.press()
        assertTrue(player.playing && skipped == 0)
        val fan = put(ArxRadialState(), ArxRadialOptions("Fan", items = listOf(ArxListItem("Off"), ArxListItem("On"))))
        stage.focus(fan, 1)
        fan.take(ArxRadialOptions("Fan", items = listOf(ArxListItem("Auto"), ArxListItem("Off"), ArxListItem("On"))))
        assertEquals(2, stage.focusedStop)
        val paint = put(ArxSwatchesState("#f00"), ArxSwatchesOptions(colors = listOf(Swatch("#f00"))), Values.Own)
        stage.focus(paint, 0)
        paint.take(ArxSwatchesOptions(colors = listOf(Swatch("#00f"), Swatch("#f00"))), Values.Own)
        assertTrue(paint.chosen == 1 && stage.focusedStop == 1)
    }

    @Test
    fun d23_aDialogsButtonsStayTheOnesTheyWere() {
        var deleted = 0
        fun ask(vararg names: String) = ArxDialogOptions("Sure?", buttons = names.map { name -> ArxDialogButton(name) { if (name == "Delete") deleted++ } })
        val dialog = ArxDialogState(ask("Keep", "Archive"))
        stage.show(dialog)
        assertEquals("archive", stage.focused?.id)
        dialog.take(ask("Keep", "Delete", "Archive"))
        assertEquals("archive", stage.focused?.id)
        assertEquals(listOf("keep", "delete", "archive", "back"), all.list().map { it.id })
        stage.press()
        assertEquals(0, deleted)
    }

    @Test
    fun d23_aListStaysWithItsRowThroughASearchAndARestart() {
        val names = mutableListOf("Ada", "Ben", "Cleo", "Dora")
        val picked = mutableListOf<String>()
        fun options() = ArxListOptions("Mail", count = names.size, item = { ArxListItem(names[it]) }, onPick = { picked += names[it] })
        val mail = put(ArxListState(), options())
        mail.show(2)
        mail.showOnly { "a" in it.label } // Cleo isn't there now
        assertEquals(2, mail.count)
        mail.showOnly(null)
        assertEquals("Cleo", names[mail.now])
        // The rows changed, and nobody said so yet: a press is still for the row that was there
        names.add(0, "New")
        mail.setCount(names.size)
        stage.focus(mail, hold = true)
        stage.press()
        assertEquals(listOf("Cleo"), picked)
        // Made again with other rows
        val again = ArxListState().apply {
            restore(mail.save()!!)
            restored = true
        }
        names.add(0, "Newer")
        put(again, options())
        assertEquals("Cleo", names[again.now])
        // All gone and back again, as while something loads
        val key = all.key
        val before = names.toList()
        names.clear()
        mail.setCount(0)
        names += before
        mail.setCount(names.size)
        assertEquals("Cleo", names[mail.now])
        assertEquals(key, all.key)
    }

    // An operation that comes between the change and the next frame is checked, too
    @Test
    fun d23_whatWasMeantForARowThatIsGoneIsRefusedBeforeAnybodyNoticed() {
        val names = mutableListOf("Ada", "Ben", "Cleo")
        var picked = -1
        put(ArxListState(), ArxListOptions("Mail", count = 3, item = { ArxListItem(names[it]) }, onPick = { picked = it })).show(1)
        val key = all.key
        names[1] = "Dora"
        // The app gives no sign, and what the list knows of its rows is what it was told last
        (stage.find("mail") as ArxListState).setCount(3)
        assertEquals(Outcome.Stale, all.operate("mail", Operation.Select(), key))
        assertEquals(-1, picked)
    }

    @Test
    fun d24_aMinuteThatNobodyTouched() {
        val told = mutableListOf<Pair<Int, Int>>()
        val wake = put(ArxTimePickerState(), ArxTimePickerOptions("Wake", hour = 7, minute = 57, step = 5, onChange = { h, m -> told += h to m }))
        // A finger that puts the wheel back where it was
        wake.touch(Touch(Touch.Phase.Down, 200f, 60f))
        wake.tapped(10f, wake.tall / 2 + stage.theme.wheelPitch)
        assertEquals(listOf(8 to 57), told)
        assertEquals(57, wake.minute)
        assertEquals(Outcome.Done, all.operate("wake-minute", Operation.Set(57f)))
        assertEquals(57, wake.minute)
        val again = ArxTimePickerState().apply { restore(wake.save()!!) }
        assertEquals(57, again.minute)
        // The ends of a range too
        val heat = mutableListOf<Pair<Float, Float>>()
        put(ArxRangeSliderState(), ArxRangeSliderOptions("Heat", low = 19.3f, high = 23f, max = 30f, step = 0.5f, onChange = { a, b -> heat += a to b }))
        all.operate("heat-high", Operation.Nudge(1))
        assertEquals(19.3f, heat.single().first)
    }

    @Test
    fun d25_whatAPersonClosedStaysClosedUntilItIsNews() {
        val notice = put(ArxAlertState(), ArxAlertOptions("No network", canClose = true))
        all.operate("close-no-network", Operation.Invoke())
        assertTrue(notice.closed && !notice.hidden && all.list().isEmpty())
        notice.take(ArxAlertOptions("No network", canClose = true, tone = Tone.Danger))
        assertTrue(notice.closed)
        // Made again, it is still closed, but not if it says something else by then
        fun again(title: String) = ArxAlertState().apply {
            restore(notice.save()!!)
            restored = true
            take(ArxAlertOptions(title, canClose = true))
        }
        assertTrue(again("No network").closed)
        assertFalse(again("Disk full").closed)
        notice.take(ArxAlertOptions("Disk full", canClose = true))
        assertFalse(notice.closed)
        notice.take(ArxAlertOptions("No network", canClose = true)) // The same as before is news again
        assertFalse(notice.closed)
    }

    @Test
    fun d26_whatIsPassedInStaysInItsRange() {
        val song = put(ArxNowPlayingState(), ArxNowPlayingOptions("A", seconds = 215f, at = 215.4f, onSeek = {}))
        assertEquals(215f, find("player-position")!!.value)
        song.take(ArxNowPlayingOptions("A", seconds = 100f, at = 215.4f, onSeek = {}))
        assertEquals(100f, find("player-position")!!.value)
        assertEquals(5f, put(ArxRatingState(), ArxRatingOptions("Stars", value = 9)).value)
        assertEquals(100, put(ArxAlphaSliderState(), ArxAlphaSliderOptions("Tint", value = 140)).value)
        assertEquals(1f, put(ArxSignalState(), ArxSignalOptions(share = 7f)).share)
        assertEquals(0, put(ArxSignalState(), ArxSignalOptions(share = Float.NaN)).bars)
        val rooms = put(ArxCarouselState(), ArxCarouselOptions("Rooms", chosen = 9))
        rooms.take(listOf("A", "B"))
        assertEquals(1, rooms.now)
        assertEquals(80, put(ArxPortFieldState(), ArxPortFieldOptions("Port", value = FieldNumber(70000))).value.number)
        assertEquals(12, put(ArxCodeFieldState(), ArxCodeFieldOptions("Code", digits = 99)).stops)
        assertEquals(24, put(ArxPrefixFieldState(), ArxPrefixFieldOptions("Prefix", value = FieldNumber(99))).value.number)
    }

    // --- What fields say

    @Test
    fun aFieldSaysWhatAFormKnowsAboutIt() {
        val address = put(ArxIpv4FieldState(), ArxIpv4FieldOptions("Address", required = true, changed = true, now = "10.0.0.7"))
        val one = find("address")!!
        assertTrue(one.required && one.changed && one.now == "10.0.0.7" && one.whyNot?.id == "required" && !address.isValid)
        address.take(ArxIpv4FieldOptions("Address", value = "8.8.8.8", kind = Ipv4Kind.Private, required = true))
        assertEquals("Not private", address.whyNot()?.words)
        assertFalse(find("address")!!.changed)
        // With words of an app, and for a language of an app
        stage.reasonWords = { if (it == "not_private") "Nicht privat" else null }
        assertEquals("Nicht privat", address.whyNot()?.words)
        assertEquals("Not an IPv4 address", address.whyNot("x")?.words)
        // The second one is known by what it is as well
        val name = put(ArxTextFieldState(), ArxTextFieldOptions("Name", validate = { Verdict(it != "root", id = "taken", why = "Taken") }))
        assertTrue(name.setValue("ada") && !name.setValue("root"))
        assertEquals(Reason("taken", "Taken"), name.whyNot("root"))
        assertEquals(Outcome.BadArguments, all.operate("name", Operation.Set("root")))
        assertEquals("ada", name.value)
        assertEquals(Outcome.BadArguments, all.operate("name", Operation.Set())) // Nothing was said
        assertEquals("ada", name.value)
        assertEquals(Outcome.Done, all.operate("name", Operation.Set(""))) // The empty text empties it
        assertEquals("", name.value)
        assertEquals(Outcome.BadArguments, all.operate("name", Operation.Set(5f)))
    }

    @Test
    fun aSecretIsNowhereButInTheApp() {
        var told = ""
        val options = ArxSecretFieldOptions("Password", value = "hunter2", now = "hunter3", onChange = { told = it })
        val field = put(ArxSecretFieldState(), options)
        assertFalse("hunter" in options.toString())
        assertFalse("hunter" in "$field${field.options}${field.voice()}${field.voices()}")
        assertNull(field.save())
        assertEquals("", find("password")!!.now)
        assertFalse("hunter" in all.document(About("app")).toString() || "hunter" in all.list().toString())
        assertEquals(Outcome.Unsupported, all.operate("password", Operation.Set("x")))
        assertEquals(Outcome.Unsupported, all.operate("password", Operation.Invoke("x")))
        // While it is typed neither the text nor the keys are offered
        field.type()
        assertEquals(listOf("back"), all.list().map { it.id })
        (stage.focused as ArxKeyboardState).activate(0)
        assertEquals("hunter2a", told)
        assertFalse("hunter" in all.document(About("app")).toString())
        // Shown on the screen, it still isn't told
        field.show(true)
        assertFalse("hunter" in all.document(About("app")).toString() || "hunter" in "${field.voice()}")
    }

    @Test
    fun theKeyboardOfTheKitWritesIntoItsField() {
        val done = mutableListOf<String>()
        val name = put(ArxTextFieldState("Zo\u00EB"), ArxTextFieldOptions("Name", validate = { Verdict(it.length > 2, "Too short") }, onDone = { done += it }), Values.Own)
        name.type(1)
        assertTrue(name.typing)
        fun key(id: String) = assertEquals(id, Outcome.Done, all.operate("name-keyboard", Operation.Select(id)))
        key("shift")
        key("X")
        assertEquals("ZXo\u00EB", name.value)
        for (i in 1..2) key("delete")
        assertEquals("o\u00EB", name.value)
        key("done") // It says why, and stays
        assertTrue(name.typing && done.isEmpty())
        assertEquals(Outcome.BadArguments, all.operate("name-text", Operation.Set("no")))
        assertEquals(Outcome.Done, all.operate("name-text", Operation.Set("Ada")))
        key("!") // On another page
        key("done")
        assertTrue(!name.typing && done == listOf("Ada!"))
        // What is under the sheet goes away
        name.type()
        name.enabled = false
        assertTrue(!name.typing && all.contexts.size == 1)
    }

    @Test
    fun aCodeIsDoneWithItsLastDigitAndBytesOnlyWhenTheyAreAllThere() {
        val codes = mutableListOf<String>()
        val code = put(ArxCodeFieldState(), ArxCodeFieldOptions("Code", digits = 3, onDone = { codes += it }))
        code.tapped(code.stopBox(1).cx, code.stopBox(1).cy)
        fun key(field: String, id: String) = assertEquals(id, Outcome.Done, all.operate("$field-keyboard", Operation.Select(id)))
        for (digit in listOf("1", "2", "3")) key("code", digit)
        assertTrue(codes == listOf("123") && !code.typing)
        code.wrong()
        assertTrue(code.value.isEmpty() && code.whyNot()?.id == "not_right" && find("code")!!.whyNot?.words == "Not right")
        assertEquals(Outcome.Done, all.operate("code", Operation.Set("321")))
        assertTrue(code.isValid && codes == listOf("123", "321"))

        val bytes = mutableListOf<String>()
        val key = put(ArxHexFieldState("c0ff"), ArxHexFieldOptions("Key", bytes = 2, onChange = { bytes += it }), Values.Own)
        key.tapped(key.stopBox(1).cx, key.stopBox(1).cy)
        key("key", "e") // Over what was there
        key("key", "delete")
        key("key", "done")
        assertTrue(key.typing && bytes.isEmpty() && key.value == "c0ff")
        key("key", "a")
        key("key", "done")
        assertEquals(listOf("c0af"), bytes)
        key.tapped(key.stopBox(0).cx, key.stopBox(0).cy)
        key("key", "0")
        stage.back()
        assertEquals("c0af", key.value) // As it was
    }

    @Test
    fun aHalfEnteredCodeSurvivesWhatTheAppSaysOfOtherThings() {
        val code = ArxCodeFieldState()
        put(code, ArxCodeFieldOptions("Code", digits = 3, onDone = {}), Values.Own)
        stage.turn(1)
        stage.press()
        stage.turn(5)
        code.take(ArxCodeFieldOptions("Code", digits = 3, changed = true, onDone = {}), Values.Own) // Composed again
        assertEquals("Code: 4--", find("code")!!.label)
        val again = ArxCodeFieldState().apply {
            restore(code.save()!!)
            restored = true
            take(ArxCodeFieldOptions("Code", digits = 3), Values.Own)
        }
        assertEquals("4--", again.whole)
        code.take(ArxCodeFieldOptions("Code", digits = 3, value = "777"))
        assertEquals("777", code.value)
    }

    @Test
    fun aHueStaysWhereAColourHasNone() {
        val glow = put(ArxChannelsState("#3d9bff"), ArxChannelsOptions("Glow", space = ColorSpace.Hsv), Values.Own)
        val hue = glow.channel(0)
        all.operate("glow-value", Operation.Set(0f))
        assertEquals("#000000", glow.value)
        glow.take(ArxChannelsOptions("Glow", value = "#000000", space = ColorSpace.Hsv)) // The app says what it was told
        assertEquals(hue, glow.channel(0))
        all.operate("glow-value", Operation.Set(100f))
        assertEquals("#3d9bff", glow.value)
        val again = ArxChannelsState().apply {
            restore(glow.save()!!)
            restored = true
            take(ArxChannelsOptions(space = ColorSpace.Hsv), Values.Own)
        }
        assertEquals(glow.value to glow.channel(0), again.value to again.channel(0))
    }

    @Test
    fun aColourWellTellsEachStepAndFollowsTheApp() {
        val told = mutableListOf<String>()
        val glow = put(ArxColorWellState("#ff0000"), ArxColorWellOptions("Glow", onChange = { text, _ -> told += text }), Values.Own)
        glow.open()
        stage.turn(1)
        assertEquals(listOf("#ff1100"), told)
        assertEquals(0xFF1100FF, glow.rgba)
        glow.setValue("#00ff00") // While it is open
        assertEquals(120f, find("glow-picker-hue")!!.value)
        assertEquals(Outcome.Done, all.operate("glow-done", Operation.Invoke()))
        assertEquals("#00ff00", glow.value)
        glow.open()
        glow.hidden = true
        assertEquals(1, all.contexts.size)
    }

    @Test
    fun aKeyboardStaysOnTheKeyForPages() {
        val keys = put(ArxKeyboardState(), ArxKeyboardOptions())
        val page = all.list().single().items.indexOfFirst { it.id == "page" }
        stage.focus(keys, page)
        stage.press()
        assertEquals("page", all.list().single().items[stage.focusedStop].id)
        stage.press()
        assertEquals("page", all.list().single().items[stage.focusedStop].id)
        assertEquals(KeyLayout.Text, keys.layout)
    }

    @Test
    fun theColourOfAPickerIsWhatItWasGiven() {
        assertEquals(Color(0xFF3D9BFF), ArxColorPickerState().also { put(it, ArxColorPickerOptions(saturation = 100, alpha = 100)) }.apply { setRgba(0x3D9BFF80) }.color)
    }
}
