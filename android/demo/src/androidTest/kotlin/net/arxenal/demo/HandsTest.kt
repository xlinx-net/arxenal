package net.arxenal.demo

import android.graphics.Point
import android.view.KeyEvent
import android.view.accessibility.AccessibilityNodeInfo
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.safeDrawing
import androidx.test.ext.junit.runners.AndroidJUnit4
import net.arxenal.ArxDialog
import net.arxenal.ArxDialogButton
import net.arxenal.ArxFader
import net.arxenal.ArxInARow
import net.arxenal.ArxPage
import net.arxenal.ArxStage
import net.arxenal.ArxText
import net.arxenal.ArxTextField
import net.arxenal.rememberArxFaderState
import org.junit.After
import org.junit.AfterClass
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

/** The demo with touches, keys and gestures that go in where those of a person do. */
@RunWith(AndroidJUnit4::class)
class HandsTest {
    private val phone = Phone()

    // If an activity goes while somebody types in it, Android gives what the keyboard has for the gesture for back to the next window, and
    // the first gesture there does nothing. That is so without the kit, too
    @After
    fun doneTyping() = with(phone) {
        if (things().any { it.node.isEditable && it.node.isFocused }) device.pressBack()
        settle()
        // While the demo is still there. A new connection of the next test to the system goes back to how the device lies now
        turn(landscape = false)
    }

    companion object {
        // The device turns by itself again
        @AfterClass
        @JvmStatic
        fun free() {
            Phone().run {
                shell("settings put system user_rotation 0")
                shell("settings put system accelerometer_rotation 1")
            }
        }
    }

    // --- Taps and drags

    @Test
    fun aTapTurnsASwitchOn() = with(phone) {
        open("Toggle")
        assertTrue(!find("Bluetooth").on)
        tap("Bluetooth")
        untilSo("It isn't on") { find("Bluetooth").on }
    }

    // A finger is wider than a small button. The system gives it what is near, so that has to be taken
    @Test
    fun aTapJustBesideASmallButtonIsForIt() = with(phone) {
        open("Countdown")
        // What a screen reader is told is as large as a finger. The button is drawn smaller
        val stop = find("Stop").box
        tap(Point(stop.centerX(), stop.bottom - 1.dp()))
        shows("Start")
    }

    @Test
    fun aSliderFollowsTheFinger() = with(phone) {
        open("Slider")
        assertEquals("40%", find("Volume").state)
        val box = find("Volume").box
        // From where its thumb is
        finger(Point(box.left + box.width() * 2 / 5, box.bottom - 20.dp())) { by(box.width() / 4, 0) }
        untilSo("It didn't follow") { find("Volume").value in 55f..75f }
        assertEquals("${find("Volume").value.toInt()}%", find("Volume").state)
    }

    @Test
    fun aDialFollowsTheFingerAround() = with(phone) {
        open("Dial")
        val before = things().first { !it.value.isNaN() }
        val box = before.box
        val far = box.width() * 45 / 100
        // From the top of its ring to the right
        finger(Point(box.centerX(), box.top + 12.dp())) { to(box.centerX() + far, box.centerY(), 500) }
        untilSo("It didn't follow") { things().first { !it.value.isNaN() }.value > before.value }
    }

    @Test
    fun aListGoesAsFarHoweverFastTheFingerWas() = with(phone) {
        fun first() = things().mapNotNull { it.label.removePrefix("Song ").toIntOrNull() }.min()
        open("List")
        val high = device.displayHeight
        val across = device.displayWidth / 2
        finger(Point(across, high * 3 / 4)) {
            by(0, -high / 3, 900)
            rest(300)
        }
        settle()
        val dragged = first()
        assertTrue("It stayed", dragged > 1)
        open("List")
        finger(Point(across, high * 3 / 4)) { by(0, -high / 3, 90) }
        settle()
        assertTrue("${first()} after a fling, $dragged after a drag", first() in dragged - 1..dragged + 1)
    }

    // --- What can't be undone

    @Test
    fun whatIsHeldAndLetGoEarlyDoesNothing() = with(phone) {
        open("HoldToConfirm")
        finger(find("Delete the log").middle) { rest(300) }
        settle()
        shows("Deleted 0 times")
    }

