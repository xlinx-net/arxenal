// Written by Scripts/generate.py from the catalogue. Change that and run it again, never this file.

import SwiftUI

#Preview("Gallery") { Gallery() }
#Preview("Gallery, round") { Gallery(shape: .round) }
#Preview("Page") { Gallery(component: "page") }
#Preview("Button") { Gallery(component: "button") }
#Preview("Icon button") { Gallery(component: "icon_button") }
#Preview("Segmented") { Gallery(component: "segmented") }
#Preview("Toggle") { Gallery(component: "toggle") }
#Preview("Checkbox") { Gallery(component: "checkbox") }
#Preview("Radio") { Gallery(component: "radio") }
#Preview("Chip") { Gallery(component: "chip") }
#Preview("Slider") { Gallery(component: "slider") }
#Preview("Fader") { Gallery(component: "fader") }
#Preview("Range slider") { Gallery(component: "range_slider") }
#Preview("Dial") { Gallery(component: "dial") }
#Preview("Number") { Gallery(component: "number") }
#Preview("Rating") { Gallery(component: "rating") }
#Preview("Cell") { Gallery(component: "cell") }
#Preview("Cell grid") { Gallery(component: "cell_grid") }
#Preview("Progress") { Gallery(component: "progress") }
#Preview("Progress ring") { Gallery(component: "progress_ring") }
#Preview("Gauge") { Gallery(component: "gauge") }
#Preview("Spinner") { Gallery(component: "spinner") }
#Preview("Skeleton") { Gallery(component: "skeleton") }
#Preview("Stat") { Gallery(component: "stat") }
#Preview("Sparkline") { Gallery(component: "sparkline") }
#Preview("Reading") { Gallery(component: "reading") }
#Preview("Line chart") { Gallery(component: "line_chart") }
#Preview("Bar chart") { Gallery(component: "bar_chart") }
#Preview("Level meter") { Gallery(component: "level_meter") }
#Preview("Range bar") { Gallery(component: "range_bar") }
#Preview("Donut") { Gallery(component: "donut") }
#Preview("Usage bar") { Gallery(component: "usage_bar") }
#Preview("Badge") { Gallery(component: "badge") }
#Preview("Avatar") { Gallery(component: "avatar") }
#Preview("Card") { Gallery(component: "card") }
#Preview("Row") { Gallery(component: "row") }
#Preview("Section") { Gallery(component: "section") }
#Preview("Divider") { Gallery(component: "divider") }
#Preview("Text") { Gallery(component: "text") }
#Preview("Marquee") { Gallery(component: "marquee") }
#Preview("Alert") { Gallery(component: "alert") }
#Preview("Empty") { Gallery(component: "empty") }
#Preview("Timeline") { Gallery(component: "timeline") }
#Preview("Steps") { Gallery(component: "steps") }
#Preview("Breadcrumb") { Gallery(component: "breadcrumb") }
#Preview("Table") { Gallery(component: "table") }
#Preview("Qr code") { Gallery(component: "qr_code") }
#Preview("Log view") { Gallery(component: "log_view") }
#Preview("Key values") { Gallery(component: "key_values") }
#Preview("Code block") { Gallery(component: "code_block") }
#Preview("Badge row") { Gallery(component: "badge_row") }
#Preview("Step progress") { Gallery(component: "step_progress") }
#Preview("Status dot") { Gallery(component: "status_dot") }
#Preview("Tabs") { Gallery(component: "tabs") }
#Preview("Dots") { Gallery(component: "dots") }
#Preview("Carousel") { Gallery(component: "carousel") }
#Preview("List") { Gallery(component: "list") }
#Preview("Wheel") { Gallery(component: "wheel") }
#Preview("Select") { Gallery(component: "select") }
#Preview("Menu") { Gallery(component: "menu") }
#Preview("Radial") { Gallery(component: "radial") }
#Preview("Accordion") { Gallery(component: "accordion") }
#Preview("Pager") { Gallery(component: "pager") }
#Preview("Bottom bar") { Gallery(component: "bottom_bar") }
#Preview("Tree") { Gallery(component: "tree") }
#Preview("Transfer list") { Gallery(component: "transfer_list") }
#Preview("Tag field") { Gallery(component: "tag_field") }
#Preview("Combo box") { Gallery(component: "combo_box") }
#Preview("Stepper") { Gallery(component: "stepper") }
#Preview("Pin pad") { Gallery(component: "pin_pad") }
#Preview("Pad") { Gallery(component: "pad") }
#Preview("Reorder list") { Gallery(component: "reorder_list") }
#Preview("Dialog") { Gallery(component: "dialog") }
#Preview("Sheet") { Gallery(component: "sheet") }
#Preview("Popover") { Gallery(component: "popover") }
#Preview("Chooser") { Gallery(component: "chooser") }
#Preview("Toast") { Gallery(component: "toast") }
#Preview("Hint") { Gallery(component: "hint") }
#Preview("Drawer") { Gallery(component: "drawer") }
#Preview("Keypad") { Gallery(component: "keypad") }
#Preview("Time picker") { Gallery(component: "time_picker") }
#Preview("Color picker") { Gallery(component: "color_picker") }
#Preview("Calendar") { Gallery(component: "calendar") }
#Preview("Date field") { Gallery(component: "date_field") }
#Preview("Date range") { Gallery(component: "date_range") }
#Preview("Time field") { Gallery(component: "time_field") }
#Preview("Duration field") { Gallery(component: "duration_field") }
#Preview("Countdown") { Gallery(component: "countdown") }
#Preview("Stopwatch") { Gallery(component: "stopwatch") }
#Preview("Clock") { Gallery(component: "clock") }
#Preview("Weekdays") { Gallery(component: "weekdays") }
#Preview("Date picker") { Gallery(component: "date_picker") }
#Preview("Level") { Gallery(component: "level") }
#Preview("Attitude") { Gallery(component: "attitude") }
#Preview("Compass") { Gallery(component: "compass") }
#Preview("Axes") { Gallery(component: "axes") }
#Preview("Thermometer") { Gallery(component: "thermometer") }
#Preview("Hygrometer") { Gallery(component: "hygrometer") }
#Preview("Barometer") { Gallery(component: "barometer") }
#Preview("Altimeter") { Gallery(component: "altimeter") }
#Preview("Air quality") { Gallery(component: "air_quality") }
#Preview("Light level") { Gallery(component: "light_level") }
#Preview("Wind") { Gallery(component: "wind") }
#Preview("Battery") { Gallery(component: "battery") }
#Preview("Power meter") { Gallery(component: "power_meter") }
#Preview("Position") { Gallery(component: "position") }
#Preview("Distance") { Gallery(component: "distance") }
#Preview("Presence") { Gallery(component: "presence") }
#Preview("Tank") { Gallery(component: "tank") }
#Preview("Scale") { Gallery(component: "scale") }
#Preview("Pulse") { Gallery(component: "pulse") }
#Preview("Ipv4 field") { Gallery(component: "ipv4_field") }
#Preview("Ipv6 field") { Gallery(component: "ipv6_field") }
#Preview("Prefix field") { Gallery(component: "prefix_field") }
#Preview("Mask field") { Gallery(component: "mask_field") }
#Preview("Cidr field") { Gallery(component: "cidr_field") }
#Preview("Port field") { Gallery(component: "port_field") }
#Preview("Mac field") { Gallery(component: "mac_field") }
#Preview("Host field") { Gallery(component: "host_field") }
#Preview("Signal") { Gallery(component: "signal") }
#Preview("Network row") { Gallery(component: "network_row") }
#Preview("Color field") { Gallery(component: "color_field") }
#Preview("Alpha slider") { Gallery(component: "alpha_slider") }
#Preview("Channels") { Gallery(component: "channels") }
#Preview("Swatches") { Gallery(component: "swatches") }
#Preview("Color well") { Gallery(component: "color_well") }
#Preview("Gradient field") { Gallery(component: "gradient_field") }
#Preview("Keyboard") { Gallery(component: "keyboard") }
#Preview("Text field") { Gallery(component: "text_field") }
#Preview("Secret field") { Gallery(component: "secret_field") }
#Preview("Unseen field") { Gallery(component: "unseen_field") }
#Preview("Search field") { Gallery(component: "search_field") }
#Preview("Code field") { Gallery(component: "code_field") }
#Preview("Hex field") { Gallery(component: "hex_field") }
#Preview("Hold to confirm") { Gallery(component: "hold_to_confirm") }
#Preview("Slide to confirm") { Gallery(component: "slide_to_confirm") }
#Preview("Read first") { Gallery(component: "read_first") }
#Preview("Envelope") { Gallery(component: "envelope") }
#Preview("Waveform") { Gallery(component: "waveform") }
#Preview("Scope") { Gallery(component: "scope") }
#Preview("Spectrum") { Gallery(component: "spectrum") }
#Preview("Keys") { Gallery(component: "keys") }
#Preview("Step sequencer") { Gallery(component: "step_sequencer") }
#Preview("Piano roll") { Gallery(component: "piano_roll") }
#Preview("Clip grid") { Gallery(component: "clip_grid") }
#Preview("Scale chooser") { Gallery(component: "scale_chooser") }
#Preview("Note lanes") { Gallery(component: "note_lanes") }
#Preview("Mpe keys") { Gallery(component: "mpe_keys") }
#Preview("Xy field") { Gallery(component: "xy_field") }
#Preview("Xyz surface") { Gallery(component: "xyz_surface") }
#Preview("Mixer strip") { Gallery(component: "mixer_strip") }
#Preview("Stereo meter") { Gallery(component: "stereo_meter") }
#Preview("Note field") { Gallery(component: "note_field") }
#Preview("Midi monitor") { Gallery(component: "midi_monitor") }
#Preview("Transport") { Gallery(component: "transport") }
#Preview("Now playing") { Gallery(component: "now_playing") }
#Preview("Playing card") { Gallery(component: "playing_card") }
#Preview("Card hand") { Gallery(component: "card_hand") }
#Preview("Card pile") { Gallery(component: "card_pile") }
