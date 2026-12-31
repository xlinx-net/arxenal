package net.arxenal.demo

import android.content.pm.PackageManager
import android.graphics.Point
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith

/** The demo on a round watch whose crown only turns. On anything else none of this runs. */
@RunWith(AndroidJUnit4::class)
class WatchTest {
    private val phone = Phone()

    @Before
    fun onAWatch() {
        val system = InstrumentationRegistry.getInstrumentation().targetContext.packageManager
        assumeTrue(system.hasSystemFeature(PackageManager.FEATURE_WATCH))
    }

    // One click of a crown, away from the person. Less than nothing is clockwise to the system
    private fun turn(clicks: Int) {
        repeat(kotlin.math.abs(clicks)) { phone.shell("input rotaryencoder scroll --axis SCROLL,${if (clicks > 0) -1 else 1}") }
        phone.settle()
    }

    private fun besideAll() = phone.tap(Point(phone.device.displayWidth / 2, phone.device.displayHeight - 12))

    @Test
    fun theCrownGoesThroughAListOneByOne() = with(phone) {
        open("List")
        says("Songs", "Song 1")
        turn(3)
        says("Songs", "Song 4")
        turn(-2)
        says("Songs", "Song 2")
    }

    // It can't be pressed. A tap beside all controls does that
    @Test
    fun aTapBesidePressesAndThenTheCrownSetsTheValue() = with(phone) {
        open("Slider")
        turn(1) // Shows where the dial is
        besideAll()
        settle()
        turn(5)
        untilSo("It isn't 45") { find("Volume").value == 45f }
        besideAll()
        settle()
        turn(1) // On to the next one, which leaves the first as it is
        settle()
        assertTrue(find("Volume").value == 45f)
    }

    // A crown can't be pressed and held: one tap beside all holds the cell, and the next one lets go
    @Test
    fun aCellIsHeldByTapsBesideWhileTheCrownTurns() = with(phone) {
        open("Cell")
        turn(3) // To the last of them
        besideAll()
        settle()
        turn(4)
        besideAll()
        settle()
        untilSo("Its amount stayed") { "20%" in find("Hat").state }
        assertTrue("It was switched", !find("Hat").on)
    }

    // A tap has no length, so what has to be held asks, and the next one is the yes
    @Test
    fun whatHasToBeHeldAsks() = with(phone) {
        open("HoldToConfirm")
        turn(1)
        besideAll()
        shows("Confirm: Delete the log")
        shows("Deleted 0 times")
        besideAll()
        shows("Deleted 1 times")
        gone("Confirm: Delete the log")
    }

    // On a screen with only one, there is nothing else that the crown could be for
    @Test
    fun theOnlyControlIsSetAtOnce() = with(phone) {
        open("Dial")
        val before = things().first { !it.value.isNaN() }.value
        turn(2)
        untilSo("It stayed at $before") { things().first { !it.value.isNaN() }.value > before }
    }

    // A swipe to the right is how a watch goes back
    @Test
    fun swipingAwayClosesWhatIsOpenFirst() = with(phone) {
        open("Drawer")
        shows("House")
        device.pressBack()
        gone("House")
        shows("Living room")
    }
}
