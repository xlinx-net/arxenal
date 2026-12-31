package net.arxenal

import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import net.arxenal.math.Air
import net.arxenal.math.Measures
import net.arxenal.math.Measures.Sample
import net.arxenal.math.Orientation
import net.arxenal.math.Series
import net.arxenal.math.TemperatureUnit
import net.arxenal.math.measured
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.asin
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.min

// --- Thermometer ------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxThermometer] after it was made. */
@Stable
public class ArxThermometerState : MeasuredState<ArxThermometerOptions>(ArxThermometerOptions(), "thermometer"), ArxSensorState {
    /** °C. Null: it isn't known. */
    public var value: Float? by mutableStateOf(null)
        private set

    /** How it feels, in °C, if the app says it. */
    public var feels: Float? by mutableStateOf(null)
        private set
    private val at = Known(this)

    /** Another value. Null: it isn't known. */
    public fun set(value: Float?, feels: Float? = null) {
        this.value = value.orUnknown()
        this.feels = feels.orUnknown()
        at.go(this.value, theme.normal)
    }

    override val name: String get() = "thermometer"
    override val width: Width get() = options.width

    override fun labelOf(options: ArxThermometerOptions): String = options.label

    override fun accept(last: ArxThermometerOptions?, now: ArxThermometerOptions) {
        super.accept(last, now)
        if (last?.value != now.value || last?.feels != now.feels) set(now.value, now.feels)
    }

    private fun text(value: Float) = written(value, options.unit.measured, options.step)

    // What it counts as goes by what is written, in the unit that is shown: 67.9°F is below a zone from 20°C on
    private val zone: Zone?
        get() {
            val now = value ?: return null
            val unit = options.unit.measured
            if (unit.offset == 0f) return options.zones.at(Measures.rounded(now, if (options.step > 0) options.step else unit.step))
            fun written(value: Float) = Measures.rounded(Measures.shown(value, unit), if (options.step > 0) options.step else unit.step)
            // Its ends as they are in that unit, so that nothing has to come back
            return Measures.among(options.zones.map { Measures.Span(Measures.shown(it.from, unit), Measures.shown(it.to, unit)) }, written(now)).let(options.zones::getOrNull)
        }

    override val valueText: String get() = value?.let { text(it) }.orEmpty()
    override val note: String get() = wordsOf(zone)
    override val aside: String get() = if (value == null) "" else feels?.let { word(Word.FeelsLike, text(it)) }.orEmpty()
    override val says: String get() = if (value == null) "" else joined(valueText, note, aside)
    override val picture: Float get() = theme.px(Sizes.sensorsZones)

    override fun Pen.picture(box: Box) {
        val t = theme
        val tiny = t.tiny
        val bulb = (box.h - 2) / 2
        val high = if (tiny) 5f else t.px(18)
        val left = box.x + bulb
        val line = if (tiny) 1f else t.px(3)
        val edge = on.outlineFaint
        val color = on.marks[zone?.tone ?: options.tone]
        fun tube(from: Float, to: Float, high: Float, color: Color) = rect(Box(from, box.cy - high / 2, to - from, high), high / 2, color)
        // The glass, around the bulb and the tube, and then what is in it
        disc(left, box.cy, bulb, edge)
        tube(left, box.right, high, edge)
        disc(left, box.cy, bulb - line, on.color)
        tube(left, box.right - line, high - 2 * line, on.color)
        val inside = max(1f, high - 4 * line)
        val start = left + bulb - line
        val room = box.right - 3 * line - start
        if (at.known) {
            disc(left, box.cy, max(1f, bulb - 2 * line), color)
            tube(left, start + Series.shareOf(at.now, options.min, options.max) * room, inside, color)
        }
        if (tiny) return
        for (i in 1..9) { // A mark for every tenth of it
            rect(Box(start + room * i / 10, box.cy + high / 2 + t.px(3), max(1f, t.px(2)), t.px(if (i % 5 == 0) 8 else 5)), 0f, edge)
        }
    }
}

// --- Hygrometer -------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxHygrometer] after it was made. */
@Stable
public class ArxHygrometerState : MeasuredState<ArxHygrometerOptions>(ArxHygrometerOptions(), "hygrometer"), ArxSensorState {
    /** Relative humidity in percent. Null: it isn't known. */
    public var value: Float? by mutableStateOf(null)
        private set