    @Test
    fun whatIsHeldToTheEndIsDoneOnce() = with(phone) {
        open("HoldToConfirm")
        finger(find("Delete the log").middle) {
            rest("It wasn't done while it was held") { see("Deleted 1 times") != null }
            rest(1800)
        }
        settle()
        shows("Deleted 1 times")
    }

    @Test
    fun aSlideThatEndsHalfwayDoesNothing() = with(phone) {
        open("SlideToConfirm")
        val box = find("Power off").box
        finger(Point(box.left + 24.dp(), box.centerY())) { by(box.width() / 2, 0) }
        settle()
        shows("It is on")
    }

    @Test
    fun aSlideToTheEndConfirms() = with(phone) {
        open("SlideToConfirm")
        val box = find("Power off").box
        finger(Point(box.left + 24.dp(), box.centerY())) { to(box.right - 4.dp(), box.centerY(), 500) }
        shows("It is off")
    }

    // The events say how long somebody held it, and not when the app came round to them
    @Test
    fun aShortTapDoesNothingAlsoIfTheAppWasBusy() = with(phone) {
        open("HoldToConfirm")
        repeat(3) { tapWhileBlocked(find("Delete the log").middle, held = 60, blocked = 3000) }
        shows("Deleted 0 times")
    }

    // Who has a screen reader or a switch has only a click, and that never does it at once
    @Test
    fun aClickAsksAndTheNextOneConfirms() = with(phone) {
        open("HoldToConfirm")
        find("Delete the log").does(AccessibilityNodeInfo.AccessibilityAction.ACTION_CLICK)
        shows("Confirm: Delete the log")
        shows("Deleted 0 times")
        find("Confirm: Delete the log").does(AccessibilityNodeInfo.AccessibilityAction.ACTION_CLICK)
        shows("Deleted 1 times")
        gone("Confirm: Delete the log")
    }

    // --- Two fingers at once

    @Test
    fun twoFingersPlayTwoNotesAndBothEnd() = with(phone) {
        open("Keys")
        val low = find("C2").box
        val high = find("G2").box
        fingers(Point(low.centerX(), low.bottom - 8.dp()), Point(high.centerX(), high.bottom - 8.dp())) { move ->
            shows("Sounding 2, played 2")
            // One of them slides on to the next key, and the other goes on
            move(1, find("A2").box.centerX(), high.bottom - 8.dp())
            shows("Sounding 2, played 3")
        }
        shows("Sounding 0, played 3")
    }

    @Test
    fun twoFadersFollowAFingerEach() = with(phone) {
        show { ArxStage { ArxPage(centered = true) { ArxInARow { for (name in listOf("One", "Two")) ArxFader(name, state = rememberArxFaderState(50f)) } } } }
        val one = find("One").box
        val two = find("Two").box
        fingers(Point(one.centerX(), one.centerY()), Point(two.centerX(), two.centerY())) { move ->
            move(0, one.centerX(), one.centerY() - 60.dp())
            move(1, two.centerX(), two.centerY() + 60.dp())
        }
        // The dial is where the last one was, and the first has let go of nothing that it had set
        untilSo("They didn't follow") { find("One").value > 60f && find("Two").value < 40f }
    }

    // Each is a note of its own, which bends by itself and stays the one that it began as
    @Test
    fun twoFingersOnAKeybedAreTwoNotesThatBend() = with(phone) {
        open("MpeKeys")
        // What a screen reader is told of a key is wider than that. So by all of it, which has 15 white ones
        val bed = find("Keybed").box
        fun key(white: Int) = Point(bed.left + bed.width() * (2 * white + 1) / 30, bed.bottom - 12.dp())
        fun line(note: Int) = things().firstOrNull { "$note on " in it.label }?.label.orEmpty().lines().firstOrNull { it.startsWith("$note on ") }.orEmpty()
        fun bent(note: Int) = line(note).substringAfter("bent ", "").substringBefore(",").toFloatOrNull() ?: Float.NaN
        fingers(key(0), key(4)) { move ->
            shows("Sounding 2, played 2")
            assertTrue(line(48), "nobody knows how hard" in line(48)) // This screen says the same for all of them
            move(0, key(2).x, key(2).y)
            untilSo("The first is bent ${bent(48)}") { bent(48) in 3.8f..4.2f }
            assertEquals(0f, bent(55), 0.05f)
            move(1, key(3).x, key(3).y)
            untilSo("The second is bent ${bent(55)}") { bent(55) in -2.3f..-1.7f }
            assertTrue(bent(48) in 3.8f..4.2f)
            shows("Sounding 2, played 2")
        }
        shows("Sounding 0, played 2")
    }

