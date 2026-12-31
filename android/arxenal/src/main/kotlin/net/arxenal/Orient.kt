package net.arxenal

import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import net.arxenal.math.MeasuredUnit
import net.arxenal.math.Measures
import net.arxenal.math.Orientation
import net.arxenal.math.Quantity
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

// --- Level ------------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxLevel] after it was made. */
@Stable
public class ArxLevelState : FacedState<ArxLevelOptions>(ArxLevelOptions(), "level"), ArxSensorState {
    /** How many degrees its right side is higher. Null: it isn't known. */
    public var x: Float? by mutableStateOf(null)
        private set

    /** The same for its upper side. */
    public var y: Float? by mutableStateOf(null)
        private set
    private val across = Known(this)
    private val along = Known(this)

    /** Other values. Null: it isn't known. */
    public fun set(x: Float?, y: Float?) {
        this.x = x.orUnknown()
        this.y = y.orUnknown()
        across.go(this.x, theme.quick)
        along.go(this.y, theme.quick)
    }

    private val both: Boolean get() = options.twoAxes

    /** Whether it knows all that it shows. */
    public val known: Boolean get() = x != null && (!both || y != null)

    /** Whether it is as good as level. */
    public val isLevel: Boolean get() = known && hypot(at(x), if (both) at(y) else 0f) <= options.within + options.step / 100

    private fun at(value: Float?) = Measures.rounded(value ?: 0f, options.step)

    override val name: String get() = "level"
    override val ownId: String get() = options.id
    override val width: Width get() = options.width
    override val faceSize: Dp get() = options.size

    override fun labelOf(options: ArxLevelOptions): String = options.label

    override fun accept(last: ArxLevelOptions?, now: ArxLevelOptions) {
        super.accept(last, now)
        if (last?.x != now.x || last?.y != now.y) set(now.x, now.y)
    }

    override val idEnds: List<String> get() = listOf("-zero")

    override fun toldOf(options: ArxLevelOptions): Told? = options.onZero?.let { Told(Word.SetZero, true, it) }

    private fun side(value: Float?, more: Word, less: Word): String {
        val here = at(value)
        return if (here == 0f) "" else word(if (here > 0) more else less, numberText(abs(here), options.step, DEGREE))
    }

    private val sides: List<String>
        get() = when {
            !known -> emptyList()
            isLevel -> listOf(word(Word.IsLevel))
            else -> listOf(side(x, Word.HigherRight, Word.HigherLeft), if (both) side(y, Word.HigherTop, Word.HigherBottom) else "")
        }

    override val says: String get() = joined(sides)
    override val caption: String get() = sides.filter(String::isNotEmpty).joinToString("\n", transform = ::capital).ifEmpty { capital(word(Word.NotKnown)) }

    override fun face(width: Float?): Extent {
        if (both) return super.face(width)
        val wide = sized(Sizes.sensorsVialWidth, width)
        return Extent(wide, min(theme.px(Sizes.sensorsVialHeight), wide / 2))
    }

    override fun Pen.face(box: Box) {
        val t = theme
        val tiny = t.tiny
        val line = if (tiny) 1f else t.px(3)
        val strong = if (isLevel) on.marks.success else on.marks.primary
        val edge = on.outlineFaint
        val fill = if (isLevel) on.levelFillGood else on.levelFill
        val range = if (options.range > 0) options.range else 10f
        if (both) {
            val bubble = max(3f, box.w * 0.11f)
            val mark = bubble + 2 * line
            val radius = box.radius
            disc(box.cx, box.cy, radius, fill)
            circle(box.cx, box.cy, radius, line, edge)
            for (way in 0 until 360 step 90) spoke(box, radius - line, mark, way.toFloat(), 1f, edge)
            if (!tiny) circle(box.cx, box.cy, (radius + mark) / 2, 1f, edge)
            circle(box.cx, box.cy, mark, line, if (known) strong else edge)
            if (!known) return
            // It stops at the edge, in the direction where it is
            val x = across.now / range
            val y = along.now / range
            val far = max(1f, hypot(x, y))
            val way = radius - bubble - 2 * line
            return disc(box.cx + x / far * way, box.cy - y / far * way, bubble, strong)
        }
        val bubble = box.h / 2 - 2 * line
        val mark = bubble + 2 * line
        val radius = if (t.skin.controlRound >= 30) box.h / 2 else t.controlRadius(box.h)
        rect(box, radius, fill)
        frame(box, radius, edge, line)
        if (known) disc(box.cx + (across.now / range).coerceIn(-1f, 1f) * (box.w - box.h) / 2, box.cy, bubble, strong)
        for (side in listOf(-1, 1)) {
            rect(Box(box.cx + side * mark - line / 2, box.y + line, line, box.h - 2 * line), 0f, if (known) strong else edge)
        }
    }
}

