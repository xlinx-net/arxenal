package net.arxenal

import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performMouseInput
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.dp
import net.arxenal.idOf as made
import java.time.LocalDate
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.float
import kotlinx.serialization.json.floatOrNull
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.long
import kotlinx.serialization.json.put
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/**
 * `cases/stage.json` and `pages/` in a composition, as an app would have them: a model of data that takes over what a
 * person did, and is composed again when something in it changes.
 */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h500dp-mdpi")
class CasesOnScreenTest {
    @get:Rule
    val rule = createComposeRule()

    // An app that knows nothing but data
    private class App(private val fixed: Map<String, String>, val keeps: Boolean = false, clock: () -> Long) {
        class Entry(data: JsonObject) {
            var data by mutableStateOf(data)
        }

        val stage = Stage()

        init {
            stage.clock = clock
        }

        val entries = mutableStateListOf<Entry>()
        val told = mutableListOf<JsonObject>()
        var page by mutableStateOf<Int?>(null)

        // Rises when the app says something, also if that is what it said before
        var says by mutableIntStateOf(0)

        fun open(all: List<JsonObject>) = all.forEach { entries += Entry(meant(it) as JsonObject) }

        // One keeps the id that was made of its first words
        private val named = java.util.IdentityHashMap<JsonObject, String>()

        private fun idOf(one: JsonObject): String = named.getOrPut(one) { made(one) }

        private fun made(one: JsonObject): String {
            fun word(name: String) = (one[name] as? JsonPrimitive)?.content.orEmpty()
            val made = word("id").ifEmpty { made(word("label").ifEmpty { word("title").ifEmpty { word("name") } }) }
            return when (one.text("component")) {
                "now_playing", "page", "sheet", "dialog", "drawer" -> word("id").ifEmpty { fixed.getValue(one.text("component")) }
                "toast" -> word("id").ifEmpty { made(word("action")) }
                "alert" -> word("id").ifEmpty { ("close-" + made(word("title"))).trimEnd('-') }
                else -> made.ifEmpty { fixed.getValue(one.text("component")) }
            }
        }

        // The same with the one of this id changed, or left out
        private fun JsonObject.with(id: String, change: (JsonObject) -> JsonObject?): JsonObject? {
            if (idOf(this) == id) return change(this)?.also { named[it] = id }
            val children = get("children") ?: return this
            return JsonObject(this + ("children" to JsonArray(children.jsonArray.mapNotNull { it.jsonObject.with(id, change) }))).also { named[it] = idOf(this) }
        }

        fun find(id: String, inside: List<JsonObject> = entries.map { it.data }): JsonObject? =
            inside.firstNotNullOfOrNull { if (idOf(it) == id) it else find(id, it.some("children")) }

        fun change(id: String, change: (JsonObject) -> JsonObject?) {
            for (one in entries.toList()) one.data.with(id, change)?.let { one.data = it } ?: run { entries -= one }
            says++
        }

        // "nan" and "infinity" stand for the numbers
        private fun meant(one: JsonElement): JsonElement = when (one) {
            JsonPrimitive("nan") -> JsonPrimitive(Double.NaN)
            JsonPrimitive("infinity") -> JsonPrimitive(Double.POSITIVE_INFINITY)
            is JsonObject -> JsonObject(one.mapValues { meant(it.value) })
            is JsonArray -> JsonArray(one.map(::meant))
            else -> one
        }

        fun set(id: String, option: String, to: JsonElement) = change(id) { JsonObject(it + (option to meant(to))) }

        // What the app does as soon as it is called, inside of the first callback
        var inside: JsonObject? = null
        lateinit var act: (JsonObject) -> Unit

        fun tell(event: Event) {
            hear(event)
            inside?.let {
                inside = null
                act(it)
            }
        }

