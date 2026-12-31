import java.io.File

// The components of the later rounds: their options, their composables, and how data makes them. What they do is written by
// hand, in a state class for each
private const val BY_HAND = 1

// Those of the first round that got so much later that they are made in the same way
private val MADE_ALL_THE_SAME = setOf("slider", "dial", "number", "transport")

private val ENUMS = mapOf(
    "ipv4_field.kind" to "Ipv4Kind",
    "prefix_field.family" to "Family",
    "signal.size" to "Size",
    "keyboard.layout" to "KeyLayout",
    "keyboard.page" to "KeyPage",
    "channels.space" to "ColorSpace",
    "color_well.layout" to "ColorLayout",
    "text_field.kind" to "KeyLayout",
    "secret_field.kind" to "KeyLayout",
    "unseen_field.kind" to "KeyLayout",
    "date_field.order" to "DateOrder",
    "date_range.order" to "DateOrder",
    "qr_code.level" to "QrLevel",
    "gradient_field.layout" to "ColorLayout",
    "date_picker.order" to "DateOrder",
    "drawer.side" to "DrawerSide",
    "axes.kind" to "AxesKind",
    "thermometer.unit" to "TemperatureUnit",
    "hygrometer.unit" to "TemperatureUnit",
    "barometer.unit" to "PressureUnit",
    "altimeter.unit" to "LengthUnit",
    "altimeter.reference_unit" to "PressureUnit",
    "air_quality.kind" to "AirKind",
    "light_level.kind" to "LightKind",
    "wind.unit" to "SpeedUnit",
    "power_meter.shows" to "PowerPart",
    "power_meter.unit" to "EnergyUnit",
    "position.fix" to "Fix",
    "position.form" to "PlaceForm",
    "position.altitude_unit" to "LengthUnit",
    "position.speed_unit" to "SpeedUnit",
    "distance.unit" to "LengthUnit",
    "tank.unit" to "VolumeUnit",
    "scale.unit" to "MassUnit",
    "waveform.shape" to "WaveShape",
    "keys.names" to "KeyNames",
    "clip_grid.clips.state" to "ClipState",
    "midi_monitor.events.kind" to "MidiKind",
    "note_lanes.notes.hand" to "LaneHand",
    "note_lanes.notes.state" to "LaneState",
    "mpe_keys.names" to "KeyNames",
    "xyz_surface.mode" to "SurfaceMode",
    "xyz_surface.modes" to "SurfaceMode",
)

// Those that are called the same everywhere
private val SHARED_ENUMS =
    mapOf("tone" to "Tone", "outside" to "Tone", "variant" to "Variant", "align" to "Align", "fill" to "FillFrom", "middle_c" to "MiddleC", "left_tone" to "Tone", "takes_hold" to "TakesHold")

private val RECORDS = mapOf(
    "swatches.colors" to "Swatch",
    "line_chart.points" to "ChartPoint",
    "bar_chart.points" to "ChartPoint",
    "level_meter.bands" to "Band",
    "key_values.rows" to "KeyValue",
    "badge_row.badges" to "ArxBadgeOptions",
    "tree.nodes" to "TreeNode",
    "transfer_list.items" to "TransferItem",
    "combo_box.choices" to "Choice",
    "stepper.units" to "StepperUnit",
    "bottom_bar.choices" to "Choice",
    "drawer.choices" to "Choice",
    "reorder_list.items" to "Choice",
    "donut.shares" to "Share",
    "usage_bar.shares" to "Share",
    "barometer.samples" to "Sample",
    "barometer.trends" to "Zone",
    "tank.marks" to "TankMark",
    "stereo_meter.bands" to "Band",
)

// Records that the catalogue names itself
private val NAMED = mapOf(
    "mark" to "Mark",
    "choice" to "Choice",
    "grid_cell" to "GridCell",
    "envelope_stage" to "EnvelopeStage",
    "sequencer_step" to "SequencerStep",
    "roll_note" to "RollNote",
    "clip" to "Clip",
    "midi_event" to "MidiEvent",
    "lane_note" to "LaneNote",
    "xy_target" to "XyTarget",
    "surface_pad" to "SurfacePad",
    "surface_fader" to "SurfaceFader",
    "hand_card" to "HandCard",
    "chart_series" to "ChartSeries",
    "disabled_part" to "DisabledPart",
    "part_name" to "PartName",
)