// --- Attitude ---------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxAttitude] after it was made. */
@Stable
public class ArxAttitudeState : FacedState<ArxAttitudeOptions>(ArxAttitudeOptions(), "attitude"), ArxSensorState {
    /** How many degrees its front is higher. Null: it isn't known. */
    public var pitch: Float? by mutableStateOf(null)
        private set

    /** How many degrees its right side is lower. Null: it isn't known. */
    public var roll: Float? by mutableStateOf(null)
        private set
    private val up = Known(this)
    private val over = Known(this)

    /** Other values. Null: it isn't known. */
    public fun set(pitch: Float?, roll: Float?) {
        this.pitch = pitch.orUnknown()
        this.roll = roll.orUnknown()
        up.go(this.pitch, theme.quick)
        over.turn(this.roll, theme.quick)
    }

    /** Whether both are known. */
    public val known: Boolean get() = pitch != null && roll != null

    override val name: String get() = "attitude"
    override val width: Width get() = options.width
    override val faceSize: Dp get() = options.size

    override fun labelOf(options: ArxAttitudeOptions): String = options.label

    override fun accept(last: ArxAttitudeOptions?, now: ArxAttitudeOptions) {
        super.accept(last, now)
        if (last?.pitch != now.pitch || last?.roll != now.roll) set(now.pitch, now.roll)
    }

    private fun side(value: Float, more: Word, less: Word): String =
        if (value == 0f) "" else word(if (value > 0) more else less, numberText(abs(value), options.step, DEGREE))

    private val sides: List<String>
        get() {
            val pitch = Measures.rounded(pitch ?: return emptyList(), options.step)
            val roll = Measures.rounded(Orientation.turn(0f, roll ?: return emptyList()), options.step)
            return listOf(side(pitch, Word.NoseUp, Word.NoseDown), side(roll, Word.RolledRight, Word.RolledLeft))
                .filter(String::isNotEmpty).ifEmpty { listOf(word(Word.IsLevel)) }
        }

    override val says: String get() = joined(sides)
    override val caption: String
        get() = when {
            !known -> capital(word(Word.NotKnown))
            theme.tiny -> sides.joinToString("\n", transform = ::capital)
            else -> capital(says)
        }

    override fun Pen.face(box: Box) {
        val t = theme
        val tiny = t.tiny
        val bit = t.skin.oneBit
        val radius = box.radius
        val line = if (tiny) 1f else t.px(3)
        if (!known) {
            circle(box.cx, box.cy, radius, line, on.outlineFaint)
            return line(box.cx - radius / 2, box.cy, box.cx + radius / 2, box.cy, line, on.outlineFaint)
        }
        val look = on.horizon
        val sky = look.sky
        val ground = look.ground
        val turned = over.now * PI.toFloat() / 180
        val across = cos(turned)
        val down = sin(turned)
        val each = radius / SEEN // For a degree
        // The horizon goes through the middle, moved along what is up
        val off = up.now.coerceIn(-90f, 90f) * each

        // In the turned picture: so far along the horizon, and so far below the middle
        fun place(along: Float, below: Float) = Pair(box.cx + along * across + below * down, box.cy - along * down + below * across)
        withinCircle(box.cx, box.cy, radius) {
            disc(box.cx, box.cy, radius, sky)
            val far = 2 * radius
            if (off < far) shape(listOf(place(-far, off), place(far, off), place(far, off + 2 * far + radius), place(-far, off + 2 * far + radius)), ground)
        }
        // A line for every ten degrees, as long as it stays on the face. Only few on a tiny one
        if (!(tiny && bit)) {
            for (degree in -90..90 step if (tiny) 20 else 10) {
                val below = off - degree * each
                if (degree == 0 || abs(below) > radius * 0.72f) continue
                val wide = radius * if (degree % 20 == 0) 0.3f else 0.18f
                val (x0, y0) = place(-wide, below)
                val (x1, y1) = place(wide, below)
                line(x0, y0, x1, y1, if (tiny) 1f else t.px(2), if (degree > 0) look.onSky else look.onGround)
            }
        }
        circle(box.cx, box.cy, radius, line, on.outlineFaint)
        // What it is on: two wings and a point, which stay
        val wings = look.wings
        val wing = radius * 0.34f
        val from = radius * 0.16f
        val thick = if (tiny) 1f else t.px(7)
        // They have to be seen on both
        if (bit) rect(Box(box.cx - from - wing - 2, box.cy - thick / 2 - 2, 2 * (from + wing) + 4, thick + 4), 0f, on.color)
        for (side in listOf(-1, 1)) line(box.cx + side * (from + wing), box.cy, box.cx + side * from, box.cy, thick, wings)
        disc(box.cx, box.cy, if (tiny) 1f else t.px(5), wings)
        if (tiny) return
        // How far it is rolled, along the edge
        spoke(box, radius - line, radius - line - t.px(16), -over.now, t.px(5), look.onSky)
        spoke(box, radius - line, radius - line - t.px(10), 0f, t.px(5), wings)
    }

