import java.io.File

private val TONES = listOf("primary", "neutral", "success", "warning", "danger")

private fun role(value: Any?) = value.fields().let { "Role(${color(it["color"])}, ${color(it["on"])})" }

private fun tones(value: Any?) = value.fields().let { all -> "Tones(${TONES.joinToString { color(all[it]) }})" }

// What is written or drawn on it has another name in some of them
private fun look(value: Any?, ink: String = "ink") = value.fields().let { all ->
    val four = listOf("fill", ink, "line", "edge").map { color(all[it]) }
    "Look(${(if (all["edge"] == null) four.dropLast(1) else four).joinToString()})"
}

private fun inks(value: Any?) = value.fields().let { all ->
    "RowInks(${listOf("text", "danger", "detail", "chosen").joinToString { color(all[it]) }}, ${tones(all["icon"])})"
}

// A function for each ground, as one for all would be longer than a method may be
private fun ground(name: String, ground: Fields) = buildString {
    appendLine("private fun $name() = Ground(")
    appendLine("    color = ${color(ground["ground"])},")
    appendLine("    text = ${color(ground["text"])},")
    appendLine("    muted = ${color(ground["muted"])},")
    appendLine("    words = ${tones(ground["tone_text"])},")
    appendLine("    marks = ${tones(ground["tone_mark"])},")
    appendLine("    outline = ${color(ground["outline"])},")
    for (name in listOf("outline_faint", "outline_faintest", "dividing_line", "picker_line", "focus")) {
        appendLine("    ${camel(name)} = ${color(ground[name])},")
    }
    appendLine("    heldFill = ${color(ground["held_fill"])},")
    appendLine("    rowPressed = ${color(ground["row_pressed"])},")
    appendLine("    lightlyPressed = ${color(ground["lightly_pressed"])},")
    appendLine("    card = ${look(ground["card"])},")
    appendLine("    cardPressed = ${color(ground["card_pressed"])},")
    val list = ground["list"].fields()
    val beside = list["beside"].fields()
    appendLine("    list = ListLooks(")
    appendLine("        window = ${look(list["window"], "text")},")
    appendLine("        inside = ${inks(list["window"])},")
    appendLine("        beside = ${inks(beside)},")
    appendLine("        farthest = ${inks(beside["farthest"])},")
    appendLine("    ),")
    val wheel = ground["wheel"].fields()
    appendLine("    wheel = WheelLook(${look(wheel)}, ${color(wheel["next"])}, ${color(wheel["farthest"])}, listOf(${(wheel["fading"] as List<*>).joinToString(transform = ::color)})),")
    appendLine("    alerts = listOf(")
    for (tone in TONES) {
        val one = ground["alert"].fields()[tone].fields()
        appendLine("        AlertLook(${look(one, "icon")}, ${listOf("title", "text", "close").joinToString { color(one[it]) }}),")
    }
    appendLine("    ),")
    appendLine("    avatars = listOf(")
    for (tone in TONES) appendLine("        ${look(ground["avatar"].fields()[tone])},")
    appendLine("    ),")
    appendLine("    art = ${look(ground["art"])},")
    appendLine("    pastBars = ${tones(ground["past_bar"])},")
    appendLine("    areas = ${tones(ground["area"])},")
    appendLine("    noFurther = ${color(ground["no_further"])},")
    appendLine("    controls = listOf(")
    for (variant in listOf("solid", "soft", "outline", "ghost")) {
        for (tone in TONES) {
            val looks = ground["controls"].fields()[variant].fields()[tone].fields()
            appendLine("        Looks(${look(looks["normal"])}, ${look(looks["pressed"])}, ${look(looks["disabled"])}),")
        }
    }
    appendLine("    ),")
    fun row(kind: String, value: Any?, vararg names: String) = value.fields().let { all -> "$kind(${names.joinToString { color(all[it]) }})" }
    val level = ground["level_fill"].fields()
    appendLine("    levelFill = ${color(level["primary"])},")
    appendLine("    levelFillGood = ${color(level["success"])},")
    appendLine("    horizon = ${row("HorizonLook", ground["horizon"], "sky", "ground", "on_sky", "on_ground", "wings")},")
    appendLine("    nearArea = ${color(ground["near_area"])},")
    appendLine("    presenceIcon = ${color(ground["presence_icon"])},")
    appendLine("    shares = listOf(${(ground["shares"] as List<*>).joinToString(transform = ::color)}),")
    appendLine("    knob = ${row("KnobLook", ground["knob"], "fill", "notch", "line")},")
    appendLine("    pads = ${name}Cells(),")
    appendLine("    keys = ${row("KeyLook", ground["keys"], "white", "black", "line", "down", "mark_white", "mark_black", "ink_white", "ink_down", "gone_white", "gone_black")},")
    appendLine("    learning = ${color(ground["learning"])},")
    val caps = TONES.joinToString { tone -> ground["fader_cap"].fields()[tone].fields().let { "CapLook(${color(it["fill"])}, ${color(it["edge"])}, ${color(it["line"])})" } }
    appendLine("    faderCaps = listOf($caps),")
    appendLine("    cards = ${row("CardColors", ground["cards"], "face", "line", "black", "red", "back", "back_mark", "place")},")
    appendLine(")")
}