// Those that a callback is given, which the catalogue leaves out
private val ARGUMENTS = mapOf(
    "piano_roll.on_change" to "RollNote",
    "piano_roll.on_edit" to "RollEdit",
    "mpe_keys.on_start" to "MpeNote",
    "mpe_keys.on_move" to "MpeNote",
    "mpe_keys.on_end" to "MpeNote",
    "xyz_surface.on_start" to "SurfaceTouch",
    "xyz_surface.on_move" to "SurfaceTouch",
    "xyz_surface.on_end" to "SurfaceTouch",
    "xyz_surface.on_mode" to "SurfaceMode",
)

private val RECORDS_OF_CALLBACKS = setOf("List<RollNote>", "RollEdit", "MpeNote", "SurfaceTouch")

// What a component is about, which comes first and has to be given. The label, if nothing else is said
private val FIRST = mapOf(
    "signal" to emptyList(),
    "keyboard" to emptyList(),
    "swatches" to listOf("colors"),
    "network_row" to listOf("name"),
    "line_chart" to listOf("points"),
    "bar_chart" to listOf("points"),
    "level_meter" to listOf("label", "value"),
    "range_bar" to listOf("label", "value"),
    "qr_code" to listOf("text"),
    "log_view" to emptyList(),
    "key_values" to listOf("rows"),
    "code_block" to listOf("text"),
    "badge_row" to listOf("badges"),
    "step_progress" to listOf("steps", "step"),
    "tree" to listOf("nodes"),
    "transfer_list" to listOf("items"),
    "combo_box" to listOf("choices"),
    "pin_pad" to emptyList(),
    "countdown" to listOf("length", "clock"),
    "stopwatch" to listOf("clock"),
    "read_first" to listOf("text", "button"),
    "donut" to listOf("shares"),
    "usage_bar" to listOf("shares"),
    "status_dot" to listOf("text"),
    "pager" to listOf("count"),
    "bottom_bar" to listOf("choices"),
    "drawer" to listOf("choices"),
    "reorder_list" to listOf("items"),
    "clock" to listOf("time"),
    "level" to listOf("label", "x"),
    "attitude" to listOf("label", "pitch", "roll"),
    "compass" to listOf("label", "heading"),
    "axes" to listOf("label", "x", "y", "z"),
    "thermometer" to listOf("label", "value"),
    "hygrometer" to listOf("label", "value"),
    "barometer" to listOf("label", "value"),
    "altimeter" to listOf("label", "pressure"),
    "air_quality" to listOf("value"),
    "light_level" to listOf("value"),
    "wind" to listOf("label", "speed", "from"),
    "battery" to listOf("label", "level"),
    "power_meter" to listOf("label", "voltage", "current", "power"),
    "position" to listOf("label", "fix"),
    "distance" to listOf("label", "value"),
    "presence" to listOf("label", "there"),
    "tank" to listOf("label", "level"),
    "scale" to listOf("label", "weight"),
    "pulse" to listOf("label", "rate"),
    "cell_grid" to listOf("rows", "columns"),
    "scope" to listOf("samples"),
    "spectrum" to listOf("levels"),
    "keys" to emptyList(),
    "step_sequencer" to emptyList(),
    "piano_roll" to emptyList(),
    "clip_grid" to listOf("tracks", "scenes", "clips"),
    "stereo_meter" to listOf("label", "left", "right"),
    "midi_monitor" to emptyList(),
    "transport" to emptyList(),
    "note_lanes" to emptyList(),
    "mpe_keys" to emptyList(),
    "xy_field" to listOf("targets"),
    "xyz_surface" to emptyList(),
    "playing_card" to listOf("card"),
    "card_hand" to listOf("cards"),
    "card_pile" to listOf("count"),
    "reading" to listOf("label", "value"),
    "marquee" to listOf("text"),
)

// Which option is what a person changes, where that isn't called `value`
private val VALUE = mapOf(
    "line_chart" to "point",
    "bar_chart" to "point",
    "tree" to "chosen",
    "transfer_list" to "chosen",
    "tag_field" to "tags",
    "combo_box" to "chosen",
    "weekdays" to "days",
    "pager" to "page",
    "bottom_bar" to "chosen",
    "altimeter" to "reference",
    "reorder_list" to "items",
    "cell_grid" to "cells",
    "envelope" to "stages",
    "piano_roll" to "notes",
    "card_hand" to "picked",
)

