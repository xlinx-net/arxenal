package net.arxenal

import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import net.arxenal.math.Measures
import net.arxenal.math.Orientation
import net.arxenal.math.Places
import net.arxenal.math.measured
import kotlin.math.max
import kotlin.math.min

// --- Battery ----------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxBattery] after it was made. */
@Stable
public class ArxBatteryState : MeasuredState<ArxBatteryOptions>(ArxBatteryOptions(), "battery"), ArxSensorState {
    /** Percent. Null: it isn't known. */
    public var level: Float? by mutableStateOf(null)
        private set

    /** Whether it is charging. */
    public var charging: Boolean by mutableStateOf(false)
        private set

    /** Seconds until it is empty, or full while it is charging. Null: it isn't said. */
    public var left: Int? by mutableStateOf(null)
        private set
    private val at = Known(this)

    /** Other values. Null: it isn't known. */
    public fun set(level: Float?, charging: Boolean = false, left: Int? = null) {
        this.level = level.orUnknown()?.coerceIn(0f, 100f)
        this.charging = charging
        this.left = left
        at.go(this.level, theme.normal)
    }

    override val name: String get() = "battery"
    override val width: Width get() = options.width

    override fun labelOf(options: ArxBatteryOptions): String = options.label

    override fun accept(last: ArxBatteryOptions?, now: ArxBatteryOptions) {
        super.accept(last, now)
        if (last?.level != now.level || last?.charging != now.charging || last.left != now.left) set(now.level, now.charging, now.left)
    }

    private val zone: Zone? get() = options.zones.at(level?.let { Measures.rounded(it, 1f) })

    // Hours and minutes, or minutes, or seconds
    private fun lengthWords(seconds: Int): String {
        if (seconds < 60) return word(Word.NSeconds, "${max(0, seconds)}")
        val minutes = (seconds + 30) / 60
        return joined(
            if (minutes >= 60) word(Word.NHours, "${minutes / 60}") else "",
            if (minutes % 60 > 0) word(Word.NMinutes, "${minutes % 60}") else "",
        )
    }

    private val chargingWords: String get() = if (charging) word(Word.Charging) else ""
    override val valueText: String get() = level?.let { numberOf(it, 1f, PERCENT) }.orEmpty()
    override val note: String get() = joined(wordsOf(zone), chargingWords)
    override val aside: String get() = left?.let { word(if (charging) Word.TimeToFull else Word.TimeLeft, lengthWords(it)) }.orEmpty()
    override val says: String
        get() {
            val rest = joined(chargingWords, aside)
            return if (level != null) joined(valueText, wordsOf(zone), rest) else if (rest.isEmpty()) "" else joined(word(Word.NotKnown), rest)
        }
    override val picture: Float get() = theme.px(Sizes.sensorsBattery)

    override fun Pen.picture(box: Box) {
        val t = theme
        val tiny = t.tiny
        val line = if (tiny) 1f else t.px(4)
        val high = box.h - if (tiny) 2f else t.px(8)
        val pole = if (tiny) 2f else t.px(8)
        val can = Box(box.x, box.cy - high / 2, box.w - pole - if (tiny) 1f else t.px(3), high)
        val radius = min(t.controlRadius(high), if (tiny) 2f else t.px(16))
        frame(can, radius, on.outlineFaint, line)
        rect(Box(box.right - pole, box.cy - high / 5, pole, high * 0.4f), if (tiny) 0f else t.px(3), on.outlineFaint)
        val inside = can.inset(2 * line)
        val color = on.marks[if (charging) Tone.Primary else zone?.tone ?: Tone.Primary]
        if (at.known && at.now > 0) {
            val full = max(if (tiny) 1f else t.px(6), (at.now / 100).coerceAtMost(1f) * inside.w)
            rect(inside.copy(w = full), max(0f, radius - line), color)
        }
        if (!charging) return
        // On what it covers, a bolt that can be seen on both
        val size = if (tiny) 9f else t.icon(Size.Medium)
        disc(inside.cx, inside.cy, size / 2 + if (tiny) 0f else t.px(5), on.color)
        icon(Icons.bolt, inside.cx, inside.cy, size, color, 1.2f)
    }
}

