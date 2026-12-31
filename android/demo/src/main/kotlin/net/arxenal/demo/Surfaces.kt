package net.arxenal.demo

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import net.arxenal.Choice
import net.arxenal.HandCard
import net.arxenal.ArxButton
import net.arxenal.ArxCardHand
import net.arxenal.ArxCardPile
import net.arxenal.ArxInAColumn
import net.arxenal.ArxInARow
import net.arxenal.ArxKeys
import net.arxenal.ArxMpeKeys
import net.arxenal.ArxNoteLanes
import net.arxenal.ArxPage
import net.arxenal.ArxPlayingCard
import net.arxenal.ArxSegmented
import net.arxenal.ArxSlider
import net.arxenal.ArxText
import net.arxenal.ArxXyField
import net.arxenal.ArxXyzSurface
import net.arxenal.LaneHand
import net.arxenal.LaneNote
import net.arxenal.LaneState
import net.arxenal.MpeNote
import net.arxenal.SurfaceFader
import net.arxenal.SurfaceMode
import net.arxenal.SurfacePad
import net.arxenal.SurfaceTouch
import net.arxenal.Width
import net.arxenal.XyTarget
import net.arxenal.math.Decks
import net.arxenal.math.Mark
import net.arxenal.math.Mode
import net.arxenal.math.RangeScale
import net.arxenal.rememberArxXyFieldState
import net.arxenal.rememberArxXyzSurfaceState
import kotlin.math.roundToInt

// Notes that somebody learns to play
private val aurora = listOf(
    LaneNote("a", 48, 0f, 2f, LaneHand.Left), LaneNote("b", 60, 0f, 1f, LaneHand.Right), LaneNote("c", 64, 1f, 1f, LaneHand.Right), LaneNote("d", 53, 2f, 2f, LaneHand.Left),
    LaneNote("e", 65, 2f, 0.5f, LaneHand.Right), LaneNote("f", 66, 2.5f, 0.5f, LaneHand.Right), LaneNote("g", 67, 3f, 1f, LaneHand.Right), LaneNote("h", 48, 4f, 2f, LaneHand.Left),
)

private fun Float.short() = "${(this * 100).roundToInt() / 100f}"

// What isn't known isn't 0
private fun pressed(pressure: Float?) = if (pressure == null) "nobody knows how hard" else "pressed ${pressure.short()}"