// Two that are one value together, or more
private val VALUES = mapOf(
    "pad" to listOf("x", "y"),
    "cell" to listOf("on", "amount"),
    "scale_chooser" to listOf("root", "mode"),
    "waveform" to listOf("start", "end", "loop_from", "loop_to"),
    "mixer_strip" to listOf("level", "pan", "mute", "solo", "arm"),
    "step_sequencer" to listOf("on", "length"),
    "transport" to listOf("playing", "record", "loop", "metronome", "tempo", "loop_from", "loop_to"),
    "keys" to listOf("octave"),
    "mpe_keys" to listOf("octave"),
    "xy_field" to listOf("targets", "x", "y"),
    "xyz_surface" to listOf("mode", "faders"),
)

// Of these the first one has to be given, and the others can be left out
private val ONE_IS_ENOUGH = setOf("mixer_strip", "step_sequencer", "transport", "waveform", "xy_field", "xyz_surface")

// By which of its callbacks somebody sees that a person changes a value
private val CHANGES = setOf("on_change", "on_reference", "on_level", "on_play", "on_octave", "on_pick", "on_fader")

// What a person changes is a part of what the app gives: its order, or the values in it. So with one of its own it is given all the same, and the state has to be, too.
// Here is what it has of its own then
private val ARRANGES = mapOf(
    "reorder_list" to "order",
    "xy_field" to "values, and what its axes are for",
    "xyz_surface" to "mode and faders",
)

// What isn't a value of the app's, and is kept all the same when the activity is made again
private val KEEPS = mapOf(
    "log_view" to "its lines and where it is",
    "midi_monitor" to "its lines and where it is",
    "code_block" to "how far it is scrolled",
    "pin_pad" to "how many tries were wrong, and never what is entered",
    "countdown" to "how much has gone",
    "stopwatch" to "how much has gone",
    "read_first" to "how far it was read",
)

// Milliseconds, which an Int has no room for if they are those of a clock
private val MILLISECONDS = setOf("countdown.length", "countdown.elapsed", "stopwatch.elapsed")

private val DP = setOf("size", "height", "gap", "row_gap")
private val GAPS = setOf("gap", "row_gap")
private val ALSO_DP = setOf("fader.length", "mixer_strip.length", "stereo_meter.length")

// A Float is only exact to a metre or two for these
private val DEGREES = setOf("latitude", "longitude")

// What the options of all fields have, and what those of everything with a value have
private val OF_FIELDS = setOf("label", "id", "width", "required", "changed", "now")
private val OF_VALUES = setOf("changed", "now")
private val OF_SENSORS = setOf("age")
private val OF_RANGES = setOf("marks", "scale", "steps", "default_value", "says", "only_says", "passing", "must_reach")
private val OF_PARTS = setOf("disabled_parts", "marked_part", "marked_part_held", "part_names")

private class Option(val of: String, val data: Fields, english: Set<String>) {
    val name = data.text("name")
    val kotlin = camel(name)
    private val word = if (data["type"] in setOf("enum", "list<enum>")) ENUMS["$of.$name"] ?: SHARED_ENUMS[name] else null
    private val record = RECORDS["$of.$name"] ?: NAMED[data["record"]] ?: "Zone".takeIf { name == "zones" }
    private val default = data["default"]
    private val takes = data["args"].all()

    // Null isn't 0 there, but that nobody knows it
    private val perhaps = data["nullable"] == true

    // The empty text says there that there is no number
    val mayBeNone = data["can_be_none"] == true

    // The same for each of a list of numbers
    private val holes = data["holes"] == true

    private fun typeOf(arg: Fields) = when {
        arg["can_be_none"] == true -> "FieldNumber"
        arg["name"] == "rgba" -> "Long" // An Int would be negative for most colours
        else -> when (val type = arg.text("type")) {
            "string" -> "String"
            "bool" -> "Boolean"
            "int" -> "Int"
            "float" -> if (arg["nullable"] == true) "Float?" else "Float"
            "list<string>" -> "List<String>"
            "list<record>" -> "List<${NAMED[arg["record"]] ?: ARGUMENTS.getValue("$of.$name")}>"
            "record", "enum" -> ARGUMENTS.getValue("$of.$name")
            else -> error("$of.$name takes a $type")
        }
    }

    // Left out, it is a word of the kit in the language of the app, which isn't known here
    private val isWord = data["type"] == "string" && default in english