        private fun hear(event: Event) {
            val one = find(event.component)
            if (event.option == "buttons.on_press") {
                val button = one?.records("buttons")?.get(event.args[0].jsonPrimitive.int)?.text("label")?.let(::made)
                    ?: closed.getValue(event.component)[event.args[0].jsonPrimitive.int]
                told += called(button, "on_press", emptyList())
                return
            }
            told += called(event.component, event.option.removePrefix("list."), event.args)
            if (event.option == "on_closed") { // It isn't written down any more
                one?.some("buttons")?.let { all -> closed[event.component] = all.map { made(it.text("label")) } }
                change(event.component) { null }
                return
            }
            if (keeps) return // What a person changed stays with the component
            // It takes over what it is told
            val options = when (event.option) {
                "on_seek" -> listOf("at")
                "on_play" -> if (one?.text("component") == "card_hand") return else listOf("playing") // What becomes of a card is for the game to say
                "on_pick" -> if (one?.text("component") == "card_hand") listOf("picked") else return
                "on_reference" -> listOf("reference")
                "on_time" -> listOf("", "", "second") // It heard of the others in the callback before, and answered that
                "on_change" -> when (one?.text("component")) {
                    "toggle", "checkbox", "chip", "row" -> listOf("on")
                    "segmented", "radio", "tabs", "wheel", "select", "carousel" -> listOf("chosen")
                    "range_slider" -> listOf("low", "high")
                    "time_picker" -> listOf("hour", "minute")
                    "color_picker" -> listOf("", "hue", "saturation", "light", "alpha").filter { it !in setOf("saturation", "alpha") || it in one || it.isEmpty() }
                    "accordion" -> listOf("open")
                    "breadcrumb" -> emptyList() // Where somebody is, is for the app to say
                    "line_chart", "bar_chart" -> listOf("point")
                    "tree", "transfer_list", "combo_box" -> listOf("chosen")
                    "tag_field" -> listOf("tags")
                    "stepper" -> listOf("value", "unit")
                    "weekdays" -> listOf("days")
                    "pad" -> listOf("x", "y")
                    "pager" -> listOf("page")
                    "bottom_bar" -> listOf("chosen")
                    "drawer" -> emptyList()
                    "piano_roll" -> listOf("notes")
                    "reorder_list" -> { // It has their ids in their order, and the app its items
                        val ids = event.args.single().jsonArray.map { it.jsonPrimitive.content }
                        val items = one.records("items").let { all -> all.zip(unique(all.map { made(it.text("label")) })) }
                        change(event.component) { JsonObject(it + ("items" to JsonArray(ids.map { id -> items.first { (_, own) -> own == id }.first }))) }
                        return
                    }
                    else -> listOf("value")
                }
                else -> return
            }
            val given = if (one?.text("component") == "color_picker") {
                listOf("", "hue", "saturation", "light", "alpha").zip(event.args).toMap().filterKeys { it in options && it.isNotEmpty() }
            } else {
                options.zip(event.args).toMap() - ""
            }
            change(event.component) { JsonObject(it + given) }
        }

        private val closed = mutableMapOf<String, List<String>>()

        private fun called(id: String, call: String, with: List<JsonElement>) = buildJsonObject {
            put("id", id)
            put("call", call)
            put("with", JsonArray(with))
        }
    }

    private var app by mutableStateOf<App?>(null)

    // Time that went by while nothing ran
    private var stalled = 0L

    // What fingers are doing: which is where
    private val fingers = mutableMapOf<String, Offset>()
    private val screen get() = rule.onNodeWithTag("stage")
    private var turnsOnly by mutableStateOf(false)
    private var dial by mutableStateOf<DialKind?>(null)
    private val fixed = Catalogue.read("cases/ids.json").getValue("fixed").jsonObject.mapValues { it.value.jsonPrimitive.content }

    private fun show() = rule.setContent {
        val app = app ?: return@setContent
        key(app) {
            Frame(Modifier.requiredSize(466.dp).testTag("stage")) {
                ArxStage(stage = app.stage, page = app.page, round = true, animate = false, dialTurnsOnly = turnsOnly, systemKeyboard = false, dial = dial) {
                    app.says
                    for (one in app.entries) key(one) { ArxFromData(remember(one.data) { Blueprint.of(one.data) }, keepsChanges = app.keeps, onEvent = app::tell) }
                }
            }
        }
    }