internal val surfaces: Array<Pair<String, @Composable () -> Unit>> = arrayOf(
    // Which note is due and which one was played the app says, as it hears what is played
    "NoteLanes" to {
        var time by rememberSaveable { mutableFloatStateOf(0f) }
        var hit by remember { mutableStateOf(emptySet<String>()) }
        ArxPage {
            ArxInAColumn(gap = 0.dp) {
                ArxNoteLanes(
                    label = "Aurora",
                    time = time,
                    notes = aurora.map { it.copy(state = if (it.id in hit) LaneState.Hit else if (it.at + it.length <= time) LaneState.Missed else if (it.at <= time) LaneState.Due else LaneState.Waiting) },
                )
                ArxKeys(leastOctave = 0, mostOctave = 0, height = 110.dp, onNote = { note, _, on -> if (on) hit = hit + aurora.filter { it.note == note && it.at <= time && it.at + it.length > time }.map { it.id } })
            }
            ArxSlider("Time", time, max = 6f, step = 0.1f, passing = true) { time = it }
        }
    },
    // A synthesizer would sound here: net.arxenal.math.Mpe has the bytes for each of these
    "MpeKeys" to {
        var on by remember { mutableStateOf(emptyList<MpeNote>()) }
        var count by remember { mutableIntStateOf(0) }
        ArxPage { // From the top, so that what is said below the keys never moves them
            ArxMpeKeys(
                label = "Keybed",
                highlight = Mode.MajorPentatonic.on(0),
                onMove = { note -> on = on.map { if (it.finger == note.finger) note else it } },
                onEnd = { note -> on = on.filter { it.finger != note.finger } },
            ) { note ->
                on = on + note
                count++
            }
            ArxText("Sounding ${on.size}, played $count")
            ArxText(on.joinToString("\n") { "${it.note} on ${it.channel}, bent ${it.bend.short()}, ${pressed(it.pressure)}" }.ifEmpty { "Two fingers are two notes" }, muted = true)
        }
    },
    "XyField" to {
        ArxPage(centered = true) {
            ArxXyField(
                listOf(
                    XyTarget("cutoff", "Cutoff", 1200f, 20f, 20_000f, unit = "Hz", marks = listOf(Mark(1000f, "1k")), scale = RangeScale.Log, defaultValue = 1000f),
                    XyTarget("pan", "Pan", 0f, -50f, 50f, marks = listOf(Mark(0f, "Middle"))),
                    XyTarget("drive", "Drive", 30f, unit = "%"),
                ),
                rememberArxXyFieldState(),
                label = "Timbre",
            )
        }
    },
    // The mode is for the app to choose, and here for a person as well
    "XyzSurface" to {
        var mode by rememberSaveable { mutableStateOf(SurfaceMode.Pads) }
        var last by remember { mutableStateOf<SurfaceTouch?>(null) }
        val surface = rememberArxXyzSurfaceState()
        ArxPage {
            ArxSegmented(SurfaceMode.entries.map { Choice(it.name) }, mode.ordinal, label = "Mode", width = Width.Fill) {
                mode = SurfaceMode.entries[it]
                surface.setMode(mode)
            }
            ArxXyzSurface(
                surface,
                label = "Surface",
                mode = mode,
                pads = if (mode == SurfaceMode.Pads) List(16) { SurfacePad(note = 48 + it, lit = it % 4 == 0) } else emptyList(),
                faders = listOf("Hall", "Echo", "Tape").map { SurfaceFader(label = it, value = 0.5f) },
                onMove = { last = it },
            ) { last = it }
            ArxText(last?.let { "${it.on.ifEmpty { "The surface" }}, ${pressed(it.pressure)}" } ?: "Touch it")
        }
    },
)

// Which one lies face down nobody hears, and no id says it
internal val cards: Array<Pair<String, @Composable () -> Unit>> = arrayOf(
    "PlayingCard" to {
        var up by rememberSaveable { mutableStateOf(false) }
        ArxPage(centered = true) {
            ArxPlayingCard("QH", faceUp = up, label = "Trump") { up = !up }
            ArxInARow { for (card in listOf("AS", "6D", "9C", "JOKER-RED")) ArxPlayingCard(card, size = 80.dp) }
        }
    },
    // The rules are the app's: a press asks, and what lies where is what it says next
    "CardHand" to {
        val deck = remember { Decks.shuffle(Decks.deck(), 7u).map { it.code } }
        var drawn by rememberSaveable { mutableIntStateOf(5) }
        var played by rememberSaveable { mutableStateOf(listOf<Int>()) }
        ArxPage(centered = true) {
            ArxInARow {
                ArxCardPile(deck.size - drawn, top = deck.getOrElse(drawn) { "" }, label = "Stock", size = 80.dp) { if (drawn < deck.size) drawn++ }
                ArxCardPile(played.size, top = played.lastOrNull()?.let(deck::get).orEmpty(), faceUp = true, label = "Played", size = 80.dp)
            }
            // The place in the deck is an id that says nothing, as nobody knows the order
            ArxCardHand((0 until drawn).filter { it !in played }.map { HandCard("k$it", deck[it]) }, label = "Hand", onPlay = { id -> played = played + id.drop(1).toInt() })
        }
    },
    "CardPile" to {
        var count by rememberSaveable { mutableIntStateOf(3) }
        ArxPage(centered = true) {
            ArxInARow {
                ArxCardPile(count, label = "Stock") { count = maxOf(0, count - 1) }
                ArxCardPile(3 - minOf(3, count), top = "KS", faceUp = true, label = "Trick")
            }
            ArxButton("Again") { count = 3 }
        }
    },
)