    private val arguments = takes.map { camel(it.text("name")) to typeOf(it) }

    // What a callback is given
    val names: List<String> = arguments.map { it.first }

    // It answers what time it is. Data says that instead
    private val clock = if (data["returns"] == "int") data["as_data"].fields().text("name") else null
    private val answers = data["returns"] != null && clock == null

    // It answers what to write
    private val writes = data["returns"] == "string"

    val type: String = if (mayBeNone) "FieldNumber" else (when (val type = data.text("type")) {
        "string" -> if (isWord) "String?" else "String"
        "bool" -> "Boolean"
        "int" -> if (name in DP || "$of.$name" in ALSO_DP) "Dp" else if ("$of.$name" in MILLISECONDS) "Long" else "Int"
        "float" -> if (name in DEGREES) "Double" else "Float"
        "width" -> "Width"
        "color" -> "Color"
        "icon" -> "Icon?"
        "list<string>" -> "List<String>"
        "list<int>" -> "List<Int>"
        "list<float>" -> if (holes) "List<Float?>" else "List<Float>"
        "scale" -> "RangeScale"
        "list<enum>" -> "List<${checkNotNull(word) { "$of.$name has no type" }}>"
        "enum" -> checkNotNull(word) { "$of.$name has no type" }
        "list<record>" -> "List<${checkNotNull(record) { "$of.$name has no type" }}>"
        "component" -> "ArxListState?"
        "callback" -> if (clock != null) "(() -> Long)?" else {
            val given = if (arguments.size == 1) arguments[0].second else arguments.joinToString { (name, type) -> "$name: $type" }
            "(($given) -> ${if (writes) "String" else if (answers) "Verdict" else "Unit"})?"
        }
        else -> error("$of.$name is a $type")
    }) + if (perhaps) "?" else ""

    val otherwise: String = when {
        default == null || isWord -> "null"
        mayBeNone -> "FieldNumber($default)"
        type == "String" || type == "String?" -> quoted("$default")
        // One that nobody may know has a default all the same, and left out isn't null
        type == "Float" || type == "Float?" -> "${(default as Number).toFloat()}f"
        type == "Double" -> "${(default as Number).toDouble()}"
        type == "Dp" -> if (name in GAPS) "Dp.Unspecified" else "$default.dp"
        type == "Color" -> color(default)
        type == "List<Zone>" && default != emptyList<Any>() -> "Zones.${camel(of)}"
        type.startsWith("List") -> "emptyList()"
        type == "Width" -> "Width.${pascal("$default")}"
        word != null -> "$word.${pascal("$default")}"
        else -> "$default"
    }

    val isCallback = data["type"] == "callback"

    // One field of a record, read from data
    private fun field(one: Fields): String {
        val name = one.text("name")
        val needed = one["required"] == true
        val otherwise = one["default"]
        val read = if (one["nullable"] == true) {
            when (val type = one.text("type")) {
                "float" -> "floatOrNull(${quoted(name)}${if (otherwise == null) "" else ", ${(otherwise as Number).toFloat()}f"})"
                "enum" -> "wordOrNull<${SHARED_ENUMS.getValue(name)}>(${quoted(name)})"
                "int" -> "intOrNull(${quoted(name)})"
                "color" -> "colorOrNull(${quoted(name)})"
                "scale" -> "scale(${quoted(name)})"
                else -> error("$of.${this.name} has a $type that may be missing")
            }
        } else {
            when (val type = one.text("type")) {
                "string" -> if (needed) "required(${quoted(name)})" else "text(${quoted(name)}, ${quoted("${otherwise ?: ""}")})"
                "float" -> if (needed) "requiredFloat(${quoted(name)})" else "float(${quoted(name)}, ${(otherwise as? Number)?.toFloat() ?: 0f}f)"
                "int" -> if (needed) "requiredLong(${quoted(name)})" else "int(${quoted(name)}, ${otherwise ?: 0})"
                "bool" -> "flag(${quoted(name)}, ${otherwise ?: false})"
                "list<float>" -> "${if (one["holes"] == true) "holes" else "floats"}(${quoted(name)})"
                "icon" -> "icon(${quoted(name)})"
                "enum" -> (ENUMS["$of.${this.name}.$name"] ?: SHARED_ENUMS.getValue(name)).let { "word(${quoted(name)}, $it.${pascal("${otherwise ?: "primary"}")})" }
                // It answers what to write
                "callback" -> "says(${quoted(name)})"
                "list<record>" -> "records(${quoted(name)}) { ${NAMED.getValue("${one["record"]}")}(${one["fields"].all().joinToString { field(it) }}) }"
                else -> error("$of.${this.name} has a $type")
            }
        }
        return "${camel(name)} = $read"
    }

