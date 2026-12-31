package net.arxenal.demo

import android.accessibilityservice.AccessibilityServiceInfo
import android.app.UiAutomation
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Point
import android.graphics.Rect
import android.os.Build
import android.os.StrictMode
import android.os.SystemClock
import android.view.InputDevice
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityWindowInfo
import androidx.activity.compose.setContent
import androidx.compose.runtime.Composable
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.Configurator
import androidx.test.uiautomator.UiDevice
import java.io.File
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.TimeoutException

/** A thing on the screen, as the system tells it to a screen reader. */
internal class Thing(val node: AccessibilityNodeInfo) {
    val label: String get() = (node.contentDescription ?: node.text ?: "").toString()
    val state: String get() = node.stateDescription?.toString().orEmpty()
    val value: Float get() = node.rangeInfo?.current ?: Float.NaN
    val on: Boolean get() = @Suppress("DEPRECATION") node.isChecked // What came in its place is newer than the oldest Android here
    val box: Rect get() = Rect().also(node::getBoundsInScreen)
    val middle: Point get() = box.run { Point(centerX(), centerY()) }

    fun does(action: AccessibilityNodeInfo.AccessibilityAction): Boolean = node.performAction(action.id)

    override fun toString(): String = "$label ($state) $box"
}

/**
 * The demo as somebody has it in front of them. What is on the screen is read from what the system tells screen readers, and
 * touches, keys and turns go in where those of a finger do. Nothing in the app knows that this is a test, and its clock is
 * the real one.
 */
internal class Phone {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()

    init {
        // Screen readers that run stay on, which is off by default. Everything has to ask for the same, as another connection to the system
        // turns the device back to how it was
        Configurator.getInstance().uiAutomationFlags = FLAGS
    }

    val automation: UiAutomation = instrumentation.getUiAutomation(FLAGS).apply {
        serviceInfo = serviceInfo.apply { flags = flags or AccessibilityServiceInfo.FLAG_RETRIEVE_INTERACTIVE_WINDOWS }
    }

    init {
        // What the main thread shouldn't do is in the log, as StrictMode
        instrumentation.runOnMainSync {
            StrictMode.setThreadPolicy(StrictMode.ThreadPolicy.Builder().detectAll().penaltyLog().build())
        }
        StrictMode.setVmPolicy(StrictMode.VmPolicy.Builder().detectActivityLeaks().detectLeakedClosableObjects().penaltyLog().build())
    }

    val device: UiDevice = UiDevice.getInstance(instrumentation)
    private val density get() = instrumentation.targetContext.resources.displayMetrics.density

    fun Int.dp(): Int = (this * density).toInt()

    fun shell(command: String): String = device.executeShellCommand(command)

    /** Starts the demo anew at one of its pages, and waits until that is there. */
    fun open(name: String?, shape: String = "Whole", skin: String = "Graphite") {
        val context = instrumentation.targetContext
        val intent = Intent(context, GalleryActivity::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION)
            .putExtra("open", name).putExtra("skin", skin).putExtra("screen", shape)
        val activity = instrumentation.startActivitySync(intent) as GalleryActivity
        front = activity
        // Until then what is seen is the page before, or what the system shows while an app starts
        until("The demo isn't in front", 20_000) { activity.hasWindowFocus().takeIf { it } }
        val drawn = CountDownLatch(1)
        instrumentation.runOnMainSync {
            activity.window.decorView.run {
                viewTreeObserver.registerFrameCommitCallback(drawn::countDown)
                invalidate()
            }
        }
        check(drawn.await(20, TimeUnit.SECONDS)) { "$name was never drawn" }
        settle()
        if (turns) untilTurned()
    }

    /** Waits until nothing has changed for a moment. */
    fun settle() {
        instrumentation.waitForIdleSync()
        try {
            automation.waitForIdle(300, 3000)
        } catch (_: TimeoutException) {
            // Something on it always moves, which is fine
        }
    }

    /** Everything that the app says is on the screen now. */
    fun things(): List<Thing> = windows()
        .filter { it.type == AccessibilityWindowInfo.TYPE_APPLICATION }
        .mapNotNull { it.root }
        .filter { it.packageName == "net.arxenal.demo" }
        .flatMap(::all)