    // What is wrong after a step
    private fun problems(app: App, step: JsonObject, before: String?, gives: JsonElement?, noticed: Boolean, byFinger: Boolean): List<String> = buildList {
        val stage = app.stage
        // Where a finger is depends on whole pixels: shares to 0.02, bends to 0.05, and what follows from them to a hundredth of the range
        fun compare(what: String, wanted: JsonElement, given: JsonElement) {
            if (!(if (byFinger) near(wanted, given) else same(wanted, given))) add("$what: wanted $wanted, given $given")
        }
        val focus = stage.focused?.let {
            buildJsonObject {
                put("id", it.id)
                put("stop", stage.focusedStop)
                put("shown", stage.showsFocus)
            }
        } ?: JsonNull
        compare("focus", step.getValue("focus"), focus)
        compare("held", step.getValue("held"), JsonPrimitive(stage.held))
        if (stage.dial == DialKind.None || "marked" in step) compare("marked", step.getValue("marked"), JsonPrimitive(stage.marksFocus))
        val marks = stage.inOrder(true).filter { it.givenMark != null }.associate { one ->
            one.id to buildJsonObject {
                put("part", one.givenPart)
                put("held", one.givenHeld)
            }
        }
        compare("marks", step["marks"] ?: JsonObject(emptyMap()), JsonObject(marks))
        // Of what is told on the way of a drag only the last counts
        val pulled = step["do"]?.jsonObject?.keys?.any { it == "pull" || it == "rows" || it == "way" || it == "point" } == true
        fun last(all: List<JsonElement>) = JsonArray(if (pulled) all.takeLast(1) else all)
        val wanted = last(step["told"]?.jsonArray.orEmpty())
        val given = last(app.told.map(::plain))
        if (pulled && wanted.isNotEmpty() && wanted.all { it.jsonObject.text("call") == "on_view" }) {
            // Where the view is goes by how wide the notes are drawn: to a quarter of a beat
            fun numbers(all: JsonArray) = all.map { one -> one.jsonObject.getValue("with").jsonArray.map { it.jsonPrimitive.float } }.flatten()
            if (wanted.size != given.size || numbers(wanted).zip(numbers(given)).any { (a, b) -> kotlin.math.abs(a - b) > 0.25f }) add("told: wanted $wanted, given $given")
        } else {
            compare("told", wanted, given)
        }
        step["noticed"]?.let { compare("noticed", it, JsonPrimitive(noticed)) }
        step["places"]?.jsonObject?.forEach { (id, at) -> compare("place", at, JsonPrimitive((stage.find(id) as ArxDialState).place)) }
        compare("offers", step.getValue("offers"), offeredAs(step.getValue("offers").jsonArray, stage.registry.list()))
        val refused = stage.inOrder(true).mapNotNull { one -> one.turnedAway?.let { one.id to JsonPrimitive(it.id) } }.toMap()
        compare("refused", step["refused"] ?: JsonObject(emptyMap()), JsonObject(refused))
        compare("entered", step["entered"] ?: JsonPrimitive(""), JsonPrimitive(stage.registry.entered))
        if (before != null) compare("another key", JsonPrimitive("another_key" in step), JsonPrimitive(stage.registry.key != before))
        step["gives"]?.let { compare("gives", it, gives ?: JsonNull) }
    }

    // Without what every note of a roll has that nobody gave another one
    private fun plain(one: JsonElement): JsonElement = when (one) {
        is JsonObject -> JsonObject((if ("length" in one && one["velocity"] == JsonPrimitive(100)) one - "velocity" else one).mapValues { plain(it.value) })
        is JsonArray -> JsonArray(one.map(::plain))
        else -> one
    }

    private fun near(a: JsonElement, b: JsonElement): Boolean = when {
        a is JsonObject && b is JsonObject -> a.keys == b.keys && a.keys.all { near(a.getValue(it), b.getValue(it), it) }
        a is JsonArray && b is JsonArray -> a.size == b.size && a.indices.all { near(a[it], b[it]) }
        else -> near(a, b, "")
    }

    private fun near(a: JsonElement, b: JsonElement, what: String): Boolean {
        if (a !is JsonPrimitive || b !is JsonPrimitive) return near(a, b)
        val (x, y) = (a.takeIf { !it.isString }?.doubleOrNull ?: return a == b) to (b.takeIf { !it.isString }?.doubleOrNull ?: return false)
        return kotlin.math.abs(x - y) <= when (what) {
            "x", "y", "slide", "pressure", "speed" -> 0.02
            "bend" -> 0.05
            "finger", "note", "channel", "velocity", "lift", "stop", "min", "max", "steps" -> 0.0
            else -> maxOf(1.0, kotlin.math.abs(x)) * 0.0101
        }
    }