// --- Power meter ------------------------------------------------------------------------------------------------------

/** One of the things that an [ArxPowerMeter] shows. */
public enum class PowerPart {
    /** In V. */
    Voltage,

    /** In A. */
    Current,

    /** In W. */
    Power,

    /** In Wh, kWh or kJ. */
    Energy,
}

/** What an app can do with an [ArxPowerMeter] after it was made. */
@Stable
public class ArxPowerMeterState : SensedState<ArxPowerMeterOptions>(ArxPowerMeterOptions(), "power-meter"), ArxSensorState {
    private var all by mutableStateOf(emptyMap<PowerPart, Float>())

    /** V. Null: it isn't known. */
    public val voltage: Float? get() = all[PowerPart.Voltage]

    /** A. Less than 0 if it goes the other way. Null: it isn't known. */
    public val current: Float? get() = all[PowerPart.Current]

    /** W. Null: it isn't known. */
    public val power: Float? get() = all[PowerPart.Power]

    /** Wh. Null: it isn't known. */
    public val energy: Float? get() = all[PowerPart.Energy]

    /** Other values. Null: it isn't known. The power isn't worked out from the first two. */
    public fun set(voltage: Float?, current: Float?, power: Float?, energy: Float? = null) {
        val given = PowerPart.entries.zip(listOf(voltage, current, power, energy))
        all = buildMap { for ((part, value) in given) value.orUnknown()?.let { put(part, it) } }
    }

    override val name: String get() = "power_meter"
    override val ownId: String get() = options.id
    override val width: Width get() = options.width

    override fun labelOf(options: ArxPowerMeterOptions): String = options.label

    private fun ArxPowerMeterOptions.values() = listOf(voltage, current, power, energy)

    override fun accept(last: ArxPowerMeterOptions?, now: ArxPowerMeterOptions) {
        super.accept(last, now)
        if (last?.values() != now.values()) set(now.voltage, now.current, now.power, now.energy)
    }

    override val idEnds: List<String> get() = listOf("-reset")

    override fun toldOf(options: ArxPowerMeterOptions): Told? = options.onReset?.let { Told(Word.Reset, false, it) }

    // Without a number if it isn't known
    private class Cell(val name: String, val number: String?, val unit: String)

    private val shows: List<PowerPart>
        get() = options.shows.ifEmpty { PowerPart.entries.filter { it != PowerPart.Energy || energy != null } }

    private val cells: List<Cell>
        get() = shows.map { part ->
            val value = all[part]
            when (part) {
                PowerPart.Voltage -> Cell(word(Word.Voltage), value?.let { numberOf(it, 0.01f) }, "V")
                PowerPart.Current -> Cell(word(Word.Current), value?.let { numberOf(it, 0.01f) }, "A")
                PowerPart.Power -> Cell(word(Word.Power), value?.let { numberOf(it, 0.1f) }, "W")
                PowerPart.Energy -> options.unit.measured.let { unit -> Cell(word(Word.Energy), value?.let { written(it, unit, 0f, false) }, unit.label) }
            }
        }

    override val says: String
        get() {
            if (shows.none { it in all }) return ""
            return joined(cells.map { word(Word.NameAndValue, it.name, it.number?.plus(unitAfter(it.unit)) ?: word(Word.NotKnown)) })
        }

    private val columns: Int get() = max(1, shows.size).let { if (options.block || theme.tiny) min(2, it) else it }
    private val head: Float get() = if (label.isEmpty()) 0f else theme.high(Sizes.sliderHead, theme.body.cap * 1.8f)
    private val numbers: Face get() = if (theme.tiny) theme.small else if (options.block) theme.title else theme.text
    private val cellHigh: Float
        get() = theme.small.cap + numbers.cap + if (theme.tiny) 6f else theme.px(if (options.block) 38 else 34)

