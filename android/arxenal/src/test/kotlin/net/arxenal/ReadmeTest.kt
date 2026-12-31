package net.arxenal

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.unit.dp
import net.arxenal.math.Decks
import net.arxenal.math.Ipv4Kind
import net.arxenal.math.WordsFor
import kotlinx.serialization.json.JsonObject
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

/** What README.md shows, so that it goes on to be true. */
@RunWith(RobolectricTestRunner::class)
class ReadmeTest {
    @get:Rule
    val rule = createComposeRule()

    private var saved = 0f

    private fun save(brightness: Float) {
        saved = brightness
    }

    @Composable
    private fun Lamp(stage: Stage) {
        var brightness by rememberSaveable { mutableFloatStateOf(60f) }
        ArxStage(skin = Skins.paper, stage = stage) {
            ArxPage(title = "Lamp") {
                ArxSlider("Brightness", brightness, unit = "%") { brightness = it }
                ArxToggle("Follow the sun")
                ArxButton("Save", icon = Icons.check, primary = true) { save(brightness) }
            }
        }
    }

    @Test
    fun theExamples() {
        val stage = Stage()
        rule.setContent { Lamp(stage) }
        rule.waitForIdle()
        val sent = mutableListOf<JsonObject>()
        val registry = stage.registry
        rule.runOnIdle {
            registry.boot = "b7"
            registry.onChange { sent += registry.document(About(app = "lamp", title = "Lamp")) }
            assertEquals(Outcome.Done, registry.operate("brightness", Operation.Set(80f), key = "main#b7.0"))
            assertEquals(Outcome.Stale, registry.operate("brightness", Operation.Set(10f), key = "main#b6.0"))
        }
        rule.waitForIdle()
        rule.runOnIdle {
            assertEquals(1, sent.size)
            assertEquals(Outcome.Done, registry.operate("save", Operation.Invoke()))
            assertEquals(Outcome.Done, registry.operate("follow-the-sun", Operation.Flip(true)))
            stage.show(ArxToastState(ArxToastOptions("Saved")))
        }
        assertEquals(80f, saved)
    }

    @Test
    fun aForm() {
        val stage = Stage()
        val made = mutableListOf<ArxIpv4FieldState>()
        rule.setContent {
            ArxStage(stage = stage) {
                ArxPage {
                    val address = rememberArxIpv4FieldState("192.168.1.10")
                    made += address
                    ArxIpv4Field("Address", kind = Ipv4Kind.Private, required = true, state = address)
                    ArxButton("Save", enabled = address.isValid)
                }
            }
        }
        rule.waitForIdle()
        val address = made.first()
        fun saves() = rule.runOnIdle { stage.registry.list().first { it.id == "save" }.enabled }
        assertEquals(null, address.whyNot())
        assertEquals(Reason("not_private", "Not private"), address.whyNot("8.8.8.8"))
        assertEquals(true, saves())
        rule.runOnIdle { address.clear() }
        rule.waitForIdle()
        assertEquals(false, saves())
    }

    @Test
    fun anEditIsUndone() {
        val stage = Stage()
        val edits = mutableStateListOf<RollEdit>()
        val before = listOf(RollNote("a", 60), RollNote("b", 64, 1f, 2f))
        val lead = ArxPianoRollState(before)
        rule.setContent {
            ArxStage(stage = stage) {
                ArxPage {
                    ArxPianoRoll(label = "Lead", velocities = true, tools = true, state = lead, onEdit = { edits += it })
                    ArxButton("Undo", enabled = edits.isNotEmpty()) {
                        val last = edits.removeAt(edits.lastIndex)
                        lead.setNotes(lead.notes.filter { it.id !in last.ids } + last.before)
                    }
                }
            }
        }
        rule.waitForIdle()
        // One is new and one is shorter, and then one is gone
        for (does in listOf({ lead.split(listOf("b")) }, { lead.removeNotes(listOf("a")) })) {
            rule.runOnIdle { assertEquals(true, does()) }
            rule.waitForIdle()
            rule.runOnIdle {
                assertEquals(1, edits.size)
                assertEquals(Outcome.Done, stage.registry.operate("undo", Operation.Invoke()))
                assertEquals(before, lead.notes)
            }
            rule.waitForIdle()
        }
    }

    private data class Held(val id: String, val code: String)

    @Test
    fun cardsAndKeys() {
        val stage = Stage()
        val seed = 7u
        val deck = Decks.shuffle(Decks.deck(), seed).map { it.code }
        val hand = deck.take(5).mapIndexed { i, code -> Held("k$i", code) }
        val stock = deck.drop(5)
        val done = mutableListOf<Any>()
        rule.setContent {
            ArxStage(stage = stage) {
                ArxPage {
                    ArxCardHand(hand.map { HandCard(it.id, it.code) }, label = "Hand", onPlay = { id -> done += id })
                    ArxCardPile(count = stock.size, label = "Stock") { done += "drawn" }
                    ArxMpeKeys(label = "Keybed", onMove = { done += it }, onEnd = { done += it }) { done += it }
                }
            }
        }
        rule.waitForIdle()
        rule.runOnIdle { assertEquals(Outcome.Done, stage.registry.operate("stock", Operation.Invoke())) }
        assertEquals(listOf<Any>("drawn"), done)
    }