    private fun call(one: Component?, method: String, with: JsonArray) {
        val name = "${one?.name}.$method"
        when (one) {
            is ArxLogViewState if method == "add" -> one.add(with.single().jsonPrimitive.content)
            is ArxPinPadState if method == "wrong" -> one.wrong()
            is ArxPinPadState if method == "unlock" -> one.unlock()
            is ArxPadState if method == "set" -> one.set(with[0].jsonPrimitive.float, with[1].jsonPrimitive.float)
            is ArxCellState if method == "set" -> one.set(with[0].jsonPrimitive.boolean, with[1].jsonPrimitive.float)
            is ArxPadState if method == "nudge" -> one.nudge(with[0].jsonPrimitive.int, with[1].jsonPrimitive.int)
            is RangedState<*> if method == "reset" -> one.reset()
            is ArxCellState if method == "nudge" -> one.nudge(with.single().jsonPrimitive.int)
            is ArxWaveformState if method == "set_mark" -> one.setMark(with[0].jsonPrimitive.content, with[1].jsonPrimitive.float)
            is ArxClipGridState if method == "set_state" ->
                one.setState(with[0].jsonPrimitive.content, with[1].jsonPrimitive.content, ClipState.entries.first { it.name.lowercase() == with[2].jsonPrimitive.content })
            is ArxMixerStripState if method == "control_at" -> one.controlAt(with.single().jsonPrimitive.float)
            is ArxPianoRollState if method == "set_snap" -> one.setSnap(with.single().jsonPrimitive.float)
            is ArxEnvelopeState if method == "set" -> one.set(with[0].jsonPrimitive.content, with[1].jsonPrimitive.floatOrNull, with[2].jsonPrimitive.floatOrNull)
            is ArxEnvelopeState if method == "reset" -> one.reset()
            is ArxRangeSliderState if method == "set" -> one.set(with[0].jsonPrimitive.float, with[1].jsonPrimitive.float)
            is ArxTransportState if method == "set_tempo" -> one.setTempo(with.single().jsonPrimitive.float)
            is ArxMixerStripState if method == "set_mute" -> one.setMute(with.single().jsonPrimitive.boolean)
            is ArxTransportState if method == "tap" -> one.tap(with.single().jsonPrimitive.long)
            is ArxStereoMeterState if method == "set_clip" -> one.setClip(with[0].jsonPrimitive.boolean, with[1].jsonPrimitive.boolean)
            is ArxUnseenFieldState if method == "was_taken" -> one.wasTaken(with.single().jsonPrimitive.content)
            is FieldState<*, *> if method == "set_unknown" -> one.setUnknown()
            is FieldState<*, *> if method == "clear" -> one.clear()
            is ArxCalendarState if method == "set" -> one.set(LocalDate.parse(with.single().jsonPrimitive.content))
            is Component if method == "assign" -> one.assign(with.single().jsonPrimitive.content)
            is TogglingState<*> if method == "reset" -> one.goBack()
            is ChoosingState<*> if method == "reset" -> one.goBack()
            is ArxWheelState if method == "reset" -> one.reset()
            is LitState<*> if method == "use_hold" -> one.useHold()
            is ArxCellState if method == "reset_amount" -> one.resetAmount()
            is ArxXyFieldState if method == "choose" -> one.choose(with[0].jsonPrimitive.content, with[1].jsonPrimitive.content)
            is ArxXyFieldState if method == "nudge" -> one.nudge(with[0].jsonPrimitive.int, with[1].jsonPrimitive.int)
            is ArxXyzSurfaceState if method == "light" -> one.light(with[0].jsonPrimitive.content, with[1].jsonPrimitive.boolean)
            is ArxPianoRollState if method == "set_view" -> one.setView(with[0].jsonPrimitive.float, with[1].jsonPrimitive.float, with[2].jsonPrimitive.float, with[3].jsonPrimitive.int)
            is ArxCardPileState if method == "set" -> one.set(with[0].jsonPrimitive.int, with[1].jsonPrimitive.content, with[2].jsonPrimitive.boolean)
            is ArxPlayingCardState if method == "set_card" -> one.setCard(with[0].jsonPrimitive.content, with[1].jsonPrimitive.boolean)
            else -> error("$name $with")
        }
    }