    /** °C, for the dew point. Null: it isn't known. */
    public var temperature: Float? by mutableStateOf(null)
        private set
    private val at = Known(this)

    /** Other values. Null: it isn't known. */
    public fun set(value: Float?, temperature: Float? = null) {
        this.value = value.orUnknown()
        this.temperature = temperature.orUnknown()
        at.go(this.value, theme.normal)
    }

    /** °C, or null if it doesn't follow from what is known. */
    public val dewPoint: Float? get() = Air.dewPoint(temperature ?: return null, value ?: return null)

    override val name: String get() = "hygrometer"
    override val width: Width get() = options.width

    override fun labelOf(options: ArxHygrometerOptions): String = options.label

    override fun accept(last: ArxHygrometerOptions?, now: ArxHygrometerOptions) {
        super.accept(last, now)
        if (last?.value != now.value || last?.temperature != now.temperature) set(now.value, now.temperature)
    }

    private val zone: Zone? get() = options.zones.at(value?.let { Measures.rounded(it, 1f) })
    override val valueText: String get() = value?.let { numberOf(it, 1f, PERCENT) }.orEmpty()
    override val note: String get() = wordsOf(zone)
    override val aside: String get() = dewPoint?.let { word(Word.DewPoint, written(it, options.unit.measured)) }.orEmpty()
    override val says: String get() = if (value == null) "" else joined(valueText, note, aside)
    override val picture: Float get() = theme.px(Sizes.sensorsZones)

    override fun Pen.picture(box: Box): Unit = zones(box, options.zones, at, zone?.tone ?: Tone.Primary) { it / 100 }
}

// --- Barometer --------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxBarometer] after it was made. It never asks what time it is: the last sample is now. */
@Stable
public class ArxBarometerState : FacedState<ArxBarometerOptions>(ArxBarometerOptions(), "barometer"), ArxSensorState {
    private var before by mutableStateOf(emptyList<Sample>())
    private val at = Known(this)

    /** hPa. Null: it isn't known. */
    public var value: Float? by mutableStateOf(null)
        private set

    /** Another value. Null: it isn't known. */
    public fun set(value: Float?) {
        this.value = value.orUnknown()
        at.go(this.value, theme.slow)
    }

    /** What it was before, the oldest first and the last one now. */
    public fun setSamples(samples: List<Sample>) {
        before = samples.toList()
    }

    /** How many hPa it changed in three hours. Null if the samples don't go back that far. */
    public val change: Float? get() = Measures.change(before, HOURS * 3600L)

    override val name: String get() = "barometer"
    override val width: Width get() = options.width
    override val faceSize: Dp get() = options.size

    override fun labelOf(options: ArxBarometerOptions): String = options.label

    override fun accept(last: ArxBarometerOptions?, now: ArxBarometerOptions) {
        super.accept(last, now)
        if (last?.value != now.value) set(now.value)
        if (last?.samples != now.samples) setSamples(now.samples)
    }

    private val by: Float? get() = change?.let { Measures.rounded(it, 0.1f) }

    private val trend: String
        get() {
            val by = by ?: return ""
            val unit = options.unit.measured
            // Ten times as exact as the value
            val words = written(abs(by), unit, unit.step / 10)
            return joined(wordsOf(options.trends.at(by)), if (by == 0f) "" else word(Word.InHours, words, "$HOURS"))
        }

    private val valueText: String get() = value?.let { written(it, options.unit.measured, options.step) }.orEmpty()
    override val says: String get() = if (value == null) "" else joined(valueText, trend)
    override val caption: String get() = capital(if (value == null) word(Word.NotKnown) else trend)

