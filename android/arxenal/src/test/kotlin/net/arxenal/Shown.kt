package net.arxenal

import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.View
import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.junit4.ComposeContentTestRule
import androidx.compose.ui.unit.dp
import java.io.File
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.jsonObject

/** One component from data on a stage, with somewhere else to go to. */
internal class Shown(data: JsonObject, val keeps: Boolean = false, val isRound: Boolean = true, val hears: (Event) -> Unit = {}) {
    val name = data.text("component")
    val stage = Stage().also { it.clock = { 0 } }
    var data by mutableStateOf(data)

    // Rises when it says something that may be what it said before
    var says by mutableIntStateOf(0)

    val one: Component? get() = stage.inOrder(true).firstOrNull { it.name == name && it !== beside }
    private val besideState = ArxButtonState()
    val beside: Component get() = besideState

    @Composable
    fun Show() {
        ArxStage(stage = stage, round = isRound, animate = false, systemKeyboard = false) {
            Frame(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                says
                ArxFromData(remember(data) { Blueprint.of(data) }, keepsChanges = keeps, onEvent = hears, saysAllAnew = !keeps)
                ArxButton("Beside", Modifier.align(Alignment.BottomCenter).padding(bottom = 2.dp), size = Size.Small, state = besideState)
            }
        }
    }

    // Everything that somebody could notice, but for where the dial and the lists are. Numbers of what nobody gave an id are never given again: only in which order they are is the same. And one keeps the id that was made of its first words, so that is another
    // than in one that is made with others
    fun noticed(): List<Any?> {
        val numbers = HashMap<String, String>()
        val own = one?.id
        fun plain(text: String?) = text?.let { if (own.isNullOrEmpty()) it else it.replace(Regex("(Affordance\\(id|together|chooseFrom)=${Regex.escape(own)}\\b"), "$1=its") }
            ?.let { GIVEN.replace(it) { found -> numbers.getOrPut(found.value) { "${found.groupValues[1]}-n${numbers.size}" } } }
        return stage.inOrder(true).filter { it !== beside }.flatMap { part ->
            listOf(part.name, part.stops, part.label, part.enabled, part.away, part.width, if (generateSequence(part) { it.parent }.any { it.away }) null else part.wide to part.tall, plain((part as? ArxReads)?.reads)) +
                part.describe().map { plain("${it.copy(focused = -1)}") } + (if (part.away) emptyList() else listOfNotNull(part.voice()) + part.voices()).map { listOf(it.label, it.part, it.on, it.selected, plain(it.state), it.enabled, it.why) }
        }
    }

    private companion object {
        val GIVEN = Regex("(line|card|note|color)-[0-9]+")
    }
}

/** All that somebody can notice of one, and what is seen of it. */
internal class Sight(val noticed: List<Any?>, val pixels: IntArray?) {
    /** What is another than in one that was made anew, in words, or null if nobody can tell them apart. */
    fun apart(made: Sight): String? {
        if (noticed != made.noticed) {
            val wrong = noticed.indices.filter { noticed[it] != made.noticed.getOrNull(it) }.take(2)
            fun parts(one: Any?) = "$one".split(", ")
            return wrong.joinToString("") { at ->
                val (is0, wanted) = parts(noticed[at]) to parts(made.noticed.getOrNull(at))
                "\n        it is   ${(is0.take(1) + (is0 - wanted.toSet())).distinct()}\n        made it ${wanted - is0.toSet()}"
            } + if (noticed.size == made.noticed.size) "" else "\n        ${noticed.size} and not ${made.noticed.size}"
        }
        if (pixels == null || made.pixels == null || pixels.contentEquals(made.pixels)) return null
        val other = pixels.indices.filter { pixels[it] != made.pixels[it] }
        val to = System.getProperty("arxenal.look")?.let(::File)
        if (to != null) {
            to.mkdirs()
            for ((what, one) in listOf("is" to pixels, "made" to made.pixels)) to.resolve("${number}-$what.png").outputStream().use { Bitmap.createBitmap(one, WIDE, WIDE, Bitmap.Config.ARGB_8888).compress(Bitmap.CompressFormat.PNG, 100, it) }
            number++
        }
        return "${other.size} pixels are others, from ${other.minOf { it % WIDE }}, ${other.first() / WIDE} to ${other.maxOf { it % WIDE }}, ${other.last() / WIDE}" + if (to == null) "" else " (${number - 1})"
    }

    companion object {
        const val WIDE = 466
        private var number = 0
    }
}

