package net.arxenal

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.isSpecified
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import kotlin.metadata.KmFunction
import kotlin.metadata.declaresDefaultValue
import kotlin.metadata.jvm.KotlinClassMetadata
import kotlin.reflect.KClass
import kotlin.reflect.KFunction
import kotlin.reflect.KVisibility
import kotlin.reflect.full.memberFunctions
import kotlin.reflect.full.memberProperties
import kotlin.reflect.full.primaryConstructor
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.double
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlin.reflect.jvm.javaField
import kotlin.reflect.typeOf
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class CatalogueTest {
    private fun state(data: JsonObject, stage: Stage = Stage()): ComponentState<*> =
        Blueprint.of(data).on(stage, null) {} as ComponentState<*>

    private val common = Catalogue.read("components.json").getValue("common_options").jsonObject
    private val JsonObject.also: List<String> get() = get("also")?.jsonArray.orEmpty().map { it.jsonPrimitive.content }

    // All its options but those of every control: those that it shares with others too
    private val JsonObject.allOptions: List<JsonObject>
        get() = records("options") + listOf("range", "field", "value", "sensor", "parts").filter { it in also }.flatMap { common.records(it) }

    // The composables, as the compiler wrote them down: their code has more parameters than an app sees
    private val composables: List<KmFunction> =
        listOf("Layout", "Controls", "Values", "Display", "Choose", "Overlay", "Pickers", "Media", "ColorPicker", "Generated").flatMap { file ->
            val metadata = Class.forName("net.arxenal.${file}Kt").getAnnotation(Metadata::class.java)
            (KotlinClassMetadata.readStrict(metadata!!) as KotlinClassMetadata.FileFacade).kmPackage.functions
        }

    @Test
    fun whatIsMissingHasAReason() {
        val known = Catalogue.components.map { it.text("name") } + Catalogue.pages.map { "pages/" + it.text("name") } +
            Catalogue.read("cases/stage.json").records("cases").map { "cases/stage/" + it.text("name") }
        for ((name, reason) in Catalogue.missing) {
            assertTrue("$name isn't in the catalogue", name in known)
            assertTrue("$name has no reason", reason.isNotBlank())
        }
    }

    @Test
    fun everyComponentExists() {
        assertEquals(Catalogue.built.map { it.text("name") }.toSet(), Blueprint.names)
    }

    @Test
    fun everyComponentHasItsOptionsAndDefaults() {
        for (one in Catalogue.built) {
            val name = one.text("name")
            val options = state(Catalogue.least(one)).options
            val kind = options::class
            val wanted = one.allOptions
            assertEquals(name, wanted.map { camel(it.text("name")) }.toSet(), kind.parameters())
            for (option in wanted) {
                val parameter = kind.primaryConstructor!!.parameters.first { it.name == camel(option.text("name")) }
                assertEquals("$name.${option.text("name")} can be left out", "required" !in option, parameter.isOptional)
                if ("required" in option) continue
                val property = kind.memberProperties.first { it.name == parameter.name }
                // A colour that may be missing is no object, which the reflection of Kotlin trips over
                val value = if (property.returnType == typeOf<Color?>()) property.javaField!!.apply { isAccessible = true }.get(options) else property.getter.call(options)
                // An empty list is made to answer from what data gives, so it has a callback where an app has none
                if (name == "list" && parameter.name == "item") continue
                // A word of the kit, which is in the language of the app and so isn't known yet
                if (value == null && option["default"] is JsonPrimitive && option["default"] != JsonNull) {
                    assertTrue("$name.${option.text("name")}", Word.entries.any { it.english == option.text("default") })
                    continue
                }
                assertEquals("$name.${option.text("name")}", option["default"], written(value, option))
                if (option.text("type") != "callback") option.fields(kind, parameter.name!!)
            }
        }
    }

    private fun KClass<*>.parameters() = primaryConstructor!!.parameters.map { it.name }.toSet()

    // The records in lists have the fields of the catalogue too
    private fun JsonObject.fields(kind: KClass<*>, name: String) {
        if ("fields" !in this) return
        val type = kind.memberProperties.first { it.name == name }.returnType
        val record = type.arguments.last().type!!.classifier as KClass<*>
        assertEquals("$name of $kind", records("fields").map { camel(it.text("name")) }.toSet(), record.parameters())
    }

    // A value of Kotlin as the catalogue writes it
    private fun written(value: Any?, option: JsonObject): JsonElement = when (value) {
        null -> JsonNull
        is String -> JsonPrimitive(value)
        is Boolean -> JsonPrimitive(value)
        is Int -> JsonPrimitive(value)
        is FieldNumber -> JsonPrimitive(value.number)
        is Long -> JsonPrimitive(value.toInt())
        is Float -> (option["default"] as JsonPrimitive).let { if (it.double == value.toDouble()) it else JsonPrimitive(value) }
        is Dp -> if (value == Dp.Unspecified) JsonPrimitive(-1) else JsonPrimitive(value.value.toInt())
        is Width, is Enum<*> -> JsonPrimitive(value.toString().replace(Regex("(?<=[a-z])(?=[A-Z])"), "_").lowercase())
        is Color -> JsonPrimitive(value.rgb.toString(16).padStart(6, '0').let { "#$it" })
        is FieldDate -> JsonPrimitive("${value.day}")
        is Double -> JsonPrimitive(value.toInt())
        is List<*> -> JsonArray(value.map { written(it as Zone) })
        is ArxListOptions, is ArxTransportOptions -> JsonObject(emptyMap())
        else -> error("$value")
    }

    // What the catalogue leaves out of one isn't said
    private fun written(zone: Zone) = JsonObject(
        buildMap {
            for ((name, end) in listOf("from" to zone.from, "to" to zone.to)) put(name, if (end == end.toInt().toFloat()) JsonPrimitive(end.toInt()) else JsonPrimitive(end))
            if (zone.word.isNotEmpty()) put("word", JsonPrimitive(zone.word))
            if (zone.tone != Tone.Neutral) put("tone", JsonPrimitive(zone.tone.name.lowercase()))
        },
    )

    @Test
    fun everyComposableTakesTheOptions() {
        for (one in Catalogue.built) {
            val name = "Arx" + pascal(one.text("name"))
            val options = one.allOptions
            val found = composables.filter { it.name == name }
            assertTrue("$name isn't a composable", found.isNotEmpty())
            val fits = found.filter { function -> options.all { camel(it.text("name")) in function.valueParameters.map { it.name } } }
            assertTrue("$name lacks ${options.map { camel(it.text("name")) } - found[0].valueParameters.map { it.name }.toSet()}", fits.isNotEmpty())
            // What it is about comes first and has to be given. Everything after the modifier can be left out.
            val parameters = fits[0].valueParameters
            val modifier = parameters.indexOfFirst { it.name == "modifier" }
            val first = if (modifier < 0) parameters.indexOfFirst { it.declaresDefaultValue } else modifier
            for (option in options.filter { "required" !in it }) {
                val at = parameters.indexOfFirst { it.name == camel(option.text("name")) }
                assertTrue("$name.${parameters[at].name} can't be left out", at < first || parameters[at].declaresDefaultValue)
            }
            // Whether it can be used, as Compose says it
            if ("control" in one.also) for (each in found) {
                val given = each.valueParameters.map { it.name }
                assertTrue("$name can't be disabled or hidden", given.containsAll(listOf("enabled", "hidden", "whyDisabled", "learning")))
            }
            if (modifier < 0) continue
            for (one in found) {
                val optional = one.valueParameters.first { it.declaresDefaultValue }
                assertEquals("the first one of $name that can be left out", "modifier", optional.name)
            }
        }
    }

    @Test
    fun everyMethodExists() {
        // Something else does these here
        val elsewhere = mapOf(
            "content" to "the content is a parameter of the composable",
            "add_page" to "Carousel { page(label) { } }",
            "color_of" to "ArxColorPickerState.colorOf, which needs no picker",
            // What is given to the composable is so, and data that comes later is the same as this
            "set_choices" to "the option choices",
            "set_items" to "the option items",
            "set_colors" to "the option colors",
            "wheel.set_count" to "the option count",
            // Asked before there is one. FitsTest has it
            "fits" to "a function of the options of each",
        )
        assertNotNull(ArxCarouselPages::class.memberFunctions.find { it.name == "page" })
        assertNotNull(ArxColorPickerState.Companion::class.memberFunctions.find { it.name == "colorOf" })
        for (one in Catalogue.built) {
            val state = state(Catalogue.least(one))
            val functions = state::class.memberFunctions.filter { it.visibility == KVisibility.PUBLIC }.map(KFunction<*>::name)
            val properties = state::class.memberProperties.filter { it.visibility == KVisibility.PUBLIC }.map { it.name }
            val options = one.records("options").map { it.text("name") }
            val more = listOf("range", "field", "value", "sensor").filter { it in one.also }.flatMap { Catalogue.read("components.json").records("${it}_methods") }
            val shared = Catalogue.read("components.json").records("common_methods").filter { it.text("name") !in setOf("obj", "name", "remove", "set_width") }
            for (method in (one.records("methods") + more + shared).map { it.text("name") }) {
                val there = method in elsewhere || "${one.text("name")}.$method" in elsewhere || method in options && method.startsWith("on_") ||
                    camel(method) in functions || camel(method) in properties || method == "set_why_disabled" ||
                    method.startsWith("set_") && camel(method.removePrefix("set_")) in properties ||
                    method in setOf("set_disabled_parts", "set_marked_part", "set_part_names") && "parts" !in one.also // It does nothing there, so there is none
                assertTrue("${one.text("name")}.$method", there)
            }
        }
    }

    @Test
    fun everyComponentIsToOthersWhatItShouldBe() {
        for (one in Catalogue.built) {
            val name = one.text("name")
            val stage = Stage()
            // What has more with other options is on the stage with each of those that its operations are tried with
            if (name in setOf("transport", "cell", "xyz_surface", "card_hand")) one.records("operations").forEach { Blueprint.of(it.getValue("entry").jsonObject).on(stage, null) {} } else Usable.make(one, stage)
            val kinds = stage.registry.list().filter { it.id != "back" }.map { it.kind.name.lowercase() }.toSet()
            val wanted = when (val entry = one.getValue("is")) {
                is JsonArray -> entry.map { it.jsonPrimitive.content }.toSet()
                else -> setOf(entry.jsonPrimitive.content) - "none"
            }
            // A row is one of them
            if (name == "row") assertTrue(name, wanted.containsAll(kinds)) else assertEquals(name, wanted, kinds)
        }
    }

    @Test
    fun theDialUsesEveryComponentAsItShould() {
        for (one in Catalogue.built) {
            val name = one.text("name")
            val stage = Stage()
            val made = Usable.make(one, stage)
            val dial = one.getValue("dial").jsonObject
            val all = stage.inOrder(forDial = true)
            // How many it has as it was made is among the counted ones for some
            dial.text("stops").toIntOrNull()?.let { assertEquals(name, it, all.sumOf { one -> one.stops }) }
            for (each in dial.some("counted")) {
                val other = Stage()
                state(each.getValue("entry").jsonObject, other)
                assertEquals("$each", each.text("stops").toInt(), other.inOrder(forDial = true).sumOf { it.stops })
            }
            assertEquals(name, dial.getValue("holds").jsonPrimitive.boolean, (all + made).any { it.holds })
        }
    }

    // Something of each that can be used, as the catalogue tried it
    private object Usable {
        fun make(one: JsonObject, stage: Stage): Component {
            if (one.text("name") in setOf("popover", "hint")) Blueprint.of(data("""{"component":"badge","text":"One"}""")).on(stage, null) {}
            return Blueprint.of(entry(one)).on(stage, null) {}
        }

        fun entry(one: JsonObject): JsonObject = one.getValue("dial").jsonObject.getValue("entry").jsonObject

        private fun data(text: String) = Json.parseToJsonElement(text).jsonObject
    }

    private fun hex(color: Color) = if (color.isSpecified) "#%06X".format(color.rgb) else null

    private fun JsonObject.colour(name: String) = (get(name) as? JsonPrimitive)?.contentOrNull

    private fun assertLook(what: String, wanted: JsonElement?, given: Look, ink: String = "ink") {
        val one = wanted!!.jsonObject
        assertEquals(what, listOf("fill", ink, "line", "edge").map { one.colour(it) }, listOf(given.fill, given.ink, given.line, given.edge).map(::hex))
    }

    private fun assertInks(what: String, wanted: JsonElement?, given: RowInks) {
        val one = wanted!!.jsonObject
        assertEquals(what, listOf("text", "danger", "detail", "chosen").map { one.colour(it) }, given.run { listOf(text, danger, detail, chosen).map(::hex) })
        for (tone in Tone.entries) assertEquals(what, one.getValue("icon").jsonObject.text(tone.name.lowercase()), hex(given.icons[tone]))
    }

    @Test
    fun skinsHaveTheValuesOfTheCatalogue() {
        val skins = Catalogue.read("skins.json").records("skins")
        assertEquals(skins.map { it.text("id") }, Skins.all.map { it.id })
        // And those of a file that an app reads while it runs
        val made = Catalogue.read("seeds/examples/harbour.skin.json")
        for ((wanted, skin) in (skins + made.records("skins")).zip(Skins.all + Skin.allFrom(made.toString()))) {
            val id = skin.id
            val primary = wanted.getValue("colors").jsonObject.getValue("primary").jsonObject.text("color")
            assertEquals(primary, hex(skin.colors.primary.color))
            assertEquals(wanted.text("card_radius").toInt(), skin.cardRadius)
            assertEquals(wanted.getValue("motion").jsonObject.text("slow").toInt(), skin.motion.slow)
            assertEquals(wanted.text("surface"), skin.surface.name.lowercase())
            assertEquals(wanted.text("track_empty"), hex(skin.trackEmpty))
            assertEquals(null, hardToRead(skin))
            val anywhere = wanted.getValue("anywhere").jsonObject
            val all = skin.anywhere
            assertEquals(anywhere.getValue("scrim").jsonObject.run { text("color") to text("percent").toInt() }, hex(all.scrim) to all.scrimPercent)
            assertLook("$id toast", anywhere["toast"], all.toast)
            assertLook("$id hint", anywhere["hint"], all.hint)
            for ((state, look) in listOf("on" to all.switchOn, "off" to all.switchOff)) assertLook("$id switch $state", anywhere.getValue("switch").jsonObject[state], look, "knob")
            assertEquals(anywhere.text("position_handle"), hex(all.positionHandle))
            assertEquals(anywhere.getValue("skeleton").jsonObject.run { text("from") to text("to") }, hex(all.skeletonFrom) to hex(all.skeletonTo))
            val shade = anywhere["shade"] as? JsonObject
            assertEquals(shade?.run { listOf(text("color").takeIf { it != "fill" }, text("percent"), text("width"), text("down")) }, all.shade?.run { listOf(hex(color), "$percent", "$width", "$down") })
            fun numbers(name: String, vararg of: String) = (anywhere.getValue(name) as? JsonObject)?.run { listOfNotNull(colour("color")) + of.map { text(it) } }
            assertEquals(
                numbers("focus_glow", "percent", "width", "line", "percent_held", "width_held", "line_held"),
                all.focusGlow?.run { listOf(hex(color), "$percent", "$width", "$line", "$percentHeld", "$widthHeld", "$lineHeld") },
            )
            assertEquals(numbers("thumb_shade", "percent", "down"), all.thumbShade?.run { listOf(hex(color), "$percent", "$down") })
            assertEquals(numbers("tab_shine", "percent", "height"), all.tabShine?.run { listOf("$percent", "$height") })
            for ((name, ground) in listOf("background", "surface", "raised").zip(skin.grounds)) {
                val on = wanted.getValue("derived").jsonObject.getValue(name).jsonObject
                val plain = ground.run {
                    listOf(color, text, muted, outline, outlineFaint, outlineFaintest, dividingLine, pickerLine, focus, heldFill, rowPressed, lightlyPressed, cardPressed, noFurther)
                }
                val names = listOf(
                    "ground", "text", "muted", "outline", "outline_faint", "outline_faintest", "dividing_line", "picker_line", "focus", "held_fill",
                    "row_pressed", "lightly_pressed", "card_pressed", "no_further",
                )
                assertEquals("$id $name", names.map { on.colour(it) }, plain.map(::hex))
                assertLook("$id $name card", on["card"], ground.card)
                assertLook("$id $name art", on["art"], ground.art)
                assertLook("$id $name wheel", on["wheel"], ground.wheel.window)
                assertEquals(on.getValue("wheel").jsonObject.run { listOf(text("next"), text("farthest")) }, ground.wheel.run { listOf(next, farthest) }.map(::hex))
                assertEquals(on.getValue("wheel").jsonObject.getValue("fading").jsonArray.map { it.jsonPrimitive.content }, ground.wheel.fading.map(::hex))
                fun row(name: String, vararg of: String) = on.getValue(name).jsonObject.let { row -> of.map { row.colour(it) } }
                assertEquals(row("level_fill", "primary", "success"), listOf(ground.levelFill, ground.levelFillGood).map(::hex))
                assertEquals(row("horizon", "sky", "ground", "on_sky", "on_ground", "wings"), ground.horizon.run { listOf(sky, this.ground, onSky, onGround, wings) }.map(::hex))
                assertEquals(listOf(on.colour("near_area"), on.colour("presence_icon"), on.colour("learning")), ground.run { listOf(nearArea, presenceIcon, learning) }.map(::hex))
                assertEquals(on.getValue("shares").jsonArray.map { it.jsonPrimitive.content }, ground.shares.map(::hex))
                assertEquals(row("knob", "fill", "notch", "line"), ground.knob.run { listOf(fill, ink, line) }.map(::hex))
                val keys = arrayOf("white", "black", "line", "down", "mark_white", "mark_black", "ink_white", "ink_down", "gone_white", "gone_black")
                assertEquals(row("keys", *keys), ground.keys.run { listOf(white, black, line, down, markWhite, markBlack, inkWhite, inkDown, goneWhite, goneBlack) }.map(::hex))
                val cell = on.getValue("cell").jsonObject
                assertEquals(listOf("fill", "line", "bar", "rest", "ink", "ring").map { cell.getValue("off").jsonObject.colour(it) }, ground.pads.off.run { listOf(fill, line, bar, rest, ink, ring) }.map(::hex))
                for (tone in Tone.entries) {
                    val lit = cell.getValue("on").jsonObject.getValue(tone.name.lowercase()).jsonObject
                    fun of(name: String) = lit.getValue(name).jsonArray.map { it.jsonPrimitive.content }
                    val given = ground.pads.on[tone.ordinal]
                    assertEquals(of("fill"), given.map { hex(it.fill) })
                    assertEquals(of("ink"), given.map { hex(it.ink) })
                    assertEquals(of("ink"), given.map { hex(it.bar) })
                    assertEquals(of("rest"), given.map { hex(it.rest) })
                    assertEquals(of("ring"), given.map { hex(it.ring) })
                    assertTrue(given.all { hex(it.line) == lit.text("line") })
                }
                for (tone in Tone.entries) {
                    val cap = on.getValue("fader_cap").jsonObject.getValue(tone.name.lowercase()).jsonObject
                    assertEquals(listOf("fill", "edge", "line").map(cap::text), ground.faderCaps[tone.ordinal].run { listOf(fill, edge, line) }.map(::hex))
                    // One of the two is seen beside what is behind it
                    if (!skin.oneBit) assertTrue("$id $name $tone", ground.faderCaps[tone.ordinal].run { maxOf(contrast(fill, ground.color), contrast(edge, ground.color)) } > 2.9f)
                }
                assertEquals(row("cards", "face", "line", "black", "red", "back", "back_mark", "place"), ground.cards.run { listOf(face, line, black, red, back, backMark, place) }.map(::hex))
                val list = on.getValue("list").jsonObject
                assertLook("$id $name window", list["window"], ground.list.window, "text")
                assertInks("$id $name window", list["window"], ground.list.inside)
                assertInks("$id $name beside", list["beside"], ground.list.beside)
                assertInks("$id $name farthest", list.getValue("beside").jsonObject["farthest"], ground.list.farthest)
                for (tone in Tone.entries) {
                    val word = tone.name.lowercase()
                    assertEquals(on.getValue("tone_text").jsonObject.text(word), hex(ground.words[tone]))
                    assertEquals(on.getValue("tone_mark").jsonObject.text(word), hex(ground.marks[tone]))
                    assertEquals(on.getValue("past_bar").jsonObject.text(word), hex(ground.pastBars[tone]))
                    assertEquals(on.getValue("area").jsonObject.text(word), hex(ground.areas[tone]))
                    assertLook("$id $name avatar $tone", on.getValue("avatar").jsonObject[word], ground.avatars[tone.ordinal])
                    val alert = on.getValue("alert").jsonObject.getValue(word).jsonObject
                    val given = ground.alerts[tone.ordinal]
                    assertLook("$id $name alert $tone", alert, given.box, "icon")
                    assertEquals(listOf("title", "text", "close").map(alert::text), listOf(given.title, given.text, given.close).map(::hex))
                    for (variant in Variant.entries) {
                        val looks = on.getValue("controls").jsonObject.getValue(variant.name.lowercase()).jsonObject.getValue(word).jsonObject
                        val what = "$id $name $variant $tone"
                        assertLook(what, looks["normal"], ground.control(variant, tone).normal)
                        assertLook(what, looks["pressed"], ground.control(variant, tone).pressed)
                        assertLook(what, looks["disabled"], ground.control(variant, tone).disabled)
                    }
                }
            }
        }
    }

    // What an app reads while it runs is what the build wrote
    @Test
    fun aFileOfSkinsCanBeRead() {
        val file = Catalogue.read("skins.json")
        assertEquals(Skins.all, Skin.allFrom(file.toString()))
        val first = file.records("skins").first()
        assertEquals(Skins.all.first(), Skin.from(first))
        fun says(read: () -> Any) = (runCatching(read).exceptionOrNull() as IllegalArgumentException).message
        assertEquals("graphite.colors is missing", says { Skin.from(JsonObject(first - "colors")) })
        assertEquals("graphite.stroke is \"2\"", says { Skin.from(JsonObject(first + ("stroke" to JsonPrimitive("2")))) })
        assertTrue(says { Skin.allFrom("{") }!!.contains("JSON"))
        // What a person writes isn't a skin yet
        assertTrue(says { Skin.allFrom("""{"v":1,"id":"harbour","dark":{"page":"#0B1F2A","accent":"#FF9466"}}""") }!!.contains("seed"))
    }

    @Test
    fun iconsAreThoseOfTheCatalogue() {
        assertEquals(Catalogue.icons, Icons.all.map { it.name }.toSet())
        val wanted = Catalogue.read("icons.json").getValue("icons").jsonObject
        for (icon in Icons.all) assertEquals(icon.name, wanted.getValue(icon.name).jsonArray.size, icon.strokes.size)
    }

    // To the pixel, as the original has whole ones
    @Test
    fun screensHaveTheSizesOfTheCatalogue() {
        val metrics = Catalogue.read("metrics.json")
        for (screen in metrics.records("screens") + metrics.records("parts_of_pages")) {
            val what = screen.text("for")
            fun JsonObject.size() = DpSize(text("width").toInt().dp, text("height").toInt().dp)
            val given = screen.size().let { Metrics(it.width, it.height, screen.getValue("round").jsonPrimitive.boolean, page = screen["of"]?.jsonObject?.size()) }
            fun near(name: String, wanted: JsonElement, now: Float) = assertEquals("$what: $name", wanted.jsonPrimitive.double.toFloat(), now, 1.01f)
            assertEquals(what, screen.getValue("tiny").jsonPrimitive.boolean, given.tiny)
            for (size in Size.entries) {
                near("control $size", screen.getValue("control").jsonObject.getValue(size.name.lowercase()), given.control(size))
                near("icon $size", screen.getValue("icon").jsonObject.getValue(size.name.lowercase()), given.icon(size))
            }
            near("gap", screen.getValue("gap"), given.gap)
            near("pad", screen.getValue("pad"), given.pad)
            near("thumb", screen.getValue("thumb"), given.thumb)
            near("column", screen.getValue("column"), given.column.value)
            val fonts = Fonts()
            for ((name, size) in listOf("small" to fonts.small, "text" to fonts.text, "title" to fonts.title, "display" to fonts.display)) {
                near("text $name", screen.getValue("text").jsonObject.getValue(name), if (given.tiny) Sizes.TINY_TEXT else given.px(size))
            }
        }
        val kinds = metrics.getValue("dial").jsonObject.getValue("kinds").jsonObject
        assertEquals(kinds.mapKeys { pascal(it.key) }.mapValues { it.value.jsonPrimitive.boolean }, DialKind.entries.associate { it.name to it.turnsOnly })
        assertEquals(Catalogue.read("icons.json").text("wide").toInt(), ICON_WIDE)
    }

    @Test
    fun dataThatIsWrongIsRefused() {
        fun refused(text: String) = runCatching { Blueprint.of(Json.parseToJsonElement(text).jsonObject) }.exceptionOrNull()
        assertTrue(refused("""{"component":"lever"}""") is IllegalArgumentException)
        assertTrue(refused("""{"component":"slider","colour":"red"}""")!!.message!!.contains("colour"))
        assertTrue(refused("""{"component":"slider","value":"loud"}""") is IllegalArgumentException)
        assertTrue(refused("""{"component":"icon_button","label":"Like"}""") is IllegalArgumentException)
        assertEquals(null, refused("""{"component":"slider","value":0.5,"width":120}"""))
        assertEquals(120.dp, (state(Json.parseToJsonElement("""{"component":"slider","width":120}""").jsonObject).options as ArxSliderOptions).width.dp)
    }
}