    override fun Pen.face(box: Box) {
        val t = theme
        val tiny = t.tiny
        val radius = box.radius
        val line = if (tiny) 1f else t.px(3)
        circle(box.cx, box.cy, radius, line, on.outlineFaint)
        fun angle(value: Float) = START + SWEEP * Series.shareOf(value, options.min, options.max)
        val marks = if (tiny) 5 else 20
        for (i in 0..marks) {
            val outer = radius - line - if (tiny) 1f else t.px(6)
            val inner = outer - if (tiny) 2f else t.px(if (i % 5 == 0) 15 else 7)
            spoke(box, outer, inner, START + SWEEP * i / marks, if (tiny) 1f else t.px(if (i % 5 == 0) 4 else 2), on.muted)
        }
        val now = value
        val by = by
        if (at.known) {
            val far = radius - line - if (tiny) 3f else t.px(18)
            // Where the needle was three hours ago
            val change = change
            if (change != null && now != null && !tiny) spoke(box, far * 0.55f, far, angle(now - change), t.px(3), on.outlineFaint)
            val needle = on.marks.primary
            val hub = if (tiny) 2f else t.px(9)
            spoke(box, -far * 0.16f, far, angle(at.now), if (tiny) 1f else t.px(5), needle, true)
            disc(box.cx, box.cy, hub, needle)
            disc(box.cx, box.cy, hub / 2, on.color)
        }
        val ink = if (now == null) on.muted else on.text
        if (tiny) {
            val low = Box(box.cx - box.w * 0.43f, box.cy + radius * 0.4f, box.w * 0.86f, t.small.cap + 1)
            rect(low, 0f, on.color)
            val number = now?.let { written(it, options.unit.measured, options.step, false) } ?: UNKNOWN
            return text(t.small, number, low, Align.Center, ink)
        }
        val value = valueText.ifEmpty { UNKNOWN }
        val face = if (t.title.width(value) < box.w * 0.56f) t.title else t.text
        val low = box.cy + radius * 0.46f
        whole(face, value, Box(box.cx - box.w * 0.31f, low, box.w * 0.62f, face.cap), Align.Center, ink)
        if (by == null || now == null) return
        // Which way it goes, between the number and the edge
        val icon = if (by > 0) Icons.chevronUp else if (by < 0) Icons.chevronDown else Icons.minus
        icon(icon, box.cx, low + face.cap + t.px(20), t.icon(Size.Small), on.marks[options.trends.at(by)?.tone ?: Tone.Neutral], 1.3f)
    }

    private companion object {
        const val HOURS = 3
        const val START = 225f
        const val SWEEP = 270f
    }
}

// --- Altimeter --------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxAltimeter] after it was made. A height from satellites is something else: that is in an [ArxPosition]. */
@Stable
public class ArxAltimeterState(reference: Float = Air.STANDARD) : SensedState<ArxAltimeterOptions>(ArxAltimeterOptions(), "altimeter"), ArxSensorState {
    private var level by mutableFloatStateOf(inside(reference) ?: Air.STANDARD)

    /** hPa, where it is. Null: it isn't known. */
    public var pressure: Float? by mutableStateOf(null)
        private set

    /** hPa at sea level. */
    public val reference: Float get() = level

    /** Another pressure where it is. Null: it isn't known. */
    public fun set(pressure: Float?) {
        this.pressure = pressure.orUnknown()
    }

    /** Another one at sea level, kept from 870 to 1085. Doesn't call back. */
    public fun setReference(reference: Float) {
        level = inside(reference) ?: return
        parts.forEach(::dress)
    }

    /** Metres. Null if it isn't known. */
    public val altitude: Float? get() = Air.altitude(pressure ?: return null, reference)

    override val name: String get() = "altimeter"
    override val ownId: String get() = options.id
    override val width: Width get() = options.width
    override val middle: Boolean get() = true

    override fun labelOf(options: ArxAltimeterOptions): String = options.label

    override fun accept(last: ArxAltimeterOptions?, now: ArxAltimeterOptions) {
        super.accept(last, now)
        if (last?.pressure != now.pressure) set(now.pressure)
    }

    override fun sayingOf(options: ArxAltimeterOptions): Any? = options.reference

    override fun assign(now: ArxAltimeterOptions, first: Boolean): Unit = setReference(now.reference)

    override fun save(): Any? = reference

    override fun restore(saved: Any) {
        level = inside(saved as? Float ?: return) ?: return
    }

    override val idEnds: List<String> get() = listOf("-reference")

    override fun hasPart(options: ArxAltimeterOptions): Boolean = options.onReference != null

    override fun makePart(): Component = ArxStepperState(reference)