    override fun body(width: Float?): Extent =
        Extent(width ?: filled, head + max(1, (shows.size + columns - 1) / columns) * cellHigh)

    override fun paintBody(pen: Pen, box: Box) {
        val t = theme
        val tiny = t.tiny
        val small = t.small
        val high = cellHigh
        val pad = if (tiny) 1f else t.px(10)
        pen.text(t.body, label, Box(0f, 0f, box.w, head), Align.Left, on.text)
        cells.forEachIndexed { i, one ->
            val column = i % columns
            val left = box.w * column / columns
            val top = head + i / columns * high
            // Between two of them
            if (column > 0) pen.rect(Box(left, top + pad / 2, if (tiny) 1f else max(1f, t.px(2)), high - pad), 0f, on.dividingLine)
            val x = left + if (column > 0) pad else 0f
            val room = box.w * (column + 1) / columns - pad - x
            val name = top + if (tiny) 1f else t.px(6)
            pen.text(small, capital(one.name), Box(x, name, room, small.cap), Align.Left, on.muted)
            val number = one.number ?: UNKNOWN
            val face = numbers.takeIf { it.width(number) + small.width(one.unit) + (if (tiny) 2f else t.px(6)) <= room } ?: small
            // All on one line, whichever size they have
            val base = name + small.cap + (if (tiny) 3f else t.px(12)) + numbers.cap
            val wide = min(face.width(number) + 1, room)
            pen.text(face, number, Box(x, base - face.cap, wide, face.cap), Align.Left, if (one.number == null) on.muted else on.text)
            if (one.number == null) return@forEachIndexed
            val after = wide + if (tiny) 2f else t.px(5)
            pen.text(small, one.unit, Box(x + after, base - small.cap, room - after, small.cap), Align.Left, on.muted)
        }
    }
}

// --- Position ---------------------------------------------------------------------------------------------------------

/** What a satellite receiver says. */
public enum class Fix(internal val word: Word) {
    /** Nothing yet. */
    Unknown(Word.NotKnown),

    /** It is looking for satellites. */
    None(Word.NoFix),

    /** It knows where it is, but not how high. */
    Two(Word.Fix2d),

    /** That, too. */
    Three(Word.Fix3d),
}

/** What an app can do with an [ArxPosition] after it was made. */
@Stable
public class ArxPositionState : SensedState<ArxPositionOptions>(ArxPositionOptions(), "position"), ArxSensorState {
    /** What the receiver says. */
    public var fix: Fix by mutableStateOf(Fix.Unknown)
        private set
    private var at by mutableStateOf(0.0 to 0.0)

    /** How many satellites it uses. Null: it isn't said. */
    public var satellites: Int? by mutableStateOf(null)

    /** m/s over the ground. Null: it isn't said. */
    public var speed: Float? by mutableStateOf(null)
        private set

    /** Where it goes, in degrees clockwise from north. Null: it isn't said. */
    public var course: Float? by mutableStateOf(null)
        private set

    /** Metres. Null: it isn't said. */
    public var altitude: Float? by mutableStateOf(null)
        private set

    /** Degrees, north more than 0. It counts only with a fix. */
    public val latitude: Double get() = at.first

    /** Degrees, east more than 0. It counts only with a fix. */
    public val longitude: Double get() = at.second

    /** Somewhere else. */
    public fun set(fix: Fix, latitude: Double, longitude: Double) {
        this.fix = fix
        at = latitude to longitude
    }

    /** Where it goes, how fast, and how high it is. Null: it isn't said. */
    public fun setMoving(speed: Float?, course: Float?, altitude: Float? = null) {
        this.speed = speed.orUnknown()
        this.course = course.orUnknown()
        this.altitude = altitude.orUnknown()
    }

    /** Whether it knows where it is. */
    public val known: Boolean get() = fix >= Fix.Two && Places.isPlace(latitude, longitude)

    override val name: String get() = "position"
    override val width: Width get() = options.width