    private companion object {
        // So many degrees are from the middle to the edge
        const val SEEN = 40
    }
}

// --- Compass ----------------------------------------------------------------------------------------------------------

private val POINTS = listOf(
    Word.North to Word.NorthShort,
    Word.NorthNortheast to Word.NorthNortheastShort,
    Word.Northeast to Word.NortheastShort,
    Word.EastNortheast to Word.EastNortheastShort,
    Word.East to Word.EastShort,
    Word.EastSoutheast to Word.EastSoutheastShort,
    Word.Southeast to Word.SoutheastShort,
    Word.SouthSoutheast to Word.SouthSoutheastShort,
    Word.South to Word.SouthShort,
    Word.SouthSouthwest to Word.SouthSouthwestShort,
    Word.Southwest to Word.SouthwestShort,
    Word.WestSouthwest to Word.WestSouthwestShort,
    Word.West to Word.WestShort,
    Word.WestNorthwest to Word.WestNorthwestShort,
    Word.Northwest to Word.NorthwestShort,
    Word.NorthNorthwest to Word.NorthNorthwestShort,
)

internal const val NORTH = 0
internal const val EAST = 4
internal const val SOUTH = 8
internal const val WEST = 12

internal fun Component.pointName(point: Int): String = word(POINTS[point].first)

internal fun Component.pointLetters(point: Int): String = word(POINTS[point].second)

/** What an app can do with an [ArxCompass] after it was made. */
@Stable
public class ArxCompassState : FacedState<ArxCompassOptions>(ArxCompassOptions(), "compass"), ArxSensorState {
    private var to by mutableStateOf<Float?>(null)
    internal val at = Known(this)
    private val aim = Known(this)

    /** Where it points, in degrees clockwise from north. Null: it isn't known. */
    public var heading: Float? by mutableStateOf(null)
        private set

    /** Where it should point, in the same degrees. Null: nowhere. */
    public var target: Float?
        get() = to
        set(value) {
            to = value.orUnknown()
            aim.turn(to, theme.normal)
        }

    /** Points elsewhere. It turns the shorter way. Null: it isn't known. */
    public fun set(heading: Float?) {
        this.heading = heading.orUnknown()
        at.turn(this.heading, theme.normal)
    }

    override val name: String get() = "compass"
    override val ownId: String get() = options.id
    override val width: Width get() = options.width
    override val faceSize: Dp get() = options.size

    override fun labelOf(options: ArxCompassOptions): String = options.label

    override fun accept(last: ArxCompassOptions?, now: ArxCompassOptions) {
        super.accept(last, now)
        if (last?.heading != now.heading) set(now.heading)
        if (last?.target != now.target) target = now.target
    }

    override val idEnds: List<String> get() = listOf("-calibrate")

    override fun toldOf(options: ArxCompassOptions): Told? = options.onCalibrate?.let { Told(Word.Calibrate, false, it) }

    private fun whole(degrees: Float) = Orientation.around(Measures.rounded(degrees, 1f))

    private fun letters(degrees: Float) = pointLetters(Orientation.pointOf(whole(degrees), options.points))

    // How far it is to the target
    private fun turning(heading: Float): String {
        val by = Orientation.turn(whole(heading), whole(target ?: return ""))
        return if (by == 0f) word(Word.StraightOn) else word(if (by > 0) Word.ToTheRight else Word.ToTheLeft, numberText(abs(by), 1f, DEGREE))
    }

    override val says: String
        get() {
            val heading = heading ?: return ""
            val name = pointName(Orientation.pointOf(whole(heading), options.points))
            return joined(
                word(Word.Heading, numberText(whole(heading), 1f), name),
                target?.let { word(Word.TargetAt, numberText(whole(it), 1f)) }.orEmpty(),
                turning(heading),
            )
        }

