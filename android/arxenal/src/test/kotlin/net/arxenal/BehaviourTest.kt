package net.arxenal

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import java.time.LocalDate
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** What the kit does, without a screen. Most of it is what the tests of the original check too. */
class BehaviourTest {
    private val stage = Stage()
    private val all get() = stage.registry

    private fun <O : Any, S : ComponentState<O>> put(state: S, options: O, parent: Component? = null): S {
        state.stage = stage
        state.take(options)
        stage.add(state, parent)
        // As large as it wants to be, for what is under a finger
        val extent = state.measure(if (state.width == Width.Natural) null else stage.metrics.column.value)
        state.wide = extent.w
        state.tall = extent.h
        return state
    }

    private fun find(id: String): Affordance? = all.list().find { it.id == id }

    private fun Component.tap(stop: Int = 0) = stopBox(stop).let { tapped(it.cx, it.cy) }

    private fun Component.drag(x: Float, y: Float, dx: Float, dy: Float) {
        touch(Touch(Touch.Phase.Down, x, y))
        var dragging = false
        for (i in 1..10) {
            val part = i / 10f
            if (touch(Touch(Touch.Phase.Drag, x + dx * part, y + dy * part, dx * part, dy * part, dragging, i * 100L))) dragging = true
        }
        touch(Touch(if (dragging) Touch.Phase.Up else Touch.Phase.Cancel, x + dx, y + dy, dx, dy, dragging, 1200))
    }

    @Test
    fun text() {
        val face = PlainFace(26f)
        assertEquals("Volume", face.fit("Volume", 1000f))
        val cut = face.fit("A label that is much too long", 120f)
        assertTrue(cut.length < 29 && face.width(cut) <= 121)
        val lines = face.wrap("One two three four five six seven eight nine ten", 160f, 2)
        assertEquals(2, lines.size)
        assertTrue(lines.all { face.width(it) <= 161 })
        assertEquals(listOf("Two lines", "of text."), face.wrap("Two lines\nof text.", 900f, 9))
        assertEquals("21.5\u00B0", numberText(21.5f, 0.5f, "\u00B0"))
        assertEquals("21", numberText(21f, 1f))
        assertEquals("5 min", numberText(5f, 1f, "min"))
        assertEquals("-0.25", numberText(-0.25f, 0.05f))
        assertEquals("0", numberText(-0.2f, 1f))
        assertEquals("living-room", idOf("Living room"))
        assertEquals("", idOf("\u00E9"))
        assertEquals("AB", initials("ada byron king"))
        assertEquals("1:05", clockText(65f))
    }

    @Test
    fun touchAndDial() {
        var presses = 0
        var lit = false
        var volume = 0f
        var day = -1
        val go = put(ArxButtonState(), ArxButtonOptions("Go", onPress = { presses++ }))
        val light = put(ArxToggleState(), ArxToggleOptions("Light", onChange = { lit = it }))
        val loud = put(ArxSliderState(), ArxSliderOptions("Volume", value = 40f, onChange = { volume = it }))
        val days = put(
            ArxSegmentedState(),
            ArxSegmentedOptions("Period", choices = listOf(Choice("Day"), Choice("Week"), Choice("Month")), onChange = { day = it }),
        )
        go.tap()
        assertTrue(presses == 1 && stage.focused === go && !stage.showsFocus)
        light.tap()
        assertTrue(lit && light.on)
        stage.tappedBeside() // No mark to be seen: nothing
        assertTrue(lit)
        stage.turn(1)
        assertTrue(stage.focused === loud && !stage.held && stage.showsFocus)
        stage.tappedBeside() // Nor now: this dial can be pressed
        assertFalse(stage.held)
        stage.dialTurnsOnly = true
        stage.tappedBeside() // The mark says what a tap is for
        assertTrue(stage.held)
        stage.turn(3)
        assertEquals(43f, volume)
        stage.tappedBeside()
        assertFalse(stage.held)
        stage.turn(1)
        assertTrue(stage.focused === days && stage.focusedStop == 0)
        stage.turn(2)
        stage.press()
        assertTrue(day == 2 && days.chosen == 2)
        assertFalse(stage.turn(5)) // The end
        assertEquals(2, stage.focusedStop)
        days.tap(1)
        assertEquals(1, day)

        stage.focus(loud, hold = true)
        assertTrue(stage.back() && !stage.held)
        assertFalse(stage.back())

        loud.drag(loud.wide / 2, loud.tall - 15, 60f, 0f)
        assertTrue("$volume", volume in 55f..80f)
        go.enabled = false
        go.tap()
        assertEquals(1, presses)
        go.enabled = true
        stage.focus(go)
        go.loading = true
        go.tap()
        stage.press()
        assertEquals(1, presses)
        assertEquals(Outcome.NoEffect, all.operate("go", Operation.Invoke()))
    }

