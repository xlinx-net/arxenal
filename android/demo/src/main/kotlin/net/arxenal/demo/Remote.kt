package net.arxenal.demo

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import net.arxenal.ArxEnvelope
import net.arxenal.ArxMixerStrip
import net.arxenal.ArxPage
import net.arxenal.ArxRangeSlider
import net.arxenal.ArxSlider
import net.arxenal.ArxStage
import net.arxenal.ArxText
import net.arxenal.ArxToggle
import net.arxenal.ArxTransport
import net.arxenal.DialKind
import net.arxenal.DisabledPart
import net.arxenal.LocalStage
import net.arxenal.PartName
import net.arxenal.Width
import net.arxenal.math.EnvelopeStage
import net.arxenal.math.Envelopes
import net.arxenal.math.Units
import net.arxenal.rememberArxEnvelopeState
import net.arxenal.rememberArxMixerStripState
import net.arxenal.rememberArxRangeSliderState
import net.arxenal.rememberArxTransportState
import kotlin.math.pow
import kotlin.math.roundToInt

// What a page knows of an instrument somewhere else: places on scales of its own, and the words that it sends for them. Here they are made up
private val milliseconds: (Float) -> String = { place -> Envelopes.timeText(10_000f.pow(place)) }
private val hertz: (Float) -> String = { place -> Units.text(20 * 1000f.pow(place / 200), 1f, "Hz") }

/** Controls whose numbers only the app knows, some of which can't be changed now, with a dial or without one. */
@Composable
internal fun Remote() {
    var speaks by rememberSaveable { mutableStateOf(true) }
    var locked by rememberSaveable { mutableStateOf(true) }
    var german by rememberSaveable { mutableStateOf(false) }
    var turns by rememberSaveable { mutableStateOf(true) }
    val stage = LocalStage.current
    SideEffect { stage.dial = if (turns) null else DialKind.None }
    // Words of the app's, and none for any value: then nothing is written, and a screen reader says that it isn't known
    fun words(own: (Float) -> String): (Float) -> String = if (speaks) own else { _ -> "" }
    // What the instrument calls its parts. "Stumm" and "Solo" begin with the same letter, so one of them says another
    fun names(vararg own: PartName): List<PartName> = if (german) own.asList() else emptyList()
    ArxPage(title = "Synthesizer") {
        ArxToggle("It has sent its words", speaks, width = Width.Fill) { speaks = it }
        ArxToggle("Some of it is locked", locked, width = Width.Fill) { locked = it }
        ArxToggle("It speaks German", german, width = Width.Fill) { german = it }
        ArxToggle("There is a dial", turns, width = Width.Fill) { turns = it }
        val stages = listOf(
            EnvelopeStage("attack", level = 1f, fixed = true, place = 0.2f, defaultPlace = 0.1f),
            EnvelopeStage("decay", place = 0.45f),
            EnvelopeStage("sustain", level = 0.7f, levelSteps = 127),
            EnvelopeStage("release", level = 0f, fixed = true, place = 0.6f),
        )
        val amp = rememberArxEnvelopeState(stages)
        SideEffect {
            for (one in stages) {
                amp.setTimeSays(one.id, words(milliseconds))
                amp.setLevelSays(one.id, words { "${(it * 127).roundToInt()}" })
            }
        }
        ArxEnvelope(
            "Amp", state = amp, disabledParts = if (locked) listOf(DisabledPart("attack", "Set by the patch")) else emptyList(),
            partNames = names(PartName("attack", "Anschlag"), PartName("decay", "Abfall"), PartName("sustain", "Halten"), PartName("release", "Ausklang")),
        )
        ArxRangeSlider(
            "Band", max = 200f, lowSays = words(hertz), highSays = words(hertz), state = rememberArxRangeSliderState(40f, 150f),
            disabledParts = if (locked) listOf(DisabledPart("low", "Set by the patch")) else emptyList(),
        )
        ArxMixerStrip(
            "Drums", min = 0f, max = 1f, levelSteps = 200, panMin = 0f, panMax = 127f, panMiddle = 64f, state = rememberArxMixerStripState(0.82f, 64f),
            levelSays = words { if (it <= 0) "Off" else Units.text(40 * kotlin.math.log10(it) - 3, 0.1f, "dB") }, onPan = {}, onMute = {},
            disabledParts = if (locked) listOf(DisabledPart("pan", "Mono")) else emptyList(),
            partNames = names(PartName("mute", "Stumm", letter = "X"), PartName("level", "Pegel")),
        )
        ArxTransport(
            state = rememberArxTransportState(tempo = 120f), onStop = {}, onTempo = {},
            disabledParts = if (locked) listOf(DisabledPart("tempo", "Follows the clock")) else emptyList(),
        )
    }
}

/** One control on a stage of its own, in a page that the app draws itself. However low it is, it isn't a tiny screen. */
@Composable
internal fun PartOfAPage() {
    var heat by rememberSaveable { mutableFloatStateOf(21f) }
    val skin = LocalStage.current.skin
    ArxPage(title = "A page of the app") {
        ArxText("Below is one slider, on a stage that is only 90 high.")
        Box(Modifier.fillMaxWidth().height(90.dp)) {
            ArxStage(skin = skin, partOfPage = true, dial = DialKind.None, takesFocus = false) {
                ArxSlider("Heat", heat, min = 5f, max = 30f, step = 0.5f, unit = "\u00B0C") { heat = it }
            }
        }
        ArxText("The page has it: ${Units.text(heat, 0.5f, "\u00B0C")}")
    }
}