    private fun act(app: App, what: JsonObject, keys: MutableMap<String, String>): JsonElement? {
        val (name, with) = what.entries.single()
        val stage = app.stage
        // A letter goes into the field that the case names. A keyboard types into what has the focus, so where the dial has left that somebody has to go there first: to its end
        typedInto?.let(stage::find)?.let { if (stage.typesInto !== it) stage.focus(it, it.stops - 1) }
        when (name) {
            "turn" -> stage.turn(with.jsonPrimitive.int)
            "press" -> stage.press()
            "press_down" -> stage.pressDown((with as? JsonObject)?.getValue("at")?.jsonPrimitive?.long)
            "press_up" -> stage.pressUp((with as? JsonObject)?.getValue("at")?.jsonPrimitive?.long)
            "stall" -> stalled += with.jsonPrimitive.long
            "tab" -> {
                stage.tab(with.jsonPrimitive.int)
                // Tab holds a number at once here, so that the arrows change it (12). The one that the cases were written with only goes there
                if (stage.focused is FieldState<*, *>) stage.letGo()
            }
            "return" -> {
                stage.enterDown()
                stage.pressUp()
            }
            "type" -> stage.type(with.jsonPrimitive.content)
            "backspace" -> repeat(with.jsonPrimitive.int) { stage.erase() }
            "paste" -> stage.paste(with.jsonPrimitive.content)
            "call" -> with.jsonObject.run { call(stage.find(text("id")), text("method"), getValue("with").jsonArray) }
            "back" -> return JsonPrimitive(stage.back())
            "tap" -> stage.tappedBeside()
            "set" -> with.jsonObject.run {
                val also = get("also")?.jsonObject.orEmpty() // Options that the app says in the same go
                if (also.isNotEmpty()) app.change(text("id")) { JsonObject(it + (text("option") to getValue("to")) + also) }
                else if (!again(app, text("id"), text("option"), getValue("to"))) app.set(text("id"), text("option"), getValue("to"))
            }
            "click" -> with.jsonObject.run { stage.find(text("id"))?.let { stage.click(it, getValue("stop").jsonPrimitive.int) } }
            // To what the events of the platform go to, as no test has a pressure of its own
            "touch" -> with.jsonObject.run {
                fun number(name: String) = get(name)?.jsonPrimitive?.float
                val finger = Finger(getValue("finger").jsonPrimitive.int, number("x") ?: 0f, number("y") ?: 0f, number("pressure"), number("speed"))
                val one = stage.find(text("id"))
                when (text("is")) {
                    "down" -> if (one is ArxMpeKeysState) one.fingerDown(finger) else (one as ArxXyzSurfaceState?)?.fingerDown(finger)
                    "move" -> if (one is ArxMpeKeysState) one.fingerMove(finger) else (one as ArxXyzSurfaceState?)?.fingerMove(finger)
                    "up" -> if (one is ArxMpeKeysState) one.fingerUp(finger.id, finger.speed) else (one as ArxXyzSurfaceState?)?.fingerUp(finger.id, finger.speed)
                    else -> error(text("is"))
                }
            }
            "remove" -> app.change(with.jsonPrimitive.content) { null }
            "add" -> with.jsonObject.run {
                app.change(text("to")) { JsonObject(it + ("children" to JsonArray(it.some("children") + records("entries")))) }
            }
            "open" -> app.open(with.jsonArray.map { it.jsonObject })
            "page" -> {
                app.entries.clear()
                app.page = (app.page ?: 0) + 1
                app.open(with.jsonArray.map { it.jsonObject })
            }
            "remember_key" -> keys[with.jsonPrimitive.content] = stage.registry.key
            "operate" -> {
                val operation = with.jsonObject.let { one -> one["key"]?.let { JsonObject(one + ("key" to JsonPrimitive(keys.getValue(it.jsonPrimitive.content)))) } ?: one }
                val answer = stage.registry.answer(operation.text("id"), operation)
                ledTo = buildJsonObject {
                    answer.at?.let { put("at", it) }
                    answer.mark?.let { put("mark", written(it)) }
                }
                return JsonPrimitive(answer.outcome.word)
            }
            else -> error(name)
        }
        return null
    }

    // Said again what the options say already, after a person changed it: for that an app has the state, as options that are the same are no news
    private fun again(app: App, id: String, option: String, to: JsonElement): Boolean {
        val said = app.find(id) ?: return false
        val left = Catalogue.components.first { it.text("name") == said.text("component") }.some("options").firstOrNull { it.text("name") == option }?.get("default")
        if (!app.keeps || (said[option] ?: left ?: JsonPrimitive(0)).let { it != to && !(it is JsonPrimitive && to is JsonPrimitive && it.floatOrNull != null && it.floatOrNull == to.floatOrNull) }) return false
        val one = app.stage.find(id) as ComponentState<*>
        fun <O : Any> ComponentState<O>.assign() = assign(options, false)
        when (option) {
            "learning" -> one.learning = to.jsonPrimitive.boolean
            "entered" -> (one as ArxUnseenFieldState).entered = to.jsonPrimitive.booleanOrNull
            else -> one.assign()
        }
        return true
    }

    // The field that the letter of a step goes into, by its id
    private var typedInto: String? = null