    @Test
    fun aHeldValueStaysHeldHoweverLongNobodyTurns() {
        put(ArxButtonState(), ArxButtonOptions("Go"))
        val loud = put(ArxSliderState(), ArxSliderOptions("Volume"))
        stage.focus(loud, hold = true)
        assertTrue(stage.held) // Nothing here has a clock that could end this
        stage.press()
        assertFalse(stage.held)
    }

    @Test
    fun oneValueNeedsNoPress() {
        var value = 0f
        val heat = put(ArxDialState(), ArxDialOptions("Heat", value = 20f, min = 5f, max = 30f, step = 0.5f, onChange = { value = it }))
        stage.turn(2)
        assertEquals(21f, value)
        assertTrue(stage.held && !stage.canGoBack && !stage.back())
        stage.tappedBeside()
        assertTrue(stage.held)
        // Along the arc on the left
        val middle = heat.wide / 2
        val radius = middle * 0.95f
        var dragging = false
        for (i in 0 until 12) {
            val x = circleX(middle, radius, 270f + i * 5)
            val y = circleY(middle, radius, 270f + i * 5)
            val startX = circleX(middle, radius, 270f)
            dragging = heat.touch(Touch(Touch.Phase.Drag, x, y, x - startX, y - middle, dragging)) || dragging
        }
        assertTrue("$value", value in 13f..17f)
    }

    @Test
    fun ranges() {
        var low = 0f
        var high = 0f
        val comfort = put(ArxRangeSliderState(), ArxRangeSliderOptions("Comfort", low = 19f, high = 23f, min = 10f, max = 30f, onChange = { a, b ->
            low = a
            high = b
        }))
        val count = put(ArxNumberState(), ArxNumberOptions("Servings", value = 4f, min = 1f, max = 6f))
        val stars = put(ArxRatingState(), ArxRatingOptions("Stars", value = 2))
        stage.press()
        assertTrue(stage.focused === comfort)
        stage.press()
        stage.turn(-2)
        assertTrue(low == 17f && high == 23f)
        stage.press()
        stage.turn(1)
        assertTrue(low == 17f && high == 24f)
        stage.press()
        assertFalse(stage.held)
        comfort.set(28f, 12f)
        assertTrue(comfort.low == 28f && comfort.high == 28f)

        count.tapped(count.wide - 20, count.tall / 2)
        assertEquals(5f, count.value)
        count.nudge(9)
        assertEquals(6f, count.value)
        stars.tapped(stars.wide - 10, stars.tall / 2)
        assertEquals(5f, stars.value)
        stars.tapped(stars.wide - 10, stars.tall / 2)
        assertEquals(4f, stars.value)
    }

    @Test
    fun setFromCodeDoesNotCallBack() {
        var told = 0
        val loud = put(ArxSliderState(), ArxSliderOptions("Volume", step = 5f, onChange = { told++ }))
        loud.setValue(42f)
        assertEquals(42f, loud.value) // Kept between the ends, but not moved to a step
        loud.setRange(0f, 40f, 5f)
        assertEquals(40f, loud.value)
        val light = put(ArxToggleState(), ArxToggleOptions("Light", onChange = { told++ }))
        light.setOn(true)
        assertEquals(0, told)
        light.flip()
        assertEquals(1, told)
    }

