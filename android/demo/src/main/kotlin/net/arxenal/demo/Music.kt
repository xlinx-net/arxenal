package net.arxenal.demo

import android.os.SystemClock
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import net.arxenal.Blueprint
import net.arxenal.Choice
import net.arxenal.Clip
import net.arxenal.ClipState
import net.arxenal.GridCell
import net.arxenal.ArxButton
import net.arxenal.ArxCell
import net.arxenal.ArxCellGrid
import net.arxenal.ArxClipGrid
import net.arxenal.ArxDial
import net.arxenal.ArxEnvelope
import net.arxenal.ArxFader
import net.arxenal.ArxFromData
import net.arxenal.ArxInARow
import net.arxenal.ArxKeys
import net.arxenal.ArxLevels
import net.arxenal.ArxMidiMonitor
import net.arxenal.ArxMixerStrip
import net.arxenal.ArxNoteField
import net.arxenal.ArxPage
import net.arxenal.ArxPianoRoll
import net.arxenal.ArxScaleChooser
import net.arxenal.ArxScope
import net.arxenal.ArxSlider
import net.arxenal.ArxSpectrum
import net.arxenal.ArxStepSequencer
import net.arxenal.ArxStereoMeter
import net.arxenal.ArxText
import net.arxenal.ArxTransport
import net.arxenal.ArxWaveform
import net.arxenal.MidiEvent
import net.arxenal.MidiKind
import net.arxenal.RollEdit
import net.arxenal.RollNote
import net.arxenal.SequencerStep
import net.arxenal.Tone
import net.arxenal.rememberArxCellGridState
import net.arxenal.rememberArxCellState
import net.arxenal.rememberArxDialState
import net.arxenal.rememberArxEnvelopeState
import net.arxenal.rememberArxFaderState
import net.arxenal.rememberArxMidiMonitorState
import net.arxenal.rememberArxMixerStripState
import net.arxenal.rememberArxNoteFieldState
import net.arxenal.rememberArxPianoRollState
import net.arxenal.rememberArxScaleChooserState
import net.arxenal.rememberArxSliderState
import net.arxenal.rememberArxStepSequencerState
import net.arxenal.rememberArxTransportState
import net.arxenal.rememberArxWaveformState
import net.arxenal.math.Envelopes
import net.arxenal.math.Mark
import net.arxenal.math.Mode
import net.arxenal.math.WaveShape
import net.arxenal.math.Waves
import kotlin.math.sin
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject

@Composable
private fun Middle(content: @Composable () -> Unit) = ArxPage(centered = true, content = content)

private val sounds = listOf(Choice("Kick"), Choice("Snare"), Choice("Hat"))

internal val panel: Array<Pair<String, @Composable () -> Unit>> = arrayOf(
    "Fader" to {
        Middle {
            ArxInARow {
                ArxFader("Volume", min = -60f, max = 6f, step = 0.1f, unit = "dB", scale = ArxLevels.scale(), marks = listOf(Mark(0f, "0 dB")), ruler = true, state = rememberArxFaderState(-6f))
                ArxFader("Bend", min = -2f, max = 2f, step = 0.01f, marks = listOf(Mark(0f)), sprung = true)
            }
        }
    },
    "Cell" to {
        Middle {
            ArxInARow {
                ArxCell("Kick", state = rememberArxCellState(true, 0.75f))
                ArxCell("Snare", twoSided = true, state = rememberArxCellState(false, -0.4f))
                ArxCell("Hat", tone = Tone.Success)
            }
        }
    },
    "CellGrid" to {
        Middle {
            ArxCellGrid(
                listOf(Choice("LFO"), Choice("Env")),
                listOf(Choice("Pitch"), Choice("Cutoff"), Choice("Pan")),
                label = "Matrix",
                twoSided = true,
                state = rememberArxCellGridState(listOf(GridCell("lfo", "pitch", true, 0.4f), GridCell("env", "cutoff", true, 1f))),
            )
        }
    },
)

internal val shaping: Array<Pair<String, @Composable () -> Unit>> = arrayOf(
    "Envelope" to { Middle { ArxEnvelope("Filter", curves = true, state = rememberArxEnvelopeState(Envelopes.adsr(20f, 400f, 0.6f, 900f))) } },
    "Waveform" to {
        Middle {
            ArxWaveform("Sample", samples = remember { List(800) { sin(it * 0.21f) * (1 - it / 800f) } }, state = rememberArxWaveformState(10f, 90f, 30f, 60f))
            ArxWaveform("LFO", shape = WaveShape.Triangle, turns = 2f, height = 70.dp)
        }
    },
    "Scope" to {
        ArxPage {
            var pitch by rememberSaveable { mutableFloatStateOf(3f) }
            ArxScope(Waves.samplesOf(WaveShape.Sine, 400, pitch), label = "Out")
            ArxSlider("Turns", pitch, min = 1f, max = 12f) { pitch = it }
        }
    },
    "Spectrum" to { Middle { ArxSpectrum(List(60) { -20f - it * 0.9f + 8 * sin(it * 0.7f) }, label = "Out", peaks = List(60) { -12f - it * 0.9f }) } },
)