// A function of its own as well, for the same reason
private fun cells(name: String, cell: Fields) = buildString {
    fun one(fill: Any?, line: Any?, bar: Any?, rest: Any?, ink: Any?, ring: Any?) = "CellLook(${listOf(fill, line, bar, rest, ink, ring).joinToString(transform = ::color)})"
    appendLine("private fun ${name}Cells() = CellLooks(")
    appendLine("    ${cell["off"].fields().let { one(it["fill"], it["line"], it["bar"], it["rest"], it["ink"], it["ring"]) }},")
    appendLine("    listOf(")
    for (tone in TONES) {
        val on = cell["on"].fields()[tone].fields()
        fun of(name: String) = on[name] as List<*>
        appendLine("        listOf(${of("fill").indices.joinToString { one(of("fill")[it], on["line"], of("ink")[it], of("rest")[it], of("ink")[it], of("ring")[it]) }}),")
    }
    appendLine("    ),")
    appendLine(")")
}

private fun shade(value: Any?): String = if (value == null) "null" else value.fields().let {
    // In place of a colour it may say that it is that of the box itself
    val own = it["color"] == "fill"
    "Shade(${if (own) "Color.Unspecified" else color(it["color"])}, ${it["percent"]}, ${it["width"]}, ${it["down"]})"
}

// Numbers of a record in this order, behind its colour if it has one. A skin that has none of it says null
private fun effect(kind: String, value: Any?, vararg names: String): String = if (value == null) "null" else value.fields().let { all ->
    "$kind(${(listOfNotNull(all["color"]?.let(::color)) + names.map { "${all.getValue(it)}" }).joinToString()})"
}

private fun anywhere(name: String, all: Fields) = buildString {
    val scrim = all["scrim"].fields()
    val toast = all["toast"].fields()
    val switch = all["switch"].fields()
    val skeleton = all["skeleton"].fields()
    appendLine("private fun $name() = Anywhere(")
    appendLine("    scrim = ${color(scrim["color"])},")
    appendLine("    scrimPercent = ${scrim["percent"]},")
    appendLine("    toast = ${look(toast)},")
    appendLine("    toastAction = ${color(toast["action"])},")
    appendLine("    toastIcons = ${tones(toast["icon"])},")
    appendLine("    hint = ${look(all["hint"])},")
    appendLine("    switchOn = ${look(switch["on"], "knob")},")
    appendLine("    switchOff = ${look(switch["off"], "knob")},")
    appendLine("    positionHandle = ${color(all["position_handle"])},")
    appendLine("    skeletonFrom = ${color(skeleton["from"])},")
    appendLine("    skeletonTo = ${color(skeleton["to"])},")
    appendLine("    shade = ${shade(all["shade"])},")
    val glow = effect("FocusGlow", all["focus_glow"], "percent", "width", "line", "percent_held", "width_held", "line_held")
    appendLine("    focusGlow = $glow,")
    appendLine("    thumbShade = ${effect("ThumbShade", all["thumb_shade"], "percent", "down")},")
    appendLine("    tabShine = ${effect("TabShine", all["tab_shine"], "percent", "height")},")
    appendLine(")")
}