    // Where that led, of the last operation
    private var ledTo = JsonObject(emptyMap())

    // The middle of a place, on the stage
    private fun middle(stage: Stage, id: String, stop: Int): Offset = rule.runOnIdle {
        val one = checkNotNull(stage.find(id)) { id }
        val box = one.stopBox(stop)
        stage.locate!!(one, Offset(box.cx, box.cy))!!
    }

    // What a finger is for has to be on the screen, as for a person
    private fun intoView(stage: Stage, id: String) {
        if (fingers.isNotEmpty()) return
        rule.runOnIdle {
            val one = stage.find(id) ?: return@runOnIdle
            val top = stage.locate!!(one, Offset.Zero)!!.y
            if (top < 0 || top + one.tall > stage.metrics.high) stage.pageAround(one)?.reveal(one, 0)
        }
        rule.waitForIdle()
    }

    // Which finger it is to the test
    private fun numberOf(key: String) = if (key == PULL || key == POINT) 0 else key.hashCode()

    // From a place of a finger to another, a little further each time
    private fun Offset.wayTo(to: Offset) = (1..WAYS).map { this + (to - this) * (it.toFloat() / WAYS) }

    // What a finger does, in the composition as everything else. True if that was one
    private fun touch(stage: Stage, what: JsonObject): Boolean {
        val (name, with) = what.entries.single()
        if (name !in setOf("finger", "drag", "pull", "rows", "way", "slide_off", "point", "lift", "lost")) return false
        if (name == "lift") { // Whatever is under it by now
            fingers.keys.single().let { on -> screen.performTouchInput { up(numberOf(on)) } }
            fingers.clear()
            return true
        }
        if (name == "lost") {
            screen.performTouchInput { cancel() }
            fingers.clear()
            return true
        }
        val of = with.jsonObject
        val id = of.text("id")
        intoView(stage, id)
        when (name) {
            "finger" -> {
                val key = "$id/${of.text("stop")}"
                val pointer = numberOf(key)
                if (of.getValue("down").jsonPrimitive.boolean) {
                    val at = middle(stage, id, of.text("stop").toInt())
                    fingers[key] = at
                    screen.performTouchInput { down(pointer, at) }
                } else { // There is only one of them, wherever that came down
                    val on = if (key in fingers) key else fingers.keys.single()
                    fingers -= on
                    screen.performTouchInput { up(numberOf(on)) }
                }
            }
            "drag" -> {
                val (from, way) = slide(stage, id)
                val stops = of.getValue("through").jsonArray.map { from + Offset(it.jsonPrimitive.float * way, 0f) }
                screen.performTouchInput { down(0, from) }
                (listOf(from) + stops).zipWithNext().flatMap { (a, b) -> a.wayTo(b) }.forEach { at -> screen.performTouchInput { moveTo(0, at) } }
                screen.performTouchInput { up(0) }
            }
            "pull" -> {
                val (from, way) = slide(stage, id)
                val goesOn = PULL in fingers
                val at = fingers[PULL] ?: from.also { screen.performTouchInput { down(0, from) } }
                val to = from + Offset(of.getValue("to").jsonPrimitive.float * way, 0f)
                // Whoever drags only a little goes further at first, or it is a tap
                if (!goesOn && (to - at).getDistance() < SLOP) screen.performTouchInput { moveTo(0, at + Offset(SLOP, 0f)) }
                at.wayTo(to).forEach { screen.performTouchInput { moveTo(0, it) } }
                if (of["stays"]?.jsonPrimitive?.boolean == true) {
                    fingers[PULL] = to
                } else {
                    fingers -= PULL
                    screen.performTouchInput { up(0) }
                }
            }
            // On any place of it, in shares of all of it
            "point" -> {
                val (corner, size) = rule.runOnIdle { stage.find(id)!!.let { stage.locate!!(it, Offset.Zero)!! to Offset(it.wide, it.tall) } }
                fun at(name: String) = of[name]?.jsonArray?.map { it.jsonPrimitive.float }?.let { (x, y) -> corner + Offset(x * size.x, y * size.y) }
                val from = at("from")!!
                val way = at("to")?.let { from.wayTo(it) }.orEmpty()
                if (of["mouse"]?.jsonPrimitive?.boolean == true) {
                    screen.performMouseInput {
                        moveTo(from)
                        press()
                        way.forEach { moveTo(it) }
                        release()
                    }
                    return true
                }
                if (POINT !in fingers) screen.performTouchInput { down(0, from) }
                way.forEach { screen.performTouchInput { moveTo(0, it) } }
                if (of["stays"]?.jsonPrimitive?.boolean == true) {
                    fingers[POINT] = way.lastOrNull() ?: from
                } else {
                    fingers -= POINT
                    screen.performTouchInput { up(0) }
                }
            }
            // On the way of a fader, in shares of it, from its lower end
            "way" -> {
                val (low, high) = rule.runOnIdle {
                    val one = stage.find(id)!!
                    val cap = stage.theme.px(Sizes.faderCapHeight)
                    val box = one.stopBox(0).inset(0f, cap / 2)
                    stage.locate!!(one, Offset(box.cx, box.bottom))!! to stage.locate!!(one, Offset(box.cx, box.y))!!
                }
                fun at(share: JsonElement) = low + (high - low) * share.jsonPrimitive.float
                val from = at(of.getValue("from"))
                // It goes to all of these first
                val stops = of["over"]?.jsonArray.orEmpty().map(::at) + at(of.getValue("to"))
                screen.performTouchInput { down(0, from) }
                (listOf(from) + stops).zipWithNext().flatMap { (a, b) -> a.wayTo(b) }.forEach { screen.performTouchInput { moveTo(0, it) } }
                screen.performTouchInput { up(0) }
            }
            "slide_off" -> {
                val at = middle(stage, id, of.text("stop").toInt())
                val over = rule.runOnIdle { stage.locate!!(stage.find(id)!!, Offset(0f, 0f))!! }
                screen.performTouchInput { down(0, at) }
                screen.performTouchInput { moveTo(0, Offset(at.x, over.y - 40)) }
                screen.performTouchInput { up(0) }
            }
            "rows" -> {
                val at = middle(stage, id, 0)
                val by = rule.runOnIdle { (stage.find(id) as? ArxListState)?.let { it.rowHigh } ?: stage.theme.wheelPitch }
                screen.performTouchInput { down(0, at) }
                at.wayTo(at - Offset(0f, of.getValue("rows").jsonPrimitive.float * by)).forEach { screen.performTouchInput { moveTo(0, it) } }
                rule.mainClock.advanceTimeBy(of.getValue("rests").jsonPrimitive.long)
                screen.performTouchInput { up(0) }
            }
        }
        return true
    }

