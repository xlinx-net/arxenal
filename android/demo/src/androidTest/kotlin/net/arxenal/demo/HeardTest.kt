package net.arxenal.demo

import android.content.pm.PackageManager
import android.os.Bundle
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.isRoot
import androidx.compose.ui.test.junit4.accessibility.enableAccessibilityChecks
import androidx.compose.ui.test.junit4.v2.createEmptyComposeRule
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.tryPerformAccessibilityChecks
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.google.android.apps.common.testing.accessibility.framework.AccessibilityCheckResult.AccessibilityCheckResultType
import com.google.android.apps.common.testing.accessibility.framework.AccessibilityViewCheckResult
import com.google.android.apps.common.testing.accessibility.framework.integrations.espresso.AccessibilityValidator
import java.io.File
import java.util.Locale
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

/** What every page is to a screen reader. That is what the system is told, not TalkBack itself. */
@RunWith(AndroidJUnit4::class)
class HeardTest {
    @get:Rule
    val rule = createEmptyComposeRule()
    private val phone = Phone()

    // Many things beside each other, as large as the catalogue says: the days of a month 42 x 36 dp, letters 38 wide, colours 44.
    // The last tab is cut by the edge, and scrolls. The keys of a piano are as wide as there is room for, the steps of a pattern 26 at the least, the buttons of a strip 30, and
    // the button that stops a track is lower than its clips
    private val small = setOf("Calendar", "Keyboard", "GradientField", "Tabs", "Keys", "MpeKeys", "NoteLanes", "ScaleChooser", "StepSequencer", "MixerStrip", "ClipGrid")

    // There the catalogue has nearly all of them smaller than Android asks for
    private val onWatch =
        InstrumentationRegistry.getInstrumentation().targetContext.packageManager.hasSystemFeature(PackageManager.FEATURE_WATCH)

    private fun file(name: String) =
        File(InstrumentationRegistry.getInstrumentation().targetContext.getExternalFilesDir("heard"), name).apply { writeText("") }

