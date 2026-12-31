package net.arxenal.math

import kotlin.math.PI
import kotlin.math.acos
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.sin

/**
 * How something lies and where it points, from what an accelerometer and a magnetometer say. All angles are in degrees.
 *
 * Axes are those of aircraft: x goes forward, or to the upper edge of a screen, y to the right, and z down, out of its back. Lying still and flat an
 * accelerometer says 1 g on z. One that is mounted another way, or says the opposite, has to be turned to that first.
 */
public object Orientation {
    /** Something along three axes. */
    public data class Three(val x: Float, val y: Float, val z: Float) {
        internal val isOne: Boolean get() = x.isFinite() && y.isFinite() && z.isFinite()
    }

    /** How something is tilted. */
    public data class Tilt(
        /** Its front, or its upper edge, is so much higher. From -90 to 90. */
        val pitch: Float,
        /** Its right side is so much lower. From -180 to 180. */
        val roll: Float,
    )

    private const val DEGREES = 180 / PI

    private fun length(x: Double, y: Double, z: Double) = hypot(hypot(x, y), z)

    // Roll and pitch, in radians
    private fun angles(gravity: Three): Pair<Double, Double>? {
        if (!gravity.isOne || magnitude(gravity) < 1e-6f) return null
        val x = gravity.x.toDouble()
        val y = gravity.y.toDouble()
        val z = gravity.z.toDouble()
        val roll = if (hypot(y, z) < 1e-6 * length(x, y, z)) 0.0 else atan2(y, z) // Straight up or down there is no left and right
        return roll to atan2(-x, y * sin(roll) + z * cos(roll))
    }

    /**
     * From gravity, in any unit: Freescale AN4248, equations 13 and 15. It is right only while nothing else moves it. Null if there is no gravity at all.
     */
    public fun tiltOf(gravity: Three): Tilt? = angles(gravity)?.let { (roll, pitch) -> Tilt((pitch * DEGREES).toFloat(), (roll * DEGREES).toFloat()) }

    /** How far it is from lying flat, whichever way. */
    public fun offLevel(tilt: Tilt): Float = (acos((cos(tilt.pitch / DEGREES) * cos(tilt.roll / DEGREES)).coerceIn(-1.0, 1.0)) * DEGREES).toFloat()

    /**
     * Where its front points, from 0 to 360 clockwise from magnetic north, however it is tilted: Freescale AN4248, equation 22. Null near a magnetic
     * pole, or without a field. The magnet's own offset (hard iron) has to be taken away before.
     */
    public fun heading(gravity: Three, field: Three): Float? {
        val (roll, pitch) = angles(gravity) ?: return null
        if (!field.isOne) return null
        val x = field.x.toDouble()
        val y = field.y.toDouble()
        val z = field.z.toDouble()
        val right = z * sin(roll) - y * cos(roll)
        val front = x * cos(pitch) + (y * sin(roll) + z * cos(roll)) * sin(pitch)
        if (hypot(right, front) <= 1e-3 * length(x, y, z)) return null
        return around((atan2(right, front) * DEGREES).toFloat())
    }

    /** From 0 to 360, without 360 itself. */
    public fun around(degrees: Float): Float {
        if (!degrees.isFinite()) return 0f
        val all = degrees.mod(360f)
        return if (all >= 360 || all == 0f) 0f else all // Neither 360 nor -0
    }

    /** The shorter way: from -180 to 180, to the right if it is more than 0. The opposite is 180. */
    public fun turn(from: Float, to: Float): Float = around(to - from).let { if (it > 180) it - 360 else it }

    /**
     * Which of the 4, 8 or 16 [points] of the compass is nearest, by its number among the 16: 0 is north, 4 east. From the middle between two on it is
     * the next one.
     */
    public fun pointOf(degrees: Float, points: Int = 8): Int {
        val all = if (points == 4 || points == 16) points else 8
        return floor(around(degrees) / (360.0 / all) + 0.5).toInt() % all * (16 / all)
    }

    /** How much it is in all, whichever way. */
    public fun magnitude(of: Three): Float = length(of.x.toDouble(), of.y.toDouble(), of.z.toDouble()).toFloat()
}