    // Reads it from data. Null for what data can't give
    val read: String? = when {
        clock != null -> "clock(${quoted(clock)})"
        writes -> "says(${quoted(name)})"
        answers && data["returns"] == "record" -> "verdict(${quoted(name)})"
        answers -> null
        isCallback -> {
            val given = arguments.joinToString { (name, type) -> "$name: $type" }
            val sent = listOf(quoted(name)) + arguments.map { (name, type) -> if (type in RECORDS_OF_CALLBACKS) "jsonOf($name)" else "json($name)" }
            "on(${quoted(name)}) { { $given -> send(${sent.joinToString()}) } }".replace("{  -> ", "{ ")
        }
        isWord || type == "String?" && default == null -> "words(${quoted(name)})"
        mayBeNone -> "fieldNumber(${quoted(name)}, ${default ?: 0})"
        type == "String?" -> "textOrNull(${quoted(name)}, $otherwise)"
        type == "String" -> "text(${quoted(name)}, $otherwise)"
        type == "Boolean?" -> "flagOrNull(${quoted(name)}${if (default == null) "" else ", $otherwise"})"
        type == "Int?" -> "intOrNull(${quoted(name)})"
        type == "Float?" -> "floatOrNull(${quoted(name)}${if (default == null) "" else ", $otherwise"})"
        type == "Double" -> "double(${quoted(name)}, $otherwise)"
        type == "Boolean" -> "flag(${quoted(name)}, $otherwise)"
        type == "Int" -> "int(${quoted(name)}, $otherwise)"
        type == "Float" -> "float(${quoted(name)}, $otherwise)"
        type == "Long" -> "long(${quoted(name)}, $otherwise)"
        type == "Dp" -> if (name in GAPS) "gap(${quoted(name)})" else "size(${quoted(name)})"
        type == "Icon?" -> "icon(${quoted(name)})"
        type == "List<String>" -> "texts(${quoted(name)})"
        type == "List<Int>" -> "ints(${quoted(name)})"
        type == "List<Float>" -> "floats(${quoted(name)})"
        type == "List<Float?>" -> "holes(${quoted(name)})"
        type == "RangeScale?" -> "scale(${quoted(name)})"
        type == "Color?" -> "colorOrNull(${quoted(name)})"
        type == "Color" -> "color(${quoted(name)}, $otherwise)"
        type == "Width" -> "width(${quoted(name)}, $otherwise)"
        word != null && type.startsWith("List") -> "words<$word>(${quoted(name)})"
        word != null -> "word(${quoted(name)}, $otherwise)"
        record != null -> "records(${quoted(name)}${if (otherwise == "emptyList()") "" else ", $otherwise"}) { $record(${data["fields"].all().joinToString { field(it) }}) }"
        else -> "listOf(${quoted(name)})"
    }
}

private class Made(data: Fields, common: Fields, english: Set<String>) {
    val name = data.text("name")
    val arx = "Arx" + pascal(name)
    val summary = data.text("summary")
    private val also = (data["also"] as? List<*>).orEmpty()
    val isControl = "control" in also
    val isField = "field" in also
    private val groups = listOf("range", "field", "value", "sensor", "parts").filter { it in also }

    // It is over the screen, and has no place on it
    val isOver = data["over"] == true

    // What its options are, beside a class of their own
    val base = groups.joinToString { "Arx${if (it == "range") "Range" else pascal(it)}Options" }.let { if (it.isEmpty()) "" else " : $it" }
    val shared = groups.flatMap { mapOf("range" to OF_RANGES, "field" to OF_FIELDS, "value" to OF_VALUES, "sensor" to OF_SENSORS, "parts" to OF_PARTS).getValue(it) }.toSet()
    val options = (data["options"].all() + groups.flatMap { common[it].all() }).map { Option(name, it, english) }
    val first = (FIRST[name] ?: listOf("label")).map { one -> options.first { it.name == one } }
    // What a person changes, and the app hears of. So the app can have it, too
    val values = (VALUES[name] ?: listOf(VALUE[name] ?: "value")).mapNotNull { one -> options.find { it.name == one } }
        .takeIf { options.any { it.name in CHANGES } }.orEmpty()