    // What this side remembers of the screen may be older than what is there
    private fun windows(): List<AccessibilityWindowInfo> {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) automation.clearCache()
        return automation.windows
    }

    private fun all(root: AccessibilityNodeInfo): List<Thing> = buildList {
        fun walk(node: AccessibilityNodeInfo) {
            if (node.isVisibleToUser) add(Thing(node))
            for (i in 0 until node.childCount) node.getChild(i)?.let(::walk)
        }
        walk(root)
    }

    /** Waits until something is so, and says what was there if it never is. */
    fun <T : Any> until(what: String, limit: Long = 30_000, look: () -> T?): T {
        val end = SystemClock.uptimeMillis() + limit
        while (true) {
            look()?.let { return it }
            if (SystemClock.uptimeMillis() > end) {
                keep("failed")
                throw AssertionError("$what. There is: ${things().filter { it.label.isNotEmpty() }}")
            }
            SystemClock.sleep(20)
        }
    }

    fun untilSo(what: String, limit: Long = 30_000, so: () -> Boolean) {
        until(what, limit) { so().takeIf { it } }
    }

    /** What is called this, once it is there. */
    fun find(label: String): Thing = until("No $label") { see(label) }

    fun see(label: String): Thing? = things().find { it.label == label }

    fun says(label: String, state: String) = untilSo("$label doesn't say $state") { things().any { it.label == label && it.state == state } }

    fun shows(label: String) = untilSo("No $label") { see(label) != null }

    fun gone(label: String) = untilSo("$label is still there") { see(label) == null }

    /** Something of a test's own in the activity of the demo. */
    fun show(content: @Composable () -> Unit) {
        open(null)
        instrumentation.runOnMainSync { front.setContent(content = content) }
        settle()
    }

    lateinit var front: GalleryActivity
        private set

    private var lying = false

    // Somebody said how it has to lie
    private var turns = false

    /** Turns the device, and keeps it like that. The activity is made again by that. */
    fun turn(landscape: Boolean) {
        lying = landscape
        turns = true
        // UiDevice does nothing if what is in front, such as the home screen, lies like that already
        shell("settings put system accelerometer_rotation 0")
        shell("settings put system user_rotation ${if (landscape) 1 else 0}")
        // The home screen is always upright
        if (::front.isInitialized) untilTurned()
    }

    private fun untilTurned() {
        untilSo("It didn't turn") { (device.displayWidth > device.displayHeight) == lying }
        settle()
    }

    // --- The keyboard of the system

    /** Where it is, or null while there is none. */
    fun keyboard(): Rect? = windows().find { it.type == AccessibilityWindowInfo.TYPE_INPUT_METHOD }
        ?.let { Rect().also(it::getBoundsInScreen) }?.takeIf { it.height() > 100.dp() }

    /** Waits until it is up, and its keys have stopped moving. */
    fun untilKeyboard(): Rect {
        fun keys() = keysOfSystem().map { "${it.label} ${it.box}" }
        until("No keyboard came") { keyboard() }
        settle()
        var before = keys()
        untilSo("The keyboard never stood still") {
            SystemClock.sleep(200)
            val now = keys()
            (now.size > 20 && now == before).also { before = now }
        }
        return checkNotNull(keyboard())
    }

    private fun keysOfSystem(): List<Thing> =
        windows().filter { it.type == AccessibilityWindowInfo.TYPE_INPUT_METHOD }.mapNotNull { it.root }.flatMap(::all)

    /** Taps a key of it. */
    fun key(name: String) {
        val key = until("No key $name") { keysOfSystem().find { it.label.equals(name, ignoreCase = true) } }
        tap(key.middle)
    }

    /** All of it at once, as from a real keyboard. */
    fun type(text: String) = instrumentation.sendStringSync(text)

    fun copy(text: String) = instrumentation.runOnMainSync {
        front.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("", text))
    }

    /** Ctrl and V. */
    fun paste() {
        device.pressKeyCode(KeyEvent.KEYCODE_V, KeyEvent.META_CTRL_ON)
        settle()
    }

    // --- The system's gesture for back

    /** From the left edge to the middle. Without [leaves] the finger goes back to the edge, which takes it back. */
    fun swipeBack(leaves: Boolean = true) {
        finger(Point(1, device.displayHeight / 2)) {
            to(device.displayWidth / 2, device.displayHeight / 2, 400)
            if (!leaves) to(1, device.displayHeight / 2, 400)
        }
        // The system takes no other one before the arrow of the last has gone, and tells nobody when that is
        if (!leaves) SystemClock.sleep(1500)
        settle()
    }

    // --- A finger

    fun tap(at: Point) = finger(at) { }

    fun tap(label: String) = tap(find(label).middle)

    /** Puts a finger down, does something with it, and takes it up. */
    fun finger(at: Point, does: Finger.() -> Unit) = Finger(at).run {
        send(MotionEvent.ACTION_DOWN)
        try {
            does()
        } finally {
            send(MotionEvent.ACTION_UP) // Not left on the glass for the next test
        }
    }

    inner class Finger(private var at: Point) {
        /** As the screen says it. Many always say 1. */
        var pressure = 1f

        private val began = SystemClock.uptimeMillis()

        fun send(action: Int) {
            // Compose asks what touches it: only a finger may be a little beside something
            val finger = MotionEvent.PointerProperties().apply {
                id = 0
                toolType = MotionEvent.TOOL_TYPE_FINGER
            }
            val place = MotionEvent.PointerCoords().apply {
                x = at.x.toFloat()
                y = at.y.toFloat()
                pressure = this@Finger.pressure
                size = 1f
            }
            val now = SystemClock.uptimeMillis()
            val event = MotionEvent.obtain(began, now, action, 1, arrayOf(finger), arrayOf(place), 0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_TOUCHSCREEN, 0)
            check(automation.injectInputEvent(event, true)) { "Nobody took the finger at $at" }
            event.recycle()
        }

        /** Goes there in a straight line, as a finger does. */
        fun to(x: Int, y: Int, ms: Long = 300) {
            val from = at
            val start = SystemClock.uptimeMillis()
            do {
                val part = ((SystemClock.uptimeMillis() - start).toFloat() / ms).coerceAtMost(1f)
                at = Point((from.x + (x - from.x) * part).toInt(), (from.y + (y - from.y) * part).toInt())
                send(MotionEvent.ACTION_MOVE)
                SystemClock.sleep(8)
            } while (part < 1f)
        }

        fun by(x: Int, y: Int, ms: Long = 300) = to(at.x + x, at.y + y, ms)

        /** Stays where it is until something is so. */
        fun rest(what: String, until: () -> Boolean) = untilSo(what, so = until)

        /** Stays where it is for as long. How long something is held is what it goes by there. */
        fun rest(ms: Long) = SystemClock.sleep(ms)
    }

    /**
     * Two fingers that come down one after the other, and what happens while both are there. [does] is handed a way to move the first or the second of them, by
     * their number from 0.
     */
    fun fingers(first: Point, second: Point, does: (move: (finger: Int, x: Int, y: Int) -> Unit) -> Unit) {
        val places = arrayOf(Point(first), Point(second))
        val began = SystemClock.uptimeMillis()
        fun send(action: Int, count: Int) {
            val fingers = Array(count) { i -> MotionEvent.PointerProperties().apply { id = i; toolType = MotionEvent.TOOL_TYPE_FINGER } }
            val at = Array(count) { i -> MotionEvent.PointerCoords().apply { x = places[i].x.toFloat(); y = places[i].y.toFloat(); pressure = 1f; size = 1f } }
            val event = MotionEvent.obtain(began, SystemClock.uptimeMillis(), action, count, fingers, at, 0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_TOUCHSCREEN, 0)
            check(automation.injectInputEvent(event, true)) { "Nobody took the fingers" }
            event.recycle()
        }
        val another = 1 shl MotionEvent.ACTION_POINTER_INDEX_SHIFT
        send(MotionEvent.ACTION_DOWN, 1)
        send(MotionEvent.ACTION_POINTER_DOWN or another, 2)
        try {
            does { finger, x, y ->
                val from = Point(places[finger])
                repeat(STEPS) { i ->
                    places[finger] = Point(from.x + (x - from.x) * (i + 1) / STEPS, from.y + (y - from.y) * (i + 1) / STEPS)
                    send(MotionEvent.ACTION_MOVE, 2)
                    SystemClock.sleep(8)
                }
            }
        } finally {
            send(MotionEvent.ACTION_POINTER_UP or another, 2)
            send(MotionEvent.ACTION_UP, 1)
        }
        settle()
    }

    /** A tap of [held] milliseconds in the middle of [blocked] during which the main thread does nothing at all. What it was about comes to the app after that. */
    fun tapWhileBlocked(at: Point, held: Long, blocked: Long) {
        val blocks = CountDownLatch(1)
        front.runOnUiThread {
            blocks.countDown()
            SystemClock.sleep(blocked)
        }
        check(blocks.await(20, TimeUnit.SECONDS))
        val began = SystemClock.uptimeMillis()
        for ((action, ms) in listOf(MotionEvent.ACTION_DOWN to 0L, MotionEvent.ACTION_UP to held)) {
            SystemClock.sleep(ms)
            val event = MotionEvent.obtain(began, SystemClock.uptimeMillis(), action, at.x.toFloat(), at.y.toFloat(), 0)
            event.source = InputDevice.SOURCE_TOUCHSCREEN
            check(automation.injectInputEvent(event, false)) { "Nobody took the finger" }
            event.recycle()
        }
        SystemClock.sleep(blocked)
        settle()
    }

    /** Keeps a picture for somebody to look at. */
    fun keep(name: String) {
        val into = instrumentation.targetContext.getExternalFilesDir("kept") ?: return
        File(into, "$name.png").outputStream().use { picture().compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    /** What is on the glass, with the bars of the system. */
    fun picture(): Bitmap = automation.takeScreenshot()

    private companion object {
        const val STEPS = 20
        const val FLAGS = UiAutomation.FLAG_DONT_SUPPRESS_ACCESSIBILITY_SERVICES
    }
}
