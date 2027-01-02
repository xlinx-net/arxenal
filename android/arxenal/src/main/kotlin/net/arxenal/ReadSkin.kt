package net.arxenal

import androidx.compose.ui.graphics.Color
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.intOrNull

// Those of the kit are written as Kotlin when it is built, and this reads the same form while an app runs. A test holds one to
// the other.

private val COLOR = Regex("#[0-9A-Fa-f]{6}")

// From none to all, and for the parts of a whole
private const val TENTHS = 11
private const val SHARES = 10

// In milliseconds
private const val MOST_TIME = 65535

// One record of the file, which knows where it is so that it can say what is wrong
private class Part(private val data: JsonObject, private val path: String) {
    private fun wrong(name: String): Nothing {
        // Nobody writes these by hand, so if they lack something they are from before that was needed
        val made = path.substringAfter('.').substringBefore('.') in setOf("derived", "anywhere")
        if (made && name !in data) throw IllegalArgumentException("$path.$name is missing. An older arxenal-skin made this file: make it again with that of this kit")
        throw IllegalArgumentException("$path.$name is ${data[name] ?: "missing"}")
    }

    // What there is none of is null or left out
    private fun find(name: String): JsonElement? = data[name].takeIf { it != JsonNull }

    private fun one(name: String): JsonPrimitive = find(name) as? JsonPrimitive ?: wrong(name)

    fun has(name: String): Boolean = find(name) != null

    fun part(name: String): Part = Part(find(name) as? JsonObject ?: wrong(name), "$path.$name")

    fun text(name: String): String = one(name).takeIf { it.isString }?.content ?: wrong(name)

    // Most are pixels or percent of something. None is below 0
    fun whole(name: String, most: Int = 255): Int = one(name).takeIf { !it.isString }?.intOrNull?.takeIf { it in 0..most } ?: wrong(name)

    fun percent(name: String): Int = whole(name, 100)

    fun flag(name: String): Boolean = one(name).takeIf { !it.isString }?.booleanOrNull ?: wrong(name)

    fun color(name: String): Color {
        val text = text(name)
        return if (COLOR.matches(text)) text.drop(1).toInt(16).color else wrong(name)
    }

    fun colors(name: String, atLeast: Int): List<Color> = (find(name) as? JsonArray ?: wrong(name)).map { one ->
        (one as? JsonPrimitive)?.content?.takeIf(COLOR::matches)?.drop(1)?.toInt(16)?.color ?: wrong(name)
    }.also { if (it.size < atLeast) wrong(name) }

    // One made with an older arxenal-skin doesn't say it at all, which isn't the same as that there is none
    private fun <T : Any> perhaps(name: String, read: Part.() -> T): T? = if (data[name] == JsonNull) null else part(name).read()

    // Left out where there is none
    fun perhaps(name: String): Color = if (has(name)) color(name) else Color.Unspecified

    // Null where there is none
    private fun colorOrNull(name: String): Color = if (data[name] == JsonNull) Color.Unspecified else color(name)

    fun <E : Enum<E>> word(name: String, all: List<E>): E = text(name).let { word -> all.find { it.name.lowercase() == word } } ?: wrong(name)

    fun tones(name: String): Tones = part(name).run { Tones(color("primary"), color("neutral"), color("success"), color("warning"), color("danger")) }

    fun <T> forTones(name: String, read: Part.() -> T): List<T> = part(name).let { of -> Tone.entries.map { of.part(it.name.lowercase()).read() } }

    fun role(name: String): Role = part(name).run { Role(color("color"), color("on")) }

    // What is written or drawn on it has another name in some
    fun look(ink: String = "ink"): Look = Look(perhaps("fill"), color(ink), perhaps("line"), perhaps("edge"))

    fun inks(): RowInks = RowInks(color("text"), color("danger"), color("detail"), color("chosen"), tones("icon"))

    fun ground(): Ground {
        val list = part("list")
        val wheel = part("wheel")
        val beside = list.part("beside")
        val controls = part("controls")
        return Ground(
            color = color("ground"),
            text = color("text"),
            muted = color("muted"),
            words = tones("tone_text"),
            marks = tones("tone_mark"),
            outline = color("outline"),
            outlineFaint = color("outline_faint"),
            outlineFaintest = color("outline_faintest"),
            dividingLine = color("dividing_line"),
            pickerLine = color("picker_line"),
            focus = color("focus"),
            heldFill = colorOrNull("held_fill"),
            rowPressed = color("row_pressed"),
            lightlyPressed = color("lightly_pressed"),
            card = part("card").look(),
            cardPressed = color("card_pressed"),
            list = ListLooks(list.part("window").look("text"), list.part("window").inks(), beside.inks(), beside.part("farthest").inks()),
            wheel = WheelLook(wheel.look(), wheel.color("next"), wheel.color("farthest"), wheel.colors("fading", TENTHS)),
            alerts = forTones("alert") { AlertLook(look("icon"), color("title"), color("text"), color("close")) },
            avatars = forTones("avatar") { look() },
            art = part("art").look(),
            pastBars = tones("past_bar"),
            areas = tones("area"),
            noFurther = color("no_further"),
            controls = Variant.entries.flatMap { variant ->
                controls.forTones(variant.name.lowercase()) { Looks(part("normal").look(), part("pressed").look(), part("disabled").look()) }
            },
            levelFill = part("level_fill").color("primary"),
            levelFillGood = part("level_fill").color("success"),
            horizon = part("horizon").run { HorizonLook(color("sky"), color("ground"), color("on_sky"), color("on_ground"), color("wings")) },
            nearArea = colorOrNull("near_area"),
            presenceIcon = color("presence_icon"),
            shares = colors("shares", SHARES),
            knob = part("knob").run { KnobLook(color("fill"), color("notch"), color("line")) },
            pads = part("cell").cells(),
            keys = part("keys").run {
                KeyLook(
                    color("white"), color("black"), color("line"), color("down"), color("mark_white"),
                    color("mark_black"), color("ink_white"), color("ink_down"), color("gone_white"), color("gone_black"),
                )
            },
            learning = color("learning"),
            faderCaps = forTones("fader_cap") { CapLook(color("fill"), color("edge"), color("line")) },
            cards = part("cards").run { CardColors(color("face"), color("line"), color("black"), color("red"), color("back"), color("back_mark"), color("place")) },
        )
    }