    // Those that have to be given where the app has them
    val given = if (name in ONE_IS_ENOUGH) values.take(1) else values
    val hoists = values.isNotEmpty()
    val arranges = name in ARRANGES
    val keeps = KEEPS[name]
}

private val FACE_DOWN = setOf("playing_card", "card_pile")

// What is typed there is nobody's business
private val HUSHED = setOf("secret_field", "unseen_field")

private fun StringBuilder.options(one: Made) {
    appendLine("/** What a [${one.arx}] is made from. */")
    appendLine("@Immutable")
    appendLine("public data class ${one.arx}Options(")
    for (option in one.options) {
        appendLine("    /** ${option.data.text("summary")} */")
        val shared = if (option.name in one.shared) "override val" else "val"
        appendLine("    $shared ${option.kotlin}: ${option.type} = ${option.otherwise},")
    }
    if (one.name in HUSHED) {
        appendLine(")${one.base} {")
        appendLine("    // Not what is secret, as this may be logged${if (one.name == "unseen_field") ", nor the app's mark" else ""}")
        appendLine("    override fun toString(): String = \"${one.arx}Options(label=\$label, id=\$id)\"")
        appendLine("}")
    } else if (one.name in FACE_DOWN) {
        appendLine(") {")
        appendLine("    // Nor which card lies face down")
        appendLine("    override fun toString(): String = \"${one.arx}Options(label=\$label, id=\$id)\"")
        appendLine("}")
    } else if (one.name == "qr_code") {
        appendLine(") {")
        appendLine("    // Not what is in it, as that may be a password")
        appendLine("    override fun toString(): String = \"${one.arx}Options(label=\$label)\"")
        appendLine("}")
    } else {
        appendLine(")${one.base}")
    }
    appendLine()
}

private fun StringBuilder.composable(one: Made, hoisted: Boolean) {
    val has = one.hoists && hoisted
    val first = one.first + if (has) one.given - one.first.toSet() else emptyList()
    val all = has || one.arranges
    val left = one.options.filter { it !in one.first && (it !in one.values || all && (!has || it !in one.given)) }
    val gives = one.options.filter { it !in one.values || all || it in one.first }
    val (callbacks, rest) = left.partition { it.isCallback }
    // The one that nearly everybody wants is last, for a block after the parentheses
    val told = callbacks.sortedBy { listOf("on_change", "on_play", "on_level", "on_note", "on_clip", "on_done", "on_confirm", "on_press", "on_start").reversed().indexOf(it.name) }
    appendLine("/**")
    if (has || !one.hoists) {
        appendLine(" * ${one.summary} [${one.arx}Options] says what each option does.")
        if (has) {
            val names = one.values.joinToString(" and ") { "[${it.kotlin}]" }
            appendLine(" * What is given as $names is so: if the app doesn't take over a change that it is told, that is undone.")
        }
    } else if (one.arranges) {
        appendLine(" * The same with ${ARRANGES.getValue(one.name)} of its own. The [state] has that, and keeps it when the activity is made again.")
        appendLine(if (one.name == "reorder_list") " * What the app adds comes after what it has it after." else " * What is given says where it starts.")
    } else {
        appendLine(" * The same with a value of its own. The [state] has it, knows where it starts, and keeps it when the activity is made")
        appendLine(" * again${if (one.name in HUSHED) ", but not what is secret" else ""}.")
    }
    appendLine(" */")
    appendLine("@Composable")
    appendLine("public fun ${one.arx}(")
    for (option in first) appendLine("    ${option.kotlin}: ${option.type},")
    if (one.arranges && !has) appendLine("    state: ${one.arx}State,")
    if (!one.isOver) appendLine("    modifier: Modifier = Modifier,")
    for (option in rest) appendLine("    ${option.kotlin}: ${option.type} = ${option.otherwise},")
    if (one.isControl) {
        appendLine("    enabled: Boolean = true,")
        appendLine("    hidden: Boolean = false,")
        appendLine("    whyDisabled: String = \"\",")
        appendLine("    learning: Boolean = false,")
    }
    val keeps = one.hoists && !has || one.keeps != null // It has the value itself
    val state = if (keeps) "remember${one.arx}State()" else "remember { ${one.arx}State() }"
    if (!one.arranges) appendLine("    state: ${one.arx}State = $state,")
    for (option in told) appendLine("    ${option.kotlin}: ${option.type} = null,")
    appendLine(") {")
    appendLine("    val options = ${one.arx}Options(")
    for (option in gives) appendLine("        ${option.kotlin} = ${option.kotlin},")
    appendLine("    )")
    if (one.arranges && has) appendLine("    val state = $state")
    val reach = if (one.isControl) "Reach(enabled, hidden, whyDisabled, learning)" else "Reach()"
    appendLine("    state.Present(options, ${if (one.isOver) "Modifier" else "modifier"}, $reach, Values.${if (one.hoists && !hoisted) "Own" else "Said"}, null)")
    appendLine("}")
    appendLine()
}

// The same for an app that has always a number: neither none nor one that nobody knows. So what such an app wrote before there were these is still right
private fun StringBuilder.withNumber(one: Made) {
    fun Option.plain() = type.replace("FieldNumber", "Int")
    val value = one.values.single()
    val shown = one.options.filter { it !in one.first && it != value && it.name != "allow_empty" }
    val (callbacks, rest) = shown.partition { it.isCallback }
    appendLine("/** The same for an app that has always a number there, and with that no `allowEmpty`. */")
    appendLine("@Composable")
    appendLine("public fun ${one.arx}(")
    for (option in one.first + value) appendLine("    ${option.kotlin}: ${option.plain()},")
    appendLine("    modifier: Modifier = Modifier,")
    for (option in rest) appendLine("    ${option.kotlin}: ${option.type} = ${option.otherwise},")
    appendLine("    enabled: Boolean = true,")
    appendLine("    hidden: Boolean = false,")
    appendLine("    whyDisabled: String = \"\",")
    appendLine("    learning: Boolean = false,")
    appendLine("    state: ${one.arx}State = remember { ${one.arx}State() },")
    val told = callbacks.sortedByDescending { it.name == "on_done" }
    for (option in told) appendLine("    ${option.kotlin}: ${option.plain()} = null,")
    appendLine(") {")
    appendLine("    ${one.arx}(")
    for (option in one.first + rest) appendLine("        ${option.kotlin} = ${option.kotlin},")
    appendLine("        value = FieldNumber(value),")
    for (name in listOf("modifier", "enabled", "hidden", "whyDisabled", "learning", "state")) appendLine("        $name = $name,")
    for (option in told) {
        val more = option.names.drop(1)
        val given = (listOf("one") + more).joinToString()
        appendLine("        ${option.kotlin} = ${option.kotlin}?.let { tell -> { $given -> one.number?.let { tell(${(listOf("it") + more).joinToString()}) } } },")
    }
    appendLine("    )")
    appendLine("}")
    appendLine()
    appendLine("/** The same that starts with this number. */")
    appendLine("@Composable")
    appendLine("public fun remember${one.arx}State(value: Int): ${one.arx}State = remember${one.arx}State(FieldNumber(value))")
    appendLine()
}

private fun StringBuilder.remembered(one: Made) {
    if (one.arranges) {
        appendLine("/** The state of a [${one.arx}] with ${ARRANGES.getValue(one.name)} of its own. It is kept when the activity is made again. */")
        appendLine("@Composable")
        appendLine("public fun remember${one.arx}State(): ${one.arx}State = rememberState({ ${one.arx}State() }) { ${one.arx}State() }")
        appendLine()
        return
    }
    val values = one.values
    if (values.isEmpty()) {
        if (one.keeps == null) return
        appendLine("/** The state of a [${one.arx}]: ${one.keeps}. It is kept when the activity is made again. */")
        appendLine("@Composable")
        appendLine("public fun remember${one.arx}State(): ${one.arx}State = rememberState({ ${one.arx}State() }) { ${one.arx}State() }")
        appendLine()
        return
    }
    val kept = if (one.name in HUSHED) "It isn't kept anywhere, as it is secret" else "It is kept when the activity is made again"
    appendLine("/** The state of a [${one.arx}] that has a value of its own. $kept. */")
    appendLine("@Composable")
    appendLine("public fun remember${one.arx}State(${values.joinToString { "${it.kotlin}: ${it.type} = ${it.otherwise}" }}): ${one.arx}State =")
    appendLine("    rememberState({ ${one.arx}State() }) { ${one.arx}State(${values.joinToString { it.kotlin }}) }")
    appendLine()
}

// What the values of sensors count as if the app says nothing else. Whose they are is in the options that have them
private fun StringBuilder.zones(file: File, all: Fields) {
    fun float(value: Any?) = "${(value as Number).toFloat()}f"
    appendLine("/** What the values of sensors count as if an app says nothing else. To draw the lines elsewhere, hand in a list of your own. */")
    appendLine("public object Zones {")
    for ((name, some) in read(file)["zones"].fields()) {
        val (component, kind) = name.split(' ').let { it[0] to it.getOrElse(1) { "" } }
        val option = all["components"].all().first { it["name"] == component }["options"].all().first { it["name"] in setOf("zones", "trends") }
        appendLine("    /** ${if (kind.isEmpty()) "" else "For [${mapOf("air_quality" to "AirKind", "light_level" to "LightKind").getValue(component)}.${pascal(kind)}]. "}${option["summary"]} */")
        appendLine("    public val ${camel(component)}${pascal(kind)}: List<Zone> = listOf(")
        for (one in some.all()) {
            val word = one["word"]?.let { ", ${quoted("$it")}" } ?: ", \"\""
            appendLine("        Zone(${float(one["from"])}, ${float(one["to"])}$word, Tone.${pascal("${one["tone"] ?: "neutral"}")}),")
        }
        appendLine("    )")
        appendLine()
    }
    appendLine("}")
    appendLine()
}

internal fun components(file: File, words: File, measures: File): String {
    val all = read(file)
    val english = read(words)["words"].all().map { it.text("words") }.toSet()
    val made = all["components"].all().filter { ((it["since"] as Number).toInt() > BY_HAND || it["name"] in MADE_ALL_THE_SAME) }.map { Made(it, all["common_options"].fields(), english) }
    return buildString {
        append(
            header(
                "components.json",
                "androidx.compose.runtime.Composable",
                "androidx.compose.runtime.Immutable",
                "androidx.compose.runtime.remember",
                "androidx.compose.ui.Modifier",
                "androidx.compose.ui.graphics.Color",
                "androidx.compose.ui.unit.Dp",
                "androidx.compose.ui.unit.dp",
                "net.arxenal.math.DateOrder",
                "net.arxenal.math.EnergyUnit",
                "net.arxenal.math.EnvelopeStage",
                "net.arxenal.math.FillFrom",
                "net.arxenal.math.Mark",
                "net.arxenal.math.MiddleC",
                "net.arxenal.math.RangeScale",
                "net.arxenal.math.Family",
                "net.arxenal.math.Ipv4Kind",
                "net.arxenal.math.KeyLayout",
                "net.arxenal.math.KeyPage",
                "net.arxenal.math.LengthUnit",
                "net.arxenal.math.MassUnit",
                "net.arxenal.math.Measures.Sample",
                "net.arxenal.math.PlaceForm",
                "net.arxenal.math.PressureUnit",
                "net.arxenal.math.QrLevel",
                "net.arxenal.math.SpeedUnit",
                "net.arxenal.math.TakesHold",
                "net.arxenal.math.TemperatureUnit",
                "net.arxenal.math.VolumeUnit",
                "net.arxenal.math.WaveShape",
            ),
        )
        zones(measures, all)
        for (one in made) {
            options(one)
            composable(one, true)
            if (one.hoists) {
                composable(one, false)
            }
            if (one.values.any { it.mayBeNone }) withNumber(one)
            remembered(one)
        }
        appendLine("// Those that can be disabled and hidden from data")
        val controls = all["components"].all().filter { "control" in (it["also"] as? List<*>).orEmpty() }
        appendLine("internal val controls: Set<String> = setOf(${controls.joinToString { quoted(it.text("name")) }})")
        appendLine()
        for (one in made) {
            appendLine("internal fun Reader.${camel(one.name)}(): ${one.arx}Options = ${one.arx}Options(")
            for (option in one.options) option.read?.let { appendLine("    ${option.kotlin} = $it,") }
            appendLine(")")
            appendLine()
        }
        appendLine("internal val laterMakers: List<Maker<*>> = listOf(")
        for (one in made) appendLine("    Maker(${quoted(one.name)}, { ${one.arx}State() }) { ${camel(one.name)}() },")
        appendLine(")")
    }
}