internal val playing: Array<Pair<String, @Composable () -> Unit>> = arrayOf(
    "Keys" to {
        // A synthesizer would sound here, and nothing of it goes through the registry
        var on by remember { mutableStateOf(emptyList<Int>()) }
        var count by remember { mutableStateOf(0) }
        Middle {
            ArxKeys(label = "Keys", to = 71, highlight = Mode.Major.on(0), onNote = { note, _, sounds ->
                on = if (sounds) on + note else on - note
                if (sounds) count++
            })
            ArxText("Sounding ${on.size}, played $count")
        }
    },
    "StepSequencer" to {
        Middle {
            ArxStepSequencer(
                label = "Beat",
                rows = sounds,
                amounts = true,
                playhead = 6,
                state = rememberArxStepSequencerState(listOf(SequencerStep("kick", 1), SequencerStep("kick", 9), SequencerStep("snare", 5), SequencerStep("hat", 3, amount = 0.5f))),
                onLength = {},
            )
        }
    },
    // An editor for many notes. What a hand does until it lets go is one edit, so that is what is undone
    "PianoRoll" to {
        val edits = remember { mutableStateListOf<RollEdit>() }
        val lead = rememberArxPianoRollState(listOf(RollNote("a", 60), RollNote("b", 63, 1f, 0.5f, 60), RollNote("c", 67, 2f), RollNote("d", 65, 5f, 2f, 40)))
        ArxPage {
            ArxPianoRoll(label = "Lead", highlight = Mode.Minor.on(0), snap = 0.5f, velocities = true, tools = true, loopFrom = 0f, loopTo = 4f, state = lead, onEdit = { edits += it })
            ArxText("Edited ${edits.size} times")
            ArxButton("Undo", enabled = edits.isNotEmpty(), whyDisabled = "Nothing was changed") {
                val last = edits.removeAt(edits.lastIndex)
                lead.setNotes(lead.notes.filter { it.id !in last.ids } + last.before)
            }
        }
    },
    "ClipGrid" to {
        val tracks = listOf(Choice("Drums"), Choice("Bass"), Choice("Keys"))
        val scenes = listOf(Choice("Intro"), Choice("Verse"))
        var clips by remember { mutableStateOf(listOf(Clip("drums", "intro", "Beat", ClipState.Playing), Clip("bass", "intro", "Low"), Clip("drums", "verse", "Fill"), Clip("keys", "verse", "Pad"))) }
        Middle {
            ArxClipGrid(tracks, scenes, clips, label = "Set", onStop = { track -> clips = clips.map { if (it.track == track) it.copy(state = ClipState.Stopped) else it } }) { track, scene, on ->
                clips = clips.map { if (it.track != track) it else it.copy(state = if (on && it.scene == scene) ClipState.Playing else ClipState.Stopped) }
            }
        }
    },
    "ScaleChooser" to {
        val scale = rememberArxScaleChooserState(9, "minor")
        ArxPage {
            ArxScaleChooser("Scale", state = scale)
            ArxKeys(label = "Keys", to = 59, highlight = scale.notes)
        }
    },
)

internal val mixing: Array<Pair<String, @Composable () -> Unit>> = arrayOf(
    "MixerStrip" to {
        Middle {
            ArxInARow {
                ArxMixerStrip("Drums", left = -9f, right = -14f, peakLeft = -4f, state = rememberArxMixerStripState(-6f, -20f), onPan = {}, onMute = {}, onSolo = {}, onArm = {})
                ArxMixerStrip("Bass", left = -20f, right = -22f, onPan = {}, onMute = {}, onSolo = {})
            }
        }
    },
    "StereoMeter" to {
        var clips by remember { mutableStateOf(true) }
        Middle {
            ArxStereoMeter("Out", -8f, -12f, peakLeft = -3f, peakRight = -5f, clipLeft = clips, correlation = 0.7f, onClear = { clips = false })
            ArxStereoMeter("Taken away", -6f, null, min = -24f, max = 0f, hangs = true)
        }
    },
    "Transport" to {
        Middle {
            ArxTransport(
                position = 1500,
                clock = SystemClock::uptimeMillis,
                state = rememberArxTransportState(true, loop = true, tempo = 124f, loopFrom = 0, loopTo = 2880),
                onStop = {},
                onRecord = {},
                onLoop = {},
                onMetronome = {},
                onTempo = {},
                onLoopEnds = { _, _ -> },
            )
        }
    },
)

internal val messages: Array<Pair<String, @Composable () -> Unit>> = arrayOf(
    "NoteField" to {
        // Whichever control moves next is given to the one that waits
        var learns by remember { mutableStateOf(false) }
        ArxPage {
            ArxNoteField("Root", state = rememberArxNoteFieldState(61))
            ArxDial("Cutoff", endless = true, size = 180.dp, learning = learns, state = rememberArxDialState(30f))
            ArxButton(if (learns) "Forget it" else "Learn") { learns = !learns }
        }
    },
    "MidiMonitor" to {
        val log = rememberArxMidiMonitorState()
        var next by rememberSaveable { mutableStateOf(60) }
        ArxPage {
            ArxMidiMonitor(label = "MIDI in", state = log)
            ArxButton("A note comes in") {
                log.add(MidiEvent(MidiKind.NoteOn, 1, next, 100))
                next = 60 + (next - 59) % 12
            }
        }
    },
    // The page of the catalogue as it is, as data: nothing of it is written here
    "Synth" to {
        val files = LocalContext.current.assets
        val page = remember(files) {
            val file = files.open("synth.json").use { it.readBytes().decodeToString() }
            Json.parseToJsonElement(file).jsonObject.getValue("options").jsonArray.map { Blueprint.of(it.jsonObject) }
        }
        page.forEach { ArxFromData(it, keepsChanges = true) }
    },
)