    @Test
    fun aValueOfItsOwnStaysAndOneThatIsGivenIsSo() {
        val loud = put(ArxSliderState(), ArxSliderOptions("Volume", value = 40f))
        loud.nudge(5)
        loud.take(ArxSliderOptions("Volume", value = 40f, unit = "%"), Values.Own)
        assertEquals(45f, loud.value)
        loud.take(ArxSliderOptions("Volume", value = 40f, unit = "%"))
        assertEquals(40f, loud.value)
        loud.take(ArxSliderOptions("Volume", value = 60f, unit = "%"))
        assertEquals(60f, loud.value)
        assertEquals("volume", loud.id)
        loud.take(ArxSliderOptions("Loudness", value = 60f))
        assertEquals("volume", loud.id) // An id stays for as long as its component is there
        assertEquals("Loudness", find("volume")?.label)
    }

    @Test
    fun semantics() {
        var presses = 0
        var told = 0
        val go = put(ArxButtonState(), ArxButtonOptions("Go", primary = true, onPress = { presses++ }))
        val light = put(ArxToggleState(), ArxToggleOptions("Light"))
        val loud = put(ArxSliderState(), ArxSliderOptions("Volume", value = 40f, step = 5f, unit = "%"))
        val days = put(ArxSegmentedState(), ArxSegmentedOptions("Period", choices = listOf(Choice("Day"), Choice("Week"))))
        val again = put(ArxButtonState(), ArxButtonOptions("Go"))
        all.onChange { told++ }
        assertEquals(5, all.list().size)
        assertEquals("go-2", again.id)
        assertTrue(find("go")!!.primary)
        assertEquals(Affordance("volume", "Volume", Kind.Range, value = 40f, step = 5f, unit = "%"), find("volume"))
        assertEquals(Outcome.Done, all.operate("go", Operation.Invoke()))
        assertEquals(1, presses)
        assertEquals(Outcome.Unsupported, all.operate("go", Operation.Set(1f)))
        assertEquals(Outcome.Unknown, all.operate("gone", Operation.Invoke()))
        assertEquals(Outcome.Done, all.operate("light", Operation.Flip(!find("light")!!.on)))
        assertTrue(light.on)
        assertEquals(Outcome.Done, all.operate("light", Operation.Set(1f)))
        assertTrue(light.on)
        assertEquals(Outcome.Done, all.operate("volume", Operation.Nudge(2)))
        assertEquals(50f, loud.value)
        assertEquals(Outcome.Done, all.operate("volume", Operation.Set(1e9f)))
        assertEquals(100f, loud.value)
        assertEquals(Outcome.NoEffect, all.operate("volume", Operation.Nudge(1)))
        assertEquals(Outcome.BadArguments, all.operate("volume", Operation.Set(Float.NaN)))
        assertTrue(told > 0)
        assertEquals(Outcome.Done, all.operate("period", Operation.Select("week")))
        assertEquals(1, days.chosen)
        assertEquals(Outcome.UnknownOption, all.operate("period", Operation.Select("year")))
        assertEquals(Outcome.Done, all.operate("period", Operation.Move(-1)))
        assertTrue(days.chosen == 1 && find("period")!!.focused == 0)
        go.enabled = false
        assertFalse(find("go")!!.enabled)
        assertEquals(Outcome.NoEffect, all.operate("go", Operation.Invoke()))
        light.hidden = true
        assertNull(find("light"))
        assertEquals(Outcome.Unknown, all.operate("light", Operation.Flip(true)))
        stage.remove(loud)
        assertNull(find("volume"))
    }

    @Test
    fun choosing() {
        var tab = -1
        var hour = -1
        val names = listOf("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday")
        val week = put(ArxTabsState(), ArxTabsOptions("Day", choices = names.map { Choice(it) }, onChange = { tab = it }))
        val hours = put(ArxWheelState(), ArxWheelOptions("Hour", count = 24, item = { "$it" }, loops = true, onChange = { hour = it }))
        stage.press()
        stage.turn(6)
        stage.press()
        assertTrue(tab == 6 && week.chosen == 6)
        assertTrue(week.stopBox(6).cx < week.wide) // It scrolled there
        week.drag(50f, 20f, 300f, 0f)
        week.drag(50f, 20f, 300f, 0f)
        week.drag(50f, 20f, 300f, 0f)
        assertTrue(tab == 6 && week.stopBox(0).x == 0f)

        stage.focus(hours, hold = true)
        stage.turn(-1)
        assertTrue(hour == 23 && hours.chosen == 23)
        hours.drag(hours.wide / 2, hours.tall / 2, 0f, -2 * stage.theme.wheelPitch)
        assertEquals(1, hours.chosen)
        assertEquals(Outcome.Done, all.operate("hour", Operation.Select("7")))
        assertEquals(7, hour)
        assertEquals(24, find("hour")!!.items.size)
    }

