package net.arxenal.demo

import android.os.SystemClock
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import java.time.LocalDate
import net.arxenal.*
import net.arxenal.math.DateOrder
import net.arxenal.math.Ipv4Kind
import net.arxenal.math.KeyLayout

/** One component as people would use it. */
class Example(val group: String, val name: String, val show: @Composable () -> Unit)

// A few things in the middle of the screen
@Composable
private fun Middle(content: @Composable () -> Unit) = ArxPage(centered = true, content = content)

// Something that is opened by a button, and closed by the person
@Composable
private fun Opened(label: String, content: @Composable (close: () -> Unit) -> Unit) {
    var open by remember { mutableStateOf(true) }
    Middle { ArxButton(label) { open = true } }
    if (open) content { open = false }
}

private val days = listOf(Choice("Day"), Choice("Week"), Choice("Month"))
private val modes = listOf(
    ArxListItem("Heat", icon = Icons.flame),
    ArxListItem("Cool", icon = Icons.snow),
    ArxListItem("Dry", icon = Icons.drop),
    ArxListItem("Fan", icon = Icons.refresh),
    ArxListItem("Sleep", icon = Icons.moon),
    ArxListItem("Off", icon = Icons.power),
)

private val places = listOf("Living room", "Bathroom", "Kitchen", "Bedroom", "Garden").map { ArxListItem(it) }

private val rooms = listOf(Choice("Kitchen", icon = Icons.flame), Choice("Living room", icon = Icons.home), Choice("Garden", icon = Icons.sun))
private val sources = listOf(Choice("Radio", icon = Icons.music), Choice("Phone", icon = Icons.speaker), Choice("Tape"))

private val week = listOf("Mon" to 3f, "Tue" to 7.5f, "Wed" to 12f, "Thu" to 9f, "Fri" to 11.5f).map { (day, value) -> ChartPoint(day, value) }

private const val terms = "The boat is yours until Sunday. Bring it back with a full tank. Whoever scratches it tells the harbour master. " +
    "Dogs are welcome, but not at the wheel. After dark nobody sails without lights."

// The buttons for what counts time are the app's
@Composable
private fun Counting(state: CountingState<*>) = ArxInARow {
    ArxButton(if (state.running) "Stop" else "Start", size = Size.Small) { if (state.running) state.stop() else state.start() }
    ArxButton("Reset", size = Size.Small, variant = Variant.Soft, tone = Tone.Neutral) { state.reset() }
}

private fun group(name: String, vararg all: Pair<String, @Composable () -> Unit>) =
    all.map { (component, show) -> Example(name, component, show) }

