package net.arxenal

import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import net.arxenal.math.RangeScale
import net.arxenal.math.Decks
import net.arxenal.math.DateOrder
import net.arxenal.math.Envelopes
import net.arxenal.math.Family
import net.arxenal.math.Ipv4Kind
import net.arxenal.math.KeyLayout
import net.arxenal.math.LengthUnit
import net.arxenal.math.Mark
import net.arxenal.math.MassUnit
import net.arxenal.math.Measures.Sample
import net.arxenal.math.PlaceForm
import net.arxenal.math.SpeedUnit
import net.arxenal.math.TemperatureUnit
import net.arxenal.math.WaveShape
import java.time.LocalDate
import kotlin.math.sin

/** The same things as in the pictures of the original, to lay beside them. */
internal object Specimens {
    private val some: () -> Unit = {}

    @Composable
    private fun Middle(content: @Composable () -> Unit) {
        Frame(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            ArxInAColumn(Modifier.width(354.dp), content = content)
        }
    }

    val all: Map<String, @Composable (Stage) -> Unit> = linkedMapOf(
        "button" to { stage ->
            val wide = remember { ArxButtonState() }
            val busy = remember { ArxButtonState().apply { loading = true } }
            Middle {
                ArxInARow {
                    ArxButton("Save")
                    ArxButton("Cancel", variant = Variant.Soft, tone = Tone.Neutral)
                }
                ArxInARow {
                    ArxButton("Share", icon = Icons.share, variant = Variant.Outline)
                    ArxButton("Skip", variant = Variant.Ghost)
                }
                ArxInARow {
                    ArxButton("Delete", icon = Icons.trash, variant = Variant.Soft, tone = Tone.Danger, size = Size.Small)
                    ArxButton("Off", size = Size.Small, enabled = false)
                    ArxButton("Busy", size = Size.Small, state = busy)
                }
                ArxButton("Start the timer", icon = Icons.play, width = Width.Fill, state = wide)
            }
            LaunchedEffect(Unit) { stage.turnTo(wide) }
        },
        "small" to { stage ->
            val radio = remember { ArxRadioState() }
            Middle {
                ArxInARow {
                    ArxIconButton(Icons.heart, "Like", some, variant = Variant.Solid)
                    ArxIconButton(Icons.settings, "Settings", some)
                    ArxIconButton(Icons.bell, "Alerts", some, variant = Variant.Outline)
                    ArxIconButton(Icons.more, "More", some, variant = Variant.Ghost)
                }
                ArxSegmented(listOf(Choice("Day"), Choice("Week"), Choice("Month")), label = "Period", chosen = 1)
                ArxRadio(listOf(Choice("Small"), Choice("Medium"), Choice("Large")), chosen = 1, label = "Size", state = radio)
            }
            LaunchedEffect(Unit) { stage.turnTo(radio, 2) }
        },
        "switches" to {
            Middle {
                ArxToggle("Wi-Fi", on = true, width = Width.Fill)
                ArxToggle("Bluetooth", width = Width.Fill)
                ArxCheckbox("Flour", on = true, width = Width.Fill)
                ArxCheckbox("Two eggs", width = Width.Fill)
                ArxInARow {
                    ArxChip("Vegan", on = true)
                    ArxChip("Quick", icon = Icons.clock)
                    ArxChip("Spicy", icon = Icons.flame, on = true)
                }
            }
        },
        "slider" to { stage ->
            val held = remember { ArxSliderState() }
            Middle {
                ArxSlider("Volume", 40f, unit = "%", state = held)
                ArxSlider("Balance", -3f, min = -10f, max = 10f)
                ArxSlider("", id = "light", value = 70f, icon = Icons.sun)
                ArxRangeSlider("Comfort", 19f, 23f, min = 10f, max = 30f, unit = "\u00B0")
            }
            LaunchedEffect(Unit) { stage.focus(held, hold = true) }
        },
        "dial" to {
            Frame(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                ArxDial("Living room", 21.5f, min = 5f, max = 30f, step = 0.5f, unit = "\u00B0", icon = Icons.flame)
            }
        },
        "values" to {
            Middle {
                ArxNumber("Servings", 4f, min = 1f, max = 12f, width = Width.Fill)
                ArxRating(3)
                ArxProgress(0.64f, label = "Downloading")
                ArxInARow(gap = 40.dp) {
                    ArxProgressRing(0.72f)
                    ArxProgressRing(0.35f, text = "2:10", tone = Tone.Warning)
                }
            }
        },
        "gauge" to {
            Frame(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                val bands = listOf(Band(1f, Tone.Warning), Band(2.5f, Tone.Success), Band(4f, Tone.Danger))
                ArxGauge(1.9f, label = "Pressure", max = 4f, step = 0.1f, unit = "bar", bands = bands)
            }
        },
        "readings" to {
            Middle {
                ArxInARow(gap = 40.dp) {
                    ArxSpinner(size = Size.Large)
                    ArxSkeleton(ArxSkeletonShape.Circle, height = 60.dp)
                }
                ArxSkeleton(ArxSkeletonShape.Line)
                ArxStat("Outside", "18.4", unit = "\u00B0C", change = "2.1 warmer than yesterday", icon = Icons.sun)
                ArxSparkline(listOf(3f, 4f, 3.5f, 5f, 6f, 5.2f, 7f, 6.4f, 8f, 7.5f))
                ArxSparkline(listOf(3f, 6f, 4f, 8f, 5f, 9f, 7f), bars = true)
            }
        },
        "badges" to {
            Middle {
                ArxInARow {
                    ArxBadge("3")
                    ArxBadge("New", tone = Tone.Success)
                    ArxBadge("Beta", variant = Variant.Soft)
                    ArxBadge("Paused", tone = Tone.Warning, variant = Variant.Outline)
                    ArxBadge("")
                }
                ArxInARow(gap = 20.dp) {
                    ArxAvatar("Ada Byron", size = Size.Large, dot = true)
                    ArxAvatar("Max", tone = Tone.Success)
                    ArxAvatar("", icon = Icons.person, tone = Tone.Neutral)
                }
                ArxText("Good morning", title = true)
                ArxText("It will rain from four until about seven, so take a coat.", muted = true)
                ArxDivider(label = "or")
            }
        },
        "card" to {
            Middle {
                ArxCard(title = "Kitchen", text = "Two lights are on, and the window is open.", icon = Icons.bulb)
                ArxCard(title = "Heating") { ArxSlider("", id = "heat", value = 60f, icon = Icons.flame) }
            }
        },
        "row" to { stage ->
            val lit = remember { ArxRowState() }
            Middle {
                ArxSection("Home", value = "4 devices")
                ArxCard(gap = 0.dp, flush = true) {
                    ArxRow("Wi-Fi", value = "Attic", icon = Icons.wifi, trailing = Trailing.Chevron, onPress = some)
                    ArxRow(
                        "Porch",
                        detail = "On until sunrise",
                        icon = Icons.bulb,
                        tone = Tone.Primary,
                        trailing = Trailing.Switch,
                        on = true,
                        state = lit,
                    )
                    ArxRow("Ada Byron", avatar = "Ada Byron", trailing = Trailing.Check, on = true)
                    ArxRow("Forget", icon = Icons.trash, tone = Tone.Danger, onPress = some)
                }
            }
            LaunchedEffect(Unit) { stage.turnTo(lit) }
        },
        "alert" to {
            Middle {
                ArxAlert("Update ready", text = "It takes two minutes.", canClose = true)
                ArxAlert("Saved", tone = Tone.Success)
                ArxAlert("Battery low", text = "The front door lock has a week left.", tone = Tone.Warning)
            }
        },
        "empty" to { Middle { ArxEmpty("All quiet", text = "Messages from your home will be here.", icon = Icons.bell) } },
        "timeline" to {
            Middle {
                ArxTimeline(
                    listOf(
                        Moment("Picked up", "In Berlin", "9:12"),
                        Moment("On the way", "Three stops before you", "13:40"),
                        Moment("Delivered", done = false),
                    ),
                )
                ArxSteps(listOf("Cart", "Address", "Pay", "Done"), 2)
            }
        },
        "table" to {
            Middle {
                ArxBreadcrumb("Folder", listOf(Choice("Home", icon = Icons.home), Choice("Music"), Choice("Albums"), Choice("Live")))
                ArxTable(
                    listOf(listOf("Oslo", "4", "-2"), listOf("Lisbon", "17", "11"), listOf("San Francisco", "15", "9")),
                    head = listOf("City", "High", "Low"),
                    align = listOf(Align.Left, Align.Right, Align.Right),
                )
            }
        },
        "tabs" to {
            Middle {
                ArxTabs(listOf(Choice("Lights"), Choice("Heat"), Choice("Music")), label = "View", chosen = 1)
                ArxTabs(listOf("Monday", "Tuesday", "Wednesday", "Thursday").map { Choice(it) }, label = "Day", chosen = 1)
                ArxDots(5, 2)
                ArxCarousel(label = "Rooms", height = 160.dp) {
                    page("Kitchen") { ArxStat("Kitchen", "21", unit = "\u00B0C") }
                    page("Attic") { ArxStat("Attic", "17", unit = "\u00B0C") }
                }
            }
        },
        "list" to {
            ArxList(
                listOf(
                    ArxListItem("Living room", icon = Icons.home, chosen = true),
                    ArxListItem("Kitchen", icon = Icons.flame),
                    ArxListItem("Bathroom", icon = Icons.drop),
                    ArxListItem("Garden", icon = Icons.sun),
                    ArxListItem("Forget all", icon = Icons.trash, tone = Tone.Danger),
                ),
                title = "Go to",
                focused = 2,
            )
        },
        "wheel" to {
            Middle {
                ArxWheel(listOf("Filter", "Espresso", "Lungo", "Ristretto"), label = "Brew", chosen = 1)
                ArxSelect(listOf(Choice("Kitchen speaker", icon = Icons.speaker), Choice("Headphones")), label = "Output")
                ArxInARow {
                    ArxMenu(label = "Share", icon = Icons.share, items = listOf(ArxMenuItem("Copy")))
                    ArxMenu(items = listOf(ArxMenuItem("Copy")))
                }
            }
        },
        "radial" to { stage ->
            val ring = remember { ArxRadialState() }
            ArxRadial(
                listOf(
                    ArxListItem("Heat", icon = Icons.flame),
                    ArxListItem("Cool", icon = Icons.snow),
                    ArxListItem("Dry", icon = Icons.drop),
                    ArxListItem("Fan", icon = Icons.refresh),
                    ArxListItem("Sleep", icon = Icons.moon),
                    ArxListItem("Off", icon = Icons.power),
                ),
                label = "Mode",
                state = ring,
            )
            LaunchedEffect(Unit) { stage.turnTo(ring, 1) }
        },
        "accordion" to {
            Middle {
                ArxAccordion("Filter", text = "Rinse it every week, and change it when the light turns red.", icon = Icons.drop, state = rememberArxAccordionState(true))
                ArxAccordion("Water", icon = Icons.info)
                ArxAccordion("Beans")
            }
        },
        "dialog" to {
            Middle { ArxStat("Behind", "42") }
            ArxDialog(
                "Delete this recipe?",
                "It is gone from all your devices.",
                icon = Icons.trash,
                tone = Tone.Danger,
                buttons = listOf(ArxDialogButton("Keep"), ArxDialogButton("Delete", Tone.Danger)),
            )
        },
        "sheet" to {
            ArxButton("Behind")
            ArxSheet("Lamp") {
                ArxSlider("Brightness", 60f, unit = "%")
                ArxToggle("Follow the sun", on = true, width = Width.Fill)
                ArxSegmented(listOf(Choice("Warm"), Choice("Cool")), label = "Colour", width = Width.Fill)
            }
        },
        "popover" to {
            val one = remember { ArxButtonState() }
            Middle { ArxButton("Volume", icon = Icons.speaker, state = one) }
            ArxPopover(one) {
                ArxSlider("Kitchen", 30f)
                ArxToggle("Mute", width = Width.Fill)
            }
        },
        "toast" to {
            val like = remember { ArxIconButtonState() }
            Middle { ArxIconButton(Icons.heart, "Like", some, state = like) }
            ArxToast("Moved to the archive", icon = Icons.check, action = "Undo", ms = 1_000_000)
            ArxHint(like, "Like this song", ms = 1_000_000)
        },
        "keypad" to {
            val keys = remember { ArxKeypadState() }
            Frame(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { ArxKeypad(label = "Enter the code", state = keys) }
            LaunchedEffect(Unit) {
                keys.activate(4)
                keys.activate(1)
            }
        },
        "time_picker" to { stage ->
            val wake = remember { ArxTimePickerState() }
            Middle { ArxTimePicker(6, 45, label = "Wake up", step = 5, state = wake) }
            LaunchedEffect(Unit) { stage.focus(wake, hold = true) }
        },
        "color_picker" to {
            Frame(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { ArxColorPicker(200, 55, label = "Lamp") }
        },
        "calendar" to {
            Frame(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                ArxCalendar(LocalDate.of(2026, 12, 22), marked = { it.dayOfMonth % 9 == 4 })
            }
        },
        "now_playing" to {
            ArxNowPlaying(
                "Night Drive",
                "The Lanterns",
                seconds = 230f,
                at = 84f,
                transport = ArxTransportOptions(playing = true, onPrevious = some, onNext = some),
                onSeek = {},
            )
        },
        "ipv4_field" to { stage ->
            val held = remember { ArxIpv4FieldState("192.168.1.10") }
            Middle {
                ArxIpv4Field("Router", "192.168.1.1")
                ArxIpv4Field("DNS", "8.8.8.8", kind = Ipv4Kind.Private)
                ArxIpv4Field("Address", state = held)
            }
            LaunchedEffect(Unit) { stage.focus(held, 2, hold = true) }
        },
        "ipv6_field" to { stage ->
            val held = remember { ArxIpv6FieldState("2001:db8::1") }
            Middle {
                ArxIpv6Field("Router", "fe80::1")
                ArxIpv6Field("Address", state = held)
            }
            LaunchedEffect(Unit) {
                stage.focus(held, 1, hold = true)
                stage.press()
            }
        },
        "prefix_field" to { stage ->
            val held = remember { ArxPrefixFieldState(24) }
            Middle {
                ArxPrefixField("IPv6", 64, family = Family.V6)
                ArxMaskField("Subnet mask", "255.255.252.0")
                ArxPrefixField("Prefix", state = held)
            }
            LaunchedEffect(Unit) { stage.focus(held, hold = true) }
        },
        "cidr_field" to { stage ->
            val held = remember { ArxCidrFieldState("192.168.1.0/24") }
            Middle {
                ArxCidrField("Network", state = held)
                ArxCidrField("Network", "2001:db8:85a3::/48")
                ArxCidrField("Lab", "2001:db8:85a3:8d3:1319:8a2e:370:0/112")
            }
            LaunchedEffect(Unit) { stage.focus(held, 4, hold = true) }
        },
        "port_field" to { stage ->
            val held = remember { ArxPortFieldState(1883) }
            Middle {
                ArxPortField("Web", 443, names = true)
                ArxPortField("Broker", names = true, state = held)
                ArxMacField("Phone", "da:a1:19:00:3f:07", separator = "-")
                ArxHostField("Server", "nas.home.arpa")
            }
            LaunchedEffect(Unit) { stage.focus(held, 1, hold = true) }
        },
        "host_field" to { stage ->
            val held = remember { ArxHostFieldState("nas.home.arpa") }
            Middle {
                ArxHostField("Broker", "192.168.1.20")
                ArxHostField("Time", "time.example.com.internal.example")
                ArxHostField("Server", state = held)
            }
            LaunchedEffect(Unit) { stage.focus(held, 2, hold = true) }
        },
        "network_row" to { stage ->
            val next = remember { ArxNetworkRowState() }
            Middle {
                ArxInARow(gap = 24.dp) { for (dbm in listOf(-40, -55, -70, -85, -95)) ArxSignal(dbm = dbm, size = Size.Large) }
                ArxCard(gap = 0.dp, flush = true) {
                    ArxNetworkRow("Attic", dbm = -48, secured = true, inUse = true, onPress = some)
                    ArxNetworkRow("Garden house", dbm = -71, secured = true, state = next, onPress = some)
                    ArxNetworkRow("Cafe", dbm = -84, onPress = some)
                }
            }
            LaunchedEffect(Unit) { stage.turnTo(next) }
        },
        "field_states" to {
            Middle {
                ArxIpv4Field("Address", "", required = true)
                ArxIpv4Field("Router", "8.8.8.8", kind = Ipv4Kind.Private, changed = true)
                ArxPortField("Port", 80, changed = true, now = "8080")
            }
        },
        "form_values" to {
            Middle {
                ArxToggle("Pump", on = true, width = Width.Fill, changed = true, now = "off")
                ArxSlider("Level", 60f, unit = "%", now = "55%")
                ArxSelect(listOf(Choice("Heat"), Choice("Cool")), label = "Mode", chosen = 1, changed = true, now = "Heat")
                ArxInARow {
                    ArxChip("Quiet", on = true, changed = true)
                    ArxNumber("Rooms", 3f, changed = true, now = "4")
                }
            }
        },
        "form_choices" to {
            Middle {
                ArxRadio(listOf(Choice("Gas"), Choice("Oil")), chosen = 0, label = "Source", changed = true, now = "Oil")
                ArxTimePicker(6, 30, label = "Start", now = "7:00", changed = true)
                ArxSwatches(listOf("#ff6f73", "#ffc93c", "#62e3a5").map { Swatch(it) }, "#ffc93c", changed = true, now = "#62e3a5")
            }
        },
        "refused" to { stage ->
            val address = remember { ArxIpv4FieldState("192.168.1.10") }
            Middle {
                ArxMaskField("Subnet mask", "255.255.252.0")
                ArxIpv4Field("Address", state = address)
            }
            LaunchedEffect(Unit) {
                stage.focus(address, 0, hold = true)
                stage.paste("1.2.3.4/24")
            }
        },
        "color_field" to { stage ->
            val held = remember { ArxColorFieldState("#3d9bffcc") }
            Middle {
                ArxColorField("Text", "#ffc93c")
                ArxColorField("Shade", "#00000080", alpha = true)
                ArxColorField("Accent", alpha = true, state = held)
            }
            LaunchedEffect(Unit) { stage.focus(held, 2, hold = true) }
        },
        "channels" to { stage ->
            val held = remember { ArxChannelsState("#3d9bff") }
            Middle {
                ArxChannels("Accent", state = held)
                ArxChannels("Glow", "#ffc93ccc", space = ColorSpace.Hsl, alpha = true)
                ArxAlphaSlider("Tint", 40, color = Color(0xFF3D9BFF))
            }
            LaunchedEffect(Unit) { stage.focus(held, 1, hold = true) }
        },
        "swatches" to { stage ->
            val colors = listOf("#ff6f73", "#ffc93c", "#62e3a5", "#3d9bff", "#25164f", "#ffffff").map { Swatch(it) }
            val some = remember { ArxSwatchesState("#62e3a5") }
            val next = remember { ArxColorWellState("#ffc93c80") }
            Middle {
                ArxSwatches(colors, label = "Paint", remember = 4, state = some)
                ArxCard(gap = 0.dp, flush = true) {
                    ArxColorWell("Accent", "#3d9bff")
                    ArxColorWell("Glow", alpha = true, state = next)
                }
            }
            LaunchedEffect(Unit) {
                some.use("#fa0")
                some.use("#12345680")
                some.choose("#62e3a5")
                stage.turnTo(next)
            }
        },
        "color_picker_ring" to { stage ->
            val held = remember { ArxColorPickerState(200, 55, 70, 80) }
            Frame(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                ArxColorPicker(label = "Accent", asksSaturation = true, asksAlpha = true, state = held)
            }
            LaunchedEffect(Unit) {
                stage.focus(held, hold = true)
                stage.press()
            }
        },
        "color_picker_square" to { stage ->
            val held = remember { ArxColorPickerState(210, 60, 60, 80) }
            Frame(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                ArxColorPicker(label = "Accent", asksAlpha = true, layout = ColorLayout.Square, state = held)
            }
            LaunchedEffect(Unit) {
                stage.focus(held, hold = true)
                stage.press()
            }
        },
        "color_picker_sliders" to {
            Middle { ArxColorPicker(210, 60, label = "Accent", saturation = 60, alpha = 80, layout = ColorLayout.Sliders) }
        },
        "color_well_open" to { stage ->
            val well = remember { ArxColorWellState("#ffc93ccc") }
            Middle { ArxColorWell("Glow", alpha = true, state = well) }
            LaunchedEffect(Unit) { stage.press().let { well.open() } }
        },
        "keyboard" to { stage ->
            val keys = remember { ArxKeyboardState() }
            Frame(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { ArxKeyboard(state = keys) }
            LaunchedEffect(Unit) {
                keys.setShift(true)
                stage.turnTo(keys, 9)
            }
        },
        "text_field" to { stage ->
            val held = remember { ArxTextFieldState("Zo\u00EB's attic") }
            Middle {
                ArxTextField("Name", "", placeholder = "How you are called")
                ArxTextField("Mail", "ada@example", kind = KeyLayout.Email, validate = { Verdict("@example." in it, "Not complete") })
                ArxTextField("Room", state = held)
            }
            LaunchedEffect(Unit) { stage.focus(held, 5, hold = true) }
        },
        "text_field_keys" to {
            val room = remember { ArxTextFieldState("Zo\u00EB's attic") }
            Middle { ArxTextField("Room", state = room) }
            LaunchedEffect(Unit) { room.type(5) }
        },
        "secret_field" to { stage ->
            val open = remember { ArxSecretFieldState("battery staple").apply { show(true) } }
            val held = remember { ArxSecretFieldState("hunter2") }
            Middle {
                ArxSecretField("Wi-Fi password", "correct horse")
                ArxSecretField("Shown", state = open)
                ArxSecretField("Held", state = held)
            }
            LaunchedEffect(Unit) { stage.focus(held, 2, hold = true) }
        },
        "code_field" to { stage ->
            val held = remember { ArxCodeFieldState() }
            val again = remember { ArxCodeFieldState() }
            Middle {
                ArxCodeField("Seat", value = "B12C", digits = 4, letters = true)
                ArxCodeField("Again", state = again)
                ArxCodeField("Pairing code", state = held)
            }
            LaunchedEffect(Unit) {
                again.wrong()
                stage.focus(held, hold = true)
                stage.turn(5)
            }
        },
        "search_field" to {
            val rooms = remember { ArxListState() }
            val places = listOf("Living room", "Bathroom", "Kitchen", "Bedroom", "Garden").map { ArxListItem(it, "Ground floor") }
            ArxList(places, title = "Rooms", state = rooms)
            Frame(Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
                Frame(Modifier.padding(top = 40.dp)) { ArxSearchField("", "room", list = rooms, width = Width.of(270.dp)) }
            }
        },
        "hex_field" to { stage ->
            val held = remember { ArxHexFieldState("8f14e45fceea167a5a36dedd4bea2543") }
            Middle {
                ArxHexField("Serial", "00c0ffee")
                ArxHexField("Key", bytes = 16, separator = " ", group = 2, state = held)
            }
            LaunchedEffect(Unit) { stage.focus(held, 5, hold = true) }
        },
        "confirm" to { stage ->
            val slid = remember { ArxSlideToConfirmState() }
            Middle {
                ArxHoldToConfirm("Delete the log", icon = Icons.trash)
                ArxHoldToConfirm("Send it", tone = Tone.Primary, state = remember { ArxHoldToConfirmState().apply { refuse("hold_longer") } })
                ArxSlideToConfirm("Power off", icon = Icons.power)
                ArxSlideToConfirm("Cast off", tone = Tone.Success, state = slid)
                ArxHoldToConfirm("Sink it", enabled = false)
            }
            LaunchedEffect(Unit) {
                stage.focus(slid, hold = true)
                stage.turn(4)
            }
        },
        "read_first" to { stage ->
            val terms = remember { ArxReadFirstState() }
            Middle {
                ArxReadFirst(TERMS, "I agree", title = "Before you sail", state = terms)
                ArxReadFirst("Mind the step.", "All right", tone = Tone.Success)
            }
            LaunchedEffect(Unit) {
                stage.focus(terms, hold = true)
                stage.turn(1)
            }
        },
        "dates" to { stage ->
            val held = remember { ArxDateFieldState("2026-12-28") }
            Middle {
                ArxDateField("Departure", week = true, state = held)
                ArxDateField("Return", "2025-01-03", order = DateOrder.YearMonthDay, first = "2026-01-01")
                ArxDateField("Born", "", order = DateOrder.MonthDayYear, required = true)
                ArxDateRange("Away", "2026-12-24/2027-01-02")
            }
            LaunchedEffect(Unit) { stage.focus(held, 1, hold = true) }
        },
        "durations" to { stage ->
            val held = remember { ArxDurationFieldState(5400) }
            Middle {
                ArxDurationField("Nap", seconds = false, state = held)
                ArxDurationField("Trip", 200000, days = true, max = 86400)
                ArxInARow(gap = 24.dp) {
                    ArxCountdown(240000, { 80000 }, label = "Tea", state = remember { ArxCountdownState() }, elapsed = 80000)
                    ArxCountdown(60000, null, elapsed = 21000, running = false, size = 100.dp)
                }
            }
            LaunchedEffect(Unit) { stage.focus(held, 1, hold = true) }
        },
        "time_field" to { stage ->
            val held = remember { ArxTimeFieldState("06:45") }
            Middle {
                ArxTimeField("Wake", state = held)
                ArxTimeField("Quiet from", "22:15:30", allowEmpty = true, last = "22:00", twelve = true)
            }
            LaunchedEffect(Unit) { stage.focus(held, 1, hold = true) }
        },
        "may_be_empty" to { stage ->
            val booked = remember { ArxDateFieldState("2026-12-28") }
            Middle {
                ArxDateField("Booked", allowEmpty = true, state = booked)
                ArxPortField("Port", FieldNumber.None, allowEmpty = true)
            }
            LaunchedEffect(Unit) { stage.turnTo(booked, 3) }
        },
        "fields_not_known" to { stage ->
            val gateway = remember { ArxIpv4FieldState(null) }
            Middle {
                ArxIpv4Field("Gateway", allowEmpty = true, state = gateway)
                ArxCodeField("Pairing code", null)
            }
            LaunchedEffect(Unit) { stage.turnTo(gateway) }
        },
        "unseen_field" to { stage ->
            val greeting = remember { ArxUnseenFieldState("Good day") }
            Middle {
                ArxUnseenField("Search", "", entered = true, mark = "1", allowEmpty = true)
                ArxUnseenField("Greeting", entered = true, mark = "1", state = greeting)
            }
            LaunchedEffect(Unit) {
                greeting.setMark("2")
                stage.turnTo(greeting, 3)
            }
        },
        "stopwatch" to {
            Middle {
                ArxStopwatch(null, label = "Lap", elapsed = 83400, tenths = true)
                ArxStopwatch(null, label = "Trip", elapsed = 3800000, running = false)
            }
        },
        "charts" to { stage ->
            val held = remember { ArxLineChartState(3) }
            Middle {
                ArxLineChart(week(3f, 7.5f, 12f, 9f, 11.5f, 14f, 13f), label = "Outside", step = 0.5f, unit = "\u00B0", filled = true, height = 120.dp, state = held)
                ArxBarChart(week(40f, -15f, -30f, 20f, 35f), 2, label = "Balance", tone = Tone.Success, height = 100.dp)
            }
            LaunchedEffect(Unit) { stage.focus(held, hold = true) }
        },
        "meters" to {
            val bands = listOf(Band(70f, Tone.Success), Band(90f, Tone.Warning), Band(100f, Tone.Danger))
            Middle {
                ArxLevelMeter("Left", 62f, peak = 84f, unit = "%", bands = bands)
                ArxLevelMeter("Right", 93f, unit = "%", bands = bands)
                ArxRangeBar("Humidity", 48f, low = 40f, high = 60f, unit = "%")
                ArxRangeBar("pH", 5.4f, low = 6.5f, high = 7.5f, max = 14f, step = 0.1f, outside = Tone.Danger)
            }
        },
        "qr_code" to { Middle { ArxQrCode("https://arx.invalid/pair?code=1234", label = "Pair a phone") } },
        "log_view" to { stage ->
            val log = remember { ArxLogViewState() }
            Middle { ArxLogView(label = "Engine", lines = List(8) { "10:${10 + it} Water ${60 + it}\u00B0" }, state = log) }
            LaunchedEffect(Unit) {
                stage.focus(log, hold = true)
                stage.turn(-2)
                log.add("10:19 Oil 2.1 bar")
                log.add("10:20 Oil 2.4 bar")
            }
        },
        "key_values" to {
            val rows = listOf("Name" to "Aurora", "Built" to "1987", "Harbour" to "Behind the old mill, second jetty on the left", "Length" to "9.4 m")
            Middle { ArxKeyValues(rows.map { (name, value) -> KeyValue(name, value) }, title = "This boat") }
        },
        "code_block" to { stage ->
            val code = remember { ArxCodeBlockState() }
            Middle {
                ArxCodeBlock("8f14 e45f ceea 167a 5a36 dedd", label = "Recovery key")
                ArxCodeBlock("on boot:\n  light(1)\n  wait(500)\n  if button(2) is down then start_the_motor()\n  stop()", rows = 5, numbers = true, state = code)
            }
            LaunchedEffect(Unit) { stage.focus(code, hold = true) }
        },
        "badge_row" to {
            fun some(vararg names: String) = names.map { ArxBadgeOptions(it) }
            Middle {
                ArxBadgeRow(listOf(ArxBadgeOptions("New", Tone.Success), ArxBadgeOptions("Beta", variant = Variant.Soft), ArxBadgeOptions("Paused", Tone.Warning, Variant.Outline), ArxBadgeOptions("Needs a restart", Tone.Danger, Variant.Soft), ArxBadgeOptions("42", Tone.Neutral)))
                ArxBadgeRow(some("Jazz", "Blues", "Folk", "Ska", "Dub"), most = 3, align = Align.Center)
            }
        },
        "step_progress" to {
            Middle {
                ArxStepProgress(listOf("Account", "Address", "Pay", "Done"), 1, value = 0.4f)
                ArxStepProgress(listOf("Copy", "Check"), 0, value = 0.6f, tone = Tone.Warning)
                ArxStepProgress(listOf("One", "Two", "Three"), 3)
            }
        },
        "empty" to { stage ->
            val empty = remember { ArxEmptyState() }
            Middle { ArxEmpty("No music", text = "Add some and it shows up here.", icon = Icons.music, action = "Add some", state = empty) }
            LaunchedEffect(Unit) { stage.turnTo(empty) }
        },
        "tree" to { stage ->
            val tree = remember { ArxTreeState("dub") }
            val nodes = listOf(
                TreeNode(label = "Music", icon = Icons.music, detail = "128"),
                TreeNode(label = "Jazz", parent = "music"),
                TreeNode(label = "Dub", parent = "music"),
                TreeNode(label = "Films", icon = Icons.star, detail = "12"),
                TreeNode(label = "Old", parent = "films"),
                TreeNode(label = "Notes", icon = Icons.edit),
            )
            Middle { ArxTree(nodes, label = "Folders", open = listOf("music"), state = tree) }
            LaunchedEffect(Unit) { stage.turnTo(tree, 1) }
        },
        "transfer_list" to { stage ->
            val songs = remember { ArxTransferListState(listOf("comet")) }
            Middle { ArxTransferList(listOf("Aurora", "Borealis", "Comet", "Dusk").map { TransferItem(label = it) }, most = 3, state = songs) }
            LaunchedEffect(Unit) { stage.turnTo(songs, 1) }
        },
        "tag_field" to { stage ->
            val tags = remember { ArxTagFieldState(listOf("Jazz", "Late night", "Dub", "Folk")) }
            Middle {
                ArxTagField("Genres", most = 6, state = tags)
                ArxTagField("People", emptyList(), required = true)
            }
            LaunchedEffect(Unit) { stage.turnTo(tags, 1) }
        },
        "combo_box" to {
            Middle {
                ArxComboBox(LANDS, 1, label = "Country")
                ArxComboBox(LANDS, -1, hint = "Any town")
            }
        },
        "combo_box_open" to {
            val land = remember { ArxComboBoxState() }
            Middle { ArxComboBox(LANDS, 1, label = "Country", state = land) }
            LaunchedEffect(Unit) { land.open() }
        },
        "stepper" to { stage ->
            val oven = remember { ArxStepperState(200f) }
            val units = listOf(StepperUnit("\u00B0C", "c"), StepperUnit("\u00B0F", "f", 0.5555556f, -17.77778f, 1f))
            Middle {
                ArxStepper("Heat", 20f, min = 5f, max = 30f, step = 0.5f, units = units)
                ArxStepper("Oven", max = 280f, units = units, unit = "f", state = oven)
                ArxStepper("", 9f, max = 9f)
            }
            LaunchedEffect(Unit) {
                stage.focus(oven, hold = true)
                stage.press()
            }
        },
        "pin_pad" to {
            val door = remember { ArxPinPadState() }
            Frame(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { ArxPinPad(label = "Front door", tries = 3, state = door) }
            LaunchedEffect(Unit) { door.wrong() }
        },
        "gradient_field" to { stage ->
            val sky = remember { ArxGradientFieldState("#101418 0%, #7c4dff 40%, #ff6f73 70%, #ffc93c 100%") }
            Middle {
                ArxGradientField("Evening", state = sky)
                ArxGradientField("Fade", "#3d9bffff, #3d9bff20", alpha = true)
            }
            LaunchedEffect(Unit) { stage.focus(sky, 2, hold = true) }
        },
        "gradient_field_open" to {
            val sky = remember { ArxGradientFieldState("#17181e 0%, #ff6f73 62.5%, #ffc93c 100%") }
            Middle { ArxGradientField("Evening", state = sky) }
            LaunchedEffect(Unit) { sky.perform("evening-color-2-is", Operation.Invoke()) }
        },
        "stat" to {
            Middle {
                ArxStat("Outside", "18.4", unit = "\u00B0C", change = "2.1 since yesterday", icon = Icons.sun, trend = Trend.Up)
                ArxSparkline(listOf(3f, 4f, 3.5f, 5f, 6f, 5.2f, 7f), marked = 4)
                ArxSparkline(listOf(3f, 6f, 4f, 8f, 5f, 9f, 7f), bars = true, marked = 5)
            }
        },
        // --- The fifth round
        "motion" to { stage ->
            val table = remember { ArxLevelState() }
            Middle {
                ArxLevel("Table", 2.26f, y = -1.4f, twoAxes = true, size = 190.dp, state = table) {}
                ArxLevel("Shelf", -3.1f)
            }
            LaunchedEffect(Unit) { stage.turnTo(table.parts.single()) }
        },
        "attitude" to { Middle { ArxAttitude("Boat", 8f, -14.4f) } },
        "compass" to { Middle { ArxCompass("Course", 271f, target = 300f, age = 4) {} } },
        "compass_fixed" to { Middle { ArxCompass("Needle", 33.7f, points = 16, target = 120f, fixed = true) } },
        "axes" to {
            Middle {
                ArxAxes("Shaking", -3.2f, 1.1f, 9.4f) {}
                ArxAxes("Turning", 90f, null, -12f, kind = AxesKind.Rotation, unit = "rads")
            }
        },
        "thermometer" to {
            Middle {
                ArxThermometer("Outside", 31.5f, feels = 38.2f, age = 200)
                ArxThermometer("Freezer", -11f, unit = TemperatureUnit.F, step = 1f, zones = listOf(Zone(-40f, -15f, "good", Tone.Success), Zone(-15f, 20f, "Too warm", Tone.Danger)))
                ArxThermometer("Attic", null)
            }
        },
        "air" to {
            Middle {
                ArxHygrometer("Bathroom", 72.4f, temperature = 21f)
                ArxAirQuality(1240f) {}
                ArxLightLevel(420f, label = "Desk")
                ArxLightLevel(null, kind = LightKind.Uv)
            }
        },
        "barometer" to { Middle { ArxBarometer("Pressure", 1018f, samples = listOf(Sample(0, 1015.8f), Sample(5400, 1016.9f), Sample(10800, 1018f))) } },
        "altimeter" to { stage ->
            val high = remember { ArxAltimeterState() }
            Middle { ArxAltimeter("Height", 954.6f, 1021f, state = high) {} }
            LaunchedEffect(Unit) { stage.focus(high.parts.single(), hold = true) }
        },
        "wind" to { Middle { ArxWind("Pier", 9.2f, 240f, gust = 14.1f, unit = SpeedUnit.Kn, points = 16) } },
        "battery" to {
            Middle {
                ArxBattery("Boat", 76.4f, left = 15300)
                ArxBattery("Phone", 8f, charging = true, left = 3660)
                ArxBattery("Remote", null)
            }
        },
        "power_meter" to {
            Middle {
                ArxPowerMeter("Sun", 13.42f, 4.1f, null)
                ArxPowerMeter("Workshop", null, null, 1260f, shows = listOf(PowerPart.Power, PowerPart.Energy), energy = 8420f, block = true) {}
            }
        },
        "position" to {
            Middle {
                ArxPosition("Aurora", Fix.Three, satellites = 9, latitude = 54.31872, longitude = -10.14033, form = PlaceForm.Minutes, altitude = 12f, speed = 3.1f, speedUnit = SpeedUnit.Kn, course = 285f)
                ArxPosition("Dinghy", Fix.None, satellites = 1)
            }
        },
        "distance" to {
            Middle {
                ArxDistance("Wall", 2.363f, nearAt = 0.8f)
                ArxDistance("Bumper", 0.42f, nearAt = 0.8f, unit = LengthUnit.Cm)
                ArxDistance("Water", 6f)
            }
        },
        "presence" to {
            Middle {
                ArxPresence("Office", true, since = "14:05")
                ArxPresence("Hall", false)
                ArxPresence("", null)
            }
        },
        "tank" to {
            Middle {
                ArxTank("Water", 63f, capacity = 120f, marks = listOf(TankMark(25f, "low"), TankMark(90f, "full")))
                ArxTank("Waste", 91f, zones = listOf(Zone(0f, 80f, "", Tone.Primary), Zone(80f, 101f, "Empty it soon", Tone.Danger)))
            }
        },
        "scale" to {
            Middle {
                ArxScale("Flour", 482f, tare = 215f) {}
                ArxScale("Bag", 24600f, stable = false, capacity = 20000f, unit = MassUnit.Kg)
            }
        },
        "pulse" to {
            Middle {
                ArxPulse("Pulse", 64f, oxygen = 98f)
                ArxPulse("Wrist", null, worn = false, withOxygen = true)
                ArxPulse("Chest", null)
            }
        },
        "clock" to {
            Middle {
                ArxClock("10:09:36", label = "Home", size = 180.dp)
                ArxClock("16:09", label = "New York", digits = true, twelve = true)
            }
        },
        "weekdays" to { stage ->
            val alarm = remember { ArxWeekdaysState(listOf("monday", "friday")) }
            Middle {
                ArxWeekdays("Alarm", state = alarm)
                ArxDatePicker("Departure", "2026-02-28")
            }
            LaunchedEffect(Unit) { stage.turnTo(alarm, 2) }
        },
        "pad" to { stage ->
            val camera = remember { ArxPadState(35f, 60f) }
            Middle { ArxPad("Camera", unit = "\u00B0", state = camera) }
            LaunchedEffect(Unit) { stage.focus(camera, hold = true) }
        },
        "donut" to {
            Middle {
                ArxDonut(listOf(Share("Sun", 42f), Share("Wind", 27f), Share("Bought", 11f)), label = "This week", unit = "kWh")
            }
        },
        "usage_bar" to {
            Middle {
                ArxUsageBar(listOf(Share("Photos", 118f), Share("Music", 64.5f), Share("Films", 80f)), label = "Disk", total = 512f, unit = "GB")
                ArxStatusDot("Connected")
                ArxStatusDot("Asleep", tone = Tone.Neutral, hollow = true)
                ArxSignal(label = "Shore", dbm = -112, showsDbm = true, noneAt = -120, bestAt = -40)
                ArxSignal(known = false, showsDbm = true)
            }
        },
        "reorder_list" to { stage ->
            val sources = remember { ArxReorderListState() }
            Middle { ArxReorderList(listOf(Choice("Radio", icon = Icons.music), Choice("Phone", icon = Icons.speaker), Choice("Tape")), sources, label = "Sources") }
            LaunchedEffect(Unit) { stage.focus(sources, 1, hold = true) }
        },
        "pager" to { stage ->
            val home = remember { ArxBottomBarState(1) }
            Middle {
                ArxPager(9, 1)
                ArxPager(9, 0)
                ArxBottomBar(PLACES, state = home)
            }
            LaunchedEffect(Unit) { stage.turnTo(home, 1) }
        },
        "drawer" to {
            ArxPage(title = "Behind") { ArxButton("Under") }
            ArxDrawer(PLACES, title = "House", chosen = 1)
        },
        "fader" to { stage ->
            val volume = remember { ArxFaderState() }
            Middle {
                ArxInARow {
                    ArxFader("Volume", -6f, min = -60f, max = 6f, scale = ArxLevels.scale(), marks = listOf(Mark(0f, "0 dB")), ruler = true, unit = "dB", state = volume, onChange = {})
                    ArxFader("Bend", 40f, min = -100f, max = 100f, sprung = true)
                    ArxFader("Catch", 70f, pickup = 20f)
                }
            }
            LaunchedEffect(Unit) { stage.turnTo(volume) }
        },
        "unknown" to { // Nobody has heard yet where they are
            Middle {
                ArxInARow {
                    ArxFader("Heater", null, unit = "%", length = 160.dp, marks = listOf(Mark(50f, "Half")), pickup = 20f)
                    ArxDial("Mix", null, size = 130.dp)
                    ArxDial("Tune", null, size = 130.dp, endless = true)
                }
            }
        },
        "not_known" to {
            Middle {
                ArxSlider("Heat", null, min = 5f, max = 30f, unit = "\u00B0")
                ArxSlider("", null)
                ArxNumber("Cups", null, width = Width.Fill)
                ArxStepper("Way", null, units = listOf(StepperUnit("km"), StepperUnit("mi", factor = 1.609344f)))
                ArxToggle("Pump", null, width = Width.Fill)
            }
        },
        "reading" to {
            Middle {
                ArxReading("Room", 21.5f, step = 0.5f, unit = "\u00B0C", past = listOf(19f, 19f, 19.5f, 20f, null, null, 20.5f, 20.5f, 21f, 21f, 21.5f))
                ArxReading("Hall", 21.1f, step = 0.1f, unit = "\u00B0C", past = listOf(21f, 21.1f, 21f, 21f, 21.1f, 21f, 21.1f), leastStep = 0.1f)
                ArxReading("Cellar", null, unit = "%", past = listOf(60f, 62f, null, 61f, null))
                ArxReading("Water in the tank by the pier", 482f, unit = "l", past = listOf(700f, 690f, 640f, 600f, 590f, 530f, 482f), tone = Tone.Success)
                ArxReading("Door", null, text = "Open")
            }
        },
        "marquee" to {
            val title = remember { ArxMarqueeState() }
            var now = 0L
            Middle {
                ArxMarquee("Night Drive, live from the harbour on the last evening of the year", title = true, clock = { now }, state = title)
                ArxMarquee("The Lanterns", muted = true, align = Align.Center)
                ArxMarquee("These words are too long for their place, and stand still", moves = false)
            }
            LaunchedEffect(Unit) {
                now = 6000
                title.tick()
            }
        },
        "chart_with_holes" to {
            Middle {
                val some = listOf(11f, 12f, 12.5f, null, null, 14f, null, 13f, 12.5f, 13.5f)
                ArxLineChart(some.mapIndexed { i, one -> ChartPoint(if (i == 0) "8:00" else if (i == 9) "10:15" else "", one) }, label = "Cellar", step = 0.5f, unit = "\u00B0", filled = true)
                ArxSparkline(listOf(3f, 4f, 3.5f, null, 6f, null, 7f, 6.4f, 8f, 7.5f))
            }
        },
        "several_lines" to { stage ->
            val heat = remember { ArxLineChartState() }
            Middle {
                val lines = listOf(
                    ChartSeries("Inside", listOf(20f, 21f, 21f, 20f, 22f, 21f, 21f)), ChartSeries("Outside", listOf(3f, 7f, 12f, 9f, null, 14f, 13f)),
                    ChartSeries("Cellar", listOf(11f, 11f, 12f, 12f, 11f, 11f, 12f)), ChartSeries("Attic", listOf(16f, 17f, 25f, 19f, 18f, 27f, 24f)),
                )
                ArxLineChart(week(*FloatArray(7)), label = "Heat", series = lines, unit = "\u00B0", state = heat)
            }
            LaunchedEffect(Unit) { stage.focus(heat, 0, true); stage.turn(-3) }
        },
        "marks" to { stage ->
            val tune = remember { ArxDialState() }
            Middle {
                ArxSlider("Shape", 1f, max = 4f, marks = listOf("Sine", "Tri", "Saw", "Pulse", "Off").mapIndexed { i, one -> Mark(i.toFloat(), one) })
                ArxDial("Tune", 3f, min = -12f, max = 12f, size = 230.dp, endless = true, marks = listOf(Mark(-12f, "-12"), Mark(0f, "0"), Mark(12f, "12")), state = tune)
            }
            LaunchedEffect(Unit) { stage.turnTo(tune) }
        },
        "cells" to { stage ->
            val matrix = remember { ArxCellGridState() }
            Middle {
                ArxInARow {
                    ArxCell("Kick", true, 0.75f)
                    ArxCell("Snare", false, -0.4f, twoSided = true)
                    ArxCell("Hat", true, 1f, held = true, tone = Tone.Success)
                }
                ArxCellGrid(
                    listOf(Choice("LFO"), Choice("Env")),
                    listOf(Choice("Pitch"), Choice("Cutoff"), Choice("Pan")),
                    listOf(GridCell("lfo", "pitch", true, 0.4f), GridCell("env", "cutoff", true, 1f), GridCell("env", "pan", false, 0.5f)),
                    label = "Matrix",
                    state = matrix,
                )
            }
            LaunchedEffect(Unit) { stage.turnTo(matrix, 1) }
        },
        "envelope" to { stage ->
            val filter = remember { ArxEnvelopeState() }
            Middle { ArxEnvelope("Filter", Envelopes.adsr(20f, 400f, 0.6f, 900f), curves = true, state = filter) }
            LaunchedEffect(Unit) { stage.turnTo(filter, 1) }
        },
        "waveform" to { stage ->
            val sample = remember { ArxWaveformState() }
            Middle {
                ArxWaveform("Sample", 10f, end = 90f, loopFrom = 30f, loopTo = 60f, samples = List(400) { sin(it * 0.35f) * (1 - it / 400f) }, playhead = 45f, state = sample)
                ArxWaveform("", null, shape = WaveShape.Saw, height = 70.dp)
            }
            LaunchedEffect(Unit) { stage.turnTo(sample) }
        },
        "scope" to {
            Middle {
                ArxScope(List(300) { sin(it * 0.06f) * 0.8f }, label = "Out", height = 110.dp)
                ArxSpectrum(List(60) { -20f - it * 0.9f + 8 * sin(it * 0.7f) }, label = "Spectrum", peaks = List(60) { -12f - it * 0.9f }, height = 130.dp)
            }
        },
        "keys" to { stage ->
            val keys = remember { ArxKeysState() }
            Middle { ArxKeys(0, label = "Keys", to = 71, held = listOf(48, 52, 55), highlight = listOf(0, 2, 4, 5, 7, 9, 11), state = keys) }
            LaunchedEffect(Unit) { stage.turnTo(keys, 6) }
        },
        "step_sequencer" to { stage ->
            val beat = remember { ArxStepSequencerState() }
            Middle {
                ArxStepSequencer(
                    listOf(SequencerStep("kick", 1), SequencerStep("kick", 5, amount = 0.6f), SequencerStep("snare", 5), SequencerStep("hat", 3, on = false, amount = 0.5f)),
                    label = "Beat",
                    rows = listOf(Choice("Kick"), Choice("Snare"), Choice("Hat")),
                    length = 12,
                    amounts = true,
                    playhead = 6,
                    state = beat,
                    onLength = {},
                )
            }
            LaunchedEffect(Unit) { stage.turnTo(beat, 4) }
        },
        "piano_roll" to { stage ->
            val bass = remember { ArxPianoRollState() }
            Middle { ArxPianoRoll(listOf(RollNote("a", 48, 0f), RollNote("b", 55, 1f, 2f), RollNote("c", 60, 4f, 1f, 40)), label = "Bass", playhead = 2.5f, highlight = listOf(0, 3, 5, 7, 10), state = bass) }
            LaunchedEffect(Unit) { stage.focus(bass, 1, hold = true) }
        },
        "clip_grid" to { stage ->
            val clips = remember { ArxClipGridState() }
            Middle {
                ArxClipGrid(
                    listOf(Choice("Drums"), Choice("Bass"), Choice("Keys")),
                    listOf(Choice("Intro"), Choice("Verse"), Choice("Break")),
                    listOf(
                        Clip("drums", "intro", "Beat", ClipState.Playing), Clip("bass", "intro", "Low", ClipState.Queued), Clip("keys", "intro", "Pad"),
                        Clip("drums", "verse", "Fill", color = Color(0xFFFF9A3D)), Clip("keys", "verse", "Take", ClipState.Recording),
                    ),
                    label = "Set",
                    canRecord = true,
                    state = clips,
                    onScene = {},
                    onStop = {},
                )
            }
            LaunchedEffect(Unit) { stage.turnTo(clips, 1) }
        },
        "scale_chooser" to { stage ->
            val scale = remember { ArxScaleChooserState() }
            Middle { ArxScaleChooser("Scale", 9, "minor", state = scale) }
            LaunchedEffect(Unit) { stage.turnTo(stage.find("scale-mode") ?: scale) }
        },
        "mixer" to { stage ->
            val drums = remember { ArxMixerStripState() }
            Middle {
                ArxInARow {
                    ArxMixerStrip("Drums", -6f, pan = -20f, mute = true, left = -9f, right = -14f, peakLeft = -2f, clipLeft = true, state = drums, onPan = {}, onMute = {}, onSolo = {}, onArm = {}) {}
                    ArxMixerStrip("Bass", 0f, left = -20f, right = -22f, onPan = {}, onMute = {}, onSolo = {}) {}
                    ArxMixerStrip("Out", 3f) {}
                }
            }
            LaunchedEffect(Unit) { stage.find("drums-pan")?.let(stage::turnTo) }
        },
        "stereo_meter" to {
            Middle {
                ArxStereoMeter("Out", -8f, -12f, peakLeft = -3f, peakRight = -5f, clipRight = true, correlation = 0.7f, onClear = {})
                ArxStereoMeter("Taken away", -6f, null, min = -24f, max = 0f, hangs = true)
            }
        },
        "transport" to { stage ->
            val player = remember { ArxTransportState() }
            Middle {
                ArxTransport(
                    true, record = true, loop = true, tempo = 124f, loopFrom = 0, loopTo = 2880,
                    clock = { 0 }, position = 1500, state = player,
                    onPrevious = {}, onNext = {}, onStop = {}, onRecord = {}, onLoop = {}, onMetronome = {}, onTempo = {}, onLoopEnds = { _, _ -> },
                ) {}
            }
            LaunchedEffect(Unit) { stage.turnTo(player, 7) }
        },
        "midi" to { stage ->
            val note = remember { ArxNoteFieldState() }
            Middle {
                ArxNoteField("Root", 61, state = note)
                ArxMidiMonitor(label = "MIDI in", events = listOf(MidiEvent(MidiKind.NoteOn, 1, 61, 100, "12:04"), MidiEvent(MidiKind.Control, 1, 74, 64, "12:05"), MidiEvent(MidiKind.Clock)))
                ArxSlider("Cutoff", 30f, learning = true)
            }
            LaunchedEffect(Unit) { stage.turnTo(note, 1) }
        },
        "asks" to { stage ->
            val erase = remember { ArxHoldToConfirmState() }
            Middle {
                ArxHoldToConfirm("Erase", state = erase)
                ArxSlideToConfirm("Power off")
            }
            LaunchedEffect(Unit) { stage.click(erase) }
        },
        "cells_held" to {
            Middle {
                ArxInARow {
                    ArxCell("Verse", false, 0f, momentary = true, width = Width.of(120.dp), height = 56.dp)
                    ArxCell("Break", false, 0f, momentary = true, held = true, width = Width.of(120.dp), height = 56.dp)
                    ArxCell("Kick", true, 0.5f, held = true, amountMarks = listOf(Mark(0.5f, "Half")))
                    ArxCell("Snare", false, 0.5f, held = true)
                }
                ArxInARow {
                    ArxChip("Hold", true, width = Width.of(110.dp), resetTo = false)
                    ArxChip("Latch", false, width = Width.of(110.dp))
                }
                ArxStepSequencer(listOf(SequencerStep("", 1), SequencerStep("", 5)), steps = 8, gap = 14.dp)
            }
        },
        "note_lanes" to {
            Middle {
                val notes = listOf(
                    LaneNote("a", 48, 0f, 1f, LaneHand.Left, LaneState.Hit), LaneNote("b", 55, 0f, 1f, LaneHand.Left, LaneState.Missed),
                    LaneNote("c", 64, 0.5f, 1f, LaneHand.Right, LaneState.Due), LaneNote("d", 66, 2f, 0.5f, LaneHand.Right),
                    LaneNote("e", 67, 2.5f, 1f, LaneHand.Right), LaneNote("f", 52, 2f, 2f, LaneHand.Left), LaneNote("g", 71, 3f, 0.5f, color = Color(0xFFFFC93C)),
                )
                ArxInAColumn(gap = 0.dp) {
                    ArxNoteLanes(label = "Aurora", notes = notes, time = 0.6f)
                    ArxKeys(0, leastOctave = 0, mostOctave = 0, held = listOf(48, 64), height = 110.dp)
                }
            }
        },
        "piano_roll_tools" to { stage ->
            val lead = remember { ArxPianoRollState() }
            Middle {
                ArxPianoRoll(
                    listOf(RollNote("a", 60, 0f, 1f, 90), RollNote("b", 63, 1f, 0.5f, 60), RollNote("c", 67, 1.5f, 1f, 120), RollNote("d", 65, 3f, 0.5f, 70), RollNote("e", 58, 2.5f, 1f, 40)),
                    label = "Lead", snap = 0.5f, playhead = 1.8f, loopFrom = 1f, loopTo = 3f, zoom = 2f, zoomNotes = 2f, viewNotes = 58,
                    selected = listOf("b", "c"), velocities = true, tools = true, height = 190.dp, state = lead,
                )
            }
            LaunchedEffect(Unit) { stage.turnTo(lead, 2) }
        },
        "mpe_keys" to {
            val keybed = remember { ArxMpeKeysState() }
            Middle { ArxMpeKeys(0, label = "Keybed", highlight = listOf(0, 2, 4, 5, 7, 9, 11), state = keybed) }
            LaunchedEffect(Unit) {
                keybed.fingerDown(Finger(1, 0.1f, 0.3f, 0.8f))
                keybed.fingerMove(Finger(1, 0.23f, 0.4f, 0.8f))
                keybed.fingerDown(Finger(2, 0.5f, 0.25f, 0.2f))
                keybed.fingerDown(Finger(3, 0.8f, 0.7f))
            }
        },
        "xy_field" to { stage ->
            Middle {
                val targets = listOf(
                    XyTarget("cutoff", "Cutoff", 1200f, 20f, 20_000f, unit = "Hz", marks = listOf(Mark(100f, "100"), Mark(1000f, "1k"), Mark(10_000f, "10k")), scale = RangeScale.Log),
                    XyTarget("pan", "Pan", 20f, -50f, 50f, marks = listOf(Mark(0f, "Middle"))),
                    XyTarget("drive", "Drive"),
                )
                ArxXyField(targets, label = "Timbre")
            }
            LaunchedEffect(Unit) { stage.find("timbre")?.let { stage.focus(it, 0, true) } }
        },
        "xyz_surface" to {
            val pads = remember { ArxXyzSurfaceState() }
            Middle {
                ArxXyzSurface(
                    pads, label = "Pads",
                    pads = List(16) { SurfacePad(lit = it % 5 == 0, note = 48 + it, color = if (it == 10) Color(0xFFFFC93C) else null) },
                )
            }
            LaunchedEffect(Unit) {
                pads.fingerDown(Finger(1, 0.12f, 0.85f, 0.9f))
                pads.fingerDown(Finger(2, 0.4f, 0.4f, 0.2f))
                pads.fingerDown(Finger(3, 0.88f, 0.15f))
            }
        },
        "xyz_faders" to { stage ->
            val sends = remember { ArxXyzSurfaceState() }
            Middle { ArxXyzSurface(sends, label = "Sends", mode = SurfaceMode.Faders, faders = listOf(SurfaceFader(label = "Hall", value = 0.7f), SurfaceFader(label = "Echo", value = 0.05f), SurfaceFader(label = "Tape", value = 0.4f, color = Color(0xFFFFC93C)))) }
            LaunchedEffect(Unit) { stage.turnTo(sends, 0) }
        },
        "xyz_drums" to {
            Middle { ArxXyzSurface(SurfaceMode.Drums, label = "Drums", pads = listOf(SurfacePad("snare", "Rim", true))) }
        },
        "cards" to { stage ->
            val trump = remember { ArxPlayingCardState() }
            Middle {
                ArxInARow {
                    ArxPlayingCard("QH", label = "Trump", state = trump) {}
                    ArxPlayingCard("6S")
                    ArxPlayingCard("KD", faceUp = false)
                }
                ArxInARow {
                    ArxCardPile(23, label = "Stock") {}
                    ArxCardPile(3, label = "Trick", top = "JOKER-RED", faceUp = true)
                    ArxCardPile(0, label = "Won")
                }
            }
            LaunchedEffect(Unit) { stage.turnTo(trump) }
        },
        "card_hand" to { stage ->
            val hand = remember { ArxCardHandState() }
            Middle { ArxCardHand(listOf("3S", "7H", "JD", "AC", "10H").map { HandCard(card = it) } + HandCard(card = "5C", faceUp = false), label = "Hand", state = hand) }
            LaunchedEffect(Unit) { stage.turnTo(hand, 2) }
        },
        "card_row" to { stage ->
            val hand = remember { ArxCardHandState(listOf("b", "d")) }
            Middle { ArxCardHand(listOf(HandCard("a", "2H"), HandCard("b", "9D"), HandCard("c", "KC"), HandCard("d", "QS"), HandCard("e", "JH")), label = "Give away", fan = false, picks = true, most = 3, state = hand) }
            LaunchedEffect(Unit) { stage.turnTo(hand, 2) }
        },
        // Something else is behind them, and gets the fingers beside what is drawn
        "lets_through" to { stage ->
            val mix = remember { ArxDialState(40f) }
            Middle {
                ArxDial("Mix", size = 130.dp, letsThrough = true, state = mix)
                ArxCardHand(listOf("7H", "QS", "2D").map { HandCard(card = it) }, size = 60.dp, letsThrough = true)
            }
            LaunchedEffect(Unit) { stage.focus(mix) }
        },
        // By who has the dial itself
        "marked_part" to {
            Middle {
                ArxEnvelope("Amp", height = 70.dp, markedPart = "sustain", markedPartHeld = true)
                ArxTimePicker(7, 30, markedPart = "minute")
            }
        },
        // Two parts at one place of the dial
        "marked_way" to {
            Middle {
                ArxPad("Head", 20f, 30f, size = 160.dp, markedPart = "y")
                ArxCell("Echo", true, 0.6f, markedPart = "amount", markedPartHeld = true)
            }
        },
        "marked_beside_each_other" to {
            Middle {
                ArxInARow(gap = 20.dp) {
                    ArxMixerStrip("Drums", -6f, length = 110.dp, onPan = { }, onMute = { }, onSolo = { }, markedPart = "pan")
                    ArxMixerStrip("Bass", -12f, length = 110.dp, onPan = { }, onMute = { }, onSolo = { }, markedPart = "level", markedPartHeld = true)
                }
            }
        },
        // What the app calls them, one that is written beside it, and letters
        "named_parts" to {
            Middle {
                ArxEnvelope("Amp", height = 60.dp, markedPart = "sustain", partNames = listOf(PartName("attack", "Anschlag"), PartName("sustain", "Halten")))
                ArxInARow(gap = 20.dp) {
                    ArxMixerStrip("Bass", -12f, length = 90.dp, onMute = { }, onSolo = { }, partNames = listOf(PartName("mute", "Stumm", "X"), PartName("solo", "Alleine")))
                    ArxPad("Head", 20f, 30f, size = 120.dp, markedPart = "x", partNames = listOf(PartName("x")))
                }
            }
        },
        "time_with_seconds" to {
            Middle {
                ArxTimePicker(6, 45, second = 30, markedPart = "second")
                ArxTimePicker(18, 5, second = 0, twelve = true)
            }
        },
        // As large as it fits, in two lines if there is no room for one
        "ring_and_its_name" to { Middle { ArxColorPicker(24, 50, label = "Living room", size = 380.dp) } },
        "units_as_given" to {
            Middle {
                ArxTransport(false, tempo = 124f, tempoUnit = "BPM", onTempo = { })
                ArxInARow(gap = 20.dp) {
                    ArxMixerStrip("Drums", -6f, levelUnit = "dBFS", length = 80.dp)
                    ArxMixerStrip("Bass", -12f, length = 80.dp)
                }
            }
        },
        // One that can be taken away, none, and one that nobody knows
        "wells_without_a_color" to { stage ->
            val flag = remember { ArxColorWellState() }
            Middle {
                ArxColorWell("Flag", "#3d9bff", allowEmpty = true, state = flag)
                ArxColorWell("Light", "", allowEmpty = true)
                ArxColorWell("Hull", null, allowEmpty = true)
            }
            LaunchedEffect(Unit) { stage.turnTo(flag, 1) }
        },
        "date_picker_none" to { Middle { ArxDatePicker("Comes back", "", allowEmpty = true) } },
        "date_picker_may_be_none" to { stage ->
            val leaves = remember { ArxDatePickerState() }
            Middle { ArxDatePicker("Leaves", "2027-03-31", allowEmpty = true, state = leaves) }
            LaunchedEffect(Unit) { stage.turnTo(leaves.parts.last()) }
        },
        "calendar_first_and_last" to { Middle { ArxCalendar(FieldDate(LocalDate.of(2027, 3, 4)), allowEmpty = true, first = "2027-03-03", last = "2027-03-20") } },
        "calendar_none" to { Middle { ArxCalendar(FieldDate.None, allowEmpty = true, today = "2027-02-05") } },
        "calendar_not_known" to { Middle { ArxCalendar(FieldDate.Unknown, today = "2027-02-05") } },
        "length_in_steps" to {
            Middle {
                ArxDurationField("Nap", 5400, step = 900)
                ArxDurationField("Tea", 200, step = 30)
            }
        },
        // All of them, small, to see that a 6 isn't taken for a 9
        "deck" to {
            Middle {
                for (row in Decks.deck(2).chunked(9)) ArxInARow(gap = 3.dp) { for (one in row) ArxPlayingCard(one.code, size = 34.dp) }
            }
        },
    )

    private const val TERMS = "The boat is yours until Sunday. Bring it back with a full tank. Whoever scratches it tells the harbour master. " +
        "Dogs are welcome, but not at the wheel. After dark nobody sails without lights."

    private val PLACES = listOf(Choice("Kitchen", icon = Icons.flame), Choice("Living room", icon = Icons.home), Choice("Garden", icon = Icons.sun))

    private val LANDS = listOf("Austria", "Belgium", "Chile", "Denmark", "Estonia").map { Choice(it) }

    private fun week(vararg values: Float) = values.mapIndexed { i, one -> ChartPoint("Mon Tue Wed Thu Fri Sat Sun".split(' ')[i], one) }
}