    @Test
    fun carousel() {
        var page = -1
        val rooms = put(ArxCarouselState(), ArxCarouselOptions("Rooms", onChange = { page = it }))
        rooms.take(listOf("Kitchen", "Hall", "Attic"))
        stage.turn(1)
        assertTrue(page == 1 && rooms.now == 1)
        stage.turn(4)
        assertEquals(2, rooms.now)
        assertEquals(Outcome.Done, all.operate("rooms", Operation.Move(-1)))
        assertEquals(1, rooms.now)
        assertEquals(listOf("kitchen", "hall", "attic"), find("rooms")!!.items.map { it.id })
        assertEquals(Outcome.Done, all.operate("rooms", Operation.Select("attic")))
        assertEquals(2, page)
        rooms.show(0)
        assertEquals(2, page)
    }

    @Test
    fun longList() {
        var picked = -1
        var asked = 0
        val item = { i: Int ->
            asked++
            ArxListItem("Song $i", id = "s$i")
        }
        val songs = put(ArxListState(), ArxListOptions("Songs", "songs", 5000, item, onPick = { picked = it }))
        stage.turn(3)
        assertEquals(3, songs.now)
        stage.press()
        assertEquals(3, picked)
        assertTrue(stage.held) // It never lets go
        assertFalse(stage.back())
        stage.turn(-9)
        assertEquals(0, songs.now)
        songs.tapped(233f, 233f)
        assertEquals(0, picked)
        songs.drag(233f, 350f, 0f, -260f)
        assertTrue(songs.now > 2)
        asked = 0
        songs.show(4999)
        val far = find("songs")!!
        assertTrue(far.total == 5000 && far.items.size <= 101 && far.itemsStart + far.items.size == 5000)
        assertTrue("$asked", asked < 400)
        assertEquals(Outcome.Done, all.operate("songs", Operation.Select("s4990")))
        assertEquals(4990, picked)
        assertEquals(Outcome.UnknownOption, all.operate("songs", Operation.Select("nothing")))
        songs.setCount(0)
        stage.turn(1)
        stage.press()
        assertEquals(0, find("songs")!!.total)
    }

    @Test
    fun choosers() {
        var theme = 0
        var done = ""
        val looks = listOf(Choice("Slate"), Choice("Sand"), Choice("Moss"))
        val look = put(ArxSelectState(), ArxSelectOptions("Theme", choices = looks, onChange = { theme = it }))
        val more = put(
            ArxMenuState(),
            ArxMenuOptions("More", radial = true, items = listOf(
                ArxMenuItem("Share", onPress = { done = "share" }),
                ArxMenuItem("Delete", onPress = { done = "delete" }),
            )),
        )
        val one = find("theme")!!
        assertTrue(one.kind == Kind.Action && one.chooseFrom == "theme-options" && one.label == "Theme: Slate")
        assertTrue(find("theme-options")!!.items.let { it.size == 3 && it[0].chosen })
        assertEquals(Outcome.Done, all.operate("theme", Operation.Invoke("moss")))
        assertTrue(theme == 2 && look.chosen == 2 && find("theme")!!.label == "Theme: Moss")
        assertEquals(Outcome.UnknownOption, all.operate("theme", Operation.Invoke("neon")))

        // By hand: opens, the dial goes through it, a press picks and closes. Others see the same as before.
        look.tap()
        assertTrue(all.contexts.size == 2 && all.contexts[1].owner == "theme" && all.entered.isEmpty())
        assertNotNull(find("theme"))
        assertNotNull(find("more"))
        assertNull(find("theme-options-list"))
        stage.turn(-1)
        stage.press()
        assertTrue(theme == 1 && all.contexts.size == 1)
        assertTrue(stage.focused === look)
        look.tap()
        assertTrue(stage.back() && theme == 1 && all.contexts.size == 1)
        assertFalse(stage.back())

        more.tap()
        stage.turn(1)
        stage.press()
        assertTrue(done == "share" && all.contexts.size == 1)
        // From afar
        assertEquals(Outcome.Done, all.operate("theme", Operation.Focus()))
        assertEquals("theme", all.entered)
        assertEquals(Outcome.Done, all.operate("theme", Operation.Blur))
        assertEquals("", all.entered)
        // What opened it goes away
        look.tap()
        stage.remove(look)
        stage.turn(1)
        stage.press()
        assertEquals(1, theme)
    }