    // Somebody always knows it, as there is one that it begins with
    private val moved: (Float?, String) -> Unit = { to, _ ->
        if (to != null) {
            level = to
            changed()
            options.onReference?.takeUnless { isGone }?.invoke(to)
        }
    }

    override fun dress(part: Component) {
        val unit = options.referenceUnit.measured
        (part as? ArxStepperState)?.take(
            ArxStepperOptions(
                label = word(Word.Reference),
                id = id + idEnds.single(),
                value = reference,
                min = LEAST,
                max = MOST,
                units = listOf(StepperUnit(unit.label, unit.id, unit.factor, unit.offset, unit.step)),
                onChange = moved,
            ),
        )
    }

    private val number: String get() = altitude?.let { written(it, options.unit.measured, options.step, false) }.orEmpty()
    private val referenceWords: String get() = word(Word.ReferenceIs, written(reference, options.referenceUnit.measured))
    override val says: String get() = if (altitude == null) "" else joined(number + unitAfter(options.unit.measured.label), referenceWords)

    private val high: Float get() = if (theme.tiny) theme.small.cap else theme.display.cap
    private val nameHigh: Float get() = if (label.isEmpty()) 0f else theme.small.cap + between

    override fun body(width: Float?): Extent =
        Extent(width ?: filled, nameHigh + high + 2 + if (hasPart(options)) 0f else theme.small.cap + between)

    override fun paintBody(pen: Pen, box: Box) {
        val small = theme.small
        pen.text(small, theme.caps(label), Box(0f, 1f, box.w, small.cap), Align.Center, on.muted)
        val place = Box(0f, 1 + nameHigh, box.w, high)
        if (altitude == null) pen.number(place, UNKNOWN, "", on.muted) else pen.number(place, number, options.unit.measured.label, on.text)
        if (!hasPart(options)) pen.text(small, referenceWords, Box(0f, place.bottom + between, box.w, small.cap), Align.Center, on.muted)
    }

    private companion object {
        // What was ever measured at sea level lies between these
        const val LEAST = 870f
        const val MOST = 1085f

        fun inside(reference: Float): Float? = reference.orUnknown()?.coerceIn(LEAST, MOST)
    }
}

// --- Air quality ------------------------------------------------------------------------------------------------------

/** What an [ArxAirQuality] measures. */
public enum class AirKind(internal val word: Word, internal val unit: String, internal val ends: Pair<Float, Float>) {
    /** Carbon dioxide, in parts per million. */
    Co2(Word.Co2, "ppm", 400f to 2600f),

    /** Sensirion's index of what evaporates, from 1 to 500. 100 is the average of the last day. */
    Voc(Word.VocIndex, "", 0f to 500f),

    /** Particles up to 2.5 µm, in µg/m³. */
    Particles(Word.Particles, "\u00B5g/m\u00B3", 0f to 100f),
}

/** What an app can do with an [ArxAirQuality] after it was made. */
@Stable
public class ArxAirQualityState : MeasuredState<ArxAirQualityOptions>(ArxAirQualityOptions(), "air-quality"), ArxSensorState {
    /** In the unit of what it measures. Null: it isn't known. */
    public var value: Float? by mutableStateOf(null)
        private set
    private val at = Known(this)

    /** Another value. Null: it isn't known. */
    public fun set(value: Float?) {
        this.value = value.orUnknown()
        at.go(this.value, theme.normal)
    }

    override val name: String get() = "air_quality"
    override val ownId: String get() = options.id
    override val width: Width get() = options.width

    override fun labelOf(options: ArxAirQualityOptions): String = options.label

    override fun accept(last: ArxAirQualityOptions?, now: ArxAirQualityOptions) {
        super.accept(last, now)
        if (last?.value != now.value) set(now.value)
    }

    override val idEnds: List<String> get() = listOf("-calibrate")

    override fun toldOf(options: ArxAirQualityOptions): Told? = options.onCalibrate?.let { Told(Word.Calibrate, false, it) }