    @Test
    fun wordsOfTheAppAndWhatCantBeChanged() {
        val stage = Stage()
        var place by mutableFloatStateOf(89f)
        val hertz = { at: Float -> "${at.toInt() * 20} Hz" }
        rule.setContent {
            Box(Modifier.height(90.dp)) {
                ArxStage(stage = stage, partOfPage = true, dial = DialKind.None) {
                    ArxPage {
                        ArxSlider("Cutoff", place, max = 200f, says = WordsFor(89f to "5 ms"), onlySays = true) { place = it }
                        ArxRangeSlider("Band", 40f, 150f, max = 200f, lowSays = { hertz(it) }, highSays = { hertz(it) }) { _, _ -> }
                        ArxTransport(false, tempo = 120f, onTempo = { }, disabledParts = listOf(DisabledPart("tempo", "Follows the clock")))
                    }
                }
            }
        }
        rule.waitForIdle()
        rule.runOnIdle {
            val all = stage.registry.list().associateBy { it.id }
            assertEquals(listOf("5 ms", "800 Hz", "3000 Hz"), listOf("cutoff", "band-low", "band-high").map { all.getValue(it).says })
            assertEquals("Follows the clock", all.getValue("player-tempo").whyDisabled)
            assertEquals(false, stage.metrics.tiny)
        }
    }

    @Test
    fun aSceneOfTheAppsOwn() {
        val stage = Stage()
        val amp = ArxEnvelopeState()
        var mix by mutableFloatStateOf(20f)
        rule.setContent {
            ArxStage(stage = stage, dial = DialKind.None) {
                Box {
                    ArxDial("Mix", mix, size = 200.dp, letsThrough = true) { mix = it }
                    ArxEnvelope("Amp", state = amp, markedPart = "attack", markedPartHeld = true)
                }
            }
        }
        rule.waitForIdle()
        rule.runOnIdle {
            assertEquals("attack" to true, amp.markedPart to amp.markedPartHeld)
            assertEquals(20, ArxCatalogue.most["card_hand"])
        }
    }

    @Test
    fun whenSomebodyIsDoneAndWhatThePartsAreCalled() {
        val stage = Stage()
        val connected = mutableListOf<String>()
        fun connect(to: String) {
            connected += to
        }
        var router by mutableStateOf("192.168.1.1")
        var level by mutableFloatStateOf(-6f)
        rule.setContent {
            ArxStage(stage = stage) {
                ArxPage {
                    ArxIpv4Field("Router", router, onDone = { connect(it) }) { text, _ -> router = text }
                    ArxMixerStrip("Drums", level, onMute = { }, onSolo = { }, partNames = listOf(PartName("mute", "Stumm", letter = "X"), PartName("solo", "Solo"))) { level = it }
                    ArxTimePicker(6, 45, second = 30, onTime = { _, _, _ -> })
                }
            }
        }
        rule.waitForIdle()
        rule.runOnIdle {
            assertEquals("Drums, Stumm", stage.registry.list().first { it.id == "drums-mute" }.label)
            assertEquals(30f, stage.registry.list().first { it.id == "time-second" }.value)
            stage.focus(stage.find("router")!!, 3, true)
            stage.turn(1)
        }
        rule.waitForIdle()
        rule.runOnIdle {
            assertEquals("192.168.1.2" to emptyList<String>(), router to connected)
            assertEquals(true, stage.enter())
            assertEquals(listOf("192.168.1.2"), connected)
        }
    }

    @Test
    fun aSkinOfAnApp() {
        assertEquals(null, hardToRead(Skins.graphite.copy(name = "Mine", cardRadius = 8)))
    }

    @Test
    fun aChoiceThatFitsAndAnAppThatSaysNo() {
        val stage = Stage()
        val modes = listOf("Heat", "Cool", "Auto").map { Choice(it) }
        val long = modes.map { Choice("${it.label} until somebody says otherwise") }
        var mode by mutableStateOf(0)
        val choice = ArxSegmentedState(0)
        rule.setContent {
            ArxStage(stage = stage) {
                ArxPage {
                    for (some in listOf(modes, long)) {
                        val options = ArxSegmentedOptions("Mode", choices = some)
                        if (some.size <= ArxCatalogue.SEGMENTED_MOST && options.fits(LocalStage.current, width = 300.dp)) ArxSegmented(some, mode, label = "Mode") { if (it == 1) mode = it }
                        else ArxRow("Mode", id = "row", value = some[mode].label, trailing = Trailing.Chevron, onPress = {})
                    }
                    ArxSegmented(modes, label = "Own", state = choice) { if (it != 1) choice.choose(0) }
                }
            }
        }
        rule.waitForIdle()
        for ((option, wanted) in listOf("auto" to 0, "cool" to 1, "auto" to 1)) {
            rule.runOnIdle { assertEquals(Outcome.Done, stage.registry.operate("mode", Operation.Choose(option))) }
            rule.waitForIdle()
            rule.runOnIdle { assertEquals(wanted, (stage.find("mode") as ArxSegmentedState).chosen) }
        }
        rule.runOnIdle {
            assertEquals("row", stage.find("row")?.name)
            stage.registry.operate("own", Operation.Choose("auto"))
            assertEquals(0, choice.chosen)
        }
    }
}