val examples: kotlin.collections.List<Example> = listOf(
    group(
        "Layout",
        "Page" to {
            ArxPage(title = "Lamp") {
                ArxToggle("On", width = Width.Fill, state = rememberArxToggleState(true))
                ArxSlider("Brightness", unit = "%", state = rememberArxSliderState(60f))
                ArxSelect(listOf(Choice("Reading"), Choice("Movie night")), label = "Scene")
                ArxButton("Save")
            }
        },
        "Form" to { Heating() },
        "Agent" to { AgentExample() },
        "Remote" to { Remote() },
        "PartOfPage" to { PartOfAPage() },
    ),
    group(
        "Buttons and switches",
        "Button" to {
            Middle {
                ArxInARow {
                    ArxButton("Save", icon = Icons.check)
                    ArxButton("Cancel", variant = Variant.Soft, tone = Tone.Neutral)
                    ArxButton("Delete", variant = Variant.Outline, tone = Tone.Danger, size = Size.Small)
                    ArxButton("Skip", variant = Variant.Ghost, size = Size.Small)
                }
            }
        },
        "IconButton" to {
            Middle {
                ArxInARow {
                    ArxIconButton(Icons.heart, "Like", {}, variant = Variant.Solid)
                    ArxIconButton(Icons.settings, "Settings", {})
                    ArxIconButton(Icons.bell, "Alerts", {}, variant = Variant.Outline)
                }
            }
        },
        "Segmented" to { Middle { ArxSegmented(days, label = "Period", state = rememberArxSegmentedState(1)) } },
        "Toggle" to {
            Middle {
                ArxToggle("Wi-Fi", width = Width.Fill, state = rememberArxToggleState(true))
                ArxToggle("Bluetooth", width = Width.Fill)
                ArxToggle("Pump", width = Width.Fill, resetTo = false, state = rememberArxToggleState(null)) // Nobody has heard from it yet
            }
        },
        "Checkbox" to {
            Middle {
                ArxCheckbox("Flour", width = Width.Fill, state = rememberArxCheckboxState(true))
                ArxCheckbox("Two eggs", width = Width.Fill)
            }
        },
        "Radio" to { Middle { ArxRadio(listOf(Choice("Small"), Choice("Medium"), Choice("Large")), label = "Size", state = rememberArxRadioState(1)) } },
        "Chip" to {
            Middle {
                ArxInARow {
                    ArxChip("Vegan", state = rememberArxChipState(true))
                    ArxChip("Quick", icon = Icons.clock)
                    ArxChip("Spicy", icon = Icons.flame)
                }
            }
        },
    ),
    group(
        "Values",
        "Slider" to {
            Middle {
                ArxSlider("Volume", unit = "%", state = rememberArxSliderState(40f))
                ArxSlider("Balance", min = -10f, max = 10f, state = rememberArxSliderState(-3f))
                ArxSlider("Boiler", min = 5f, max = 30f, unit = "°", mustReach = true, state = rememberArxSliderState(null))
            }
        },
        "RangeSlider" to { Middle { ArxRangeSlider("Comfort", min = 10f, max = 30f, unit = "°", state = rememberArxRangeSliderState(19f, 23f)) } },
        "Dial" to { Middle { ArxDial("Heating", min = 5f, max = 30f, step = 0.5f, unit = "°", icon = Icons.flame, state = rememberArxDialState(21f)) } },
        "Number" to { Middle { ArxNumber("Servings", min = 1f, max = 12f, width = Width.Fill, state = rememberArxNumberState(4f)) } },
        "Rating" to { Middle { ArxRating(label = "Your rating", state = rememberArxRatingState(3)) } },
        "Progress" to { Middle { ArxProgress(0.64f, label = "Copying") } },
        "ProgressRing" to { Middle { ArxProgressRing(0.72f) } },
        "Gauge" to {
            Middle {
                val bands = listOf(Band(30f, Tone.Warning), Band(60f, Tone.Success), Band(100f, Tone.Danger))
                ArxGauge(48f, label = "Humidity", unit = "%", bands = bands)
            }
        },
        "Spinner" to { Middle { ArxSpinner(size = Size.Large) } },
        "Skeleton" to {
            Middle {
                ArxSkeleton(ArxSkeletonShape.Circle)
                ArxSkeleton(ArxSkeletonShape.Line)
            }
        },
        "Stat" to { Middle { ArxStat("Steps", "8,412", change = "4%", trend = Trend.Up) } },
        "Sparkline" to {
            Middle {
                ArxSparkline(listOf(3f, 5f, 4f, 8f, 6f, 9f), marked = 3)
                ArxSparkline(listOf(3f, 5f, 4f, 8f, 6f, 9f), bars = true)
                ArxSparkline(listOf(21f, 21.1f, null, 21f, null, 21.1f, 21f, 21.1f), step = 0.1f, leastStep = 0.1f)
            }
        },
        "Reading" to {
            Middle {
                ArxReading("Room", 21.5f, step = 0.5f, unit = "°C", past = listOf(19f, 19.5f, null, null, 20f, 20.5f, 21.5f))
                ArxReading("Cellar", null, unit = "%", past = listOf(60f, 62f, 61f, null))
                ArxReading("Door", null, text = "Open")
            }
        },
    ),
    group(
        "Showing things",
        "Badge" to {
            Middle {
                ArxInARow {
                    ArxBadge("3")
                    ArxBadge("New", tone = Tone.Success)
                    ArxBadge("Paused", tone = Tone.Warning, variant = Variant.Outline)
                    ArxBadge("")
                }
            }
        },
        "Avatar" to {
            Middle {
                ArxInARow {
                    ArxAvatar("Ada Byron", size = Size.Large, dot = true)
                    ArxAvatar("", icon = Icons.person, tone = Tone.Neutral)
                }
            }
        },
        "Card" to {
            Middle {
                ArxCard(title = "Kitchen", text = "Two lights are on, and the window is open.", icon = Icons.bulb, onPress = {})
                ArxCard(title = "Living room") { ArxToggle("Lights", width = Width.Fill) }
            }
        },
        "Row" to {
            Middle {
                ArxCard(gap = 0.dp, flush = true) {
                    ArxRow("Wi-Fi", detail = "Connected", icon = Icons.wifi, trailing = Trailing.Chevron, onPress = {})
                    ArxRow("Night light", icon = Icons.moon, trailing = Trailing.Switch)
                    ArxRow("Forget", icon = Icons.trash, tone = Tone.Danger, onPress = {})
                }
            }
        },
        "Section" to {
            Middle {
                ArxSection("Network", value = "2")
                ArxRow("Address", value = "192.168.1.7")
            }
        },
        "Divider" to {
            Middle {
                ArxDivider()
                ArxDivider(label = "or")
            }
        },
        "Marquee" to {
            var moves by rememberSaveable { mutableStateOf(true) }
            Middle {
                ArxMarquee("Night Drive, live from the harbour on the last evening of the year", title = true, moves = moves)
                ArxMarquee("The Lanterns", muted = true, align = Align.Center)
                ArxButton(if (moves) "Stop" else "Go on", variant = Variant.Soft) { moves = !moves }
            }
        },
        "Text" to {
            Middle {
                ArxText("Good morning", title = true)
                ArxText("It will rain from four.", muted = true)
            }
        },
        "Alert" to { Middle { ArxAlert("Battery low", text = "10% left.", tone = Tone.Warning, canClose = true) } },
        "Empty" to { Middle { ArxEmpty("Nothing here yet", text = "Songs you like show up here.", icon = Icons.music, action = "Find some", onAction = {}) } },
        "Timeline" to {
            Middle {
                ArxTimeline(listOf(Moment("Ordered", time = "9:12"), Moment("On its way", "Three stops before you", done = false)))
            }
        },
        "Steps" to { Middle { ArxSteps(listOf("Account", "Address", "Pay"), 1) } },
        "Breadcrumb" to { Middle { ArxBreadcrumb("Where", listOf(Choice("Home"), Choice("Music"), Choice("Jazz"))) } },
        "Table" to {
            Middle {
                ArxTable(
                    listOf(listOf("Mon", "21"), listOf("Tue", "19"), listOf("Wed", "18")),
                    head = listOf("Day", "High"),
                    align = listOf(Align.Left, Align.Right),
                )
            }
        },
    ),
    group(
        "Choosing and moving",
        "Tabs" to {
            Middle {
                ArxTabs(listOf("Monday", "Tuesday", "Wednesday", "Thursday").map { Choice(it) }, label = "Day", state = rememberArxTabsState(1))
            }
        },
        "Dots" to { Middle { ArxDots(5, 2) } },
        "Carousel" to {
            Middle {
                ArxCarousel(label = "Rooms") {
                    page("Kitchen") { ArxStat("Kitchen", "21", unit = "°") }
                    page("Attic") { ArxStat("Attic", "17", unit = "°") }
                    page("Garden") { ArxStat("Garden", "9", unit = "°") }
                }
            }
        },
        "List" to { ArxList(5000, title = "Songs") { i -> ArxListItem("Song ${i + 1}", icon = Icons.music) } },
        "Wheel" to { Middle { ArxWheel(listOf("Small", "Medium", "Large"), label = "Size", state = rememberArxWheelState(1)) } },
        "Select" to { Middle { ArxSelect(listOf(Choice("Slate"), Choice("Sand"), Choice("Moss")), label = "Theme") } },
        "Menu" to {
            Middle {
                val items = listOf(ArxMenuItem("Share", Icons.share), ArxMenuItem("Edit", Icons.edit), ArxMenuItem("Delete", Icons.trash, Tone.Danger))
                ArxInARow {
                    ArxMenu(items, label = "More")
                    ArxMenu(items, label = "Around", icon = Icons.grid, radial = true, showsLabel = false)
                }
            }
        },
        "Radial" to { Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { ArxRadial(modes, label = "Mode") } },
        "Accordion" to {
            Middle {
                ArxAccordion("How long does it last?", text = "About two days.", state = rememberArxAccordionState(true))
                ArxAccordion("Can it get wet?") { ArxText("Only a little.") }
            }
        },
        "Pager" to {
            ArxPage {
                var page by rememberSaveable { mutableIntStateOf(1) }
                ArxPager(9, page) { page = it }
                ArxText("Page ${page + 1}")
            }
        },
        "BottomBar" to {
            var place by rememberSaveable { mutableIntStateOf(0) }
            Middle {
                ArxText(rooms[place].label, title = true)
                ArxBottomBar(rooms, place) { place = it }
            }
        },
    ),
    group(
        "Over other things",
        "Dialog" to {
            Opened("Delete") { close ->
                ArxDialog(
                    "Delete it?",
                    "It is gone from all your devices.",
                    icon = Icons.trash,
                    tone = Tone.Danger,
                    buttons = listOf(ArxDialogButton("Keep"), ArxDialogButton("Delete", Tone.Danger)),
                    onClosed = close,
                )
            }
        },
        "Sheet" to {
            Opened("Lamp") { close ->
                ArxSheet("Lamp", onClosed = close) {
                    ArxSlider("Brightness", unit = "%", state = rememberArxSliderState(60f))
                    ArxToggle("Follow the sun", width = Width.Fill)
                }
            }
        },
        "Popover" to {
            var open by remember { mutableStateOf(true) }
            val volume = remember { ArxButtonState() }
            Middle { ArxButton("Volume", icon = Icons.speaker, state = volume) { open = true } }
            if (open) ArxPopover(volume, onClosed = { open = false }) { ArxSlider("Kitchen", state = rememberArxSliderState(30f)) }
        },
        "Chooser" to {
            Opened("Choose") { close ->
                ArxChooser(ArxListOptions("Mode", "mode", modes.size, { modes[it] }), onClosed = close)
            }
        },
        "Toast" to { Opened("Archive") { close -> ArxToast("Archived", icon = Icons.check, action = "Undo", onClosed = close) } },
        "Hint" to {
            var open by remember { mutableStateOf(true) }
            val like = remember { ArxIconButtonState() }
            Middle { ArxIconButton(Icons.heart, "Like", { open = true }, state = like) }
            if (open) ArxHint(like, "Like this song", onClosed = { open = false })
        },
        "Drawer" to {
            var place by rememberSaveable { mutableIntStateOf(1) }
            Opened(rooms[place].label) { close -> ArxDrawer(rooms, title = "House", chosen = place, onClosed = close) { place = it } }
        },
    ),
    group(
        "Codes, times, colours, days",
        "Keypad" to { Middle { ArxKeypad(label = "Enter the code") } },
        "TimePicker" to {
            Middle {
                ArxTimePicker(label = "Wake up", step = 5, state = rememberArxTimePickerState(6, 45))
                ArxTimePicker(label = "Start", state = rememberArxTimePickerState(6, 45, second = 30))
            }
        },
        "ColorPicker" to { Middle { ArxColorPicker(label = "Lamp", state = rememberArxColorPickerState(200)) } },
        "Calendar" to { Middle { ArxCalendar(allowEmpty = true, last = "2027-01-20", today = "2026-12-22", marked = { it.dayOfMonth % 9 == 4 }, state = rememberArxCalendarState(LocalDate.of(2026, 12, 22))) } },
    ),
    group(
        "Addresses and networks",
        "Ipv4Field" to {
            Middle {
                ArxIpv4Field("Address", state = rememberArxIpv4FieldState("192.168.1.10"))
                // Told once somebody is done with it, and not for each address on the way
                var router by rememberSaveable { mutableStateOf("") }
                ArxIpv4Field("Router", kind = Ipv4Kind.Private, required = true, onDone = { router = it })
                ArxText(if (router.isEmpty()) "Nobody said it yet" else "The router is $router", muted = true)
            }
        },
        "Ipv6Field" to { Middle { ArxIpv6Field("Address", state = rememberArxIpv6FieldState("2001:db8::1")) } },
        "PrefixField" to { Middle { ArxPrefixField("Prefix", state = rememberArxPrefixFieldState(24)) } },
        "MaskField" to { Middle { ArxMaskField("Subnet mask", state = rememberArxMaskFieldState("255.255.252.0")) } },
        "CidrField" to {
            Middle {
                ArxCidrField("Network", state = rememberArxCidrFieldState("192.168.1.0/24"))
                ArxCidrField("Network", state = rememberArxCidrFieldState("2001:db8:85a3::/48"))
            }
        },
        "PortField" to {
            Middle {
                ArxPortField("Broker", names = true, state = rememberArxPortFieldState(1883))
                // One that may be none: a place at its end says so at once
                var other by remember { mutableStateOf(FieldNumber(8883)) }
                ArxPortField("With a certificate", other, allowEmpty = true) { other = it }
                ArxText(other.number?.let { "Also at $it" } ?: "Only at the one above", muted = true)
            }
        },
        "MacField" to { Middle { ArxMacField("Printer", state = rememberArxMacFieldState("00:1a:2b:3c:4d:5e")) } },
        "HostField" to {
            Middle {
                ArxHostField("Server", state = rememberArxHostFieldState("nas.home.arpa"))
                ArxHostField("Broker", state = rememberArxHostFieldState("192.168.1.20"))
            }
        },
        "Signal" to { Middle { ArxInARow { for (dbm in listOf(-40, -70, -85)) ArxSignal(dbm = dbm, size = Size.Large) } } },
        "NetworkRow" to {
            var joined by rememberSaveable { mutableStateOf("Attic") }
            Middle {
                ArxCard(gap = 0.dp, flush = true) {
                    for ((name, dbm) in listOf("Attic" to -48, "Garden house" to -71, "Cafe" to -84)) {
                        ArxNetworkRow(name, dbm = dbm, secured = name != "Cafe", inUse = name == joined, onPress = { joined = name })
                    }
                }
            }
        },
    ),
    group(
        "Colour",
        "ColorField" to { Middle { ArxColorField("Accent", alpha = true, state = rememberArxColorFieldState("#3d9bffcc")) } },
        "AlphaSlider" to { Middle { ArxAlphaSlider("Tint", color = Color(0xFF3D9BFF), state = rememberArxAlphaSliderState(40)) } },
        "Channels" to { Middle { ArxChannels("Glow", space = ColorSpace.Hsl, alpha = true, state = rememberArxChannelsState("#ffc93ccc")) } },
        "Swatches" to {
            val paints = listOf(Swatch("#ff6f73", "Coral"), Swatch("#ffc93c", "Amber"), Swatch("#62e3a5", "Mint"), Swatch("#3d9bff", "Sky"))
            Middle { ArxSwatches(paints, label = "Paint", remember = 4, state = rememberArxSwatchesState("#62e3a5")) }
        },
        "ColorWell" to {
            Middle {
                ArxColorWell("Accent", state = rememberArxColorWellState("#3d9bff"))
                ArxColorWell("Glow", alpha = true, state = rememberArxColorWellState("#ffc93c80"))
                ArxColorWell("Flag", allowEmpty = true, state = rememberArxColorWellState(""))
            }
        },
    ),
    group(
        "Text and codes",
        "Keyboard" to {
            var typed by rememberSaveable { mutableStateOf("") }
            Middle {
                ArxText(typed.ifEmpty { "Type something" }, muted = typed.isEmpty())
                ArxKeyboard(onKey = { key -> typed = if (key == ArxKeyboardState.DELETE) typed.dropLast(1) else typed + key })
            }
        },
        "TextField" to {
            Middle {
                ArxTextField("Name", placeholder = "How you are called")
                ArxTextField("Mail", kind = KeyLayout.Email, validate = { Verdict("@" in it, "Not complete") }, state = rememberArxTextFieldState("ada"))
            }
        },
        "UnseenField" to {
            Middle {
                // What is kept elsewhere never comes to the screen: only that there is one, and a mark that is another each time
                var entered by rememberSaveable { mutableStateOf(true) }
                var mark by rememberSaveable { mutableIntStateOf(1) }
                var typed by remember { mutableStateOf("") }
                val take = { text: String, from: String, there: Boolean ->
                    if (from == "$mark") {
                        entered = there
                        mark++
                        typed = ""
                    }
                }
                ArxUnseenField("Last search", typed, entered = entered, mark = "$mark", allowEmpty = true, onDone = take) { typed = it }
            }
        },
        "SecretField" to { Middle { ArxSecretField("Wi-Fi password", required = true) } },
        "SearchField" to {
            val rooms = remember { ArxListState() }
            ArxList(places.size, state = rooms) { places[it] }
            Box(Modifier.fillMaxSize().padding(top = 28.dp), contentAlignment = Alignment.TopCenter) {
                ArxSearchField("", list = rooms, width = Width.of(200.dp))
            }
        },
        "CodeField" to {
            val code = remember { ArxCodeFieldState() }
            Middle {
                ArxCodeField("Pairing code", digits = 4, state = code, onDone = { if (it != "1234") code.wrong() })
                ArxText("It is 1234.", muted = true)
            }
        },
        "HexField" to { Middle { ArxHexField("Key", bytes = 8, separator = " ", state = rememberArxHexFieldState("8f14e45fceea167a")) } },
    ),
    group(
        "For what can't be undone",
        "HoldToConfirm" to {
            var gone by remember { mutableStateOf(0) }
            Middle {
                ArxHoldToConfirm("Delete the log", icon = Icons.trash) { gone++ }
                ArxText("Deleted $gone times", muted = true)
            }
        },
        "SlideToConfirm" to {
            var off by remember { mutableStateOf(false) }
            Middle {
                ArxSlideToConfirm("Power off", icon = Icons.power) { off = true }
                ArxText(if (off) "It is off" else "It is on", muted = true)
            }
        },
        "ReadFirst" to { Middle { ArxReadFirst(terms, "I agree", title = "Before you sail") } },
    ),
    group(
        "Dates and lengths of time",
        "DateField" to {
            Middle {
                ArxDateField("Departure", week = true, state = rememberArxDateFieldState("2026-12-28"))
                ArxDateField("Born", order = DateOrder.YearMonthDay, last = "2026-12-28", required = true)
            }
        },
        "DateRange" to { Middle { ArxDateRange("Away", state = rememberArxDateRangeState("2026-12-24/2027-01-02")) } },
        "TimeField" to {
            Middle {
                var quiet by rememberSaveable { mutableStateOf<String?>(null) }
                ArxTimeField("Wake", first = "05:00", last = "11:00", state = rememberArxTimeFieldState("06:45"))
                ArxTimeField("Quiet from", quiet, allowEmpty = true, twelve = true) { time, _ -> quiet = time }
                ArxText(if (quiet == null) "The clock hasn't answered yet" else if (quiet == "") "Never quiet" else "Quiet from $quiet", muted = true)
            }
        },
        "DurationField" to {
            Middle {
                ArxDurationField("Nap", step = 300, state = rememberArxDurationFieldState(5400))
                ArxDurationField("Trip", days = true, state = rememberArxDurationFieldState(200000))
            }
        },
        "Countdown" to {
            val tea = rememberArxCountdownState()
            Middle {
                ArxCountdown(180_000, SystemClock::elapsedRealtime, label = "Tea", state = tea)
                Counting(tea)
            }
        },
        "Stopwatch" to {
            val lap = rememberArxStopwatchState()
            Middle {
                ArxStopwatch(SystemClock::elapsedRealtime, label = "Lap", tenths = true, running = false, state = lap)
                Counting(lap)
            }
        },
        "Clock" to {
            // It never asks what time it is
            Played(0f, 1439f, 609f) { minutes ->
                val time = minutes?.toInt()?.let { "${it / 60}:${(it % 60).toString().padStart(2, '0')}" }.orEmpty()
                ArxClock(time, label = "Home")
                ArxClock(time, digits = true, twelve = true)
            }
        },
        "Weekdays" to { Middle { ArxWeekdays("Alarm", state = rememberArxWeekdaysState(listOf("monday", "friday"))) } },
        "DatePicker" to {
            var date by rememberSaveable { mutableStateOf<String?>("2026-12-28") }
            Middle {
                ArxDatePicker("Departure", date, allowEmpty = true, today = "2026-12-28") { date = it }
                ArxText(date.orEmpty().ifEmpty { "Not booked" }, muted = true)
            }
        },
    ),
    group(
        "Charts",
        "LineChart" to {
            Middle {
                ArxLineChart(week.mapIndexed { i, it -> if (i == 2) it.copy(value = null) else it }, label = "Outside", unit = "°", filled = true)
                ArxLineChart(
                    week,
                    label = "Heat",
                    series = listOf(ChartSeries("Inside", listOf(20f, 21f, 21f, 20f, 22f, 21f, 21f)), ChartSeries("Cellar", listOf(11f, 11f, null, 12f, 11f, 11f, 12f))),
                    unit = "°",
                )
            }
        },
        "BarChart" to { Middle { ArxBarChart(week.map { it.copy(value = (it.value ?: 0f) - 8) }, label = "Balance", tone = Tone.Success) } },
        "LevelMeter" to {
            val bands = listOf(Band(70f, Tone.Success), Band(90f, Tone.Warning), Band(100f, Tone.Danger))
            Middle {
                ArxLevelMeter("Left", 62f, peak = 84f, unit = "%", bands = bands)
                ArxLevelMeter("Right", 93f, unit = "%", bands = bands)
            }
        },
        "RangeBar" to {
            Middle {
                ArxRangeBar("Humidity", 48f, low = 40f, high = 60f, unit = "%")
                ArxRangeBar("Pressure", 1034f, low = 1000f, high = 1020f, min = 950f, max = 1050f, unit = "hPa")
            }
        },
        "Donut" to { Middle { ArxDonut(listOf(Share("Sun", 42f), Share("Wind", 27f), Share("Bought", 11f)), label = "This week", unit = "kWh") } },
        "UsageBar" to { Middle { ArxUsageBar(listOf(Share("Photos", 118f), Share("Music", 64f)), label = "Disk", total = 512f, unit = "GB") } },
    ),
    group(
        "More to show",
        "QrCode" to { Middle { ArxQrCode("https://arx.invalid/pair?code=1234", label = "Pair a phone") } },
        "LogView" to {
            val log = rememberArxLogViewState()
            Middle {
                ArxLogView(label = "Engine", lines = listOf("Starting", "Oil 2.1 bar", "Running"), rows = 4, state = log)
                ArxButton("Another line", size = Size.Small, variant = Variant.Soft) { log.add("Water ${60 + log.count}°") }
            }
        },
        "KeyValues" to {
            val rows = listOf("Name" to "Aurora", "Built" to "1987", "Harbour" to "Behind the old mill, second jetty on the left", "Owner" to "")
            Middle { ArxKeyValues(rows.map { (name, value) -> KeyValue(name, value) }, title = "This boat") }
        },
        "CodeBlock" to {
            Middle {
                ArxCodeBlock("8f14 e45f ceea 167a 5a36 dedd", label = "Recovery key")
                ArxCodeBlock("on boot:\n  light(1)\n  wait(500)\n  light(0)\n  stop()", rows = 3, numbers = true)
            }
        },
        "BadgeRow" to { Middle { ArxBadgeRow(listOf("Jazz", "Blues", "Folk", "Ska", "Dub").map { ArxBadgeOptions(it) }, most = 3, align = Align.Center) } },
        "StepProgress" to { Middle { ArxStepProgress(listOf("Account", "Address", "Pay"), 1, value = 0.4f) } },
        "StatusDot" to {
            Middle {
                ArxStatusDot("Connected")
                ArxStatusDot("Low", tone = Tone.Warning)
                ArxStatusDot("Asleep", tone = Tone.Neutral, hollow = true)
            }
        },
    ),
    group(
        "More to choose with",
        "Tree" to {
            val folders = listOf(
                TreeNode(label = "Music", icon = Icons.music, detail = "2"),
                TreeNode(label = "Jazz", parent = "music"),
                TreeNode(label = "Dub", parent = "music"),
                TreeNode(label = "Films", icon = Icons.star),
                TreeNode(label = "Old ones", parent = "films"),
                TreeNode(label = "Notes", icon = Icons.edit),
            )
            ArxPage { ArxTree(folders, label = "Folders", open = listOf("music"), state = rememberArxTreeState("dub")) }
        },
        "TransferList" to {
            val songs = listOf("Aurora", "Borealis", "Comet", "Dusk").map { TransferItem(label = it) }
            ArxPage { ArxTransferList(songs, label = "Playlist", most = 3, state = rememberArxTransferListState(listOf("comet"))) }
        },
        "TagField" to { Middle { ArxTagField("Genres", most = 5, state = rememberArxTagFieldState(listOf("Jazz", "Late night"))) } },
        "ComboBox" to {
            val lands = listOf("Austria", "Australia", "Belgium", "Chile", "Denmark", "Estonia", "Finland").map { Choice(it) }
            Middle { ArxComboBox(lands, label = "Country", hint = "Any") }
        },
        "Stepper" to {
            val units = listOf(StepperUnit("°C", "c"), StepperUnit("°F", "f", factor = 0.5555556f, offset = -17.77778f, step = 1f))
            Middle { ArxStepper("Heat", min = 5f, max = 30f, step = 0.5f, units = units, state = rememberArxStepperState(20f)) }
        },
        "PinPad" to {
            val door = rememberArxPinPadState()
            var open by remember { mutableStateOf(false) }
            ArxPage(centered = true) {
                ArxPinPad(label = if (open) "It is open" else "It is 1234", tries = 3, state = door) { code ->
                    open = code == "1234"
                    if (open) door.right() else door.wrong()
                }
            }
        },
        "GradientField" to {
            Middle {
                ArxGradientField("Evening", state = rememberArxGradientFieldState("#17181e 0%, #ff6f73 62.5%, #ffc93c 100%"))
                ArxGradientField("Fade", alpha = true, state = rememberArxGradientFieldState("#3d9bffff, #3d9bff00"))
            }
        },
        "Pad" to {
            var x by rememberSaveable { mutableFloatStateOf(35f) }
            var y by rememberSaveable { mutableFloatStateOf(20f) }
            Middle {
                ArxPad("Camera", x, y, unit = "\u00B0") { toX, toY ->
                    x = toX
                    y = toY
                }
            }
        },
        "ReorderList" to { Middle { ArxReorderList(sources, rememberArxReorderListState(), label = "Sources") } },
    ),
    group("Motion and orientation", *motion),
    group("Air and weather", *air),
    group("Power and place", *power),
    group("Near and far", *near),
    group("Body", *body),
    group(
        "Music",
        "NowPlaying" to {
            val buttons = ArxTransportOptions(onPrevious = {}, onNext = {})
            ArxNowPlaying("Night Drive", "The Lanterns", seconds = 230f, transport = buttons, state = rememberArxNowPlayingState(84f, true), onSeek = {})
        },
    ),
    group("Panel", *panel),
    group("Shaping", *shaping),
    group("Playing", *playing),
    group("Surfaces", *surfaces),
    group("Mixing", *mixing),
    group("Notes and messages", *messages),
    group("Cards", *cards),
).flatten()