    override val caption: String
        get() {
            val heading = heading ?: return capital(word(Word.NotKnown))
            val turn = capital(turning(heading))
            if (!theme.tiny) return turn
            // There it has no room in the middle
            return listOf("${numberText(whole(heading), 1f, DEGREE)} ${letters(heading)}", turn).filter(String::isNotEmpty).joinToString("\n")
        }

    override fun Pen.face(box: Box) {
        val t = theme
        val tiny = t.tiny
        val heading = heading
        val radius = box.radius
        val strong = on.marks.primary
        val edge = on.outlineFaint
        // Up is where it points, or north. Without a heading nothing says where north is
        val zero = if (at.known && !options.fixed) -at.now else 0f
        circle(box.cx, box.cy, radius, if (tiny) 1f else t.px(3), edge)
        val out = radius - if (tiny) 2f else t.px(8)
        for (degree in 0 until 360 step if (tiny) 45 else 15) {
            if (degree % 90 == 0) continue // A letter stands there
            spoke(box, out, out - if (tiny) 2f else t.px(if (degree % 45 == 0) 12 else 7), degree + zero, if (tiny) 1f else t.px(2), edge)
        }
        val face = if (tiny || box.w < t.px(180)) t.small else t.text
        val far = out - if (tiny) 4f else face.cap / 2 + t.px(2)
        val room = if (tiny) 12f else t.px(44)
        for (point in listOf(NORTH, EAST, SOUTH, WEST)) {
            val angle = point * 22.5f + zero
            val place = Box(circleX(box.cx, far, angle) - room / 2, circleY(box.cy, far, angle) - face.cap / 2, room, face.cap)
            text(face, pointLetters(point), place, Align.Center, if (heading == null) on.muted else if (point == NORTH) on.words.danger else on.text)
        }
        if (aim.known && (at.known || options.fixed)) {
            val size = if (tiny) 2f else t.px(9)
            val x = circleX(box.cx, radius - size / 2, aim.now + zero)
            val y = circleY(box.cy, radius - size / 2, aim.now + zero)
            disc(x, y, size + if (tiny) 1f else t.px(3), on.color)
            disc(x, y, size, on.marks.success)
        }
        val middle = far - face.cap / 2 - if (tiny) 2f else t.px(6) // What the letters leave
        if (at.known) { // A needle, or where up is
            val base = if (tiny) -0.6f else if (options.fixed) 0.72f else 0.8f
            val half = if (tiny) 0.5f else if (options.fixed) 0.15f else 0.12f
            pointer(box, if (options.fixed) at.now else 0f, middle, middle * base, middle * half, strong)
        }
        if (tiny) return
        val number = when {
            box.w < t.px(150) -> t.small
            options.fixed && box.w < t.px(210) -> t.text
            else -> t.title
        }
        val wide = middle * if (options.fixed) 1.1f else 1.5f
        val gap = t.px(12)
        val high = number.cap + if (heading == null) 0f else gap + t.small.cap
        val top = box.cy - high / 2 + if (heading == null) 0f else t.px(4)
        val place = Box(box.cx - wide / 2, top, wide, number.cap)
        if (heading == null) return text(number, UNKNOWN, place, Align.Center, on.muted)
        whole(number, numberText(whole(heading), 1f, DEGREE), place, Align.Center, on.text)
        whole(t.small, letters(heading), Box(place.x, top + number.cap + gap, wide, t.small.cap), Align.Center, on.muted)
    }

    // A triangle with its tip so far from the middle, and its base so far and so wide
    private fun Pen.pointer(box: Box, degrees: Float, tip: Float, base: Float, half: Float, color: Color) {
        val x = circleX(box.cx, base, degrees)
        val y = circleY(box.cy, base, degrees)
        val corners = listOf(-half, half).map { circleX(x, it, degrees + 90) to circleY(y, it, degrees + 90) }
        shape(corners + (circleX(box.cx, tip, degrees) to circleY(box.cy, tip, degrees)), color)
    }
}

// --- Axes -------------------------------------------------------------------------------------------------------------

/** What an [ArxAxes] shows. */
public enum class AxesKind(internal val quantity: Quantity, internal val range: Float) {
    /** In m/s². */
    Acceleration(Quantity.Acceleration, 20f),

    /** In °/s. */
    Rotation(Quantity.Rotation, 250f),

    /** In µT. */
    Magnetism(Quantity.Magnetism, 100f),
}