/** A round screen with one of these after the other on it. */
internal class Screens(private val rule: ComposeContentTestRule) {
    private var shown by mutableStateOf<Shown?>(null)
    private lateinit var view: View
    private val bitmap by lazy { Bitmap.createBitmap(Sight.WIDE, Sight.WIDE, Bitmap.Config.ARGB_8888) }

    fun show() = rule.setContent {
        view = LocalView.current
        Frame(Modifier.requiredSize(Sight.WIDE.dp).testTag("screen")) { shown?.let { key(it) { it.Show() } } }
    }

    fun put(one: Shown): Shown {
        rule.runOnIdle { shown = one }
        rule.waitForIdle()
        return one
    }

    fun look(pixels: Boolean = true): Sight {
        rule.waitForIdle()
        // Where a list is, is a person's
        rule.runOnIdle { shown!!.stage.inOrder(true).forEach { (it as? ArxListState)?.show(0) } }
        rule.waitForIdle()
        return rule.runOnIdle { Sight(shown!!.noticed(), if (pixels) drawn() else null) }
    }

    private fun drawn(): IntArray {
        bitmap.eraseColor(0)
        view.draw(Canvas(bitmap))
        return IntArray(Sight.WIDE * Sight.WIDE).also { bitmap.getPixels(it, 0, Sight.WIDE, 0, 0, Sight.WIDE, Sight.WIDE) }
    }
}

/** What the programs try that set each option to something else. */
internal object Others {
    /** Of each component of the pages the longest entry, as that says most. */
    fun longest(fits: (JsonObject) -> Boolean = { true }): Map<String, JsonObject> {
        val all = LinkedHashMap<String, JsonObject>()
        fun find(some: List<JsonElement>): Unit = some.map { it.jsonObject }.forEach { one ->
            find(one.some("children"))
            one.some("pages").forEach { find(it.some("children")) }
            val name = one.text("component")
            if (fits(one) && "$one".length > all[name]?.toString().orEmpty().length) all[name] = one
        }
        Catalogue.pages.forEach { find(it.records("options")) }
        return all
    }

    private val shared = Catalogue.read("components.json").getValue("common_options").jsonObject

    fun optionsOf(name: String): List<JsonObject> {
        val one = Catalogue.components.first { it.text("name") == name }
        val also = (one["also"] as? JsonArray).orEmpty().mapNotNull { (it as? JsonPrimitive)?.content }
        return one.records("options") + also.flatMap { shared.some(it) }
    }

    // Each number at others, also far beyond its ends, each switch the other way, and each word that is one of a few another of these
    private fun valuesOf(option: JsonObject, now: JsonElement?): List<JsonElement> = when (option.text("type")) {
        "bool" -> (now as? JsonPrimitive)?.booleanOrNull?.let { listOf(JsonPrimitive(!it)) } ?: listOf(JsonPrimitive(true), JsonPrimitive(false))
        "int", "float" -> {
            val at = (now as? JsonPrimitive)?.doubleOrNull ?: 0.0
            (listOf(at + 1, at - 1, at + 30, 1e5, -1e5) + (if (now == null) emptyList() else listOf(0.0))).distinct().map { if (it == it.toInt().toDouble()) JsonPrimitive(it.toInt()) else JsonPrimitive(it) } +
                (if ("nullable" in option && now != null) listOf(JsonNull) else emptyList()) + if ("can_be_none" in option) listOf(JsonPrimitive("")) else emptyList()
        }
        "enum" -> (option.getValue("values") as JsonArray).filter { it != now }
        "color" -> listOf(JsonPrimitive("#13A45B"))
        // One without a value, and one that nobody knows
        "string", "date" -> if ("nullable" in option) listOf(JsonNull, JsonPrimitive("")).filter { it != now } else emptyList()
        else -> emptyList()
    }

    /** The same with one thing of it another, also what it says nothing of, and so in the first record of each list. With what that is. */
    fun of(entry: JsonObject): List<Pair<String, JsonObject>> = buildList {
        for (option in optionsOf(entry.text("component"))) {
            val key = option.text("name")
            val now = entry[key]
            for (value in valuesOf(option, now)) add("with $key $value" to JsonObject(entry + (key to value)))
            val records = (now as? JsonArray)?.takeIf { option.text("type") == "list<record>" && it.isNotEmpty() } ?: continue
            val first = records.first() as? JsonObject ?: continue
            for (field in option.some("fields")) for (value in valuesOf(field, first[field.text("name")])) {
                add("with the first of $key ${field.text("name")} $value" to JsonObject(entry + (key to JsonArray(listOf(JsonObject(first + (field.text("name") to value))) + records.drop(1)))))
            }
        }
    }
}