    // Where a slide or a slider begins, and how far it goes
    private fun slide(stage: Stage, id: String): Pair<Offset, Float> = rule.runOnIdle {
        val one = stage.find(id)!!
        val track = (one as? ArxSliderState)?.way ?: (one as? ArxRangeSliderState)?.track ?: one.stopBox(0).let { Box(it.h / 2, it.y, it.w - it.h, it.h) }
        stage.locate!!(one, Offset(track.x, track.cy))!! to track.w
    }

    @Test
    fun everyCaseOfTheStage(): Unit = cases("stage cases", null) { true }

    // Those of an app that answers, also with one that has the values itself and takes over what it doesn't say no to
    @Test
    fun anAppThatHasTheValuesSaysNoAsWell(): Unit = cases("stage cases of an app that says no, with its own values", false) { case -> case.getValue("decided").jsonArray.any { it.jsonPrimitive.int in 279..283 } }

    private fun cases(what: String, keeps: Boolean?, those: (JsonObject) -> Boolean) {
        val tally = Tally(what)
        show()
        for (case in Catalogue.read("cases/stage.json").records("cases").filter { "cases/stage/" + it.text("name") !in Catalogue.missing && those(it) }) {
            val name = case.text("name")
            val now = App(fixed, keeps ?: case["own_values"]?.jsonPrimitive?.boolean ?: false) { rule.mainClock.currentTime + stalled }
            now.act = { act(now, it, mutableMapOf()) }
            now.stage.registry.onChange { heard++ }
            now.open(case.records("options"))
            rule.runOnIdle {
                val on = case["stage"]?.jsonObject.orEmpty()
                check((on.keys - setOf("dial_turns_only", "dial")).isEmpty()) { "$name: $on" }
                turnsOnly = on["dial_turns_only"]?.jsonPrimitive?.boolean ?: false
                dial = on["dial"]?.jsonPrimitive?.content?.let { kind -> DialKind.entries.first { it.name.lowercase() == kind.replace("_", "") } }
                app = now
            }
            rule.waitForIdle()
            val byFinger = case.records("steps").any { step -> step["do"]?.jsonObject?.keys.orEmpty().any { it == "touch" || it == "way" } }
            val keys = mutableMapOf<String, String>()
            val wrong = mutableListOf<String>()
            fingers.clear()
            case.records("steps").forEachIndexed { i, step ->
                val before = if (i == 0) null else rule.runOnIdle { now.stage.registry.key }
                now.told.clear()
                val what = step["do"]?.jsonObject
                now.inside = step["inside"]?.jsonObject
                ledTo = JsonObject(emptyMap())
                typedInto = step["into"]?.jsonPrimitive?.content
                val seq = rule.runOnIdle { now.stage.registry.seq }
                heard = 0
                val gives = if (what != null && "wait" !in what && !touch(now.stage, what)) rule.runOnIdle { act(now, what, keys) } else null
                what?.get("wait")?.let { rule.mainClock.advanceTimeBy(it.jsonPrimitive.long) }
                rule.waitForIdle()
                val problems = rule.runOnIdle {
                    problems(now, step, before, gives, now.stage.registry.seq != seq || heard > 0, byFinger) +
                        if (same(step["led_to"] ?: JsonObject(emptyMap()), ledTo)) emptyList() else listOf("led to $ledTo and not to ${step["led_to"]}")
                }
                wrong += problems.map { "step $i $what: $it" }
            }
            tally.check(name, wrong)
        }
        tally.done()
    }