    // Android has a number for how hard a finger presses from every screen. Only one that isn't always the same means anything
    @Test
    fun aPressureIsKnownWhereAScreenMeasuresIt() = with(phone) {
        open("XyzSurface")
        finger(find("F#2").middle) { by(4.dp(), 0) }
        shows("pad-7, nobody knows how hard")
        finger(find("F#2").middle) {
            by(4.dp(), 0)
            pressure = 0.4f
            by(4.dp(), 0)
            shows("pad-7, pressed 0.4")
        }
    }

    @Test
    fun aDragInARollIsOneEditThatCanBeUndone() = with(phone) {
        open("PianoRoll")
        shows("Edited 0 times")
        val before = "F3, beat 6.0, 2.0 long"
        val note = find(before).box
        finger(note.run { Point(centerX(), centerY()) }) {
            by(-note.width() / 2, 0, 600)
            shows("Edited 0 times")
        }
        shows("Edited 1 times")
        gone(before)
        // The one that was dragged is selected, and says what it is by its parts
        untilSo("It didn't move") { things().any { it.label.startsWith("Lead, F3, beat 5.0") } }
        tap("Undo")
        shows("Edited 0 times")
        untilSo("It isn't where it was") { things().any { "F3, beat 6.0, 2.0 long" in it.label } }
    }

    // --- Cards

    @Test
    fun whichCardLiesFaceDownIsToldToNobody() = with(phone) {
        fun all() = things().joinToString("\n") { "${it.label} ${it.state} ${it.node}" }
        open("PlayingCard")
        shows("Trump: a card, face down")
        assertTrue(all(), listOf("Queen", "QH").none { it in all() })
        tap("Trump: a card, face down")
        shows("Trump: Queen of hearts, face up")
        assertTrue("Queen" in all())
        tap("Trump: Queen of hearts, face up")
        gone("Trump: Queen of hearts, face up")
        assertTrue(all(), "Queen" !in all())
        // One that is drawn is known from then on, and one that is played has left the hand
        open("CardHand")
        fun hand() = things().map { it.label }.filter { it.endsWith(", face up") }
        val five = hand()
        assertEquals(5, five.size)
        tap("Stock: 47 cards, face down")
        shows("Stock: 46 cards, face down")
        assertEquals(6, hand().size)
        tap(five.first())
        gone(five.first())
        shows("Played: 1 card, ${five.first().removeSuffix(", face up")} on top")
    }

    // --- Handles, and what is held while something else turns

    @Test
    fun anEnvelopeIsShapedByItsHandles() = with(phone) {
        open("Envelope")
        val before = find("Filter, Decay").state
        val level = find("Filter, Sustain").state
        finger(find("Filter, Decay").middle) { by(30.dp(), 40.dp(), 500) }
        untilSo("Its time stayed $before") { find("Filter, Decay").state != before }
        untilSo("Its level stayed $level") { find("Filter, Sustain").state != level }
    }

    @Test
    fun aHeldCellTakesTheDialAndIsntSwitched() = with(phone) {
        open("Cell")
        val hat = find("Hat")
        assertTrue(!hat.on)
        finger(hat.middle) { repeat(5) { device.pressKeyCode(KeyEvent.KEYCODE_DPAD_RIGHT) } }
        settle()
        assertTrue("It was switched", !find("Hat").on)
        untilSo("Its amount stayed") { "25%" in find("Hat").state }
        tap("Hat")
        untilSo("A tap doesn't switch it") { find("Hat").on }
    }

    // --- Typing

    @Test
    fun theKeyboardOfTheSystemTypesIntoAField() = with(phone) {
        open("TextField")
        tap("Name")
        val keys = untilKeyboard()
        assertTrue("The keyboard is over it", find("Name").box.bottom <= keys.top)
        for (letter in listOf("a", "d", "a")) key(letter)
        untilSo("It isn't there") { things().any { it.node.isEditable && it.node.text?.toString().equals("ada", ignoreCase = true) } }
        device.pressBack() // The keyboard, not the page
        untilSo("The keyboard stayed") { keyboard() == null }
        untilSo("It wasn't kept") { find("Name").state.equals("ada", ignoreCase = true) }
    }