    @Test
    fun overlays() {
        var deleted = 0
        var closed = 0
        var behind = 0
        val under = put(ArxButtonState(), ArxButtonOptions("Under", onPress = { behind++ }))
        fun ask() = ArxDialogState(
            ArxDialogOptions("Delete it?", buttons = listOf(
                ArxDialogButton("Keep"),
                ArxDialogButton("Delete", Tone.Danger, onPress = { deleted++ }),
            )),
        ).also {
            it.onClosed { closed++ }
            stage.show(it)
        }
        stage.focus(under)
        ask()
        assertTrue(all.contexts.size == 2 && all.contexts[1].id == "dialog" && all.contexts[1].owner.isEmpty())
        assertNull(find("under"))
        assertNotNull(find("keep"))
        assertEquals(Outcome.Unknown, all.operate("under", Operation.Invoke()))
        stage.press() // Danger isn't what a press does at first
        assertTrue(deleted == 0 && closed == 1 && behind == 0 && stage.focused === under)
        ask()
        assertEquals(Outcome.Done, all.operate("delete", Operation.Invoke()))
        assertTrue(deleted == 1 && all.contexts.size == 1)
        val open = ask()
        open.wide = 466f
        open.tall = 466f
        open.tapped(233f, 233f) // On it
        assertEquals(2, all.contexts.size)
        open.tapped(20f, 20f) // Beside it
        assertEquals(1, all.contexts.size)
        ask()
        assertEquals(Outcome.Done, all.operate("back", Operation.Invoke()))
        assertEquals(4, closed)

        // One that has to be answered
        stage.show(ArxDialogState(ArxDialogOptions("Really?", buttons = listOf(ArxDialogButton("Yes")), canLeave = false)))
        assertTrue(stage.back())
        assertNull(find("back")) // Not offered, as it would do nothing
        assertEquals(Outcome.Unknown, all.operate("back", Operation.Invoke()))
        assertEquals(2, all.contexts.size)
        stage.press()
        assertEquals(1, all.contexts.size)

        val low = ArxSheetState(ArxSheetOptions("Lamp")) {}
        stage.show(low)
        val bright = put(ArxSliderState(), ArxSliderOptions("Bright", value = 10f), low.parts.single())
        stage.focus(bright, hold = true)
        stage.turn(2)
        assertEquals(12f, bright.value)
        ask() // Over the sheet
        assertTrue(all.contexts.size == 3 && find("bright") == null)
        assertTrue(stage.back())
        assertNotNull(find("bright"))
        assertFalse(stage.held) // The dialog made it let go of the slider
        assertTrue(stage.back())
        assertFalse(stage.back())
        assertNull(find("bright")) // What was in something that is closed isn't offered

        val first = ArxToastState(ArxToastOptions("Deleted", action = "Undo", onAction = { deleted-- }))
        stage.show(first)
        stage.show(ArxToastState(ArxToastOptions("Deleted two", action = "Undo", onAction = { deleted-- })))
        assertFalse(first in stage.floating)
        assertNotNull(find("under"))
        assertEquals(Outcome.Done, all.operate("undo", Operation.Invoke()))
        assertTrue(deleted == 0 && stage.floating.isEmpty())
    }

    @Test
    fun openingAndClosing() {
        val page = put(ArxPageState(), ArxPageOptions("Help"))
        val first = put(ArxAccordionState(), ArxAccordionOptions("First", text = "One line."), page)
        val second = put(ArxAccordionState(), ArxAccordionOptions("Second"), page)
        put(ArxButtonState(), ArxButtonOptions("Inside"), second)
        assertNull(find("inside"))
        assertEquals(Outcome.Done, all.operate("second", Operation.Flip(true)))
        assertTrue(find("second")!!.on && find("inside") != null)
        first.tap()
        assertTrue(find("first")!!.on && !find("second")!!.on && find("inside") == null)
    }