    // How often others were told
    private var heard = 0

    private companion object {
        const val WAYS = 5
        const val PULL = "pull"
        const val POINT = "point"
        const val SLOP = 40f
    }

    @Test
    fun everyPage() {
        val tally = Tally("pages")
        show()
        for (page in Catalogue.pages.filter { "pages/" + it.text("name") !in Catalogue.missing }) {
            val name = page.text("name")
            val now = App(fixed) { 0 }
            now.open(page.records("options"))
            rule.runOnIdle {
                turnsOnly = false
                dial = null
                app = now
            }
            try {
                rule.waitForIdle()
            } catch (e: Exception) { error(name) }
            val stage = now.stage
            val wrong = mutableListOf<String>()
            for (what in page.some("after")) {
                rule.runOnIdle {
                    what["operate"]?.jsonObject?.let {
                        val gives = stage.registry.operate(it.text("id"), it).word
                        if (gives != what.text("gives")) wrong += "$it gives $gives"
                    }
                    what["call"]?.jsonObject?.let {
                        check(it.text("method") == "type")
                        (stage.find(it.text("id")) as LetterFieldState<*>).type()
                    }
                }
                rule.waitForIdle()
            }
            rule.runOnIdle {
                fun compare(what: String, wanted: JsonElement, given: JsonElement) {
                    if (!same(wanted, given)) wrong += "$what: wanted $wanted\n          given $given"
                }
                val dial = page.getValue("dial").jsonObject
                val focused = stage.focused?.let { "${it.id}/${stage.focusedStop + 1}" }
                if (focused != dial["starts_at"]?.jsonPrimitive?.content) wrong += "starts at $focused"
                if (stage.held != (dial["held"]?.jsonPrimitive?.boolean ?: false)) wrong += "held: ${stage.held}"
                val title = page.getValue("affordances").jsonObject.text("title")
                val groups = page.some("groups").map { one -> DocumentGroup(one.text("id"), one.text("label"), one.getValue("has").jsonObject.mapValues { it.value.jsonPrimitive.content }) }
                compare("document", page.getValue("affordances"), stage.registry.document(About(name, title, groups = groups)))
                val reads = stage.inOrder(true).filter { it is ArxReads && it.offered }.associate { it.id to (it as ArxReads).reads }.filterValues(String::isNotEmpty)
                compare("reads", page["reads"] ?: JsonObject(emptyMap()), JsonObject(reads.mapValues { JsonPrimitive(it.value) }))
                compare("more", page.getValue("more"), more(stage.registry.list()))
                val stops = stage.places.map { (one, stop) -> "${one.id}/${stop + 1}" }
                compare("dial", dial.getValue("stops"), JsonArray(stops.map(::JsonPrimitive)))
                // And that is where turning goes
                if (stops.size > 1) {
                    stage.letGo()
                    stage.turn(-2 * stops.size)
                    stage.turn(-2 * stops.size)
                    val gone = stops.indices.map { i ->
                        if (i > 0) stage.turn(1)
                        stage.focused?.let { "${it.id}/${stage.focusedStop + 1}" }
                    }
                    if (gone != stops) wrong += "turning goes to $gone"
                }
            }
            tally.check(name, wrong)
        }
        tally.done()
    }
}