internal fun skins(file: File): String {
    val all = read(file)["skins"].all()
    val grounds = listOf("background", "surface", "raised")
    return buildString {
        append(header("skins.json", "androidx.compose.ui.graphics.Color"))
        appendLine("/** The skins that come with the kit. To write one, copy one: `Skins.graphite.copy(name = \"Mine\")`. */")
        appendLine("public object Skins {")
        for (skin in all) {
            val id = skin.text("id")
            val states = skin["states"].fields()
            val motion = skin["motion"].fields()
            appendLine("    /** ${skin["name"]}. */")
            appendLine("    public val $id: Skin by lazy {")
            appendLine("        Skin(")
            appendLine("            id = \"$id\",")
            appendLine("            name = \"${skin["name"]}\",")
            appendLine("            colors = Colors(")
            for ((name, value) in skin["colors"].fields()) {
                appendLine("                $name = ${if (value is String) color(value) else role(value)},")
            }
            appendLine("            ),")
            appendLine("            surface = Surface.${pascal(skin.text("surface"))},")
            appendLine("            track = Track.${pascal(skin.text("track"))},")
            appendLine("            thumb = Thumb.${pascal(skin.text("thumb"))},")
            appendLine(
                "            states = States(FocusMark.${pascal(states.text("focus"))}, heldFills = ${states["held_fills"]}, " +
                    "pressedMix = ${states["pressed_mix"]}, disabledOpacity = ${states["disabled_opa"]}),",
            )
            for (name in listOf("control_round", "card_radius", "stroke", "track_width", "density", "capitals")) {
                appendLine("            ${camel(name)} = ${skin[name]},")
            }
            appendLine(
                "            motion = Motion(quick = ${motion["quick"]}, normal = ${motion["normal"]}, slow = ${motion["slow"]}, " +
                    "springy = ${motion["springy"]}),",
            )
            appendLine("            oneBit = ${skin["one_bit"]},")
            appendLine("            trackEmpty = ${color(skin["track_empty"])},")
            appendLine("            anywhere = ${id}Anywhere(),")
            appendLine("            grounds = listOf(${grounds.joinToString { "$id${pascal(it)}()" }}),")
            appendLine("        )")
            appendLine("    }")
            appendLine()
        }
        appendLine("    /** All of them, in the order of the catalogue. */")
        appendLine("    public val all: List<Skin> by lazy { listOf(${all.joinToString { it.text("id") }}) }")
        appendLine("}")
        for (skin in all) {
            appendLine()
            append(anywhere(skin.text("id") + "Anywhere", skin["anywhere"].fields()))
            for (name in grounds) {
                appendLine()
                val one = skin["derived"].fields()[name].fields()
                append(ground(skin.text("id") + pascal(name), one))
                appendLine()
                append(cells(skin.text("id") + pascal(name), one["cell"].fields()))
            }
        }
    }
}

internal fun icons(file: File): String {
    val all = read(file)
    val icons = all["icons"].fields()
    fun points(value: Any?) = (value as List<*>).joinToString { if (it is List<*>) it.joinToString() else "$it" }
    return buildString {
        append(header("icons.json"))
        appendLine("internal const val ICON_GRID = ${all["grid"]}")
        appendLine()
        appendLine("// How wide a line is that fills a shape, on that grid")
        appendLine("internal const val ICON_WIDE = ${all["wide"]}")
        appendLine()
        appendLine("/** The icons that come with the kit. */")
        appendLine("public object Icons {")
        for ((name, strokes) in icons) {
            appendLine("    /** ${name.replace('_', ' ').replaceFirstChar(Char::uppercase)}. */")
            appendLine("    public val ${camel(name)}: Icon = Icon(")
            appendLine("        ${quoted(name)},")
            for (one in strokes.all()) {
                val line = one["line"]
                val arc = one["arc"]
                appendLine(
                    "        " + when {
                        line != null -> "Stroke.Line(${one["wide"] == true}, ${points(line)}),"
                        arc != null -> "Stroke.Arc(${points(arc)}),"
                        else -> "Stroke.Dot(${points(one["dot"])}),"
                    },
                )
            }
            appendLine("    )")
            appendLine()
        }
        appendLine("    /** All of them. */")
        appendLine("    public val all: List<Icon> = listOf(")
        icons.keys.forEach { appendLine("        ${camel(it)},") }
        appendLine("    )")
        appendLine()
        appendLine("    private val byName = all.associateBy(Icon::name)")
        appendLine()
        appendLine("    /** The icon of this name, such as `chevron_right`, or null if there is none. */")
        appendLine("    public fun named(name: String): Icon? = byName[name]")
        appendLine("}")
    }
}

