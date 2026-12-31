package net.arxenal

import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performTouchInput
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/**
 * An app that says no (279 to 283). Every component that a hand can change, as it is on a page of the catalogue, by all that others, a dial, a keyboard, a finger and what opens can do, with an app that answers each callback with what was there, with that but later, or with
 * something that neither had said. The app has the values itself, or the component has them and the app says it to its state. Afterwards it is the same as one that is made from what the app said, to every pixel; nobody is told of what the app said; and who asked has `Done`.
 *
 * `-Parxenal.only=slider` tries one component alone, and `-Parxenal.look=<folder>` puts the pictures there that differ.
 */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w500dp-h500dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class SaysNoTest {
    @get:Rule
    val rule = createComposeRule()

    // Who has the values, and what the app answers
    private enum class Way(val hasThem: Boolean, val words: String) {
        Nothing(true, "says nothing, which is a no"),
        NoLater(true, "takes it over and says no later"),
        Other(true, "says something else"),
        OwnNo(false, "says no to its state, inside of the callback"),
        OwnNoLater(false, "says no to its state later"),
        OwnOther(false, "says something else to its state, inside of the callback"),
    }

    private val writes = Catalogue.read("a2ui/renderer.json").getValue("writes").jsonObject.mapValues { (_, some) -> some.jsonArray.map { it.jsonObject } }

    private fun JsonObject.names(key: String) = (get(key) as? JsonObject).orEmpty().mapValues { (it.value as JsonPrimitive).content }

    // The options that a callback changes
    private fun written(name: String): Set<String> = writes.getValue(name).flatMapTo(sortedSetOf()) { write ->
        val into = (write["into"] as? JsonPrimitive)?.content
        listOfNotNull(into) + (if (into == null) write.names("puts").keys else emptySet()) + listOfNotNull(write.names("in_or_out")["option"], write.names("orders")["option"]) +
            if ("option_named_by" in write) listOf("start", "loop_from", "loop_to", "end") else emptyList()
    }

    // The data of an app that has taken over what it was told
    private fun JsonObject.after(event: Event): JsonObject {
        val component = Catalogue.components.first { it.text("name") == text("component") }
        val names = component.records("options").first { it.text("name") == event.option }.let { it["args"] as? JsonArray }.orEmpty().map { it.jsonObject.text("name") }
        val args = names.zip(event.args).toMap()
        var now = this
        for (write in writes.getValue(text("component")).filter { it.text("on") == event.option }) {
            val puts = write.names("puts").mapValues { args[it.value] }.filterValues { it != null }.mapValues { it.value!! }
            val orders = write.names("orders")
            val into = (write["into"] as? JsonPrimitive)?.content
            now = when {
                "option_named_by" in write -> JsonObject(now + ((args.getValue(write.text("option_named_by")) as JsonPrimitive).content to args.getValue(write.text("value"))))
                orders.isNotEmpty() -> {
                    val key = orders.getValue("option")
                    val items = now.records(key)
                    val ids = unique(items.map { (it["id"] as? JsonPrimitive)?.content ?: idOf(it.text("label")) })
                    JsonObject(now + (key to JsonArray(args.getValue(orders.getValue("ids")).jsonArray.map { id -> items[ids.indexOf((id as JsonPrimitive).content)] })))
                }
                "in_or_out" in write -> {
                    val (option, id, isIn) = write.names("in_or_out").run { Triple(getValue("option"), args.getValue(getValue("id")), args.getValue(getValue("in"))) }
                    val had = (now[option] as? JsonArray).orEmpty() - id
                    JsonObject(now + (option to JsonArray(if ((isIn as JsonPrimitive).booleanOrNull == true) had + id else had)))
                }
                into != null -> {
                    val where = write.names("where").mapValues { args.getValue(it.value) }
                    val all = (now[into] as? JsonArray)?.map { it.jsonObject }?.ifEmpty { null } ?: (write["without"] as? JsonArray)?.map { it.jsonObject }.orEmpty()
                    val change = if ("field_named_by" in write) mapOf((args.getValue(write.text("field_named_by")) as JsonPrimitive).content to args.getValue(write.text("value"))) else puts
                    fun fits(one: JsonObject) = where.all { (field, value) -> (one[field] ?: if (field == "id") JsonPrimitive(idOf((one["label"] as? JsonPrimitive)?.content.orEmpty())) else JsonPrimitive(0)).let { same(it, value) } }
                    val at = all.indexOfFirst(::fits)
                    val adds = write["adds"] as? JsonObject
                    JsonObject(now + (into to JsonArray(if (at >= 0) all.mapIndexed { i, one -> if (i == at) JsonObject(one + change) else one } else if (adds != null) all + JsonObject(where + adds + change) else all)))
                }
                else -> JsonObject(now + puts)
            }
        }
        return now
    }

    // What an app says that knows better than both: each option that a callback changes with something else in it
    private fun others(entry: JsonObject): JsonObject {
        val name = entry.text("component")
        val text = TEXTS[name]
        return JsonObject(entry + written(name).mapNotNull { option ->
            val now = entry[option] as? JsonPrimitive
            when {
                // A time without seconds is none where they are asked for
                text != null && (option == "value" || option == "date") -> option to JsonPrimitive(text + if (name == "time_field" && (entry["step"] as? JsonPrimitive)?.doubleOrNull.let { it != null && it < 60 }) ":09" else "")
                now == null || now.isString -> null
                now.booleanOrNull != null -> option to JsonPrimitive(now.booleanOrNull == false)
                now.doubleOrNull != null -> option to now.doubleOrNull!!.let { it + if (it < 2) 1 else -1 }.let { if (it == it.toInt().toDouble()) JsonPrimitive(it.toInt()) else JsonPrimitive(it) }
                else -> null
            }
        })
    }

    private inner class Run(val entry: JsonObject, val says: JsonObject, val way: Way) {
        val shown = Shown(entry, keeps = !way.hasThem, hears = ::hear)
        val one get() = shown.one
        val stage get() = shown.stage
        var times = 0
        var again = 0
        var doneWithIt = 0
        private var answering = false
        private var answered = false
        var outcome: Outcome? = null

        private fun hear(event: Event) {
            if (event.option == "on_done" && answered) doneWithIt++
            if (event.option !in writes.getValue(shown.name).map { it.text("on") }) return
            times++
            if (answering) again++
            when (way) {
                Way.Nothing -> answered = true
                Way.NoLater -> shown.data = shown.data.after(event)
                Way.Other -> {
                    answered = true
                    shown.data = says
                }
                Way.OwnNo, Way.OwnOther -> if (!answering) {
                    answered = true
                    say()
                }
                Way.OwnNoLater -> Unit
            }
        }

        fun later() {
            when (way) {
                Way.NoLater -> shown.data = says
                Way.OwnNoLater -> say()
                else -> return
            }
        }

        // What an app does with the methods of its state
        private fun say() {
            answering = true
            one?.let { say(makers.getValue(shown.name), it) }
            answering = false
        }

        @Suppress("UNCHECKED_CAST")
        private fun <O : Any> say(maker: Maker<O>, state: Component) {
            val reader = Reader(JsonObject(says - "pages"), state.stage, { state.id }, {}, { null }, { _, _ -> Verdict() })
            maker.reach(reader)
            val options = maker.options(reader)
            (state as ComponentState<O>).assign(options, false)
            if (state is ArxUnseenFieldState && options is ArxUnseenFieldOptions) state.entered = options.entered
            if (state is ArxTreeState && options is ArxTreeOptions) options.nodes.map { it.id.ifEmpty { idOf(it.label) } }.forEach { state.setOpen(it, it in options.open) }
            if (state is ArxPianoRollState && options is ArxPianoRollOptions) {
                state.select(options.selected)
                state.setView(options.zoom, options.view, options.zoomNotes, options.viewNotes)
            }
        }

        val told: Int get() = times
    }

    // `opens`: by what it opened, `means`: by Enter, or whoever does it means what is there
    private class Try(val name: String, val means: Boolean = false, val opens: Boolean = false, val does: Run.() -> Unit)

    private fun operate(id: String, operation: Operation): Run.() -> Unit = { rule.runOnIdle { outcome = stage.registry.operate(id, operation) } }

    private fun at(run: Run, stop: Int, x: Float, y: Float): Offset? = rule.runOnIdle {
        val one = run.one ?: return@runOnIdle null
        val box = one.stopBox(stop)
        run.stage.locate?.invoke(one, Offset(box.x + box.w * x, box.y + box.h * y))?.takeIf { it.x in 1f..465f && it.y in 1f..465f }
    }

    private fun tries(like: Run): List<Try> = rule.runOnIdle {
        val all = mutableListOf<Try>()
        for (one in like.stage.registry.list().filter { it.id != like.shown.beside.id }) {
            fun add(operation: Operation) = all.add(Try("$operation of ${one.id}", does = operate(one.id, operation)))
            when (one.kind) {
                Kind.Range -> {
                    listOf(0f, 0.3f, 1f).forEach { add(Operation.Set(one.min + (one.max - one.min) * it)) }
                    add(Operation.Nudge(1))
                    add(Operation.Nudge(-1))
                }
                Kind.Toggle -> add(Operation.Flip(!one.on))
                else -> {
                    one.items.forEach { add(if (one.kind == Kind.Choice) Operation.Choose(it.id) else Operation.Select(it.id)) }
                    for (list in listOf("choices", "items")) (like.entry[list] as? JsonArray)?.forEach { choice ->
                        (choice as? JsonObject)?.let { add(Operation.Invoke((it["id"] as? JsonPrimitive)?.content ?: idOf((it["label"] as? JsonPrimitive)?.content.orEmpty()))) }
                    }
                    for (text in ENTERED) add(Operation.Invoke(text))
                    if (like.one is FieldState<*, *> || like.one is PickedState<*>) add(Operation.Set("")) // None, said by others
                }
            }
        }
        val stops = like.one?.stops ?: 0
        for (i in 0 until minOf(stops, 24)) {
            fun add(name: String, means: Boolean = false, opens: Boolean = false, does: Run.() -> Unit) = all.add(Try("stop $i $name", means, opens, does))
            fun Run.here(hold: Boolean = false) = one?.let { stage.focus(it, i, hold) }
            add("pressed") { rule.runOnIdle { here(); stage.press() } }
            for (steps in listOf(1, -1, 2)) add("pressed, and another of what opens by $steps", opens = true) {
                rule.runOnIdle { here(); stage.press() }
                rule.runOnIdle { stage.turn(steps) }
                rule.runOnIdle { stage.press() }
            }
            for (steps in listOf(1, -2)) {
                add("held and turned by $steps") { rule.runOnIdle { here(true); stage.turn(steps) } }
                add("held, the next part, and turned by $steps") { rule.runOnIdle { here(true); stage.press(); if (stage.held) stage.turn(steps) } }
                add("turned while it is down by $steps") { rule.runOnIdle { here(); stage.pressDown(); stage.turn(steps); stage.pressUp() } }
            }
            if (like.one is FieldState<*, *>) {
                for (text in listOf("1", "a")) add("typed $text") { rule.runOnIdle { here(true); stage.type(text) } }
                add("erased") { rule.runOnIdle { here(true); stage.erase() } }
                add("typed, and Enter", means = true) { rule.runOnIdle { here(true); stage.type("1"); stage.enter() } }
            }
            for ((x, y) in listOf(0.5f to 0.5f, 0.1f to 0.3f, 0.9f to 0.7f)) {
                val middle = x == 0.5f
                add("at $x, $y tapped") { at(this, i, x, y)?.let { from -> screen.performTouchInput { down(from); up() } } }
                for ((dx, dy) in listOf(70 to 0, -70 to 0, 0 to 70, 0 to -70, 60 to -60)) {
                    if (!middle && dx != 0 && dy == 0) continue
                    add("at $x, $y dragged by $dx, $dy") {
                        val from = at(this, i, x, y) ?: return@add
                        screen.performTouchInput { down(from) }
                        for (n in 1..4) screen.performTouchInput { moveTo(from + Offset(dx * n / 4f, dy * n / 4f)) }
                        screen.performTouchInput { up() }
                    }
                }
            }
        }
        all
    }

    private val screen get() = rule.onNodeWithTag("screen")

    // What of a difference no app is told, so that it can't say no to it either
    private fun isKnown(one: Component?): Boolean =
        one is ArxDialState || // How far a person turned the knob of an endless one is nothing that an app sets
            one is ArxPianoRollState && one.takesSeveral

    // The dial on its first place, and nothing open
    private fun level(run: Shown) {
        repeat(4) { rule.runOnIdle { if (run.stage.registry.contexts.size > 1) run.stage.back() } }
        rule.runOnIdle {
            run.stage.letGo()
            run.stage.places.firstOrNull { (one, _) -> one !== run.beside }?.let { (one, stop) -> run.stage.turnTo(one, stop) }
        }
    }

    @Test
    fun anAppThatSaysNo() {
        val screens = Screens(rule)
        screens.show()
        val tally = Tally("an app that says no")
        val only = System.getProperty("arxenal.only")
        val silent = sortedSetOf<String>()
        var components = 0
        var tried = 0
        var callbacks = 0
        for ((name, whole) in Others.longest() + Others.longest { it.text("component") == "row" && "on_change" in it }) {
            if (name !in writes || name == "drawer" || only != null && name !in only.split(',')) continue // A drawer is gone once somebody went somewhere
            components++
            val calls = Catalogue.components.first { it.text("name") == name }.records("options").map { it.text("name") }.filter { it.startsWith("on_") }
            val entry = JsonObject(whole - "children" - "learning" - "disabled" - "disabled_parts" + calls.associateWith { JsonPrimitive(true) } + MORE[name].orEmpty()).let {
                // With a place for none, and that is a value like any other
                if (Others.optionsOf(name).any { option -> option.text("name") == "allow_empty" }) JsonObject(it - "required" + ("allow_empty" to JsonPrimitive(true))) else it
            }
            val better = others(entry)
            val made = listOf(entry, better).associateWith { data ->
                val one = screens.put(Shown(data))
                level(one)
                screens.look()
            }
            val like = Run(entry, entry, Way.Nothing)
            screens.put(like.shown)
            val all = tries(like)
            var any = false
            for (each in all) for (way in Way.entries) {
                val says = if (way == Way.Other || way == Way.OwnOther) better else entry
                val run = Run(entry, says, way)
                screens.put(run.shown)
                val wrong = mutableListOf<String>()
                try {
                    each.does(run)
                    rule.waitForIdle()
                    val told = rule.runOnIdle { run.told }
                    if (told > 0 && run.outcome != null && run.outcome != Outcome.Done) wrong += "answered ${run.outcome}"
                    if (told > 0) {
                        any = true
                        rule.runOnIdle { run.later() }
                        rule.waitForIdle()
                        rule.runOnIdle {
                            if (run.told != told || run.again > 0) wrong += "was told what it said"
                            run.stage.letGo()
                            run.stage.turnTo(run.shown.beside)
                        }
                        rule.waitForIdle()
                        if (run.doneWithIt > 0 && !each.means && !each.opens) wrong += "was done with what the app answered"
                        level(run.shown)
                        val look = screens.look()
                        if (!isKnown(run.one)) look.apart(made.getValue(says))?.let { wrong += it }
                    }
                    tried++
                    callbacks += told
                } catch (e: Throwable) {
                    throw AssertionError("$name, ${each.name}, an app that ${way.words}: ${e.message}", e)
                }
                tally.check(name, wrong.map { "${each.name}, ${way.words}: $it" })
            }
            if (!any) silent += name
        }
        println("An app that says no: $components components, $tried tries, $callbacks callbacks answered. Nothing was told by: $silent")
        assertTrue("$components, $callbacks, $silent", only != null || components == writes.size - 1 && callbacks > 20_000 && silent.isEmpty())
        tally.done()
    }

    private companion object {
        // What no page has, so that a hand can change it
        val MORE = mapOf("mpe_keys" to mapOf("octave" to 0, "least_octave" to -2, "most_octave" to 2).mapValues { JsonPrimitive(it.value) })
        val ENTERED = listOf("", "7", "2026-12-24", "#336698", "10.1.2.3", "fe80::1", "10.0.0.0/8", "Zoe", "12:34:56:78:9a:bc", "C#3", "255.255.0.0", "5:00")
        val TEXTS = mapOf(
            "ipv4_field" to "10.9.8.7", "ipv6_field" to "fe80::7", "cidr_field" to "10.9.0.0/16", "mask_field" to "255.255.0.0", "mac_field" to "02:00:00:00:00:07", "host_field" to "nas.home.arpa", "color_field" to "#336697",
            "channels" to "#336697", "color_well" to "#336697", "gradient_field" to "#112233, #445566", "text_field" to "Anna", "secret_field" to "horse", "unseen_field" to "harbour", "time_field" to "07:15", "search_field" to "Anna", "code_field" to "8822", "hex_field" to "010203040506",
            "date_field" to "2026-11-05", "date_picker" to "2027-03-17", "calendar" to "2027-04-07", "date_range" to "2026-11-05/2026-11-07",
        )
    }
}
