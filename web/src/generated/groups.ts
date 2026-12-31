// Written by scripts/generate.ts from ../catalogue. Change that, and run it again.

/** What belongs together, in the catalogue's order. Only the demo asks. */
export const groups = {
  "Layout": [
    "page"
  ],
  "Buttons and switches": [
    "button",
    "icon_button",
    "segmented",
    "toggle",
    "checkbox",
    "radio",
    "chip"
  ],
  "Values": [
    "slider",
    "fader",
    "range_slider",
    "dial",
    "number",
    "rating",
    "cell",
    "cell_grid",
    "progress",
    "progress_ring",
    "gauge",
    "spinner",
    "skeleton",
    "stat",
    "sparkline",
    "reading"
  ],
  "Charts": [
    "line_chart",
    "bar_chart",
    "level_meter",
    "range_bar",
    "donut",
    "usage_bar"
  ],
  "Showing things": [
    "badge",
    "avatar",
    "card",
    "row",
    "section",
    "divider",
    "text",
    "marquee",
    "alert",
    "empty",
    "timeline",
    "steps",
    "breadcrumb",
    "table"
  ],
  "More to show": [
    "qr_code",
    "log_view",
    "key_values",
    "code_block",
    "badge_row",
    "step_progress",
    "status_dot"
  ],
  "Choosing and moving": [
    "tabs",
    "dots",
    "carousel",
    "list",
    "wheel",
    "select",
    "menu",
    "radial",
    "accordion",
    "pager",
    "bottom_bar"
  ],
  "More to choose with": [
    "tree",
    "transfer_list",
    "tag_field",
    "combo_box",
    "stepper",
    "pin_pad",
    "pad",
    "reorder_list"
  ],
  "Over other things": [
    "dialog",
    "sheet",
    "popover",
    "chooser",
    "toast",
    "hint",
    "drawer"
  ],
  "Codes, times, colours, days": [
    "keypad",
    "time_picker",
    "color_picker",
    "calendar"
  ],
  "Dates and lengths of time": [
    "date_field",
    "date_range",
    "time_field",
    "duration_field",
    "countdown",
    "stopwatch",
    "clock",
    "weekdays",
    "date_picker"
  ],
  "Motion and orientation": [
    "level",
    "attitude",
    "compass",
    "axes"
  ],
  "Air and weather": [
    "thermometer",
    "hygrometer",
    "barometer",
    "altimeter",
    "air_quality",
    "light_level",
    "wind"
  ],
  "Power and place": [
    "battery",
    "power_meter",
    "position"
  ],
  "Near and far": [
    "distance",
    "presence",
    "tank",
    "scale"
  ],
  "Body": [
    "pulse"
  ],
  "Addresses and networks": [
    "ipv4_field",
    "ipv6_field",
    "prefix_field",
    "mask_field",
    "cidr_field",
    "port_field",
    "mac_field",
    "host_field",
    "signal",
    "network_row"
  ],
  "Colour": [
    "color_field",
    "alpha_slider",
    "channels",
    "swatches",
    "color_well",
    "gradient_field"
  ],
  "Text and codes": [
    "keyboard",
    "text_field",
    "secret_field",
    "unseen_field",
    "search_field",
    "code_field",
    "hex_field"
  ],
  "For what can't be undone": [
    "hold_to_confirm",
    "slide_to_confirm",
    "read_first"
  ],
  "Shaping sound": [
    "envelope",
    "waveform",
    "scope",
    "spectrum"
  ],
  "Playing": [
    "keys",
    "step_sequencer",
    "piano_roll",
    "clip_grid",
    "scale_chooser"
  ],
  "Surfaces": [
    "note_lanes",
    "mpe_keys",
    "xy_field",
    "xyz_surface"
  ],
  "Mixing": [
    "mixer_strip",
    "stereo_meter"
  ],
  "Notes and messages": [
    "note_field",
    "midi_monitor"
  ],
  "Music": [
    "transport",
    "now_playing"
  ],
  "Cards": [
    "playing_card",
    "card_hand",
    "card_pile"
  ]
} as const;