// The sizes on the screen that everything is designed for, which others scale, and the rule for tiny ones, which nothing scales
internal fun sizes(file: File): String {
    val all = read(file)
    val screens = all["screens"].all()
    val designed = screens.first { (it["scale"] as Number).toFloat() == 1f }
    val rules = all["rules"].fields()
    val tiny = all["tiny"].fields()
    val row = tiny["row"].fields()
    val dial = all["dial"].fields()
    fun number(value: Any?) = "${(value as Number).toFloat()}f"
    fun some(value: Any?) = value.fields().values.joinToString { number(it) }
    fun StringBuilder.number(name: String, value: Any?) = appendLine("    const val ${name.uppercase()} = ${number(value)}")
    fun StringBuilder.measures(name: String, of: Fields, control: Any?) {
        val single = listOf("gap", "pad", "thumb").joinToString { number(of[it]) }
        appendLine("    val $name = Measures(listOf(${some(control)}), listOf(${some(of["icon"])}), $single)")
    }
    check(row["rounded"] == "down") { "The rows of tiny screens are rounded ${row["rounded"]}" }
    return buildString {
        append(header("metrics.json"))
        appendLine("// What there is for each size of control and icon, and three that everything uses")
        appendLine("internal class Measures(val control: List<Float>, val icon: List<Float>, val gap: Float, val pad: Float, val thumb: Float)")
        appendLine()
        appendLine("// Something in a component: on the screen that everything is designed for, and on a tiny one, there perhaps besides the letters")
        appendLine("internal class Measure(val pixels: Float, val tiny: Float, val andLetters: Boolean = false)")
        appendLine()
        appendLine("internal object Sizes {")
        measures("designed", designed, designed["control"])
        for ((name, size) in designed["text"].fields()) number("TEXT_$name", size)
        number("DESIGNED_FOR", all["designed_for"])
        number("LARGEST_SCALE", screens.maxOf { (it["scale"] as Number).toFloat() })
        number("ROUND_COLUMN", rules["round_column"])
        number("WORDS_GAP", all["words_gap"])
        appendLine("    // A value without spaces may go on in the next line after one of these")
        appendLine("    const val SIGNS = ${quoted(rules.text("signs"))}")
        for ((name, size) in all["focus"].fields()) number("FOCUS_$name", size)
        appendLine()
        appendLine("    // Whether a dial can't be pressed, if nobody knows what it is, and for a watch, of which nobody knows which of two it has")
        appendLine("    const val DIAL_TURNS_ONLY = ${dial["turns_only"]}")
        appendLine("    const val CROWN_OR_BEZEL_TURNS_ONLY = ${dial["kinds"].fields()["crown_or_bezel"]}")
        appendLine()
        appendLine("    // The same for each kind of dial that has a name")
        appendLine("    val DIAL_KINDS: Map<String, Boolean> = mapOf(${dial["kinds"].fields().entries.joinToString { (name, turnsOnly) -> "${quoted(name)} to $turnsOnly" }})")
        appendLine()
        appendLine("    // Tiny screens. Controls are so much higher than a row, and that is a share of the shorter side, rounded down")
        number("TINY_BELOW", tiny["below"])
        number("TINY_ROW_PERCENT", row["percent_of_the_shorter_side"])
        number("TINY_ROW_LEAST", row["least"])
        number("TINY_ROW_MOST", row["most"])
        measures("tiny", tiny, tiny["control_is_row_and"])
        for (name in listOf("beside_column", "words_gap", "track_width", "text", "capitals", "border")) number("TINY_$name", tiny[name])
        for ((name, size) in tiny["focus"].fields()) number("TINY_FOCUS_$name", size)
        for ((of, parts) in all["parts"].fields()) {
            appendLine()
            for ((name, value) in parts.fields()) {
                val one = value.fields()
                val more = if (one["tiny_and_capitals"] == true) ", true" else ""
                appendLine("    val ${camel(of + "_" + name)} = Measure(${number(one["pixels"])}, ${number(one["tiny"])}$more)")
            }
        }
        appendLine("}")
    }
}

internal fun reasons(file: File): String = buildString {
    append(header("cases/reasons.json"))
    appendLine("// The words are resources, so that an app can translate them or say something else: arxenal_reason_required and so on")
    appendLine("internal object Reasons {")
    appendLine("    val english: Map<String, String> = mapOf(")
    for (one in read(file)["reasons"].all()) appendLine("        ${quoted(one.text("id"))} to ${quoted(one.text("words"))},")
    appendLine("    )")
    appendLine()
    appendLine("    val resources: Map<String, Int> = mapOf(")
    for (one in read(file)["reasons"].all()) appendLine("        ${quoted(one.text("id"))} to R.string.arxenal_reason_${one.text("id")},")
    appendLine("    )")
    appendLine("}")
}

internal fun reasonStrings(file: File): String = buildString {
    appendLine("""<?xml version="1.0" encoding="utf-8"?>""")
    appendLine("<!-- Written by the task generateFromCatalogue from catalogue/cases/reasons.json. Change that. -->")
    appendLine("<resources>")
    for (one in read(file)["reasons"].all()) {
        appendLine("    <string name=\"arxenal_reason_${one.text("id")}\">${resource(one.text("words"))}</string>")
    }
    appendLine("</resources>")
}