    @Test
    fun theChecksOfTheAccessibilityTestFramework() {
        val found = mutableListOf<AccessibilityViewCheckResult>()
        rule.enableAccessibilityChecks(
            AccessibilityValidator()
                .setRunChecksFromRootView(true)
                .setCaptureScreenshots(true)
                .setThrowExceptionFor(null)
                .addCheckListener { _, results -> found += results },
        )
        val all = file("checks.txt")
        val wrong = mutableListOf<String>()
        for (one in examples) {
            phone.open(one.name)
            rule.waitForIdle()
            found.clear()
            rule.onAllNodes(isRoot()).onFirst().tryPerformAccessibilityChecks()
            for (result in found) {
                if (result.type != AccessibilityCheckResultType.ERROR && result.type != AccessibilityCheckResultType.WARNING) continue
                val check = result.sourceCheckClass.simpleName
                val line = "${one.name} ${result.type} $check: ${result.getMessage(Locale.ENGLISH)} @ ${result.element?.contentDescription ?: result.element?.text} ${result.element?.boundsInScreen}"
                all.appendText(line + "\n")
                if (check == "TouchTargetSizeCheck" && (onWatch || one.name in small)) continue
                if (result.type == AccessibilityCheckResultType.ERROR) wrong += line
            }
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    // Everything that can be used has a name and says what it is, and everything with a number says it in words
    @Test
    fun whatCanBeUsedHasANameAndARole() {
        val tree = file("tree.txt")
        val wrong = mutableListOf<String>()
        for (one in examples) {
            phone.open(one.name)
            rule.waitForIdle()
            tree.appendText("== ${one.name}\n")
            fun look(node: SemanticsNode, deep: Int) {
                val config = node.config
                val label = config.getOrNull(SemanticsProperties.ContentDescription)?.joinToString()
                val role: Role? = config.getOrNull(SemanticsProperties.Role)
                val state = config.getOrNull(SemanticsProperties.StateDescription)
                val range = config.getOrNull(SemanticsProperties.ProgressBarRangeInfo)
                val can = listOf(SemanticsActions.OnClick, SemanticsActions.OnLongClick, SemanticsActions.SetProgress, SemanticsActions.SetText)
                    .filter { it in config }.map { it.name }
                val more = config.getOrNull(SemanticsActions.CustomActions).orEmpty().map { it.label }
                tree.appendText("  ".repeat(deep) + "${label ?: "-"} | $role | $state | ${range?.current} | $can | $more\n")
                val used = can.isNotEmpty() || more.isNotEmpty()
                // A list without a title has no name, and the catalogue has no word for one
                if (used && label.isNullOrBlank() && one.name != "SearchField") wrong += "${one.name}: nothing says what can be used at ${node.boundsInRoot}"
                // What can be written in is an edit box to the system
                if (SemanticsActions.OnClick in config && role == null && SemanticsActions.SetText !in config) wrong += "${one.name}: $label doesn't say what it is"
                // What only shows something says it all in its name. Nobody knows how far loading is
                val says = SemanticsActions.SetProgress !in config && (label.orEmpty().any(Char::isDigit) || range == ProgressBarRangeInfo.Indeterminate)
                if (range != null && state.isNullOrBlank() && !says) wrong += "${one.name}: $label doesn't say its value"
                node.children.forEach { look(it, deep + 1) }
            }
            look(rule.onAllNodes(isRoot()).onFirst().fetchSemanticsNode(), 0)
        }
        assertEquals("", wrong.joinToString("\n"))
    }
}

/** The same with the demo's own clock, by what the system's actions do. */
@RunWith(AndroidJUnit4::class)
class ActionsTest {
    private val phone = Phone()

    // A screen reader keeps what it was told, and asks again when it hears that something changed
    @Test
    fun aChangeIsTold() {
        phone.open("HoldToConfirm")
        val told = phone.automation.executeAndWaitForEvent(
            { phone.finger(phone.find("Delete the log").middle) { rest(400) } },
            { it.packageName == "net.arxenal.demo" && it.eventType == AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED },
            20_000,
        )
        assertEquals("net.arxenal.demo", told.packageName)
    }

    // An order is changed with what TalkBack has in its menu of actions
    @Test
    fun anOrderIsChangedByAnAction() {
        phone.open("ReorderList")
        val radio = phone.find("Radio")
        assertEquals("1 of 3", radio.state)
        val down = radio.node.actionList.first { it.label == "Move down" }
        assertTrue(radio.does(down))
        phone.says("Radio", "2 of 3")
        phone.says("Phone", "1 of 3")
    }

    // The parts of a field are one thing, which goes from part to part by an action
    @Test
    fun aFieldOfPartsIsOneThing() {
        phone.open("Ipv4Field")
        assertEquals(1, phone.things().count { it.label == "Address" })
        val address = phone.find("Address")
        assertEquals("192.168.1.10, part 1 192", address.state)
        assertTrue(address.does(address.node.actionList.first { it.label == "part 2" }))
        phone.says("Address", "192.168.1.10, part 2 168")
        val more = Bundle().apply { putFloat(AccessibilityNodeInfo.ACTION_ARGUMENT_PROGRESS_VALUE, 7f) }
        assertTrue(phone.find("Address").node.performAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_SET_PROGRESS.id, more))
        phone.says("Address", "192.7.1.10, part 2 7")
    }

    // What holding does is done by the gesture for a long press, and a tap refuses
    @Test
    fun whatIsHeldIsConfirmedByALongPress() {
        phone.open("HoldToConfirm")
        assertTrue(phone.find("Delete the log").does(AccessibilityNodeInfo.AccessibilityAction.ACTION_CLICK))
        phone.settle()
        phone.shows("Deleted 0 times")
        assertTrue(phone.find("Delete the log").does(AccessibilityNodeInfo.AccessibilityAction.ACTION_LONG_CLICK))
        phone.shows("Deleted 1 times")
    }
}