/** What an app can do with an [ArxAxes] after it was made. */
@Stable
public class ArxAxesState : MeasuredState<ArxAxesOptions>(ArxAxesOptions(), "axes"), ArxSensorState {
    private var all by mutableStateOf(listOf<Float?>(null, null, null))
    private val ways = List(3) { Known(this) }

    /** Along the first axis. Null: it isn't known. */
    public val x: Float? get() = all[0]

    /** Along the second one. */
    public val y: Float? get() = all[1]

    /** Along the third one. */
    public val z: Float? get() = all[2]

    /** Other values, in the first unit of what it shows. Null: it isn't known. */
    public fun set(x: Float?, y: Float?, z: Float?) {
        all = listOf(x, y, z).map { it.orUnknown() }
        ways.forEachIndexed { i, way -> way.go(all[i], theme.quick) }
    }

    /** How much it is in all, in the first unit. Null if it isn't said, or if one of the three isn't known. */
    public val magnitude: Float?
        get() = all.filterNotNull().takeIf { options.magnitude && it.size == 3 }?.let { (x, y, z) -> Orientation.magnitude(Orientation.Three(x, y, z)) }

    override val name: String get() = "axes"
    override val ownId: String get() = options.id
    override val width: Width get() = options.width

    override fun labelOf(options: ArxAxesOptions): String = options.label

    override fun accept(last: ArxAxesOptions?, now: ArxAxesOptions) {
        super.accept(last, now)
        if (last == null || listOf(last.x, last.y, last.z) != listOf(now.x, now.y, now.z)) set(now.x, now.y, now.z)
    }

    override val idEnds: List<String> get() = listOf("-zero")

    override fun toldOf(options: ArxAxesOptions): Told? = options.onZero?.let { Told(Word.SetZero, true, it) }

    private val unit: MeasuredUnit get() = options.kind.quantity.unit(options.unit)
    private val range: Float get() = if (options.range > 0) options.range else options.kind.range

    private fun text(value: Float, withUnit: Boolean = true) = written(value, unit, options.step, withUnit)

    // Each of them says itself that it isn't known
    override val valueText: String get() = magnitude?.let { text(it) } ?: " "
    override val hasNotes: Boolean get() = false
    override val says: String
        get() {
            if (all.all { it == null }) return ""
            val each = all.zip(NAMES) { value, name -> word(Word.NameAndValue, name, value?.let { text(it) } ?: word(Word.NotKnown)) }
            return joined(each + magnitude?.let { word(Word.InAll, text(it)) }.orEmpty())
        }

    override val picture: Float get() = 3 * theme.px(Sizes.sensorsAxisRow)

    override fun Pen.picture(box: Box) {
        val t = theme
        val tiny = t.tiny
        val small = t.small
        val row = box.h / 3
        val high = if (tiny) 5f else t.px(14)
        val letter = if (tiny) 9f else t.px(26)
        val values = min(small.width("-" + text(range, !tiny)) + 2, box.w * 0.4f)
        val left = box.x + letter
        val room = box.w - letter - values - if (tiny) 3f else t.px(12)
        val zero = left + room / 2
        val beyond = if (tiny) 1f else t.px(4)
        all.forEachIndexed { i, value ->
            val middle = box.y + row * i + row / 2
            text(small, NAMES[i], Box(box.x, middle - small.cap / 2, letter, small.cap), Align.Left, on.muted)
            if (t.skin.oneBit) {
                rect(Box(left, middle, room, 1f), 0f, on.text)
            } else {
                rect(Box(left, middle - high / 2, room, high), min(t.controlRadius(high), t.px(4)), t.skin.trackEmpty)
            }
            if (value != null) {
                val to = zero + (ways[i].now / range).coerceIn(-1f, 1f) * room / 2
                rect(Box(min(zero, to), middle - high / 2, max(if (tiny) 1f else t.px(2), abs(to - zero)), high), 0f, on.marks[TONES[i]])
            }
            val line = if (tiny) 1f else max(1f, t.px(2))
            rect(Box(zero - line / 2, middle - high / 2 - beyond, line, high + 2 * beyond), 0f, on.muted)
            val place = Box(box.right - values, middle - small.cap / 2, values, small.cap)
            text(small, value?.let { text(it, !tiny) } ?: UNKNOWN, place, Align.Right, if (value == null) on.muted else on.text)
        }
    }

    private companion object {
        val NAMES = listOf("x", "y", "z")
        val TONES = listOf(Tone.Danger, Tone.Success, Tone.Primary)
    }
}