    private fun cells() = CellLooks(
        part("off").run { CellLook(color("fill"), color("line"), color("bar"), color("rest"), color("ink"), color("ring")) },
        forTones("on") {
            val line = color("line")
            val inks = colors("ink", TENTHS)
            val rests = colors("rest", TENTHS)
            val rings = colors("ring", TENTHS)
            colors("fill", TENTHS).take(TENTHS).mapIndexed { i, fill -> CellLook(fill, line, inks[i], rests[i], inks[i], rings[i]) }
        },
    )

    fun anywhere(): Anywhere {
        val scrim = part("scrim")
        val toast = part("toast")
        val switch = part("switch")
        val skeleton = part("skeleton")
        return Anywhere(
            scrim = scrim.color("color"),
            scrimPercent = scrim.percent("percent"),
            toast = toast.look(),
            toastAction = toast.color("action"),
            toastIcons = toast.tones("icon"),
            hint = part("hint").look(),
            switchOn = switch.part("on").look("knob"),
            switchOff = switch.part("off").look("knob"),
            positionHandle = color("position_handle"),
            skeletonFrom = skeleton.color("from"),
            skeletonTo = skeleton.color("to"),
            shade = perhaps("shade") { shade() },
            focusGlow = perhaps("focus_glow") {
                FocusGlow(color("color"), percent("percent"), whole("width"), whole("line"), percent("percent_held"), whole("width_held"), whole("line_held"))
            },
            thumbShade = perhaps("thumb_shade") { ThumbShade(color("color"), percent("percent"), whole("down")) },
            tabShine = perhaps("tab_shine") { TabShine(percent("percent"), whole("height")) },
        )
    }

    // In place of a colour it may say that it is that of the box itself
    private fun shade() = Shade(
        if (text("color") == "fill") Color.Unspecified else color("color"),
        percent("percent"),
        whole("width"),
        whole("down"),
    )

    fun skin(): Skin {
        val colors = part("colors")
        val states = part("states")
        val motion = part("motion")
        val derived = part("derived")
        return Skin(
            id = text("id"),
            name = text("name"),
            colors = colors.run {
                Colors(
                    background = role("background"),
                    surface = role("surface"),
                    raised = role("raised"),
                    primary = role("primary"),
                    success = role("success"),
                    warning = role("warning"),
                    danger = role("danger"),
                    muted = color("muted"),
                    outline = color("outline"),
                    focus = color("focus"),
                )
            },
            surface = word("surface", Surface.entries),
            track = word("track", Track.entries),
            thumb = word("thumb", Thumb.entries),
            states = States(
                states.word("focus", FocusMark.entries),
                states.flag("held_fills"),
                states.percent("pressed_mix"),
                states.percent("disabled_opa"),
            ),
            controlRound = percent("control_round"),
            cardRadius = whole("card_radius"),
            stroke = whole("stroke"),
            trackWidth = whole("track_width"),
            density = whole("density"),
            capitals = flag("capitals"),
            motion = Motion(motion.whole("quick", MOST_TIME), motion.whole("normal", MOST_TIME), motion.whole("slow", MOST_TIME), motion.flag("springy")),
            oneBit = flag("one_bit"),
            trackEmpty = color("track_empty"),
            anywhere = part("anywhere").anywhere(),
            grounds = listOf("background", "surface", "raised").map { derived.part(it).ground() },
        )
    }
}

// It looks for all that is needed to draw with it, and says which skin lacks something: by its id, or else by what it is called here
internal fun readSkin(data: JsonObject, otherwise: String = "skin"): Skin =
    Part(data, (data["id"] as? JsonPrimitive)?.takeIf { it.isString }?.content.orEmpty().ifEmpty { otherwise }).skin()

// How many things are within each other in it, but for what is in quotes
private fun depthOf(text: String): Int {
    var depth = 0
    var most = 0
    var quoted = false
    var at = 0
    while (at < text.length) {
        when (text[at]) {
            '\\' -> if (quoted) at++
            '"' -> quoted = !quoted
            '{', '[' -> if (!quoted) most = maxOf(most, ++depth)
            '}', ']' -> if (!quoted) depth--
        }
        at++
    }
    return most
}

// A skin has six or so. More than this is no skin, and whoever reads it needs little room whatever is in the file
private const val MOST_WITHIN = 32

internal fun readSkins(text: String): List<Skin> {
    require(depthOf(text) <= MOST_WITHIN) { "It has more than $MOST_WITHIN things within each other" }
    val file = try {
        Json.parseToJsonElement(text)
    } catch (reason: SerializationException) {
        throw IllegalArgumentException("It isn't JSON", reason)
    }
    val data = file as? JsonObject
    // One skin by itself has colours where a file has skins
    val all = if (data != null && "skins" !in data && "colors" in data) listOf(data) else data?.get("skins") as? JsonArray
    require(!all.isNullOrEmpty()) { "It has no skins. What a person writes is a seed: arxenal-skin makes a file of it" }
    return all.mapIndexed { i, one -> readSkin(requireNotNull(one as? JsonObject) { "skin ${i + 1} isn't an object" }, "skin ${i + 1}") }
}