    @Test
    fun codesAndTimes() {
        var code = ""
        val pin = put(ArxKeypadState(), ArxKeypadOptions("Code", onDone = { code = it }))
        pin.tap(0)
        pin.tap(4)
        pin.tap(10) // Delete
        assertEquals("1", pin.entered)
        assertEquals(Outcome.Done, all.operate("code", Operation.Select("0")))
        val keys = find("code")!!
        assertTrue(keys.items.size == 11 && keys.items.none { it.chosen })
        assertFalse(all.document(About("test")).toString().contains("10\""))
        pin.tap(8)
        pin.tap(8)
        assertTrue(code == "1099" && pin.entered.isEmpty())
        pin.wrong()
        assertEquals(Outcome.UnknownOption, all.operate("code", Operation.Select("done")))
        stage.remove(pin)

        var at = 0
        val wake = put(ArxTimePickerState(), ArxTimePickerOptions("Wake", hour = 23, minute = 55, step = 5, onChange = { h, m -> at = h * 60 + m }))
        assertTrue(find("wake-hour")!!.value == 23f && find("wake-minute")!!.max == 55f)
        stage.focus(wake, hold = true)
        stage.turn(1)
        assertEquals(55, at)
        stage.press()
        assertTrue(stage.held)
        stage.turn(1)
        assertTrue(at == 0 && wake.hour == 0 && wake.minute == 0)
        assertEquals(Outcome.BadArguments, all.operate("wake-hour", Operation.Set(24f)))
        assertEquals(Outcome.Done, all.operate("wake-minute", Operation.Set(32f)))
        assertEquals(30, wake.minute)
        assertEquals(Outcome.Done, all.operate("wake-hour", Operation.Nudge(-1)))
        assertEquals(23, wake.hour)
        wake.drag(20f, wake.tall / 2, 0f, stage.theme.wheelPitch)
        assertTrue(wake.hour == 22 && wake.minute == 30)
    }

    @Test
    fun colorsAndDays() {
        assertEquals(Color(0xFFFF0000), ArxColorPickerState.colorOf(0, 50))
        assertEquals(Color(0xFF00FF00), ArxColorPickerState.colorOf(120, 50))
        assertEquals(Color(0xFF0000FF), ArxColorPickerState.colorOf(240, 50))
        assertEquals(Color.Black, ArxColorPickerState.colorOf(77, 0))
        assertEquals(Color.White, ArxColorPickerState.colorOf(77, 100))
        var now = Color.Unspecified
        val lamp = put(ArxColorPickerState(), ArxColorPickerOptions("Lamp", onChange = { rgb, _, _, _, _ -> now = rgb }))
        val middle = lamp.wide / 2
        val away = middle - 18
        lamp.tapped(middle + away, middle)
        assertTrue(lamp.hue == 90 && now == lamp.color)
        lamp.drag(middle + away, middle, -away, away)
        assertTrue(lamp.hue == 180 && lamp.light == 50)
        lamp.tapped(middle, middle) // The middle isn't for taking hold of
        assertEquals(180, lamp.hue)
        assertEquals(Outcome.Done, all.operate("lamp-light", Operation.Set(100f)))
        assertEquals(Color.White, now)
        stage.remove(lamp)

        var day = LocalDate.MIN
        val month = put(ArxCalendarState(), ArxCalendarOptions(date = FieldDate(LocalDate.of(2026, 1, 31)), onChange = { day = it.day!! }))
        stage.turn(1)
        assertEquals(LocalDate.of(2026, 2, 1), day)
        assertEquals(28, find("calendar")!!.total)
        assertEquals(Outcome.Done, all.operate("calendar", Operation.Select("2026-02-14")))
        assertEquals(14, day.dayOfMonth)
        assertEquals(Outcome.UnknownOption, all.operate("calendar", Operation.Select("2026-02-30")))
        month.drag(200f, 150f, -120f, 0f)
        assertEquals(LocalDate.of(2026, 3, 14), month.date)
        month.drag(100f, 150f, 120f, 0f)
        assertEquals(2, month.date.monthValue)
        // February 2026 starts on a Sunday: its 2nd is the first day of the second week
        val names = stage.theme.px(46 + 28)
        month.tapped(5f, names + stage.theme.px(41) * 1.5f)
        assertEquals(LocalDate.of(2026, 2, 2), day)
    }