// What a form is about: what a device has, and what somebody makes of it before sending
private data class Settings(val pump: Boolean, val warm: Float, val mode: Int, val broker: String, val code: String)

private val switched = mapOf(true to "on", false to "off")
private val heats = listOf(Choice("Heat"), Choice("Cool"), Choice("Off"))

/**
 * A form. The kit only draws what an app says of it: a dot at what wasn't sent yet, and what the device has by now where
 * somebody else changed that meanwhile. The draft and the rules are the app's.
 */
@Composable
private fun Heating() {
    var device by remember { mutableStateOf(Settings(true, 21f, 0, "nas.home", "")) }
    // What the device had when the person began, and what they make of it
    var began by remember { mutableStateOf(device) }
    var draft by remember { mutableStateOf(device) }

    fun <T> changed(of: (Settings) -> T): Boolean = of(draft) != of(began)
    fun <T> now(of: (Settings) -> T, words: (T) -> String): String = if (of(device) != of(began)) words(of(device)) else ""

    val broker = rememberArxHostFieldState()
    ArxPage(title = "Heating") {
        ArxToggle(
            "Pump",
            draft.pump,
            width = Width.Fill,
            changed = changed { it.pump },
            now = now({ it.pump }) { switched.getValue(it) },
        ) { draft = draft.copy(pump = it) }
        ArxSlider(
            "Warm",
            draft.warm,
            min = 5f,
            max = 30f,
            unit = "\u00B0",
            changed = changed { it.warm },
            now = now({ it.warm }) { "${it.toInt()}\u00B0" },
        ) { draft = draft.copy(warm = it) }
        ArxSelect(
            heats,
            draft.mode,
            label = "Mode",
            changed = changed { it.mode },
            now = now({ it.mode }) { heats[it].label },
        ) { draft = draft.copy(mode = it) }
        ArxHostField("Broker", draft.broker, required = true, changed = changed { it.broker }, state = broker) { text, _ ->
            draft = draft.copy(broker = text)
        }
        ArxCodeField("Code", draft.code, digits = 4, changed = changed { it.code }, onChange = { text, _ -> draft = draft.copy(code = text) })
        if (draft != began) {
            ArxButton("Send", primary = true, enabled = broker.isValid, whyDisabled = broker.whyNot()?.words.orEmpty()) {
                device = draft
                began = draft
            }
            ArxButton("Take back", variant = Variant.Ghost) {
                began = device
                draft = device
            }
        }
        ArxDivider(label = "Meanwhile")
        ArxButton("Somebody turns it off", variant = Variant.Soft, tone = Tone.Neutral) {
            device = device.copy(pump = !device.pump, warm = 17f, mode = 2)
        }
    }
}