    // As fast as a machine can. Each letter comes while the one before is still on its way to the app
    @Test
    fun noLetterIsLostHoweverFastSomebodyTypes() = with(phone) {
        val text = "the quick brown fox jumps over"
        val wrong = (1..5).mapNotNull {
            open("TextField")
            tap("Name")
            untilKeyboard()
            type(text)
            settle()
            until("Nothing is in it") { things().find { it.label == "Name" && it.state.isNotEmpty() } }.state.takeIf { it != text }
        }
        assertEquals(emptyList<String>(), wrong)
    }

    // The last of several, at the bottom of a page
    @Test
    fun theKeyboardDoesNotCoverTheFieldThatItIsFor() = with(phone) {
        show {
            val room = WindowInsets.safeDrawing.asPaddingValues()
            ArxStage(insetTop = room.calculateTopPadding(), insetBottom = room.calculateBottomPadding()) {
                ArxPage { for (i in 1..7) ArxTextField("Field $i") }
            }
        }
        tap("Field 7")
        val keys = untilKeyboard()
        untilSo("The keyboard, at $keys, is over it") { things().filter { it.label == "Field 7" }.all { it.box.bottom <= keyboard()!!.top } }
    }

    @Test
    fun aFieldOfPartsIsTypedInto() = with(phone) {
        open("Ipv4Field")
        find("Address")
        device.pressKeyCode(KeyEvent.KEYCODE_TAB)
        for (key in listOf(KeyEvent.KEYCODE_1, KeyEvent.KEYCODE_0, KeyEvent.KEYCODE_PERIOD, KeyEvent.KEYCODE_9)) device.pressKeyCode(key)
        untilSo("It isn't 10.9") { find("Address").state.startsWith("10.9.1.10") }
    }