    override fun labelOf(options: ArxPositionOptions): String = options.label

    override fun accept(last: ArxPositionOptions?, now: ArxPositionOptions) {
        super.accept(last, now)
        if (last?.fix != now.fix || last.latitude != now.latitude || last.longitude != now.longitude) set(now.fix, now.latitude, now.longitude)
        if (last?.satellites != now.satellites) satellites = now.satellites
        if (last == null || listOf(last.speed, last.course, last.altitude) != listOf(now.speed, now.course, now.altitude)) {
            setMoving(now.speed, now.course, now.altitude)
        }
    }

    private val fixWords: String get() = joined(word(fix.word), satellites?.let { word(Word.Satellites, "$it") }.orEmpty())

    // Its two lines
    private val place: List<String>
        get() = if (!known) emptyList() else listOf(Triple(latitude, NORTH, SOUTH), Triple(longitude, EAST, WEST)).map { (degrees, more, less) ->
            val point = if (Places.partsOf(degrees, options.form).negative) less else more
            word(Word.Place, Places.textOf(degrees, options.form), pointLetters(point))
        }

    private val moving: String
        get() = if (!known) "" else joined(
            speed?.let { written(it, options.speedUnit.measured) }.orEmpty(),
            course?.let {
                val degrees = numberText(Orientation.around(Measures.rounded(it, 1f)), 1f, DEGREE)
                word(Word.Course, degrees, pointLetters(Orientation.pointOf(it)))
            }.orEmpty(),
            altitude?.let { word(Word.High, written(it, options.altitudeUnit.measured, 1f)) }.orEmpty(),
        )

    override val says: String get() = if (fix == Fix.Unknown) "" else joined(listOf(fixWords) + place + moving)

    private val head: Float get() = theme.high(Sizes.sliderHead, theme.body.cap * 1.8f)
    private val line: Float get() = theme.small.cap + if (theme.tiny) 3f else theme.px(16)
    private val row: Float get() = if (theme.tiny) line else theme.title.cap + theme.px(16)
    private val dot: Float get() = if (theme.tiny) 2f else theme.px(6)
    private val afterDot: Float get() = 3 * dot + 2
    private val most: Int get() = if (theme.tiny) 2 else 1

    private fun fixLines(width: Float) = theme.small.wrap(capital(fixWords), width - afterDot, most)

    private fun movingLines(width: Float) = theme.small.wrap(moving, width, most)

    override fun body(width: Float?): Extent {
        val wide = width ?: filled
        return Extent(wide, head + (fixLines(wide).size + movingLines(wide).size) * line + 2 * row)
    }

    override fun paintBody(pen: Pen, box: Box) {
        val t = theme
        val small = t.small
        val large = if (t.tiny) small else t.title
        var top = head
        pen.text(t.body, label.ifEmpty { word(Word.Position) }, Box(0f, 0f, box.w, top), Align.Left, on.text)
        // A dot in its colour, and the words, so that it isn't only a colour
        val color = when (fix) {
            Fix.Unknown -> on.muted
            Fix.None -> on.marks.warning
            else -> on.marks.success
        }
        if (fix >= Fix.Two || !t.skin.oneBit) pen.disc(dot, top + small.cap / 2, dot, color) else pen.circle(dot, top + small.cap / 2, dot, 1f, color)
        for (words in fixLines(box.w)) {
            pen.text(small, words, Box(afterDot, top, box.w - afterDot, small.cap), Align.Left, on.muted)
            top += line
        }
        for (words in place.ifEmpty { listOf(UNKNOWN, UNKNOWN) }) {
            val face = if (large.width(words) > box.w) t.body else large
            pen.text(face, words, Box(0f, top, box.w, large.cap), Align.Left, if (known) on.text else on.muted)
            top += row
        }
        for (words in movingLines(box.w)) {
            pen.text(small, words, Box(0f, top, box.w, small.cap), Align.Left, on.muted)
            top += line
        }
    }
}
