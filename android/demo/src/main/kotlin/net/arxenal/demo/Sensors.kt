package net.arxenal.demo

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import net.arxenal.AirKind
import net.arxenal.AxesKind
import net.arxenal.Fix
import net.arxenal.ArxAirQuality
import net.arxenal.ArxAltimeter
import net.arxenal.ArxAttitude
import net.arxenal.ArxAxes
import net.arxenal.ArxBarometer
import net.arxenal.ArxBattery
import net.arxenal.ArxCompass
import net.arxenal.ArxDistance
import net.arxenal.ArxHygrometer
import net.arxenal.ArxLevel
import net.arxenal.ArxLightLevel
import net.arxenal.ArxPage
import net.arxenal.ArxPosition
import net.arxenal.ArxPowerMeter
import net.arxenal.ArxPresence
import net.arxenal.ArxPulse
import net.arxenal.ArxScale
import net.arxenal.ArxSelect
import net.arxenal.ArxSlider
import net.arxenal.ArxTank
import net.arxenal.ArxThermometer
import net.arxenal.ArxToggle
import net.arxenal.ArxWind
import net.arxenal.Choice
import net.arxenal.LightKind
import net.arxenal.PowerPart
import net.arxenal.TankMark
import net.arxenal.Tone
import net.arxenal.Width
import net.arxenal.Zone
import net.arxenal.math.Measures.Sample
import net.arxenal.math.PlaceForm
import net.arxenal.math.SpeedUnit

// The kit reads no sensor. Here somebody plays one: what it says, and whether it says anything
@Composable
internal fun Played(from: Float, to: Float, start: Float, step: Float = 1f, show: @Composable (value: Float?) -> Unit) {
    var value by rememberSaveable { mutableFloatStateOf(start) }
    var known by rememberSaveable { mutableStateOf(true) }
    ArxPage {
        show(value.takeIf { known })
        ArxSlider("What it says", value, min = from, max = to, step = step) { value = it }
        ArxToggle("It says something", known, width = Width.Fill) { known = it }
    }
}

private val inTheFridge = listOf(Zone(-30f, 2f, "Too cold", Tone.Warning), Zone(2f, 8f, "good", Tone.Success), Zone(8f, 50f, "Too warm", Tone.Danger))

internal val motion: Array<Pair<String, @Composable () -> Unit>> = arrayOf(
    "Level" to {
        var flat by rememberSaveable { mutableFloatStateOf(0f) }
        Played(-12f, 12f, 2.3f, 0.1f) { x ->
            // What was taken away is for the app to remember
            ArxLevel("Table", x?.minus(flat), y = -1.4f, twoAxes = true) { flat = x ?: 0f }
            ArxLevel("Shelf", x)
        }
    },
    "Attitude" to { Played(-60f, 60f, -14f) { ArxAttitude("Boat", 8f, it) } },
    "Compass" to {
        Played(0f, 360f, 271f) {
            ArxCompass("Course", it, target = 300f) {}
            ArxCompass("Needle", it, fixed = true)
        }
    },
    "Axes" to {
        Played(-20f, 20f, -3.2f, 0.1f) {
            ArxAxes("Shaking", it, 1.1f, 9.4f) {}
            ArxAxes("Turning", it, 12f, null, kind = AxesKind.Rotation)
        }
    },
)

internal val air: Array<Pair<String, @Composable () -> Unit>> = arrayOf(
    "Thermometer" to {
        Played(-20f, 50f, 31.5f, 0.5f) {
            ArxThermometer("Outside", it, age = 200)
            ArxThermometer("Fridge", it, zones = inTheFridge)
        }
    },
    "Hygrometer" to { Played(0f, 100f, 72f) { ArxHygrometer("Bathroom", it, temperature = 21f) } },
    "Barometer" to {
        Played(960f, 1060f, 1018f) { now ->
            ArxBarometer("Pressure", now, samples = if (now == null) emptyList() else listOf(Sample(0, 1015.8f), Sample(3 * 3600, now)))
        }
    },
    "Altimeter" to {
        var level by rememberSaveable { mutableFloatStateOf(1021f) }
        Played(500f, 1050f, 954f) { ArxAltimeter("Height", it, level) { to -> level = to } }
    },
    "AirQuality" to {
        Played(0f, 2600f, 1240f, 10f) {
            ArxAirQuality(it) {}
            ArxAirQuality(it?.div(10), kind = AirKind.Particles, label = "Smoke")
        }
    },
    "LightLevel" to {
        Played(0f, 12f, 7f) {
            ArxLightLevel(it, kind = LightKind.Uv)
            ArxLightLevel(it?.times(100), label = "Desk")
        }
    },
    "Wind" to { Played(0f, 360f, 240f) { ArxWind("Pier", 9.2f, it, gust = 14.1f) } },
)

internal val power: Array<Pair<String, @Composable () -> Unit>> = arrayOf(
    "Battery" to {
        Played(0f, 100f, 76f) {
            ArxBattery("Boat", it, left = 15300)
            ArxBattery("Phone", it, charging = true)
        }
    },
    "PowerMeter" to {
        Played(0f, 20f, 4.1f, 0.1f) {
            ArxPowerMeter("Sun", 13.42f, it, it?.times(13.42f))
            ArxPowerMeter("Workshop", 230f, it, null, shows = listOf(PowerPart.Current, PowerPart.Energy), energy = 8420f, block = true) {}
        }
    },
    "Position" to {
        var fix by rememberSaveable { mutableStateOf(Fix.Three) }
        ArxPage {
            ArxPosition(
                "Aurora",
                fix,
                satellites = 9,
                latitude = 54.31872,
                longitude = -10.14033,
                form = PlaceForm.Minutes,
                altitude = 12f,
                speed = 3.1f,
                speedUnit = SpeedUnit.Kn,
                course = 285f,
            )
            ArxSelect(Fix.entries.map { Choice(it.name) }, fix.ordinal, label = "What it says") { fix = Fix.entries[it] }
        }
    },
)

internal val near: Array<Pair<String, @Composable () -> Unit>> = arrayOf(
    "Distance" to { Played(0f, 5f, 2.4f, 0.1f) { ArxDistance("Wall", it, nearAt = 0.8f) } },
    "Presence" to {
        var there by rememberSaveable { mutableStateOf(true) }
        ArxPage {
            ArxPresence("Office", there, since = "14:05")
            ArxPresence("Hall", null)
            ArxToggle("Somebody", there, width = Width.Fill) { there = it }
        }
    },
    "Tank" to {
        Played(0f, 100f, 63f) {
            ArxTank("Water", it, capacity = 120f, marks = listOf(TankMark(25f, "low"), TankMark(90f, "full")))
            ArxTank("Waste", it, zones = listOf(Zone(0f, 80f, "", Tone.Primary), Zone(80f, 101f, "Empty it soon", Tone.Danger)), height = 90.dp)
        }
    },
    "Scale" to {
        var tare by rememberSaveable { mutableFloatStateOf(0f) }
        Played(0f, 2000f, 482f) { ArxScale("Flour", it?.minus(tare), tare = tare, capacity = 1800f) { tare = it ?: 0f } }
    },
)

internal val body: Array<Pair<String, @Composable () -> Unit>> = arrayOf(
    "Pulse" to {
        Played(30f, 200f, 64f) {
            ArxPulse("Pulse", it, oxygen = 98f)
            ArxPulse("Wrist", it, worn = false)
        }
    },
)