    private val zones: List<Zone>
        get() = options.zones.ifEmpty {
            when (options.kind) {
                AirKind.Co2 -> Zones.airQualityCo2
                AirKind.Voc -> Zones.airQualityVoc
                AirKind.Particles -> Zones.airQualityParticles
            }
        }
    private val ends: Pair<Float, Float> get() = if (options.max > options.min) options.min to options.max else options.kind.ends
    private val zone: Zone? get() = zones.at(value?.let { Measures.rounded(it, 1f) })

    override val title: String get() = label.ifEmpty { word(options.kind.word) }

    // Always with a space: µ is a letter, and not a sign such as °
    override val valueText: String
        get() = value?.let { numberOf(it, 1f) + if (options.kind.unit.isEmpty()) "" else " ${options.kind.unit}" }.orEmpty()
    override val note: String get() = wordsOf(zone)
    override val says: String get() = if (value == null) "" else joined(valueText, note)
    override val reads: String get() = withTitle(super.reads, title)
    override val picture: Float get() = theme.px(Sizes.sensorsZones)

    override fun Pen.picture(box: Box): Unit =
        zones(box, zones, at, zone?.tone ?: Tone.Primary) { Series.shareOf(it, ends.first, ends.second) }
}

// Without a label it says what it measures
private fun SensedState<*>.withTitle(reads: String, title: String): String = if (label.isEmpty()) word(Word.LabelAndValue, title, reads) else reads

// --- Light ------------------------------------------------------------------------------------------------------------

/** What an [ArxLightLevel] shows. */
public enum class LightKind(internal val word: Word, internal val unit: String) {
    /** Illuminance, on a logarithmic scale from 1 to 100000. */
    Lux(Word.Light, "lx"),

    /** The global solar UV index, from 0 to 12. */
    Uv(Word.UvIndex, ""),
}

/** What an app can do with an [ArxLightLevel] after it was made. */
@Stable
public class ArxLightLevelState : MeasuredState<ArxLightLevelOptions>(ArxLightLevelOptions(), "light-level"), ArxSensorState {
    /** Lux, or the index. Null: it isn't known. */
    public var value: Float? by mutableStateOf(null)
        private set

    // From 0 to 1
    private val at = Known(this)

    /** Another value. Null: it isn't known. */
    public fun set(value: Float?) {
        this.value = value.orUnknown()
        at.go(this.value?.let(::share), theme.normal)
    }

    // Lux by its logarithm
    private fun share(value: Float) = when {
        options.kind == LightKind.Uv -> Series.shareOf(value, 0f, 12f)
        value <= 1 -> 0f
        else -> Series.shareOf(log10(value), 0f, 5f)
    }

    override val name: String get() = "light_level"
    override val width: Width get() = options.width

    override fun labelOf(options: ArxLightLevelOptions): String = options.label

    override fun accept(last: ArxLightLevelOptions?, now: ArxLightLevelOptions) {
        super.accept(last, now)
        if (last?.value != now.value || last?.kind != now.kind) set(now.value)
    }

    private val zones: List<Zone> get() = options.zones.ifEmpty { if (options.kind == LightKind.Uv) Zones.lightLevelUv else Zones.lightLevelLux }
    private val zone: Zone? get() = zones.at(value?.let { Measures.rounded(it, 1f) })

    override val title: String get() = label.ifEmpty { word(options.kind.word) }
    override val valueText: String get() = value?.let { numberOf(it, 1f, options.kind.unit) }.orEmpty()
    override val note: String get() = wordsOf(zone)
    override val says: String get() = if (value == null) "" else joined(valueText, note)
    override val reads: String get() = withTitle(super.reads, title)
    override val picture: Float get() = theme.px(Sizes.sensorsZones)

    override fun Pen.picture(box: Box) {
        val shares = zones.map { it.copy(from = share(it.from), to = share(it.to)) }
        zones(box, shares, at, zone?.tone ?: Tone.Primary) { it }
    }
}

// --- Wind -------------------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxWind] after it was made. North is up. */
@Stable
public class ArxWindState : FacedState<ArxWindOptions>(ArxWindOptions(), "wind"), ArxSensorState {
    /** m/s, on average. Null: it isn't known. */
    public var speed: Float? by mutableStateOf(null)
        private set

    /** Where it comes from, in degrees clockwise from north. Null: it isn't known. */
    public var from: Float? by mutableStateOf(null)
        private set