    @Test
    fun music() {
        var at = -1f
        var next = 0
        var playing = true
        val buttons = ArxTransportOptions(playing = true, onNext = { next++ }, onPlay = { playing = it })
        val now = put(ArxNowPlayingState(), ArxNowPlayingOptions("Night Drive", "The Lanterns", null, 200f, 50f, { at = it }, buttons))
        assertEquals(listOf("player-play", "player-next", "player-position"), all.list().map { it.id })
        assertTrue(find("player-play")!!.primary && find("player-play")!!.on)
        assertEquals(Outcome.Unsupported, all.operate("player-play", Operation.Invoke()))
        assertEquals(Outcome.Done, all.operate("player-play", Operation.Flip(false)))
        assertTrue(!playing && find("player-play")!!.label == "Play" && !find("player-play")!!.on)
        assertEquals(Outcome.Done, all.operate("player-next", Operation.Invoke()))
        assertEquals(1, next)
        now.tapped(233f, 440f) // Halfway around the edge
        assertTrue("$at", at in 95f..105f)
        stage.turn(2)
        assertTrue("$at", at in 105f..115f)
        assertFalse(now.takesTouch(233f, 120f)) // The picture is beside it
        now.setAt(500f)
        assertEquals(200f, find("player-position")!!.value)
        now.setTrack("Else", "Other", 0f)
        assertTrue(find("player-position") == null && now.stops == 0)
    }

    @Test
    fun document() {
        put(ArxButtonState(), ArxButtonOptions("Say \"hi\"", id = "hi", primary = true))
        val off = put(ArxToggleState(), ArxToggleOptions("Light", on = true))
        put(ArxSliderState(), ArxSliderOptions("Heat", value = 20.5f, min = 5f, max = 30f, step = 0.1f, unit = "\u00B0"))
        put(ArxSelectState(), ArxSelectOptions("Theme", choices = listOf(Choice("Slate"), Choice("Sand"))))
        fun text(chosen: Boolean = false) = all.document(About("arx-test", "Arx", 3, chosen)).toString()
        all.boot = "b1"
        assertTrue(text().contains(""""contexts":[{"id":"main","key":"main#b1.0","primary":"hi","focused":null}]"""))
        assertTrue(text().contains(""""source":{"kind":"app","id":"arx-test","version":3}"""))
        assertTrue(text().contains(""""state":{"value":20.5,"min":5,"max":30,"step":0.1,"unit":"°"}"""))
        // What can be chosen is only sent while someone chooses
        assertFalse(text().contains("\"slate\""))
        all.operate("theme", Operation.Focus())
        assertTrue(text().contains("\"slate\"") && text().contains("\"focused\":\"theme\""))
        assertTrue(text(chosen = true).contains(""""label":"Slate","on":true"""))
        all.operate("theme", Operation.Blur)
        off.enabled = false
        assertTrue(text().contains(""""state":{"on":true,"enabled":false}"""))
        stage.show(ArxDialogState(ArxDialogOptions("Sure?", buttons = listOf(ArxDialogButton("No"), ArxDialogButton("Yes")))))
        assertTrue(text().contains(""""context":"dialog"""") && !text().contains("\"id\":\"hi\"") && text().contains("\"id\":\"back\""))
    }

    @Test
    fun aRoundScreenIsNarrowerAtItsEnds() {
        val round = Metrics(466.dp, 466.dp, round = true)
        assertEquals(466f, round.freeWidth(233f, 233f), 0.5f)
        assertTrue(round.freeWidth(20f, 40f) < 240f)
        assertEquals(1.030043f, Metrics(1280.dp, 800.dp).scale) // No larger than on a panel
        assertTrue(Metrics(128.dp, 64.dp).tiny && !Metrics(192.dp, 192.dp, true).tiny)
    }
}
