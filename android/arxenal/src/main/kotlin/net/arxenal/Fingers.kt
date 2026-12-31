package net.arxenal

import android.view.InputDevice
import android.view.MotionEvent
import androidx.compose.runtime.Immutable
import androidx.compose.ui.input.pointer.PointerInputChange
import kotlin.math.abs

/**
 * One finger, for what is played with several: an [ArxMpeKeys] and an [ArxXyzSurface]. The stage hands in those that Android tells it of. An app that has fingers from somewhere else, such as a
 * pad that sends MIDI, hands them in by `fingerDown()`, `fingerMove()` and `fingerUp()` of their states.
 */
@Immutable
public data class Finger(
    /** Its own number from when it comes down until it is gone. */
    val id: Int = 0,
    /** Where on the surface it is, from 0 to 1, to the right. */
    val x: Float = 0f,
    /** The same up, from the edge towards the player. */
    val y: Float = 0f,
    /** How hard it presses, from 0 to 1. Null: the hardware doesn't say, and that isn't 0. */
    val pressure: Float? = null,
    /** How fast it came down, from 0 to 1. Null: nobody measured it. */
    val speed: Float? = null,
) {
    public companion object {
        /** The dial, which plays as one. */
        public const val DIAL: Int = -2
    }
}

// What isn't a number isn't known
internal fun shareOrNull(number: Float?): Float? = number?.takeIf(Float::isFinite)?.coerceIn(0f, 1f)

internal fun shareOf(number: Float): Float = if (number.isFinite()) number.coerceIn(0f, 1f) else 0f

/**
 * Whether a screen measures how hard it is pressed. Android has a number for that from every one, and nothing that says whether it means anything: many screens always say 1.
 * So a device counts as one that measures it from where it has said two different numbers on, of fingers that were down. Until then nobody knows how hard it is. A pen that says it has a
 * pressure is believed at once. No time is in this, only what was said.
 */
internal class Pressures {
    private class Device(val first: Float) {
        var measures = false
    }

    private val devices = mutableMapOf<Int, Device>()

    // What the last event came from
    private var measures = false
    private var least = 0f
    private var most = 1f

    fun saw(event: MotionEvent) {
        val range = event.device?.getMotionRange(MotionEvent.AXIS_PRESSURE, event.source)
        least = range?.min ?: 0f
        most = range?.max ?: 1f
        // At its end some say 0, whatever was before that
        val down = event.actionMasked == MotionEvent.ACTION_DOWN || event.actionMasked == MotionEvent.ACTION_POINTER_DOWN || event.actionMasked == MotionEvent.ACTION_MOVE
        val fingers = if (down && event.isFromSource(InputDevice.SOURCE_TOUCHSCREEN)) (0 until event.pointerCount).filter { event.getToolType(it) == MotionEvent.TOOL_TYPE_FINGER } else emptyList()
        for (at in fingers) {
            val now = event.getPressure(at)
            val one = devices.getOrPut(event.deviceId) { Device(now) }
            if (abs(now - one.first) > SAME) one.measures = true
        }
        val pen = range != null && most > least && (0 until event.pointerCount).any { event.getToolType(it) == MotionEvent.TOOL_TYPE_STYLUS }
        measures = pen || devices[event.deviceId]?.measures == true && event.isFromSource(InputDevice.SOURCE_TOUCHSCREEN)
    }

    // From 0 to 1, or null if nobody knows it. It is of the event that was seen last
    fun of(change: PointerInputChange): Float? = if (!measures) null else shareOrNull((change.pressure - least) / if (most > least) most - least else 1f)

    private companion object {
        // Less than that is what is left over from reckoning
        const val SAME = 0.002f
    }
}