    /** m/s. Null: it isn't said. */
    public var gust: Float? by mutableStateOf(null)
        private set
    private val way = Known(this)

    /** Other values. Null: it isn't known. */
    public fun set(speed: Float?, from: Float?, gust: Float? = null) {
        this.speed = speed.orUnknown()
        this.from = from.orUnknown()
        this.gust = gust.orUnknown()
        way.turn(this.from, theme.normal)
    }

    override val name: String get() = "wind"
    override val width: Width get() = options.width
    override val faceSize: Dp get() = options.size

    override fun labelOf(options: ArxWindOptions): String = options.label

    override fun accept(last: ArxWindOptions?, now: ArxWindOptions) {
        super.accept(last, now)
        if (last == null || listOf(last.speed, last.from, last.gust) != listOf(now.speed, now.from, now.gust)) set(now.speed, now.from, now.gust)
    }

    private fun text(speed: Float, withUnit: Boolean = true) = written(speed, options.unit.measured, withUnit = withUnit)

    private val zone: Zone? get() = options.zones.at(speed?.let { Measures.rounded(it, 0.1f) })

    private val about: String
        get() = joined(
            wordsOf(zone),
            from?.let { word(Word.FromThe, pointName(Orientation.pointOf(it, options.points))) }.orEmpty(),
            gust?.let { word(Word.Gusts, text(it)) }.orEmpty(),
        )

    override val says: String
        get() = speed?.let { joined(text(it), about) } ?: if (from == null) "" else joined(word(Word.NotKnown), about)

    override val caption: String
        get() {
            val speed = speed ?: return capital(word(Word.NotKnown))
            return (if (theme.tiny) text(speed) + "\n" else "") + capital(about) // There it has no room in the middle
        }

    override fun Pen.face(box: Box) {
        val t = theme
        val tiny = t.tiny
        val letters = if (tiny || box.w < t.px(180)) t.small else t.text
        val ring = box.radius - if (tiny) 4f else letters.cap / 2
        // The letters stand in the ring, which has a gap for each
        val gap = asin(min(0.9f, (if (tiny) 6f else letters.cap) / ring)) * 180 / PI.toFloat() + if (tiny) 2 else 4
        for ((i, point) in listOf(NORTH, EAST, SOUTH, WEST).withIndex()) {
            val angle = i * 90f
            arc(box.cx, box.cy, ring, if (tiny) 1f else t.px(3), angle + gap, angle + 90 - gap, on.outlineFaint, false)
            val room = letters.cap * 3
            val place = Box(circleX(box.cx, ring, angle) - room / 2, circleY(box.cy, ring, angle) - letters.cap / 2, room, letters.cap)
            text(letters, pointLetters(point), place, Align.Center, on.muted)
        }
        if (way.known) { // An arrow in the ring, from where it comes and to the middle
            val color = on.marks[zone?.tone?.takeIf { it != Tone.Success } ?: Tone.Primary]
            val out = ring + if (tiny) 2f else t.px(10)
            val tip = ring * 0.62f
            val half = if (tiny) 3f else t.px(15)
            fun corner(far: Float, beside: Float): Pair<Float, Float> {
                val x = circleX(box.cx, far, way.now)
                val y = circleY(box.cy, far, way.now)
                return circleX(x, beside, way.now + 90) to circleY(y, beside, way.now + 90)
            }
            val (x, y) = corner((out + tip) / 2, 0f)
            disc(x, y, (out - tip) / 2 + if (tiny) 1f else t.px(8), on.color)
            shape(listOf(corner(tip, 0f), corner(out, half), corner(out - half * 0.4f, 0f), corner(out, -half)), color)
        }
        if (tiny) return
        val speed = speed
        val room = ring * 1.1f
        val unit = t.small.cap + t.px(12)
        val high = t.display.cap
        val top = box.cy - (high + unit) / 2
        number(Box(box.cx - room / 2, top, room, high), speed?.let { text(it, false) } ?: UNKNOWN, "", if (speed == null) on.muted else on.text)
        if (speed == null) return
        text(t.small, options.unit.measured.label, Box(box.cx - room / 2, top + high + unit - t.small.cap, room, t.small.cap), Align.Center, on.muted)
    }
}