    // Each of them brings the keyboard that fits, which types into it
    @Test
    fun everyFieldForTextIsTypedIntoWithTheKeyboardOfTheSystem() = with(phone) {
        val fields = listOf(
            Triple("HostField", "Server", "x"),
            Triple("SecretField", "Wi-Fi password", "x"),
            Triple("CodeField", "Pairing code", "1"),
            Triple("HexField", "Key", "a"),
            Triple("SearchField", "Search", "k"),
            Triple("TagField", "Add", "x"),
            Triple("ComboBox", "Country", "x"),
        )
        val wrong = fields.mapNotNull { (page, label, letter) ->
            try {
                open(page)
                fun all() = things().map { "${it.label} ${it.state} ${it.node.text}" }
                when (page) {
                    // Between two bytes is beside them, so on the first one
                    "HexField" -> find(label).box.let { tap(Point(it.left + 53.dp(), it.bottom - 27.dp())) }
                    "ComboBox" -> {
                        tap(label)
                        tap("Search")
                    }
                    else -> tap(label)
                }
                untilKeyboard()
                val before = all()
                key(letter)
                untilSo("$page isn't typed into") { all() != before }
                null
            } catch (e: AssertionError) {
                "$page: ${e.message}"
            }
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    // The others have parts, and take the keys of a real keyboard
    @Test
    fun everyFieldOfPartsIsTypedIntoWithARealKeyboard() = with(phone) {
        val pages = listOf("Ipv4Field", "Ipv6Field", "PrefixField", "MaskField", "CidrField", "PortField", "MacField", "ColorField", "DateField", "DateRange", "DurationField")
        val wrong = pages.mapNotNull { page ->
            open(page)
            fun first() = things().first { it.label.isNotEmpty() }
            val before = first().state
            device.pressKeyCode(KeyEvent.KEYCODE_TAB)
            // Whatever it had, this is something else. A mask counts once all of it is there
            for (key in if (page == "MaskField") "255.0.0.0" else "16") {
                device.pressKeyCode(if (key == '.') KeyEvent.KEYCODE_PERIOD else KeyEvent.KEYCODE_0 + key.digitToInt())
            }
            settle()
            if (first().state.substringBefore(',') == before.substringBefore(',')) "$page says $before after typing" else null
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    // --- The clipboard

    @Test
    fun whatIsPastedIsTakenWholeOrNotAtAll() = with(phone) {
        open("Ipv4Field")
        device.pressKeyCode(KeyEvent.KEYCODE_TAB)
        copy(" 10.20.30.40\n")
        paste()
        untilSo("It wasn't taken") { find("Address").state.startsWith("10.20.30.40") }
        copy("1.2.3.4/24")
        paste()
        untilSo("It doesn't say why") { find("Address").state.run { startsWith("10.20.30.40") && contains("address", ignoreCase = true) } }
    }

    @Test
    fun aTextIsPastedWithTheKeyboardOpen() = with(phone) {
        open("TextField")
        tap("Name")
        untilKeyboard()
        copy("Ada Byron")
        paste()
        untilSo("It isn't there") { things().any { it.node.isEditable && it.node.text?.toString() == "Ada Byron" } }
    }

    // --- The pin pad

    @Test
    fun aPinIsEnteredAndNeverSaid() = with(phone) {
        open("PinPad")
        fun said() = things().joinToString { "${it.label} ${it.state}" }
        val before = said()
        for (digit in listOf("1", "2", "3")) tap(digit)
        settle()
        assertEquals("Something says how much was entered", before, said())
        tap("4")
        shows("It is open")
    }

    // --- Leaving

    @Test
    fun aDialogThatCannotBeLeftStays() = with(phone) {
        show {
            ArxStage {
                ArxPage { ArxText("Behind") }
                ArxDialog("Which one?", buttons = listOf(ArxDialogButton("This"), ArxDialogButton("That")), canLeave = false)
            }
        }
        shows("Which one?")
        swipeBack()
        device.pressBack()
        tap(Point(device.displayWidth / 2, device.displayHeight - 80.dp()))
        settle()
        shows("Which one?")
        tap("That")
        gone("Which one?")
    }

    @Test
    fun theGestureForBackClosesADrawerAndThenThePage() = with(phone) {
        open("Drawer")
        shows("House")
        swipeBack(leaves = false)
        shows("House")
        swipeBack()
        gone("House")
        shows("Living room") // Still that page
        swipeBack()
        shows("Arxenal")
    }

    @Test
    fun theGestureForBackClosesADialog() = with(phone) {
        open("Dialog")
        shows("Delete it?")
        swipeBack(leaves = false)
        shows("Delete it?")
        swipeBack()
        gone("Delete it?")
        swipeBack()
        shows("Arxenal")
    }

    // --- Turning the device

    @Test
    fun turningTheDeviceKeepsWhatSomebodyDid() = with(phone) {
        open("Slider")
        val box = find("Volume").box
        finger(Point(box.left + box.width() * 2 / 5, box.bottom - 20.dp())) { by(box.width() / 4, 0) }
        untilSo("It didn't follow") { find("Volume").value > 50f }
        val value = find("Volume").state
        turn(landscape = true)
        says("Volume", value)
        turn(landscape = false)
        says("Volume", value)
    }

    @Test
    fun turningTheDeviceKeepsADrawerThatCanStillBeLeft() = with(phone) {
        open("Drawer")
        shows("House")
        turn(landscape = true)
        if (see("House") != null) swipeBack()
        gone("House")
        shows("Living room")
    }

    @Test
    fun turningTheDeviceForgetsASecret() = with(phone) {
        open("SecretField")
        val empty = find("Wi-Fi password").state
        tap("Wi-Fi password")
        untilKeyboard()
        for (letter in listOf("a", "b")) key(letter)
        settle()
        assertTrue("What was typed is told in plain letters", things().none { "ab" in it.label || "ab" in it.state || it.node.text?.contains("ab") == true })
        device.pressBack()
        untilSo("The keyboard stayed") { keyboard() == null }
        val filled = find("Wi-Fi password").state
        assertTrue("It says $filled", filled != empty && "ab" !in filled)
        turn(landscape = true)
        says("Wi-Fi password", empty)
    }

    @Test
    fun turningTheDeviceKeepsAText() = with(phone) {
        open("TextField")
        tap("Name")
        untilKeyboard()
        for (letter in listOf("a", "d", "a")) key(letter)
        untilSo("It isn't there") { things().any { it.node.isEditable && it.node.text?.toString().equals("ada", ignoreCase = true) } }
        // In the middle of it, with the keyboard still open
        turn(landscape = true)
        untilSo("It wasn't kept") { find("Name").run { state.equals("ada", ignoreCase = true) || node.text?.toString().equals("ada", ignoreCase = true) } }
    }
}
