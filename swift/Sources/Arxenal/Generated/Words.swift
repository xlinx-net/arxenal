// Written by Scripts/generate.py from the catalogue. Change that and run it again, never this file.

extension ArxWords {
    /// What stands for a count that isn't a number, such as 2^64, where a language has other words for some numbers.
    static let forMany = 100

    /// All that the kit says itself, with its English words.
    public static let all: [ArxWord] = [
        ArxWord(id: "back", words: "Back", used: "The way out of what is open, to others"),
        ArxWord(id: "done", words: "Done", used: "color_well's button that closes it, and the key of keypad and keyboard"),
        ArxWord(id: "delete", words: "Delete", used: "A key of keypad and keyboard, to others"),
        ArxWord(id: "more", words: "More", used: "menu without a label, to others"),
        ArxWord(id: "choose", words: "Choose", used: "select while nothing is chosen, if the app gives no hint"),
        ArxWord(id: "close_it", words: "Close {title}", used: "alert's cross, to others"),
        ArxWord(id: "close", words: "Close", used: "The same if it has no title"),
        ArxWord(id: "confirm_it", words: "Confirm: {label}", used: "hold_to_confirm and slide_to_confirm after a click: the button that does it"),
        ArxWord(id: "card", words: "Card", used: "A card with on_press and without a title, to others"),
        ArxWord(id: "label_and_value", words: "{label}: {value}", used: "What something is and what is in it, to others: fields, select, color_well, and what each of several lines of a chart shows"),
        ArxWord(id: "label_and_part", words: "{label}, {part}", used: "One part of something, to others: fields, time_picker, color_picker, channels, network_row"),
        ArxWord(id: "not_set", words: "not set", used: "A field with nothing in it, to others: the value of label_and_value"),
        ArxWord(id: "entered", words: "Entered", used: "unseen_field while there is something that it doesn't know: in its box, and to others as the value of label_and_value"),
        ArxWord(id: "set", words: "set", used: "secret_field with something in it, to others: the value of label_and_value"),
        ArxWord(id: "button", words: "Button", used: "An action without a label, to others"),
        ArxWord(id: "switch", words: "Switch", used: "A toggle without a label, to others"),
        ArxWord(id: "value", words: "Value", used: "A range without a label, to others: slider, fader, dial, number, stepper, range_slider"),
        ArxWord(id: "choices", words: "Choices", used: "A list without a label, to others: segmented, radio, tabs, bottom_bar, select, combo_box, list, wheel, radial, carousel, reorder_list"),
        ArxWord(id: "progress", words: "Progress", used: "progress and progress_ring without a label, before how far it is", isOnlyReadOut: true),
        ArxWord(id: "rating", words: "Rating", used: "rating without a label, to others"),
        ArxWord(id: "points", words: "{n} points, from {low} to {high}, last {last}", one: "{n} point, {last}", used: "line_chart, bar_chart and sparkline: what they show, in words"),
        ArxWord(id: "no_points", words: "Nothing yet", used: "The same without any, also on the screen, and log_view without lines"),
        ArxWord(id: "points_unknown", words: "{n} not known", used: "After points, joined: how many of them nobody knew, which are holes. If the last of all is one then not_known stands for {last}, but for a single point"),
        ArxWord(id: "line_n", words: "line {n}", used: "One of several lines of a chart that has no label, also on the screen"),
        ArxWord(id: "lately", words: "lately from {low} to {high}", used: "reading, after its value: between which it was", isOnlyReadOut: true),
        ArxWord(id: "point_n", words: "point {n}", used: "A point of a chart that has no label, to others"),
        ArxWord(id: "qr_code", words: "QR code", used: "qr_code, after its label. Never what is in it", isOnlyReadOut: true),
        ArxWord(id: "log", words: "Log", used: "log_view without a label, to others"),
        ArxWord(id: "n_new", words: "{n} new", used: "log_view: lines that arrived below what is in view"),
        ArxWord(id: "n_more", words: "+{n}", used: "badge_row: how many aren't shown"),
        ArxWord(id: "step_of", words: "Step {n} of {all}", used: "step_progress"),
        ArxWord(id: "all_done", words: "All done", used: "step_progress after its last step"),
        ArxWord(id: "available", words: "Available", used: "transfer_list, over its first list, if the app gives nothing else"),
        ArxWord(id: "chosen", words: "Chosen", used: "The same over its second"),
        ArxWord(id: "none", words: "None", used: "transfer_list, in a list without items, reorder_list and pager. Every field that may be empty, across from its label: while there is none, and while the dial is on the place at its end that says so. To others that place is label_and_part with this"),
        ArxWord(id: "cell", words: "Cell", used: "cell without a label, to others"),
        ArxWord(id: "cell_on", words: "on, {amount}", used: "cell and cell_grid: one that is on, and its amount", isOnlyReadOut: true),
        ArxWord(id: "cell_kept", words: "off, {amount} kept", used: "The same: one that is off and has an amount all the same", isOnlyReadOut: true),
        ArxWord(id: "cell_off", words: "off", used: "The same without one. cell_grid has it across from its label, too"),
        ArxWord(id: "held", words: "held", used: "The same: a hand has it, or somebody keeps it. After what it is", isOnlyReadOut: true),
        ArxWord(id: "not_held", words: "not held", used: "cell that is momentary: no hand has it", isOnlyReadOut: true),
        ArxWord(id: "part_amount", words: "amount", used: "cell and cell_grid: how much, to others"),
        ArxWord(id: "all_off", words: "all off", used: "cell_grid while none is on or has an amount", isOnlyReadOut: true),
        ArxWord(id: "add", words: "Add", used: "tag_field without tags, in the place for one"),
        ArxWord(id: "remove", words: "Remove", used: "gradient_field's button that takes a colour away"),
        ArxWord(id: "tries_left", words: "{n} tries left", one: "{n} try left", used: "pin_pad after a wrong code"),
        ArxWord(id: "from", words: "{label} from", used: "range_slider's lower end, to others"),
        ArxWord(id: "to", words: "{label} to", used: "range_slider's upper end, to others"),
        ArxWord(id: "only_from", words: "from {value}", used: "range_slider, across from its label, while the app has no words for its upper end"),
        ArxWord(id: "only_to", words: "to {value}", used: "The same while it has none for its lower end"),
        ArxWord(id: "low_to_high", words: "{low} - {high}", used: "range_slider, across from its label, and range_bar below what is usual if its ends are near to each other"),
        ArxWord(id: "address", words: "Address", used: "What a field is called to others if it has no label"),
        ArxWord(id: "prefix", words: "Prefix", used: "What a field is called to others if it has no label"),
        ArxWord(id: "mask", words: "Mask", used: "What a field is called to others if it has no label"),
        ArxWord(id: "network", words: "Network", used: "What a field is called to others if it has no label"),
        ArxWord(id: "port", words: "Port", used: "What a field is called to others if it has no label"),
        ArxWord(id: "mac_address", words: "MAC address", used: "What a field is called to others if it has no label"),
        ArxWord(id: "host", words: "Host", used: "What a field is called to others if it has no label"),
        ArxWord(id: "color", words: "Color", used: "What a field is called to others if it has no label"),
        ArxWord(id: "text", words: "Text", used: "What a field is called to others if it has no label"),
        ArxWord(id: "password", words: "Password", used: "What a field is called to others if it has no label"),
        ArxWord(id: "search", words: "Search", used: "What search_field is called to others without a label, and what it shows while it is empty if the app gives no placeholder"),
        ArxWord(id: "code", words: "Code", used: "What a field is called to others if it has no label"),
        ArxWord(id: "bytes", words: "Bytes", used: "What a field is called to others if it has no label"),
        ArxWord(id: "date", words: "Date", used: "What a field is called to others if it has no label"),
        ArxWord(id: "dates", words: "Dates", used: "What a field is called to others if it has no label"),
        ArxWord(id: "duration", words: "Duration", used: "What a field is called to others if it has no label"),
        ArxWord(id: "time", words: "Time", used: "What a field is called to others if it has no label"),
        ArxWord(id: "tags", words: "Tags", used: "What a field is called to others if it has no label"),
        ArxWord(id: "gradient", words: "Gradient", used: "What a field is called to others if it has no label"),
        ArxWord(id: "tree", words: "Tree", used: "tree without a label, to others"),
        ArxWord(id: "pin", words: "PIN", used: "pin_pad without a label, to others"),
        ArxWord(id: "unit", words: "Unit", used: "The units of a stepper without a label, to others"),
        ArxWord(id: "part", words: "part {n}", used: "What a part of a field is called"),
        ArxWord(id: "part_prefix", words: "prefix", used: "What a part of a field is called"),
        ArxWord(id: "part_mask", words: "mask", used: "What a part of a field is called", isOnlyReadOut: true),
        ArxWord(id: "part_group", words: "group {n}", used: "What a part of a field is called", isOnlyReadOut: true),
        ArxWord(id: "part_byte", words: "byte {n}", used: "What a part of a field is called", isOnlyReadOut: true),
        ArxWord(id: "part_box", words: "box {n}", used: "What a part of a field is called", isOnlyReadOut: true),
        ArxWord(id: "part_letter", words: "letter {n}", used: "What a part of a field is called", isOnlyReadOut: true),
        ArxWord(id: "part_free", words: "the free place", used: "The place after the last letter of a text", isOnlyReadOut: true),
        ArxWord(id: "first_digit", words: "{color}, first digit", used: "What a part of a field is called", isOnlyReadOut: true),
        ArxWord(id: "second_digit", words: "{color}, second digit", used: "What a part of a field is called", isOnlyReadOut: true),
        ArxWord(id: "ten_thousands", words: "ten thousands", used: "A digit of a port", isOnlyReadOut: true),
        ArxWord(id: "thousands", words: "thousands", used: "A digit of a port", isOnlyReadOut: true),
        ArxWord(id: "hundreds", words: "hundreds", used: "A digit of a port", isOnlyReadOut: true),
        ArxWord(id: "tens", words: "tens", used: "A digit of a port", isOnlyReadOut: true),
        ArxWord(id: "ones", words: "ones", used: "A digit of a port", isOnlyReadOut: true),
        ArxWord(id: "part_open", words: "open", used: "What a branch of tree is called to others: whether it is open"),
        ArxWord(id: "part_add", words: "add", used: "tag_field and gradient_field: what adds one, to others"),
        ArxWord(id: "part_remove", words: "remove", used: "The same for what takes one away"),
        ArxWord(id: "part_colors", words: "colors", used: "What gradient_field has, to others"),
        ArxWord(id: "part_place", words: "place of {color}", used: "Where a colour of gradient_field is, to others"),
        ArxWord(id: "part_tags", words: "tags", used: "What tag_field has, to others"),
        ArxWord(id: "part_x", words: "x", used: "pad: its value to the right, to others"),
        ArxWord(id: "part_y", words: "y", used: "pad: its value upwards, to others"),
        ArxWord(id: "part_up", words: "move up", used: "reorder_list: what moves an item, to others"),
        ArxWord(id: "part_down", words: "move down", used: "The same the other way"),
        ArxWord(id: "page", words: "Page", used: "pager without a label, to others"),
        ArxWord(id: "part_unit", words: "unit", used: "The units of a stepper, to others"),
        ArxWord(id: "part_day", words: "day", used: "What a part of a field is called"),
        ArxWord(id: "part_month", words: "month", used: "What a part of a field is called"),
        ArxWord(id: "part_year", words: "year", used: "What a part of a field is called"),
        ArxWord(id: "part_from", words: "from, {part}", used: "A part of the first date of date_range, to others"),
        ArxWord(id: "part_until", words: "until, {part}", used: "A part of its last date, to others"),
        ArxWord(id: "group_of", words: "Group {n} of {all}", used: "ipv6_field, while the dial is on it"),
        ArxWord(id: "byte_of", words: "Byte {n} of {all}", used: "hex_field, while the dial is on it"),
        ArxWord(id: "digits_of", words: "{n} of {all}", used: "hex_field, over the keyboard: how many digits there are. tag_field and transfer_list: how many of `most`. pager: which page"),
        ArxWord(id: "hosts", words: "{n} hosts", one: "{n} host", used: "cidr_field with IPv4"),
        ArxWord(id: "addresses", words: "{n} addresses", one: "{n} address", used: "cidr_field with IPv6. {n} is a power of two, such as 2^64"),
        ArxWord(id: "found", words: "{n} found", used: "search_field with a list"),
        ArxWord(id: "alpha_percent", words: "Alpha {n}%", used: "color_field with alpha"),
        ArxWord(id: "local", words: "Local", used: "mac_field: a program made it up"),
        ArxWord(id: "multicast", words: "Multicast", used: "mac_field: it is for several"),
        ArxWord(id: "local_multicast", words: "Local, multicast", used: "mac_field: both"),
        ArxWord(id: "host_name", words: "Name", used: "host_field: it is a name"),
        ArxWord(id: "host_v4", words: "IPv4", used: "host_field: it is an IPv4 address"),
        ArxWord(id: "host_v6", words: "IPv6", used: "host_field: it is an IPv6 address"),
        ArxWord(id: "in_use", words: "in use", used: "network_row, after its name to others: label_and_part"),
        ArxWord(id: "secured", words: "secured", used: "network_row with a lock", isOnlyReadOut: true),
        ArxWord(id: "keyboard", words: "Keyboard", used: "keyboard without a label, to others"),
        ArxWord(id: "keypad", words: "Keypad", used: "keypad without a label, to others"),
        ArxWord(id: "space", words: "Space", used: "A key, to others"),
        ArxWord(id: "shift", words: "Shift", used: "A key, to others"),
        ArxWord(id: "shift_on", words: "Shift, on", used: "The same while the next letter is a capital"),
        ArxWord(id: "capitals_on", words: "Capitals, on", used: "The same while all letters are"),
        ArxWord(id: "page_letters", words: "Letters", used: "The key that goes there, to others"),
        ArxWord(id: "page_numbers", words: "Numbers", used: "The key that goes there, to others"),
        ArxWord(id: "page_signs", words: "Signs", used: "The key that goes there, to others"),
        ArxWord(id: "key_letters", words: "abc", used: "The same on the key itself"),
        ArxWord(id: "key_numbers", words: "123", used: "The same on the key itself"),
        ArxWord(id: "key_signs", words: "#+=", used: "The same on the key itself"),
        ArxWord(id: "key_done", words: "ok", used: "The key for done on a tiny screen, which has no room for its icon"),
        ArxWord(id: "hours", words: "Hours", used: "time_picker without a label, to others"),
        ArxWord(id: "minutes", words: "Minutes", used: "time_picker without a label, to others"),
        ArxWord(id: "part_hours", words: "hours", used: "The same after a label: label_and_part"),
        ArxWord(id: "part_minutes", words: "minutes", used: "The same after a label: label_and_part"),
        ArxWord(id: "part_days", words: "days", used: "A part of duration_field, to others. Hours, minutes and seconds of time_field as well"),
        ArxWord(id: "part_seconds", words: "seconds", used: "A part of duration_field, to others. Hours, minutes and seconds of time_field as well"),
        ArxWord(id: "part_half", words: "AM or PM", used: "time_field with twelve: the part after all others, which says what half of the day it is. After its label, with label_and_part. What it is at is am or pm", isOnlyReadOut: true),
        ArxWord(id: "days", words: "Days", used: "duration_field, across from its label, while the dial is on them. Hours and minutes are said there as well"),
        ArxWord(id: "seconds", words: "Seconds", used: "The same"),
        ArxWord(id: "n_days", words: "{n} days", one: "{n} day", used: "A length of time that is read out: countdown and stopwatch. Several are joined", isOnlyReadOut: true),
        ArxWord(id: "n_hours", words: "{n} hours", one: "{n} hour", used: "A length of time that is read out: countdown and stopwatch. Several are joined", isOnlyReadOut: true),
        ArxWord(id: "n_minutes", words: "{n} minutes", one: "{n} minute", used: "A length of time that is read out: countdown and stopwatch. Several are joined", isOnlyReadOut: true),
        ArxWord(id: "n_seconds", words: "{n} seconds", one: "{n} second", used: "A length of time that is read out: countdown and stopwatch. Several are joined", isOnlyReadOut: true),
        ArxWord(id: "time_left", words: "{time} left", used: "countdown. The time is a length of time in words", isOnlyReadOut: true),
        ArxWord(id: "time_over", words: "time is up", used: "countdown when nothing is left", isOnlyReadOut: true),
        ArxWord(id: "paused", words: "paused", used: "countdown and stopwatch while they stand still", isOnlyReadOut: true),
        ArxWord(id: "am", words: "AM", used: "time_picker, time_field and clock with twelve"),
        ArxWord(id: "pm", words: "PM", used: "time_picker, time_field and clock with twelve"),
        ArxWord(id: "day", words: "Day", used: "calendar without a label, to others"),
        ArxWord(id: "month_and_year", words: "{month} {year}", used: "calendar, over the days"),
        ArxWord(id: "day_and_month", words: "{day} {month}", used: "A day of calendar, to others"),
        ArxWord(id: "january", words: "January", used: "calendar, if the app gives no months, and date_picker"),
        ArxWord(id: "february", words: "February", used: "calendar, if the app gives no months, and date_picker"),
        ArxWord(id: "march", words: "March", used: "calendar, if the app gives no months, and date_picker"),
        ArxWord(id: "april", words: "April", used: "calendar, if the app gives no months, and date_picker"),
        ArxWord(id: "may", words: "May", used: "calendar, if the app gives no months, and date_picker"),
        ArxWord(id: "june", words: "June", used: "calendar, if the app gives no months, and date_picker"),
        ArxWord(id: "july", words: "July", used: "calendar, if the app gives no months, and date_picker"),
        ArxWord(id: "august", words: "August", used: "calendar, if the app gives no months, and date_picker"),
        ArxWord(id: "september", words: "September", used: "calendar, if the app gives no months, and date_picker"),
        ArxWord(id: "october", words: "October", used: "calendar, if the app gives no months, and date_picker"),
        ArxWord(id: "november", words: "November", used: "calendar, if the app gives no months, and date_picker"),
        ArxWord(id: "december", words: "December", used: "calendar, if the app gives no months, and date_picker"),
        ArxWord(id: "sunday_letter", words: "S", used: "calendar, over its columns, if the app gives no weekdays, and weekdays"),
        ArxWord(id: "monday_letter", words: "M", used: "calendar, over its columns, if the app gives no weekdays, and weekdays"),
        ArxWord(id: "tuesday_letter", words: "T", used: "calendar, over its columns, if the app gives no weekdays, and weekdays"),
        ArxWord(id: "wednesday_letter", words: "W", used: "calendar, over its columns, if the app gives no weekdays, and weekdays"),
        ArxWord(id: "thursday_letter", words: "T", used: "calendar, over its columns, if the app gives no weekdays, and weekdays"),
        ArxWord(id: "friday_letter", words: "F", used: "calendar, over its columns, if the app gives no weekdays, and weekdays"),
        ArxWord(id: "saturday_letter", words: "S", used: "calendar, over its columns, if the app gives no weekdays, and weekdays"),
        ArxWord(id: "sunday", words: "Sunday", used: "date_field, across from its label, and weekdays to others"),
        ArxWord(id: "monday", words: "Monday", used: "date_field, across from its label, and weekdays to others"),
        ArxWord(id: "tuesday", words: "Tuesday", used: "date_field, across from its label, and weekdays to others"),
        ArxWord(id: "wednesday", words: "Wednesday", used: "date_field, across from its label, and weekdays to others"),
        ArxWord(id: "thursday", words: "Thursday", used: "date_field, across from its label, and weekdays to others"),
        ArxWord(id: "friday", words: "Friday", used: "date_field, across from its label, and weekdays to others"),
        ArxWord(id: "saturday", words: "Saturday", used: "date_field, across from its label, and weekdays to others"),
        ArxWord(id: "weekday_and_week", words: "{weekday}, week {week}", used: "The same with `week`"),
        ArxWord(id: "days_long", words: "{n} days", one: "{n} day", used: "date_range, across from its label: both ends count"),
        ArxWord(id: "previous_month", words: "Previous month", used: "calendar's arrow", isOnlyReadOut: true),
        ArxWord(id: "next_month", words: "Next month", used: "calendar's arrow", isOnlyReadOut: true),
        ArxWord(id: "colors", words: "Colors", used: "swatches without a label, to others"),
        ArxWord(id: "hue", words: "Hue", used: "A part of color_picker: on the screen while it is set, and to others if there is no label"),
        ArxWord(id: "saturation", words: "Saturation", used: "A part of color_picker: on the screen while it is set, and to others if there is no label"),
        ArxWord(id: "lightness", words: "Lightness", used: "A part of color_picker: on the screen while it is set, and to others if there is no label"),
        ArxWord(id: "color_value", words: "Value", used: "A part of color_picker: on the screen while it is set, and to others if there is no label"),
        ArxWord(id: "alpha", words: "Alpha", used: "The same, and alpha_slider without a label, to others"),
        ArxWord(id: "part_hue", words: "hue", used: "A part of color_picker and channels, after the label: label_and_part"),
        ArxWord(id: "part_saturation", words: "saturation", used: "A part of color_picker and channels, after the label: label_and_part"),
        ArxWord(id: "part_lightness", words: "lightness", used: "A part of color_picker and channels, after the label: label_and_part"),
        ArxWord(id: "part_color_value", words: "value", used: "A part of color_picker and channels, after the label: label_and_part"),
        ArxWord(id: "part_alpha", words: "alpha", used: "A part of color_picker and channels, after the label: label_and_part"),
        ArxWord(id: "part_red", words: "red", used: "A part of channels, after the label: label_and_part"),
        ArxWord(id: "part_green", words: "green", used: "A part of channels, after the label: label_and_part"),
        ArxWord(id: "part_blue", words: "blue", used: "A part of channels, after the label: label_and_part"),
        ArxWord(id: "red", words: "Red", used: "color_field, across from its label: which colour the digit is of"),
        ArxWord(id: "green", words: "Green", used: "color_field, across from its label: which colour the digit is of"),
        ArxWord(id: "blue", words: "Blue", used: "color_field, across from its label: which colour the digit is of"),
        ArxWord(id: "red_letter", words: "R", used: "Before a track of channels and of color_picker's sliders. One letter"),
        ArxWord(id: "green_letter", words: "G", used: "Before a track of channels and of color_picker's sliders. One letter"),
        ArxWord(id: "blue_letter", words: "B", used: "Before a track of channels and of color_picker's sliders. One letter"),
        ArxWord(id: "alpha_letter", words: "A", used: "Before a track of channels and of color_picker's sliders. One letter"),
        ArxWord(id: "hue_letter", words: "H", used: "Before a track of channels and of color_picker's sliders. One letter"),
        ArxWord(id: "saturation_letter", words: "S", used: "Before a track of channels and of color_picker's sliders. One letter"),
        ArxWord(id: "lightness_letter", words: "L", used: "Before a track of channels and of color_picker's sliders. One letter"),
        ArxWord(id: "color_value_letter", words: "V", used: "Before a track of channels and of color_picker's sliders. One letter"),
        ArxWord(id: "previous", words: "Previous", used: "transport and now_playing, to others"),
        ArxWord(id: "play", words: "Play", used: "transport and now_playing, to others: always, as it is on while it plays"),
        ArxWord(id: "pause", words: "Pause", used: "Its button for who doesn't see it, while it plays. Never to others", isOnlyReadOut: true),
        ArxWord(id: "next", words: "Next", used: "transport and now_playing, to others"),
        ArxWord(id: "position", words: "Position", used: "now_playing, to others"),
        ArxWord(id: "stage_attack", words: "Attack", used: "A stage of envelope: below it, across from its label, and to others"),
        ArxWord(id: "stage_hold", words: "Hold", used: "A stage of envelope: below it, across from its label, and to others"),
        ArxWord(id: "stage_decay", words: "Decay", used: "A stage of envelope: below it, across from its label, and to others"),
        ArxWord(id: "stage_sustain", words: "Sustain", used: "A stage of envelope: below it, across from its label, and to others"),
        ArxWord(id: "stage_release", words: "Release", used: "A stage of envelope: below it, across from its label, and to others"),
        ArxWord(id: "envelope", words: "Envelope", used: "envelope without a label, to others"),
        ArxWord(id: "waveform", words: "Waveform", used: "waveform without a label, to others"),
        ArxWord(id: "scope", words: "Scope", used: "scope without a label", isOnlyReadOut: true),
        ArxWord(id: "spectrum", words: "Spectrum", used: "spectrum without a label", isOnlyReadOut: true),
        ArxWord(id: "part_level", words: "level", used: "The level of a stage of envelope that has a time as well, and the fader of mixer_strip, to others"),
        ArxWord(id: "part_curve", words: "curve", used: "How a stage of envelope bends"),
        ArxWord(id: "mark_start", words: "start", used: "A mark of waveform: across from its label, and to others"),
        ArxWord(id: "mark_loop_from", words: "loop from", used: "A mark of waveform: across from its label, and to others"),
        ArxWord(id: "mark_loop_to", words: "loop to", used: "A mark of waveform: across from its label, and to others"),
        ArxWord(id: "mark_end", words: "end", used: "A mark of waveform: across from its label, and to others"),
        ArxWord(id: "wave_sine", words: "sine", used: "waveform with a shape", isOnlyReadOut: true),
        ArxWord(id: "wave_triangle", words: "triangle", used: "waveform with a shape", isOnlyReadOut: true),
        ArxWord(id: "wave_saw", words: "saw", used: "waveform with a shape", isOnlyReadOut: true),
        ArxWord(id: "wave_saw_down", words: "saw, falling", used: "waveform with a shape", isOnlyReadOut: true),
        ArxWord(id: "wave_square", words: "square", used: "waveform with a shape", isOnlyReadOut: true),
        ArxWord(id: "swing", words: "from {low} to {high}", used: "scope: the lowest and the highest that it shows", isOnlyReadOut: true),
        ArxWord(id: "highest_at", words: "highest {value} at {at}", used: "spectrum", isOnlyReadOut: true),
        ArxWord(id: "keys", words: "Keys", used: "keys without a label, to others"),
        ArxWord(id: "lanes", words: "Falling notes", used: "note_lanes without a label", isOnlyReadOut: true),
        ArxWord(id: "lanes_now", words: "now {notes}", used: "note_lanes: the notes that are due", isOnlyReadOut: true),
        ArxWord(id: "lanes_then", words: "then {notes} in {n}", used: "note_lanes: those that come next, and after how much time, in quarters or what the app counts in", isOnlyReadOut: true),
        ArxWord(id: "lanes_over", words: "no more notes", used: "note_lanes after the last one", isOnlyReadOut: true),
        ArxWord(id: "hand_left", words: "{note} left hand", used: "note_lanes: a note for the left hand", isOnlyReadOut: true),
        ArxWord(id: "hand_right", words: "{note} right hand", used: "The same for the right one", isOnlyReadOut: true),
        ArxWord(id: "hand_left_short", words: "L", used: "note_lanes, on a note for the left hand. One letter"),
        ArxWord(id: "hand_right_short", words: "R", used: "The same for the right one"),
        ArxWord(id: "xy_field", words: "Field", used: "xy_field without a label, to others"),
        ArxWord(id: "surface", words: "Surface", used: "xyz_surface without a label, to others"),
        ArxWord(id: "surface_pads", words: "Pads", used: "A mode of xyz_surface, to others"),
        ArxWord(id: "surface_faders", words: "Faders", used: "The same"),
        ArxWord(id: "surface_drums", words: "Drums", used: "The same"),
        ArxWord(id: "surface_free", words: "Free", used: "The same: nothing but the surface"),
        ArxWord(id: "columns_and_rows", words: "{columns} by {rows}", used: "xyz_surface: how many pads there are beside and below each other", isOnlyReadOut: true),
        ArxWord(id: "pad_n", words: "pad {n}", used: "A pad of xyz_surface that has no label and no note, to others"),
        ArxWord(id: "fader_n", words: "fader {n}", used: "The same for a fader"),
        ArxWord(id: "lit", words: "lit", used: "xyz_surface: before the pads that are", isOnlyReadOut: true),
        ArxWord(id: "drum_kick", words: "Kick", used: "A place of xyz_surface with drums"),
        ArxWord(id: "drum_snare", words: "Snare", used: "The same"),
        ArxWord(id: "drum_hat", words: "Hi-hat", used: "The same: a closed one"),
        ArxWord(id: "drum_hat_open", words: "Open hat", used: "The same"),
        ArxWord(id: "drum_tom_low", words: "Low tom", used: "The same"),
        ArxWord(id: "drum_tom_high", words: "High tom", used: "The same"),
        ArxWord(id: "drum_crash", words: "Crash", used: "The same: a cymbal"),
        ArxWord(id: "drum_ride", words: "Ride", used: "The same: another one"),
        ArxWord(id: "part_octave", words: "octave", used: "By how many octaves keys are moved, and the octave of note_field, to others"),
        ArxWord(id: "note_c", words: "C", used: "The name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor"),
        ArxWord(id: "note_c_sharp", words: "C#", used: "The name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor"),
        ArxWord(id: "note_d", words: "D", used: "The name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor"),
        ArxWord(id: "note_d_sharp", words: "D#", used: "The name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor"),
        ArxWord(id: "note_e", words: "E", used: "The name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor"),
        ArxWord(id: "note_f", words: "F", used: "The name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor"),
        ArxWord(id: "note_f_sharp", words: "F#", used: "The name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor"),
        ArxWord(id: "note_g", words: "G", used: "The name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor"),
        ArxWord(id: "note_g_sharp", words: "G#", used: "The name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor"),
        ArxWord(id: "note_a", words: "A", used: "The name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor"),
        ArxWord(id: "note_a_sharp", words: "A#", used: "The name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor"),
        ArxWord(id: "note_b", words: "B", used: "The name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor"),
        ArxWord(id: "note_d_flat", words: "Db", used: "The name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor"),
        ArxWord(id: "note_e_flat", words: "Eb", used: "The name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor"),
        ArxWord(id: "note_g_flat", words: "Gb", used: "The name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor"),
        ArxWord(id: "note_a_flat", words: "Ab", used: "The name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor"),
        ArxWord(id: "note_b_flat", words: "Bb", used: "The name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor"),
        ArxWord(id: "note_name", words: "{note}{octave}", used: "A note with its octave"),
        ArxWord(id: "steps", words: "Steps", used: "step_sequencer without a label, to others"),
        ArxWord(id: "step", words: "Step", used: "step_sequencer: a step of a row without a name"),
        ArxWord(id: "part_length", words: "length", used: "step_sequencer: how many steps are played. piano_roll: how long a note is. To others"),
        ArxWord(id: "roll", words: "Notes", used: "piano_roll without a label, to others"),
        ArxWord(id: "roll_note", words: "{note}, beat {at}, {length} long", used: "piano_roll: a note, to others. Beats count from 1, and its length is in beats"),
        ArxWord(id: "roll_at", words: "beat {n}", used: "piano_roll, across from its label while a note is moved"),
        ArxWord(id: "roll_length", words: "{n} long", used: "The same while its length is changed"),
        ArxWord(id: "roll_velocity", words: "velocity {n}", used: "The same while how hard it is played is changed"),
        ArxWord(id: "roll_selected", words: "selected", used: "piano_roll: after a note that is", isOnlyReadOut: true),
        ArxWord(id: "roll_n_selected", words: "{n} selected", used: "piano_roll, across from its label while several notes are"),
        ArxWord(id: "times", words: "{n}x", used: "piano_roll: how many times closer it is than all of it"),
        ArxWord(id: "part_velocity", words: "velocity", used: "piano_roll: how hard a note is played, to others"),
        ArxWord(id: "roll_several", words: "select several", used: "piano_roll: the button after which a press or a tap selects a note or leaves it, across from its label while the dial is on it"),
        ArxWord(id: "part_split", words: "split", used: "piano_roll: what cuts notes in two, to others, and across from its label while the dial is on that button"),
        ArxWord(id: "part_change", words: "change", used: "piano_roll: what changes notes by their ids, to others"),
        ArxWord(id: "part_zoom", words: "zoom", used: "piano_roll: how close it is in time, as part_split"),
        ArxWord(id: "part_zoom_notes", words: "zoom of notes", used: "The same for how high notes are"),
        ArxWord(id: "part_at", words: "beat", used: "piano_roll: where a note begins, to others"),
        ArxWord(id: "part_pitch", words: "note", used: "piano_roll and note_field: how high a note is, to others"),
        ArxWord(id: "clips", words: "Clips", used: "clip_grid without a label", isOnlyReadOut: true),
        ArxWord(id: "clip_empty", words: "empty", used: "clip_grid: a state, across from its label and to others"),
        ArxWord(id: "clip_stopped", words: "stopped", used: "clip_grid: a state, across from its label and to others"),
        ArxWord(id: "clip_queued", words: "waiting to play", used: "clip_grid: a state, across from its label and to others"),
        ArxWord(id: "clip_playing", words: "playing", used: "clip_grid: a state, across from its label and to others"),
        ArxWord(id: "clip_recording", words: "recording", used: "clip_grid: a state, across from its label and to others"),
        ArxWord(id: "scene_named", words: "Play {scene}", used: "clip_grid: the button of a scene, to others"),
        ArxWord(id: "stop_named", words: "Stop {track}", used: "clip_grid: the button of a track, to others"),
        ArxWord(id: "nothing_plays", words: "nothing plays", used: "clip_grid", isOnlyReadOut: true),
        ArxWord(id: "scale_chooser", words: "Scale", used: "scale_chooser without a label, to others"),
        ArxWord(id: "part_root", words: "root", used: "scale_chooser: its first wheel, to others"),
        ArxWord(id: "part_mode", words: "mode", used: "scale_chooser: its second wheel, to others"),
        ArxWord(id: "mode_major", words: "Major", used: "A mode of scale_chooser"),
        ArxWord(id: "mode_minor", words: "Minor", used: "A mode of scale_chooser"),
        ArxWord(id: "mode_dorian", words: "Dorian", used: "A mode of scale_chooser"),
        ArxWord(id: "mode_phrygian", words: "Phrygian", used: "A mode of scale_chooser"),
        ArxWord(id: "mode_lydian", words: "Lydian", used: "A mode of scale_chooser"),
        ArxWord(id: "mode_mixolydian", words: "Mixolydian", used: "A mode of scale_chooser"),
        ArxWord(id: "mode_locrian", words: "Locrian", used: "A mode of scale_chooser"),
        ArxWord(id: "mode_harmonic_minor", words: "Harmonic minor", used: "A mode of scale_chooser"),
        ArxWord(id: "mode_melodic_minor", words: "Melodic minor", used: "A mode of scale_chooser"),
        ArxWord(id: "mode_major_pentatonic", words: "Major pentatonic", used: "A mode of scale_chooser"),
        ArxWord(id: "mode_minor_pentatonic", words: "Minor pentatonic", used: "A mode of scale_chooser"),
        ArxWord(id: "mode_blues", words: "Blues", used: "A mode of scale_chooser"),
        ArxWord(id: "mode_whole_tone", words: "Whole tone", used: "A mode of scale_chooser"),
        ArxWord(id: "mode_chromatic", words: "Chromatic", used: "A mode of scale_chooser"),
        ArxWord(id: "meter", words: "Meter", used: "stereo_meter without a label, to others"),
        ArxWord(id: "side_left", words: "left", used: "stereo_meter", isOnlyReadOut: true),
        ArxWord(id: "side_right", words: "right", used: "stereo_meter", isOnlyReadOut: true),
        ArxWord(id: "clipped", words: "too loud", used: "stereo_meter: a mark for that is lit", isOnlyReadOut: true),
        ArxWord(id: "correlation", words: "correlation", used: "stereo_meter", isOnlyReadOut: true),
        ArxWord(id: "part_clear", words: "clear", used: "stereo_meter: the button that puts out the marks for too loud, to others"),
        ArxWord(id: "strip", words: "Channel", used: "mixer_strip without a label, to others"),
        ArxWord(id: "part_pan", words: "pan", used: "A part of mixer_strip, to others"),
        ArxWord(id: "part_mute", words: "mute", used: "A part of mixer_strip, to others"),
        ArxWord(id: "part_solo", words: "solo", used: "A part of mixer_strip, to others"),
        ArxWord(id: "part_arm", words: "record", used: "A part of mixer_strip, to others"),
        ArxWord(id: "mute_letter", words: "M", used: "On a switch of mixer_strip. One letter"),
        ArxWord(id: "solo_letter", words: "S", used: "On a switch of mixer_strip. One letter"),
        ArxWord(id: "arm_letter", words: "R", used: "On a switch of mixer_strip. One letter"),
        ArxWord(id: "pan_middle", words: "C", used: "mixer_strip: in the middle"),
        ArxWord(id: "pan_left", words: "{n}L", used: "mixer_strip: so far to the left, of 50"),
        ArxWord(id: "pan_right", words: "{n}R", used: "mixer_strip: so far to the right"),
        ArxWord(id: "stop", words: "Stop", used: "transport, to others"),
        ArxWord(id: "record", words: "Record", used: "transport, to others"),
        ArxWord(id: "loop", words: "Loop", used: "transport, to others and when it is read out"),
        ArxWord(id: "metronome", words: "Metronome", used: "transport, to others"),
        ArxWord(id: "tempo", words: "Tempo", used: "transport, to others"),
        ArxWord(id: "tap", words: "Tap", used: "transport: the button to tap the tempo. Not to others"),
        ArxWord(id: "loop_from", words: "Loop from", used: "transport, to others"),
        ArxWord(id: "loop_to", words: "Loop to", used: "transport, to others"),
        ArxWord(id: "control_up", words: "its control is at {value}, move it up", used: "fader and dial with pickup, while the control in the hand is somewhere else", isOnlyReadOut: true),
        ArxWord(id: "control_down", words: "its control is at {value}, move it down", used: "The same the other way", isOnlyReadOut: true),
        ArxWord(id: "learning", words: "waiting to be assigned", used: "Everything with learning, after what it is", isOnlyReadOut: true),
        ArxWord(id: "assigned_to", words: "assigned to {what}", used: "The same once it was given a control. That is named by the app", isOnlyReadOut: true),
        ArxWord(id: "note", words: "Note", used: "What a field is called to others if it has no label"),
        ArxWord(id: "note_number", words: "{n}", used: "note_field, across from its label: the number of the note"),
        ArxWord(id: "midi_note_on", words: "Note on {number}, velocity {value}", used: "midi_monitor: a line"),
        ArxWord(id: "midi_note_off", words: "Note off {number}, velocity {value}", used: "midi_monitor: a line"),
        ArxWord(id: "midi_poly_pressure", words: "Pressure on {number}: {value}", used: "midi_monitor: a line"),
        ArxWord(id: "midi_control", words: "Control {number}: {value}", used: "midi_monitor: a line"),
        ArxWord(id: "midi_program", words: "Program {number}", used: "midi_monitor: a line"),
        ArxWord(id: "midi_pressure", words: "Pressure {value}", used: "midi_monitor: a line"),
        ArxWord(id: "midi_bend", words: "Bend {value}", used: "midi_monitor: a line"),
        ArxWord(id: "midi_clock", words: "Clock", used: "midi_monitor: a line"),
        ArxWord(id: "midi_start", words: "Start", used: "midi_monitor: a line"),
        ArxWord(id: "midi_continue", words: "Continue", used: "midi_monitor: a line"),
        ArxWord(id: "midi_stop", words: "Stop", used: "midi_monitor: a line"),
        ArxWord(id: "midi_other", words: "Other", used: "midi_monitor: a line"),
        ArxWord(id: "midi_sysex", words: "System exclusive, {n} bytes", one: "System exclusive, {n} byte", used: "midi_monitor: a line"),
        ArxWord(id: "midi_channel", words: "ch {channel}", used: "midi_monitor: a line, after what it is"),
        ArxWord(id: "joined", words: "{before}, {after}", used: "Parts of one thing that are read out after each other, from the first on: what stat has, a moment of timeline, a row with its detail and value", isOnlyReadOut: true),
        ArxWord(id: "sentences", words: "{before}. {after}", used: "The same for what are sentences of their own: the title and the text of dialog, alert, card and empty", isOnlyReadOut: true),
        ArxWord(id: "sentences_after_a_mark", words: "{before} {after}", used: "The same if the first ends with a . ! ? or : of its own", isOnlyReadOut: true),
        ArxWord(id: "up_by", words: "up {change}", used: "stat with an arrow up", isOnlyReadOut: true),
        ArxWord(id: "down_by", words: "down {change}", used: "stat with an arrow down", isOnlyReadOut: true),
        ArxWord(id: "peak", words: "peak {peak}", used: "level_meter, after its value", isOnlyReadOut: true),
        ArxWord(id: "between", words: "{value}, between {low} and {high}", used: "range_bar while the value is within what is usual", isOnlyReadOut: true),
        ArxWord(id: "below", words: "{value}, below {low}", used: "range_bar while it is less", isOnlyReadOut: true),
        ArxWord(id: "above", words: "{value}, above {high}", used: "range_bar while it is more", isOnlyReadOut: true),
        ArxWord(id: "is_open", words: "open", used: "accordion while it shows what is in it", isOnlyReadOut: true),
        ArxWord(id: "is_closed", words: "closed", used: "accordion while it doesn't", isOnlyReadOut: true),
        ArxWord(id: "changed", words: "Changed", used: "The dot of what wasn't sent yet", isOnlyReadOut: true),
        ArxWord(id: "busy", words: "Busy", used: "A button that is loading", isOnlyReadOut: true),
        ArxWord(id: "loading", words: "Loading", used: "spinner and skeleton", isOnlyReadOut: true),
        ArxWord(id: "show", words: "Show", used: "secret_field's eye while the text is hidden", isOnlyReadOut: true),
        ArxWord(id: "hide", words: "Hide", used: "secret_field's eye while the text shows", isOnlyReadOut: true),
        ArxWord(id: "signal", words: "Signal", used: "signal", isOnlyReadOut: true),
        ArxWord(id: "not_known", words: "not known", used: "Everything that shows or sets a value, while nobody knows it: what a sensor says, a point of a chart, a fader, a toggle. On the screen the value is two hyphens then. Words of sensors that stand alone on the screen begin with a capital there"),
        ArxWord(id: "just_now", words: "just now", used: "How old a value is: less than a second"),
        ArxWord(id: "ago", words: "{time} ago", used: "How old a value is. The time is a length of time in words, by its largest unit"),
        ArxWord(id: "set_zero", words: "Set to zero", used: "A button of level and axes"),
        ArxWord(id: "calibrate", words: "Calibrate", used: "A button of compass and air_quality, that has to be held"),
        ArxWord(id: "is_level", words: "level", used: "level while it is as good as level, and attitude with neither pitch nor roll"),
        ArxWord(id: "higher_right", words: "{angle} higher at the right", used: "level"),
        ArxWord(id: "higher_left", words: "{angle} higher at the left", used: "level"),
        ArxWord(id: "higher_top", words: "{angle} higher at the top", used: "level with two axes: the side away from who looks at it"),
        ArxWord(id: "higher_bottom", words: "{angle} higher at the bottom", used: "The same for the near side"),
        ArxWord(id: "nose_up", words: "nose up {angle}", used: "attitude"),
        ArxWord(id: "nose_down", words: "nose down {angle}", used: "attitude"),
        ArxWord(id: "rolled_right", words: "rolled right {angle}", used: "attitude"),
        ArxWord(id: "rolled_left", words: "rolled left {angle}", used: "attitude"),
        ArxWord(id: "heading", words: "heading {n} degrees, {point}", used: "compass", isOnlyReadOut: true),
        ArxWord(id: "target_at", words: "target {n} degrees", used: "compass with a target", isOnlyReadOut: true),
        ArxWord(id: "to_the_right", words: "{angle} to the right", used: "compass: how far to turn to its target"),
        ArxWord(id: "to_the_left", words: "{angle} to the left", used: "The same the other way"),
        ArxWord(id: "straight_on", words: "straight on", used: "compass when it points to its target"),
        ArxWord(id: "north", words: "north", used: "A point of the compass: compass, wind"),
        ArxWord(id: "north_northeast", words: "north-northeast", used: "A point of the compass: compass, wind"),
        ArxWord(id: "northeast", words: "northeast", used: "A point of the compass: compass, wind"),
        ArxWord(id: "east_northeast", words: "east-northeast", used: "A point of the compass: compass, wind"),
        ArxWord(id: "east", words: "east", used: "A point of the compass: compass, wind"),
        ArxWord(id: "east_southeast", words: "east-southeast", used: "A point of the compass: compass, wind"),
        ArxWord(id: "southeast", words: "southeast", used: "A point of the compass: compass, wind"),
        ArxWord(id: "south_southeast", words: "south-southeast", used: "A point of the compass: compass, wind"),
        ArxWord(id: "south", words: "south", used: "A point of the compass: compass, wind"),
        ArxWord(id: "south_southwest", words: "south-southwest", used: "A point of the compass: compass, wind"),
        ArxWord(id: "southwest", words: "southwest", used: "A point of the compass: compass, wind"),
        ArxWord(id: "west_southwest", words: "west-southwest", used: "A point of the compass: compass, wind"),
        ArxWord(id: "west", words: "west", used: "A point of the compass: compass, wind"),
        ArxWord(id: "west_northwest", words: "west-northwest", used: "A point of the compass: compass, wind"),
        ArxWord(id: "northwest", words: "northwest", used: "A point of the compass: compass, wind"),
        ArxWord(id: "north_northwest", words: "north-northwest", used: "A point of the compass: compass, wind"),
        ArxWord(id: "north_short", words: "N", used: "The same as letters: compass, wind, position"),
        ArxWord(id: "north_northeast_short", words: "NNE", used: "The same as letters: compass, wind, position"),
        ArxWord(id: "northeast_short", words: "NE", used: "The same as letters: compass, wind, position"),
        ArxWord(id: "east_northeast_short", words: "ENE", used: "The same as letters: compass, wind, position"),
        ArxWord(id: "east_short", words: "E", used: "The same as letters: compass, wind, position"),
        ArxWord(id: "east_southeast_short", words: "ESE", used: "The same as letters: compass, wind, position"),
        ArxWord(id: "southeast_short", words: "SE", used: "The same as letters: compass, wind, position"),
        ArxWord(id: "south_southeast_short", words: "SSE", used: "The same as letters: compass, wind, position"),
        ArxWord(id: "south_short", words: "S", used: "The same as letters: compass, wind, position"),
        ArxWord(id: "south_southwest_short", words: "SSW", used: "The same as letters: compass, wind, position"),
        ArxWord(id: "southwest_short", words: "SW", used: "The same as letters: compass, wind, position"),
        ArxWord(id: "west_southwest_short", words: "WSW", used: "The same as letters: compass, wind, position"),
        ArxWord(id: "west_short", words: "W", used: "The same as letters: compass, wind, position"),
        ArxWord(id: "west_northwest_short", words: "WNW", used: "The same as letters: compass, wind, position"),
        ArxWord(id: "northwest_short", words: "NW", used: "The same as letters: compass, wind, position"),
        ArxWord(id: "north_northwest_short", words: "NNW", used: "The same as letters: compass, wind, position"),
        ArxWord(id: "name_and_value", words: "{name} {value}", used: "One of several values that are read out: axes, power_meter, donut, usage_bar, and a point of a line_chart with several lines", isOnlyReadOut: true),
        ArxWord(id: "in_all", words: "in all {value}", used: "axes: how much it is, whichever way", isOnlyReadOut: true),
        ArxWord(id: "feels_like", words: "feels like {value}", used: "thermometer"),
        ArxWord(id: "dew_point", words: "dew point {value}", used: "hygrometer with a temperature"),
        ArxWord(id: "dry", words: "dry", used: "hygrometer. A word of humidity_zones()"),
        ArxWord(id: "comfortable", words: "comfortable", used: "hygrometer. A word of humidity_zones()"),
        ArxWord(id: "humid", words: "humid", used: "hygrometer. A word of humidity_zones()"),
        ArxWord(id: "rising_very_rapidly", words: "rising very rapidly", used: "barometer: how the pressure changes"),
        ArxWord(id: "rising_quickly", words: "rising quickly", used: "barometer: how the pressure changes"),
        ArxWord(id: "rising", words: "rising", used: "barometer: how the pressure changes"),
        ArxWord(id: "rising_slowly", words: "rising slowly", used: "barometer: how the pressure changes"),
        ArxWord(id: "steady", words: "steady", used: "barometer: how the pressure changes"),
        ArxWord(id: "falling_slowly", words: "falling slowly", used: "barometer: how the pressure changes"),
        ArxWord(id: "falling", words: "falling", used: "barometer: how the pressure changes"),
        ArxWord(id: "falling_quickly", words: "falling quickly", used: "barometer: how the pressure changes"),
        ArxWord(id: "falling_very_rapidly", words: "falling very rapidly", used: "barometer: how the pressure changes"),
        ArxWord(id: "in_hours", words: "{change} in {n} hours", one: "{change} in {n} hour", used: "barometer, after how it changes"),
        ArxWord(id: "reference", words: "At sea level", used: "altimeter, over the pressure that it is set to"),
        ArxWord(id: "reference_is", words: "{value} at sea level", used: "altimeter without on_reference, and when it is read out"),
        ArxWord(id: "co2", words: "CO2", used: "air_quality without a label"),
        ArxWord(id: "voc_index", words: "VOC index", used: "air_quality without a label"),
        ArxWord(id: "particles", words: "PM2.5", used: "air_quality without a label"),
        ArxWord(id: "good", words: "good", used: "air_quality. A word of air_zones()"),
        ArxWord(id: "fair", words: "fair", used: "air_quality. A word of air_zones()"),
        ArxWord(id: "poor", words: "poor", used: "air_quality. A word of air_zones()"),
        ArxWord(id: "as_usual", words: "as usual, or less", used: "air_quality with the VOC index: up to its average"),
        ArxWord(id: "more_than_usual", words: "more than usual", used: "The same above that"),
        ArxWord(id: "light", words: "Light", used: "light_level without a label"),
        ArxWord(id: "uv_index", words: "UV index", used: "light_level without a label"),
        ArxWord(id: "uv_low", words: "low", used: "light_level with the UV index"),
        ArxWord(id: "uv_moderate", words: "moderate", used: "light_level with the UV index"),
        ArxWord(id: "uv_high", words: "high", used: "light_level with the UV index"),
        ArxWord(id: "uv_very_high", words: "very high", used: "light_level with the UV index"),
        ArxWord(id: "uv_extreme", words: "extreme", used: "light_level with the UV index"),
        ArxWord(id: "pitch_black", words: "pitch black", used: "light_level with lux"),
        ArxWord(id: "very_dark", words: "very dark", used: "light_level with lux"),
        ArxWord(id: "dark_indoors", words: "dark indoors", used: "light_level with lux"),
        ArxWord(id: "dim_indoors", words: "dim indoors", used: "light_level with lux"),
        ArxWord(id: "normal_indoors", words: "normal indoors", used: "light_level with lux"),
        ArxWord(id: "bright_indoors", words: "bright indoors", used: "light_level with lux"),
        ArxWord(id: "dim_outdoors", words: "dim outdoors", used: "light_level with lux"),
        ArxWord(id: "cloudy_outdoors", words: "cloudy outdoors", used: "light_level with lux"),
        ArxWord(id: "direct_sunlight", words: "direct sunlight", used: "light_level with lux"),
        ArxWord(id: "calm", words: "calm", used: "wind. A word of the Beaufort scale"),
        ArxWord(id: "light_air", words: "light air", used: "wind. A word of the Beaufort scale"),
        ArxWord(id: "light_breeze", words: "light breeze", used: "wind. A word of the Beaufort scale"),
        ArxWord(id: "gentle_breeze", words: "gentle breeze", used: "wind. A word of the Beaufort scale"),
        ArxWord(id: "moderate_breeze", words: "moderate breeze", used: "wind. A word of the Beaufort scale"),
        ArxWord(id: "fresh_breeze", words: "fresh breeze", used: "wind. A word of the Beaufort scale"),
        ArxWord(id: "strong_breeze", words: "strong breeze", used: "wind. A word of the Beaufort scale"),
        ArxWord(id: "near_gale", words: "near gale", used: "wind. A word of the Beaufort scale"),
        ArxWord(id: "gale", words: "gale", used: "wind. A word of the Beaufort scale"),
        ArxWord(id: "strong_gale", words: "strong gale", used: "wind. A word of the Beaufort scale"),
        ArxWord(id: "storm", words: "storm", used: "wind. A word of the Beaufort scale"),
        ArxWord(id: "violent_storm", words: "violent storm", used: "wind. A word of the Beaufort scale"),
        ArxWord(id: "hurricane", words: "hurricane", used: "wind. A word of the Beaufort scale"),
        ArxWord(id: "from_the", words: "from the {point}", used: "wind: where it comes from"),
        ArxWord(id: "gusts", words: "gusts {value}", used: "wind"),
        ArxWord(id: "battery_empty", words: "nearly empty", used: "battery up to 10 percent"),
        ArxWord(id: "battery_low", words: "low", used: "battery up to 20 percent"),
        ArxWord(id: "charging", words: "charging", used: "battery"),
        ArxWord(id: "time_to_full", words: "{time} until full", used: "battery while it is charging. Otherwise it is time_left"),
        ArxWord(id: "voltage", words: "voltage", used: "power_meter"),
        ArxWord(id: "current", words: "current", used: "power_meter"),
        ArxWord(id: "power", words: "power", used: "power_meter"),
        ArxWord(id: "energy", words: "energy", used: "power_meter"),
        ArxWord(id: "reset", words: "Reset", used: "power_meter's button for its energy, that has to be held"),
        ArxWord(id: "no_fix", words: "no fix", used: "position while it is looking for satellites"),
        ArxWord(id: "fix_2d", words: "2D fix", used: "position with enough satellites to say where it is, and not how high"),
        ArxWord(id: "fix_3d", words: "3D fix", used: "position"),
        ArxWord(id: "satellites", words: "{n} satellites", one: "{n} satellite", used: "position"),
        ArxWord(id: "place", words: "{degrees} {point}", used: "position: a latitude or a longitude"),
        ArxWord(id: "course", words: "{degrees} {point}", used: "position: where it goes"),
        ArxWord(id: "high", words: "{value} high", used: "position: how high it is"),
        ArxWord(id: "near", words: "near", used: "distance"),
        ArxWord(id: "out_of_range", words: "out of range", used: "distance: farther away than the sensor can see, or nearer"),
        ArxWord(id: "somebody", words: "somebody", used: "presence"),
        ArxWord(id: "nobody", words: "nobody", used: "presence"),
        ArxWord(id: "since", words: "since {time}", used: "presence. The time is written by the app"),
        ArxWord(id: "amount_of", words: "{amount} of {all}", used: "tank and usage_bar: how much of all there is"),
        ArxWord(id: "tare", words: "Tare", used: "scale's button"),
        ArxWord(id: "stable", words: "stable", used: "scale when the weight doesn't change any more"),
        ArxWord(id: "settling", words: "settling", used: "scale before that"),
        ArxWord(id: "too_heavy", words: "too heavy", used: "scale beyond what it can carry"),
        ArxWord(id: "tare_of", words: "tare {value}", used: "scale: the tare that was taken away"),
        ArxWord(id: "beats", words: "{n} beats per minute", one: "{n} beat per minute", used: "pulse", isOnlyReadOut: true),
        ArxWord(id: "bpm", words: "bpm", used: "pulse: the same as a unit"),
        ArxWord(id: "oxygen", words: "oxygen", used: "pulse, below the oxygen in the blood"),
        ArxWord(id: "oxygen_is", words: "oxygen {value}", used: "The same when it is read out", isOnlyReadOut: true),
        ArxWord(id: "not_worn", words: "not on a finger", used: "pulse while there is nothing to measure"),
        ArxWord(id: "measuring", words: "measuring", used: "pulse while it is worn and there is no value yet"),
        ArxWord(id: "bars_of", words: "{n} of {all} bars", used: "signal: its strength", isOnlyReadOut: true),
        ArxWord(id: "card_name", words: "{rank} of {suit}", used: "What a playing card is called: playing_card, card_hand, card_pile"),
        ArxWord(id: "rank_ace", words: "Ace", used: "The rank of a card, in card_name"),
        ArxWord(id: "rank_2", words: "Two", used: "The same"),
        ArxWord(id: "rank_3", words: "Three", used: "The same"),
        ArxWord(id: "rank_4", words: "Four", used: "The same"),
        ArxWord(id: "rank_5", words: "Five", used: "The same"),
        ArxWord(id: "rank_6", words: "Six", used: "The same"),
        ArxWord(id: "rank_7", words: "Seven", used: "The same"),
        ArxWord(id: "rank_8", words: "Eight", used: "The same"),
        ArxWord(id: "rank_9", words: "Nine", used: "The same"),
        ArxWord(id: "rank_10", words: "Ten", used: "The same"),
        ArxWord(id: "rank_jack", words: "Jack", used: "The same"),
        ArxWord(id: "rank_queen", words: "Queen", used: "The same"),
        ArxWord(id: "rank_king", words: "King", used: "The same"),
        ArxWord(id: "rank_short_ace", words: "A", used: "At the corners of a card. One letter or two. From 2 to 10 it is the number"),
        ArxWord(id: "rank_short_jack", words: "J", used: "At the corners of a card. One letter or two. From 2 to 10 it is the number"),
        ArxWord(id: "rank_short_queen", words: "Q", used: "At the corners of a card. One letter or two. From 2 to 10 it is the number"),
        ArxWord(id: "rank_short_king", words: "K", used: "At the corners of a card. One letter or two. From 2 to 10 it is the number"),
        ArxWord(id: "suit_spades", words: "spades", used: "The suit of a card, in card_name"),
        ArxWord(id: "suit_hearts", words: "hearts", used: "The same"),
        ArxWord(id: "suit_diamonds", words: "diamonds", used: "The same"),
        ArxWord(id: "suit_clubs", words: "clubs", used: "The same"),
        ArxWord(id: "card_joker", words: "Joker", used: "A black joker"),
        ArxWord(id: "card_joker_red", words: "Red joker", used: "A red one"),
        ArxWord(id: "card_none", words: "no card", used: "A place for a card, to others"),
        ArxWord(id: "card_up", words: "{card}, face up", used: "A card that can be seen, to others"),
        ArxWord(id: "card_down", words: "a card, face down", used: "One that can't. Never which one it is"),
        ArxWord(id: "cards", words: "{n} cards", one: "{n} card", used: "card_hand and card_pile: how many there are"),
        ArxWord(id: "cards_down", words: "{n} cards face down", one: "{n} card face down", used: "card_hand: those that can't be seen", isOnlyReadOut: true),
        ArxWord(id: "card_picked", words: "picked", used: "card_hand: after a card that is", isOnlyReadOut: true),
        ArxWord(id: "card_on_top", words: "{card} on top", used: "card_pile: the one on top, if it is face up, to others"),
        ArxWord(id: "pile_down", words: "face down", used: "card_pile: if it isn't, to others"),
        ArxWord(id: "pile_empty", words: "empty", used: "card_pile without cards, to others"),
        ArxWord(id: "hand", words: "Hand", used: "card_hand without a label, to others"),
        ArxWord(id: "pile", words: "Pile", used: "card_pile without a label, to others"),
        ArxWord(id: "part_put_back", words: "put back", used: "card_hand: what takes a picked card back into the hand, to others"),
    ]

    /// "Back": the way out of what is open, to others.
    public static var back: String { words("back") }
    /// "Done": color_well's button that closes it, and the key of keypad and keyboard.
    public static var done: String { words("done") }
    /// "Delete": a key of keypad and keyboard, to others.
    public static var delete: String { words("delete") }
    /// "More": menu without a label, to others.
    public static var more: String { words("more") }
    /// "Choose": select while nothing is chosen, if the app gives no hint.
    public static var choose: String { words("choose") }
    /// "Close {title}": alert's cross, to others.
    public static func closeIt(title: String) -> String { words("close_it", ["title": title]) }
    /// "Close": the same if it has no title.
    public static var close: String { words("close") }
    /// "Confirm: {label}": hold_to_confirm and slide_to_confirm after a click: the button that does it.
    public static func confirmIt(label: String) -> String { words("confirm_it", ["label": label]) }
    /// "Card": a card with on_press and without a title, to others.
    public static var card: String { words("card") }
    /// "{label}: {value}": what something is and what is in it, to others: fields, select, color_well, and what each of several lines of a chart shows.
    public static func labelAndValue(label: String, value: String) -> String { words("label_and_value", ["label": label, "value": value]) }
    /// "{label}, {part}": one part of something, to others: fields, time_picker, color_picker, channels, network_row.
    public static func labelAndPart(label: String, part: String) -> String { words("label_and_part", ["label": label, "part": part]) }
    /// "not set": a field with nothing in it, to others: the value of label_and_value.
    public static var notSet: String { words("not_set") }
    /// "Entered": unseen_field while there is something that it doesn't know: in its box, and to others as the value of label_and_value.
    public static var entered: String { words("entered") }
    /// "set": secret_field with something in it, to others: the value of label_and_value.
    public static var set: String { words("set") }
    /// "Button": an action without a label, to others.
    public static var button: String { words("button") }
    /// "Switch": a toggle without a label, to others.
    public static var `switch`: String { words("switch") }
    /// "Value": a range without a label, to others: slider, fader, dial, number, stepper, range_slider.
    public static var value: String { words("value") }
    /// "Choices": a list without a label, to others: segmented, radio, tabs, bottom_bar, select, combo_box, list, wheel, radial, carousel, reorder_list.
    public static var choices: String { words("choices") }
    /// "Progress": progress and progress_ring without a label, before how far it is.
    public static var progress: String { words("progress") }
    /// "Rating": rating without a label, to others.
    public static var rating: String { words("rating") }
    /// "{n} points, from {low} to {high}, last {last}": line_chart, bar_chart and sparkline: what they show, in words.
    public static func points(n: String, low: String, high: String, last: String) -> String { words("points", ["n": n, "low": low, "high": high, "last": last]) }
    /// "Nothing yet": the same without any, also on the screen, and log_view without lines.
    public static var noPoints: String { words("no_points") }
    /// "{n} not known": after points, joined: how many of them nobody knew, which are holes. If the last of all is one then not_known stands for {last}, but for a single point.
    public static func pointsUnknown(n: String) -> String { words("points_unknown", ["n": n]) }
    /// "line {n}": one of several lines of a chart that has no label, also on the screen.
    public static func lineN(n: String) -> String { words("line_n", ["n": n]) }
    /// "lately from {low} to {high}": reading, after its value: between which it was.
    public static func lately(low: String, high: String) -> String { words("lately", ["low": low, "high": high]) }
    /// "point {n}": a point of a chart that has no label, to others.
    public static func pointN(n: String) -> String { words("point_n", ["n": n]) }
    /// "QR code": qr_code, after its label. Never what is in it.
    public static var qrCode: String { words("qr_code") }
    /// "Log": log_view without a label, to others.
    public static var log: String { words("log") }
    /// "{n} new": log_view: lines that arrived below what is in view.
    public static func nNew(n: String) -> String { words("n_new", ["n": n]) }
    /// "+{n}": badge_row: how many aren't shown.
    public static func nMore(n: String) -> String { words("n_more", ["n": n]) }
    /// "Step {n} of {all}": step_progress.
    public static func stepOf(n: String, all: String) -> String { words("step_of", ["n": n, "all": all]) }
    /// "All done": step_progress after its last step.
    public static var allDone: String { words("all_done") }
    /// "Available": transfer_list, over its first list, if the app gives nothing else.
    public static var available: String { words("available") }
    /// "Chosen": the same over its second.
    public static var chosen: String { words("chosen") }
    /// "None": transfer_list, in a list without items, reorder_list and pager. Every field that may be empty, across from its label: while there is none, and while the dial is on the place at its end that says so. To others that place is label_and_part with this.
    public static var none: String { words("none") }
    /// "Cell": cell without a label, to others.
    public static var cell: String { words("cell") }
    /// "on, {amount}": cell and cell_grid: one that is on, and its amount.
    public static func cellOn(amount: String) -> String { words("cell_on", ["amount": amount]) }
    /// "off, {amount} kept": the same: one that is off and has an amount all the same.
    public static func cellKept(amount: String) -> String { words("cell_kept", ["amount": amount]) }
    /// "off": the same without one. cell_grid has it across from its label, too.
    public static var cellOff: String { words("cell_off") }
    /// "held": the same: a hand has it, or somebody keeps it. After what it is.
    public static var held: String { words("held") }
    /// "not held": cell that is momentary: no hand has it.
    public static var notHeld: String { words("not_held") }
    /// "amount": cell and cell_grid: how much, to others.
    public static var partAmount: String { words("part_amount") }
    /// "all off": cell_grid while none is on or has an amount.
    public static var allOff: String { words("all_off") }
    /// "Add": tag_field without tags, in the place for one.
    public static var add: String { words("add") }
    /// "Remove": gradient_field's button that takes a colour away.
    public static var remove: String { words("remove") }
    /// "{n} tries left": pin_pad after a wrong code.
    public static func triesLeft(n: String) -> String { words("tries_left", ["n": n]) }
    /// "{label} from": range_slider's lower end, to others.
    public static func from(label: String) -> String { words("from", ["label": label]) }
    /// "{label} to": range_slider's upper end, to others.
    public static func to(label: String) -> String { words("to", ["label": label]) }
    /// "from {value}": range_slider, across from its label, while the app has no words for its upper end.
    public static func onlyFrom(value: String) -> String { words("only_from", ["value": value]) }
    /// "to {value}": the same while it has none for its lower end.
    public static func onlyTo(value: String) -> String { words("only_to", ["value": value]) }
    /// "{low} - {high}": range_slider, across from its label, and range_bar below what is usual if its ends are near to each other.
    public static func lowToHigh(low: String, high: String) -> String { words("low_to_high", ["low": low, "high": high]) }
    /// "Address": what a field is called to others if it has no label.
    public static var address: String { words("address") }
    /// "Prefix": what a field is called to others if it has no label.
    public static var prefix: String { words("prefix") }
    /// "Mask": what a field is called to others if it has no label.
    public static var mask: String { words("mask") }
    /// "Network": what a field is called to others if it has no label.
    public static var network: String { words("network") }
    /// "Port": what a field is called to others if it has no label.
    public static var port: String { words("port") }
    /// "MAC address": what a field is called to others if it has no label.
    public static var macAddress: String { words("mac_address") }
    /// "Host": what a field is called to others if it has no label.
    public static var host: String { words("host") }
    /// "Color": what a field is called to others if it has no label.
    public static var color: String { words("color") }
    /// "Text": what a field is called to others if it has no label.
    public static var text: String { words("text") }
    /// "Password": what a field is called to others if it has no label.
    public static var password: String { words("password") }
    /// "Search": what search_field is called to others without a label, and what it shows while it is empty if the app gives no placeholder.
    public static var search: String { words("search") }
    /// "Code": what a field is called to others if it has no label.
    public static var code: String { words("code") }
    /// "Bytes": what a field is called to others if it has no label.
    public static var bytes: String { words("bytes") }
    /// "Date": what a field is called to others if it has no label.
    public static var date: String { words("date") }
    /// "Dates": what a field is called to others if it has no label.
    public static var dates: String { words("dates") }
    /// "Duration": what a field is called to others if it has no label.
    public static var duration: String { words("duration") }
    /// "Time": what a field is called to others if it has no label.
    public static var time: String { words("time") }
    /// "Tags": what a field is called to others if it has no label.
    public static var tags: String { words("tags") }
    /// "Gradient": what a field is called to others if it has no label.
    public static var gradient: String { words("gradient") }
    /// "Tree": tree without a label, to others.
    public static var tree: String { words("tree") }
    /// "PIN": pin_pad without a label, to others.
    public static var pin: String { words("pin") }
    /// "Unit": the units of a stepper without a label, to others.
    public static var unit: String { words("unit") }
    /// "part {n}": what a part of a field is called.
    public static func part(n: String) -> String { words("part", ["n": n]) }
    /// "prefix": what a part of a field is called.
    public static var partPrefix: String { words("part_prefix") }
    /// "mask": what a part of a field is called.
    public static var partMask: String { words("part_mask") }
    /// "group {n}": what a part of a field is called.
    public static func partGroup(n: String) -> String { words("part_group", ["n": n]) }
    /// "byte {n}": what a part of a field is called.
    public static func partByte(n: String) -> String { words("part_byte", ["n": n]) }
    /// "box {n}": what a part of a field is called.
    public static func partBox(n: String) -> String { words("part_box", ["n": n]) }
    /// "letter {n}": what a part of a field is called.
    public static func partLetter(n: String) -> String { words("part_letter", ["n": n]) }
    /// "the free place": the place after the last letter of a text.
    public static var partFree: String { words("part_free") }
    /// "{color}, first digit": what a part of a field is called.
    public static func firstDigit(color: String) -> String { words("first_digit", ["color": color]) }
    /// "{color}, second digit": what a part of a field is called.
    public static func secondDigit(color: String) -> String { words("second_digit", ["color": color]) }
    /// "ten thousands": a digit of a port.
    public static var tenThousands: String { words("ten_thousands") }
    /// "thousands": a digit of a port.
    public static var thousands: String { words("thousands") }
    /// "hundreds": a digit of a port.
    public static var hundreds: String { words("hundreds") }
    /// "tens": a digit of a port.
    public static var tens: String { words("tens") }
    /// "ones": a digit of a port.
    public static var ones: String { words("ones") }
    /// "open": what a branch of tree is called to others: whether it is open.
    public static var partOpen: String { words("part_open") }
    /// "add": tag_field and gradient_field: what adds one, to others.
    public static var partAdd: String { words("part_add") }
    /// "remove": the same for what takes one away.
    public static var partRemove: String { words("part_remove") }
    /// "colors": what gradient_field has, to others.
    public static var partColors: String { words("part_colors") }
    /// "place of {color}": where a colour of gradient_field is, to others.
    public static func partPlace(color: String) -> String { words("part_place", ["color": color]) }
    /// "tags": what tag_field has, to others.
    public static var partTags: String { words("part_tags") }
    /// "x": pad: its value to the right, to others.
    public static var partX: String { words("part_x") }
    /// "y": pad: its value upwards, to others.
    public static var partY: String { words("part_y") }
    /// "move up": reorder_list: what moves an item, to others.
    public static var partUp: String { words("part_up") }
    /// "move down": the same the other way.
    public static var partDown: String { words("part_down") }
    /// "Page": pager without a label, to others.
    public static var page: String { words("page") }
    /// "unit": the units of a stepper, to others.
    public static var partUnit: String { words("part_unit") }
    /// "day": what a part of a field is called.
    public static var partDay: String { words("part_day") }
    /// "month": what a part of a field is called.
    public static var partMonth: String { words("part_month") }
    /// "year": what a part of a field is called.
    public static var partYear: String { words("part_year") }
    /// "from, {part}": a part of the first date of date_range, to others.
    public static func partFrom(part: String) -> String { words("part_from", ["part": part]) }
    /// "until, {part}": a part of its last date, to others.
    public static func partUntil(part: String) -> String { words("part_until", ["part": part]) }
    /// "Group {n} of {all}": ipv6_field, while the dial is on it.
    public static func groupOf(n: String, all: String) -> String { words("group_of", ["n": n, "all": all]) }
    /// "Byte {n} of {all}": hex_field, while the dial is on it.
    public static func byteOf(n: String, all: String) -> String { words("byte_of", ["n": n, "all": all]) }
    /// "{n} of {all}": hex_field, over the keyboard: how many digits there are. tag_field and transfer_list: how many of `most`. pager: which page.
    public static func digitsOf(n: String, all: String) -> String { words("digits_of", ["n": n, "all": all]) }
    /// "{n} hosts": cidr_field with IPv4.
    public static func hosts(n: String) -> String { words("hosts", ["n": n]) }
    /// "{n} addresses": cidr_field with IPv6. {n} is a power of two, such as 2^64.
    public static func addresses(n: String) -> String { words("addresses", ["n": n]) }
    /// "{n} found": search_field with a list.
    public static func found(n: String) -> String { words("found", ["n": n]) }
    /// "Alpha {n}%": color_field with alpha.
    public static func alphaPercent(n: String) -> String { words("alpha_percent", ["n": n]) }
    /// "Local": mac_field: a program made it up.
    public static var local: String { words("local") }
    /// "Multicast": mac_field: it is for several.
    public static var multicast: String { words("multicast") }
    /// "Local, multicast": mac_field: both.
    public static var localMulticast: String { words("local_multicast") }
    /// "Name": host_field: it is a name.
    public static var hostName: String { words("host_name") }
    /// "IPv4": host_field: it is an IPv4 address.
    public static var hostV4: String { words("host_v4") }
    /// "IPv6": host_field: it is an IPv6 address.
    public static var hostV6: String { words("host_v6") }
    /// "in use": network_row, after its name to others: label_and_part.
    public static var inUse: String { words("in_use") }
    /// "secured": network_row with a lock.
    public static var secured: String { words("secured") }
    /// "Keyboard": keyboard without a label, to others.
    public static var keyboard: String { words("keyboard") }
    /// "Keypad": keypad without a label, to others.
    public static var keypad: String { words("keypad") }
    /// "Space": a key, to others.
    public static var space: String { words("space") }
    /// "Shift": a key, to others.
    public static var shift: String { words("shift") }
    /// "Shift, on": the same while the next letter is a capital.
    public static var shiftOn: String { words("shift_on") }
    /// "Capitals, on": the same while all letters are.
    public static var capitalsOn: String { words("capitals_on") }
    /// "Letters": the key that goes there, to others.
    public static var pageLetters: String { words("page_letters") }
    /// "Numbers": the key that goes there, to others.
    public static var pageNumbers: String { words("page_numbers") }
    /// "Signs": the key that goes there, to others.
    public static var pageSigns: String { words("page_signs") }
    /// "abc": the same on the key itself.
    public static var keyLetters: String { words("key_letters") }
    /// "123": the same on the key itself.
    public static var keyNumbers: String { words("key_numbers") }
    /// "#+=": the same on the key itself.
    public static var keySigns: String { words("key_signs") }
    /// "ok": the key for done on a tiny screen, which has no room for its icon.
    public static var keyDone: String { words("key_done") }
    /// "Hours": time_picker without a label, to others.
    public static var hours: String { words("hours") }
    /// "Minutes": time_picker without a label, to others.
    public static var minutes: String { words("minutes") }
    /// "hours": the same after a label: label_and_part.
    public static var partHours: String { words("part_hours") }
    /// "minutes": the same after a label: label_and_part.
    public static var partMinutes: String { words("part_minutes") }
    /// "days": a part of duration_field, to others. Hours, minutes and seconds of time_field as well.
    public static var partDays: String { words("part_days") }
    /// "seconds": a part of duration_field, to others. Hours, minutes and seconds of time_field as well.
    public static var partSeconds: String { words("part_seconds") }
    /// "AM or PM": time_field with twelve: the part after all others, which says what half of the day it is. After its label, with label_and_part. What it is at is am or pm.
    public static var partHalf: String { words("part_half") }
    /// "Days": duration_field, across from its label, while the dial is on them. Hours and minutes are said there as well.
    public static var days: String { words("days") }
    /// "Seconds": the same.
    public static var seconds: String { words("seconds") }
    /// "{n} days": a length of time that is read out: countdown and stopwatch. Several are joined.
    public static func nDays(n: String) -> String { words("n_days", ["n": n]) }
    /// "{n} hours": a length of time that is read out: countdown and stopwatch. Several are joined.
    public static func nHours(n: String) -> String { words("n_hours", ["n": n]) }
    /// "{n} minutes": a length of time that is read out: countdown and stopwatch. Several are joined.
    public static func nMinutes(n: String) -> String { words("n_minutes", ["n": n]) }
    /// "{n} seconds": a length of time that is read out: countdown and stopwatch. Several are joined.
    public static func nSeconds(n: String) -> String { words("n_seconds", ["n": n]) }
    /// "{time} left": countdown. The time is a length of time in words.
    public static func timeLeft(time: String) -> String { words("time_left", ["time": time]) }
    /// "time is up": countdown when nothing is left.
    public static var timeOver: String { words("time_over") }
    /// "paused": countdown and stopwatch while they stand still.
    public static var paused: String { words("paused") }
    /// "AM": time_picker, time_field and clock with twelve.
    public static var am: String { words("am") }
    /// "PM": time_picker, time_field and clock with twelve.
    public static var pm: String { words("pm") }
    /// "Day": calendar without a label, to others.
    public static var day: String { words("day") }
    /// "{month} {year}": calendar, over the days.
    public static func monthAndYear(month: String, year: String) -> String { words("month_and_year", ["month": month, "year": year]) }
    /// "{day} {month}": a day of calendar, to others.
    public static func dayAndMonth(day: String, month: String) -> String { words("day_and_month", ["day": day, "month": month]) }
    /// "January": calendar, if the app gives no months, and date_picker.
    public static var january: String { words("january") }
    /// "February": calendar, if the app gives no months, and date_picker.
    public static var february: String { words("february") }
    /// "March": calendar, if the app gives no months, and date_picker.
    public static var march: String { words("march") }
    /// "April": calendar, if the app gives no months, and date_picker.
    public static var april: String { words("april") }
    /// "May": calendar, if the app gives no months, and date_picker.
    public static var may: String { words("may") }
    /// "June": calendar, if the app gives no months, and date_picker.
    public static var june: String { words("june") }
    /// "July": calendar, if the app gives no months, and date_picker.
    public static var july: String { words("july") }
    /// "August": calendar, if the app gives no months, and date_picker.
    public static var august: String { words("august") }
    /// "September": calendar, if the app gives no months, and date_picker.
    public static var september: String { words("september") }
    /// "October": calendar, if the app gives no months, and date_picker.
    public static var october: String { words("october") }
    /// "November": calendar, if the app gives no months, and date_picker.
    public static var november: String { words("november") }
    /// "December": calendar, if the app gives no months, and date_picker.
    public static var december: String { words("december") }
    /// "S": calendar, over its columns, if the app gives no weekdays, and weekdays.
    public static var sundayLetter: String { words("sunday_letter") }
    /// "M": calendar, over its columns, if the app gives no weekdays, and weekdays.
    public static var mondayLetter: String { words("monday_letter") }
    /// "T": calendar, over its columns, if the app gives no weekdays, and weekdays.
    public static var tuesdayLetter: String { words("tuesday_letter") }
    /// "W": calendar, over its columns, if the app gives no weekdays, and weekdays.
    public static var wednesdayLetter: String { words("wednesday_letter") }
    /// "T": calendar, over its columns, if the app gives no weekdays, and weekdays.
    public static var thursdayLetter: String { words("thursday_letter") }
    /// "F": calendar, over its columns, if the app gives no weekdays, and weekdays.
    public static var fridayLetter: String { words("friday_letter") }
    /// "S": calendar, over its columns, if the app gives no weekdays, and weekdays.
    public static var saturdayLetter: String { words("saturday_letter") }
    /// "Sunday": date_field, across from its label, and weekdays to others.
    public static var sunday: String { words("sunday") }
    /// "Monday": date_field, across from its label, and weekdays to others.
    public static var monday: String { words("monday") }
    /// "Tuesday": date_field, across from its label, and weekdays to others.
    public static var tuesday: String { words("tuesday") }
    /// "Wednesday": date_field, across from its label, and weekdays to others.
    public static var wednesday: String { words("wednesday") }
    /// "Thursday": date_field, across from its label, and weekdays to others.
    public static var thursday: String { words("thursday") }
    /// "Friday": date_field, across from its label, and weekdays to others.
    public static var friday: String { words("friday") }
    /// "Saturday": date_field, across from its label, and weekdays to others.
    public static var saturday: String { words("saturday") }
    /// "{weekday}, week {week}": the same with `week`.
    public static func weekdayAndWeek(weekday: String, week: String) -> String { words("weekday_and_week", ["weekday": weekday, "week": week]) }
    /// "{n} days": date_range, across from its label: both ends count.
    public static func daysLong(n: String) -> String { words("days_long", ["n": n]) }
    /// "Previous month": calendar's arrow.
    public static var previousMonth: String { words("previous_month") }
    /// "Next month": calendar's arrow.
    public static var nextMonth: String { words("next_month") }
    /// "Colors": swatches without a label, to others.
    public static var colors: String { words("colors") }
    /// "Hue": a part of color_picker: on the screen while it is set, and to others if there is no label.
    public static var hue: String { words("hue") }
    /// "Saturation": a part of color_picker: on the screen while it is set, and to others if there is no label.
    public static var saturation: String { words("saturation") }
    /// "Lightness": a part of color_picker: on the screen while it is set, and to others if there is no label.
    public static var lightness: String { words("lightness") }
    /// "Value": a part of color_picker: on the screen while it is set, and to others if there is no label.
    public static var colorValue: String { words("color_value") }
    /// "Alpha": the same, and alpha_slider without a label, to others.
    public static var alpha: String { words("alpha") }
    /// "hue": a part of color_picker and channels, after the label: label_and_part.
    public static var partHue: String { words("part_hue") }
    /// "saturation": a part of color_picker and channels, after the label: label_and_part.
    public static var partSaturation: String { words("part_saturation") }
    /// "lightness": a part of color_picker and channels, after the label: label_and_part.
    public static var partLightness: String { words("part_lightness") }
    /// "value": a part of color_picker and channels, after the label: label_and_part.
    public static var partColorValue: String { words("part_color_value") }
    /// "alpha": a part of color_picker and channels, after the label: label_and_part.
    public static var partAlpha: String { words("part_alpha") }
    /// "red": a part of channels, after the label: label_and_part.
    public static var partRed: String { words("part_red") }
    /// "green": a part of channels, after the label: label_and_part.
    public static var partGreen: String { words("part_green") }
    /// "blue": a part of channels, after the label: label_and_part.
    public static var partBlue: String { words("part_blue") }
    /// "Red": color_field, across from its label: which colour the digit is of.
    public static var red: String { words("red") }
    /// "Green": color_field, across from its label: which colour the digit is of.
    public static var green: String { words("green") }
    /// "Blue": color_field, across from its label: which colour the digit is of.
    public static var blue: String { words("blue") }
    /// "R": before a track of channels and of color_picker's sliders. One letter.
    public static var redLetter: String { words("red_letter") }
    /// "G": before a track of channels and of color_picker's sliders. One letter.
    public static var greenLetter: String { words("green_letter") }
    /// "B": before a track of channels and of color_picker's sliders. One letter.
    public static var blueLetter: String { words("blue_letter") }
    /// "A": before a track of channels and of color_picker's sliders. One letter.
    public static var alphaLetter: String { words("alpha_letter") }
    /// "H": before a track of channels and of color_picker's sliders. One letter.
    public static var hueLetter: String { words("hue_letter") }
    /// "S": before a track of channels and of color_picker's sliders. One letter.
    public static var saturationLetter: String { words("saturation_letter") }
    /// "L": before a track of channels and of color_picker's sliders. One letter.
    public static var lightnessLetter: String { words("lightness_letter") }
    /// "V": before a track of channels and of color_picker's sliders. One letter.
    public static var colorValueLetter: String { words("color_value_letter") }
    /// "Previous": transport and now_playing, to others.
    public static var previous: String { words("previous") }
    /// "Play": transport and now_playing, to others: always, as it is on while it plays.
    public static var play: String { words("play") }
    /// "Pause": its button for who doesn't see it, while it plays. Never to others.
    public static var pause: String { words("pause") }
    /// "Next": transport and now_playing, to others.
    public static var next: String { words("next") }
    /// "Position": now_playing, to others.
    public static var position: String { words("position") }
    /// "Attack": a stage of envelope: below it, across from its label, and to others.
    public static var stageAttack: String { words("stage_attack") }
    /// "Hold": a stage of envelope: below it, across from its label, and to others.
    public static var stageHold: String { words("stage_hold") }
    /// "Decay": a stage of envelope: below it, across from its label, and to others.
    public static var stageDecay: String { words("stage_decay") }
    /// "Sustain": a stage of envelope: below it, across from its label, and to others.
    public static var stageSustain: String { words("stage_sustain") }
    /// "Release": a stage of envelope: below it, across from its label, and to others.
    public static var stageRelease: String { words("stage_release") }
    /// "Envelope": envelope without a label, to others.
    public static var envelope: String { words("envelope") }
    /// "Waveform": waveform without a label, to others.
    public static var waveform: String { words("waveform") }
    /// "Scope": scope without a label.
    public static var scope: String { words("scope") }
    /// "Spectrum": spectrum without a label.
    public static var spectrum: String { words("spectrum") }
    /// "level": the level of a stage of envelope that has a time as well, and the fader of mixer_strip, to others.
    public static var partLevel: String { words("part_level") }
    /// "curve": how a stage of envelope bends.
    public static var partCurve: String { words("part_curve") }
    /// "start": a mark of waveform: across from its label, and to others.
    public static var markStart: String { words("mark_start") }
    /// "loop from": a mark of waveform: across from its label, and to others.
    public static var markLoopFrom: String { words("mark_loop_from") }
    /// "loop to": a mark of waveform: across from its label, and to others.
    public static var markLoopTo: String { words("mark_loop_to") }
    /// "end": a mark of waveform: across from its label, and to others.
    public static var markEnd: String { words("mark_end") }
    /// "sine": waveform with a shape.
    public static var waveSine: String { words("wave_sine") }
    /// "triangle": waveform with a shape.
    public static var waveTriangle: String { words("wave_triangle") }
    /// "saw": waveform with a shape.
    public static var waveSaw: String { words("wave_saw") }
    /// "saw, falling": waveform with a shape.
    public static var waveSawDown: String { words("wave_saw_down") }
    /// "square": waveform with a shape.
    public static var waveSquare: String { words("wave_square") }
    /// "from {low} to {high}": scope: the lowest and the highest that it shows.
    public static func swing(low: String, high: String) -> String { words("swing", ["low": low, "high": high]) }
    /// "highest {value} at {at}": spectrum.
    public static func highestAt(value: String, at: String) -> String { words("highest_at", ["value": value, "at": at]) }
    /// "Keys": keys without a label, to others.
    public static var keys: String { words("keys") }
    /// "Falling notes": note_lanes without a label.
    public static var lanes: String { words("lanes") }
    /// "now {notes}": note_lanes: the notes that are due.
    public static func lanesNow(notes: String) -> String { words("lanes_now", ["notes": notes]) }
    /// "then {notes} in {n}": note_lanes: those that come next, and after how much time, in quarters or what the app counts in.
    public static func lanesThen(notes: String, n: String) -> String { words("lanes_then", ["notes": notes, "n": n]) }
    /// "no more notes": note_lanes after the last one.
    public static var lanesOver: String { words("lanes_over") }
    /// "{note} left hand": note_lanes: a note for the left hand.
    public static func handLeft(note: String) -> String { words("hand_left", ["note": note]) }
    /// "{note} right hand": the same for the right one.
    public static func handRight(note: String) -> String { words("hand_right", ["note": note]) }
    /// "L": note_lanes, on a note for the left hand. One letter.
    public static var handLeftShort: String { words("hand_left_short") }
    /// "R": the same for the right one.
    public static var handRightShort: String { words("hand_right_short") }
    /// "Field": xy_field without a label, to others.
    public static var xyField: String { words("xy_field") }
    /// "Surface": xyz_surface without a label, to others.
    public static var surface: String { words("surface") }
    /// "Pads": a mode of xyz_surface, to others.
    public static var surfacePads: String { words("surface_pads") }
    /// "Faders": the same.
    public static var surfaceFaders: String { words("surface_faders") }
    /// "Drums": the same.
    public static var surfaceDrums: String { words("surface_drums") }
    /// "Free": the same: nothing but the surface.
    public static var surfaceFree: String { words("surface_free") }
    /// "{columns} by {rows}": xyz_surface: how many pads there are beside and below each other.
    public static func columnsAndRows(columns: String, rows: String) -> String { words("columns_and_rows", ["columns": columns, "rows": rows]) }
    /// "pad {n}": a pad of xyz_surface that has no label and no note, to others.
    public static func padN(n: String) -> String { words("pad_n", ["n": n]) }
    /// "fader {n}": the same for a fader.
    public static func faderN(n: String) -> String { words("fader_n", ["n": n]) }
    /// "lit": xyz_surface: before the pads that are.
    public static var lit: String { words("lit") }
    /// "Kick": a place of xyz_surface with drums.
    public static var drumKick: String { words("drum_kick") }
    /// "Snare": the same.
    public static var drumSnare: String { words("drum_snare") }
    /// "Hi-hat": the same: a closed one.
    public static var drumHat: String { words("drum_hat") }
    /// "Open hat": the same.
    public static var drumHatOpen: String { words("drum_hat_open") }
    /// "Low tom": the same.
    public static var drumTomLow: String { words("drum_tom_low") }
    /// "High tom": the same.
    public static var drumTomHigh: String { words("drum_tom_high") }
    /// "Crash": the same: a cymbal.
    public static var drumCrash: String { words("drum_crash") }
    /// "Ride": the same: another one.
    public static var drumRide: String { words("drum_ride") }
    /// "octave": by how many octaves keys are moved, and the octave of note_field, to others.
    public static var partOctave: String { words("part_octave") }
    /// "C": the name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor.
    public static var noteC: String { words("note_c") }
    /// "C#": the name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor.
    public static var noteCSharp: String { words("note_c_sharp") }
    /// "D": the name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor.
    public static var noteD: String { words("note_d") }
    /// "D#": the name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor.
    public static var noteDSharp: String { words("note_d_sharp") }
    /// "E": the name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor.
    public static var noteE: String { words("note_e") }
    /// "F": the name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor.
    public static var noteF: String { words("note_f") }
    /// "F#": the name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor.
    public static var noteFSharp: String { words("note_f_sharp") }
    /// "G": the name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor.
    public static var noteG: String { words("note_g") }
    /// "G#": the name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor.
    public static var noteGSharp: String { words("note_g_sharp") }
    /// "A": the name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor.
    public static var noteA: String { words("note_a") }
    /// "A#": the name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor.
    public static var noteASharp: String { words("note_a_sharp") }
    /// "B": the name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor.
    public static var noteB: String { words("note_b") }
    /// "Db": the name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor.
    public static var noteDFlat: String { words("note_d_flat") }
    /// "Eb": the name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor.
    public static var noteEFlat: String { words("note_e_flat") }
    /// "Gb": the name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor.
    public static var noteGFlat: String { words("note_g_flat") }
    /// "Ab": the name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor.
    public static var noteAFlat: String { words("note_a_flat") }
    /// "Bb": the name of a note, without its octave: keys, piano_roll, note_field, scale_chooser, midi_monitor.
    public static var noteBFlat: String { words("note_b_flat") }
    /// "{note}{octave}": a note with its octave.
    public static func noteName(note: String, octave: String) -> String { words("note_name", ["note": note, "octave": octave]) }
    /// "Steps": step_sequencer without a label, to others.
    public static var steps: String { words("steps") }
    /// "Step": step_sequencer: a step of a row without a name.
    public static var step: String { words("step") }
    /// "length": step_sequencer: how many steps are played. piano_roll: how long a note is. To others.
    public static var partLength: String { words("part_length") }
    /// "Notes": piano_roll without a label, to others.
    public static var roll: String { words("roll") }
    /// "{note}, beat {at}, {length} long": piano_roll: a note, to others. Beats count from 1, and its length is in beats.
    public static func rollNote(note: String, at: String, length: String) -> String { words("roll_note", ["note": note, "at": at, "length": length]) }
    /// "beat {n}": piano_roll, across from its label while a note is moved.
    public static func rollAt(n: String) -> String { words("roll_at", ["n": n]) }
    /// "{n} long": the same while its length is changed.
    public static func rollLength(n: String) -> String { words("roll_length", ["n": n]) }
    /// "velocity {n}": the same while how hard it is played is changed.
    public static func rollVelocity(n: String) -> String { words("roll_velocity", ["n": n]) }
    /// "selected": piano_roll: after a note that is.
    public static var rollSelected: String { words("roll_selected") }
    /// "{n} selected": piano_roll, across from its label while several notes are.
    public static func rollNSelected(n: String) -> String { words("roll_n_selected", ["n": n]) }
    /// "{n}x": piano_roll: how many times closer it is than all of it.
    public static func times(n: String) -> String { words("times", ["n": n]) }
    /// "velocity": piano_roll: how hard a note is played, to others.
    public static var partVelocity: String { words("part_velocity") }
    /// "select several": piano_roll: the button after which a press or a tap selects a note or leaves it, across from its label while the dial is on it.
    public static var rollSeveral: String { words("roll_several") }
    /// "split": piano_roll: what cuts notes in two, to others, and across from its label while the dial is on that button.
    public static var partSplit: String { words("part_split") }
    /// "change": piano_roll: what changes notes by their ids, to others.
    public static var partChange: String { words("part_change") }
    /// "zoom": piano_roll: how close it is in time, as part_split.
    public static var partZoom: String { words("part_zoom") }
    /// "zoom of notes": the same for how high notes are.
    public static var partZoomNotes: String { words("part_zoom_notes") }
    /// "beat": piano_roll: where a note begins, to others.
    public static var partAt: String { words("part_at") }
    /// "note": piano_roll and note_field: how high a note is, to others.
    public static var partPitch: String { words("part_pitch") }
    /// "Clips": clip_grid without a label.
    public static var clips: String { words("clips") }
    /// "empty": clip_grid: a state, across from its label and to others.
    public static var clipEmpty: String { words("clip_empty") }
    /// "stopped": clip_grid: a state, across from its label and to others.
    public static var clipStopped: String { words("clip_stopped") }
    /// "waiting to play": clip_grid: a state, across from its label and to others.
    public static var clipQueued: String { words("clip_queued") }
    /// "playing": clip_grid: a state, across from its label and to others.
    public static var clipPlaying: String { words("clip_playing") }
    /// "recording": clip_grid: a state, across from its label and to others.
    public static var clipRecording: String { words("clip_recording") }
    /// "Play {scene}": clip_grid: the button of a scene, to others.
    public static func sceneNamed(scene: String) -> String { words("scene_named", ["scene": scene]) }
    /// "Stop {track}": clip_grid: the button of a track, to others.
    public static func stopNamed(track: String) -> String { words("stop_named", ["track": track]) }
    /// "nothing plays": clip_grid.
    public static var nothingPlays: String { words("nothing_plays") }
    /// "Scale": scale_chooser without a label, to others.
    public static var scaleChooser: String { words("scale_chooser") }
    /// "root": scale_chooser: its first wheel, to others.
    public static var partRoot: String { words("part_root") }
    /// "mode": scale_chooser: its second wheel, to others.
    public static var partMode: String { words("part_mode") }
    /// "Major": a mode of scale_chooser.
    public static var modeMajor: String { words("mode_major") }
    /// "Minor": a mode of scale_chooser.
    public static var modeMinor: String { words("mode_minor") }
    /// "Dorian": a mode of scale_chooser.
    public static var modeDorian: String { words("mode_dorian") }
    /// "Phrygian": a mode of scale_chooser.
    public static var modePhrygian: String { words("mode_phrygian") }
    /// "Lydian": a mode of scale_chooser.
    public static var modeLydian: String { words("mode_lydian") }
    /// "Mixolydian": a mode of scale_chooser.
    public static var modeMixolydian: String { words("mode_mixolydian") }
    /// "Locrian": a mode of scale_chooser.
    public static var modeLocrian: String { words("mode_locrian") }
    /// "Harmonic minor": a mode of scale_chooser.
    public static var modeHarmonicMinor: String { words("mode_harmonic_minor") }
    /// "Melodic minor": a mode of scale_chooser.
    public static var modeMelodicMinor: String { words("mode_melodic_minor") }
    /// "Major pentatonic": a mode of scale_chooser.
    public static var modeMajorPentatonic: String { words("mode_major_pentatonic") }
    /// "Minor pentatonic": a mode of scale_chooser.
    public static var modeMinorPentatonic: String { words("mode_minor_pentatonic") }
    /// "Blues": a mode of scale_chooser.
    public static var modeBlues: String { words("mode_blues") }
    /// "Whole tone": a mode of scale_chooser.
    public static var modeWholeTone: String { words("mode_whole_tone") }
    /// "Chromatic": a mode of scale_chooser.
    public static var modeChromatic: String { words("mode_chromatic") }
    /// "Meter": stereo_meter without a label, to others.
    public static var meter: String { words("meter") }
    /// "left": stereo_meter.
    public static var sideLeft: String { words("side_left") }
    /// "right": stereo_meter.
    public static var sideRight: String { words("side_right") }
    /// "too loud": stereo_meter: a mark for that is lit.
    public static var clipped: String { words("clipped") }
    /// "correlation": stereo_meter.
    public static var correlation: String { words("correlation") }
    /// "clear": stereo_meter: the button that puts out the marks for too loud, to others.
    public static var partClear: String { words("part_clear") }
    /// "Channel": mixer_strip without a label, to others.
    public static var strip: String { words("strip") }
    /// "pan": a part of mixer_strip, to others.
    public static var partPan: String { words("part_pan") }
    /// "mute": a part of mixer_strip, to others.
    public static var partMute: String { words("part_mute") }
    /// "solo": a part of mixer_strip, to others.
    public static var partSolo: String { words("part_solo") }
    /// "record": a part of mixer_strip, to others.
    public static var partArm: String { words("part_arm") }
    /// "M": on a switch of mixer_strip. One letter.
    public static var muteLetter: String { words("mute_letter") }
    /// "S": on a switch of mixer_strip. One letter.
    public static var soloLetter: String { words("solo_letter") }
    /// "R": on a switch of mixer_strip. One letter.
    public static var armLetter: String { words("arm_letter") }
    /// "C": mixer_strip: in the middle.
    public static var panMiddle: String { words("pan_middle") }
    /// "{n}L": mixer_strip: so far to the left, of 50.
    public static func panLeft(n: String) -> String { words("pan_left", ["n": n]) }
    /// "{n}R": mixer_strip: so far to the right.
    public static func panRight(n: String) -> String { words("pan_right", ["n": n]) }
    /// "Stop": transport, to others.
    public static var stop: String { words("stop") }
    /// "Record": transport, to others.
    public static var record: String { words("record") }
    /// "Loop": transport, to others and when it is read out.
    public static var loop: String { words("loop") }
    /// "Metronome": transport, to others.
    public static var metronome: String { words("metronome") }
    /// "Tempo": transport, to others.
    public static var tempo: String { words("tempo") }
    /// "Tap": transport: the button to tap the tempo. Not to others.
    public static var tap: String { words("tap") }
    /// "Loop from": transport, to others.
    public static var loopFrom: String { words("loop_from") }
    /// "Loop to": transport, to others.
    public static var loopTo: String { words("loop_to") }
    /// "its control is at {value}, move it up": fader and dial with pickup, while the control in the hand is somewhere else.
    public static func controlUp(value: String) -> String { words("control_up", ["value": value]) }
    /// "its control is at {value}, move it down": the same the other way.
    public static func controlDown(value: String) -> String { words("control_down", ["value": value]) }
    /// "waiting to be assigned": everything with learning, after what it is.
    public static var learning: String { words("learning") }
    /// "assigned to {what}": the same once it was given a control. That is named by the app.
    public static func assignedTo(what: String) -> String { words("assigned_to", ["what": what]) }
    /// "Note": what a field is called to others if it has no label.
    public static var note: String { words("note") }
    /// "{n}": note_field, across from its label: the number of the note.
    public static func noteNumber(n: String) -> String { words("note_number", ["n": n]) }
    /// "Note on {number}, velocity {value}": midi_monitor: a line.
    public static func midiNoteOn(number: String, value: String) -> String { words("midi_note_on", ["number": number, "value": value]) }
    /// "Note off {number}, velocity {value}": midi_monitor: a line.
    public static func midiNoteOff(number: String, value: String) -> String { words("midi_note_off", ["number": number, "value": value]) }
    /// "Pressure on {number}: {value}": midi_monitor: a line.
    public static func midiPolyPressure(number: String, value: String) -> String { words("midi_poly_pressure", ["number": number, "value": value]) }
    /// "Control {number}: {value}": midi_monitor: a line.
    public static func midiControl(number: String, value: String) -> String { words("midi_control", ["number": number, "value": value]) }
    /// "Program {number}": midi_monitor: a line.
    public static func midiProgram(number: String) -> String { words("midi_program", ["number": number]) }
    /// "Pressure {value}": midi_monitor: a line.
    public static func midiPressure(value: String) -> String { words("midi_pressure", ["value": value]) }
    /// "Bend {value}": midi_monitor: a line.
    public static func midiBend(value: String) -> String { words("midi_bend", ["value": value]) }
    /// "Clock": midi_monitor: a line.
    public static var midiClock: String { words("midi_clock") }
    /// "Start": midi_monitor: a line.
    public static var midiStart: String { words("midi_start") }
    /// "Continue": midi_monitor: a line.
    public static var midiContinue: String { words("midi_continue") }
    /// "Stop": midi_monitor: a line.
    public static var midiStop: String { words("midi_stop") }
    /// "Other": midi_monitor: a line.
    public static var midiOther: String { words("midi_other") }
    /// "System exclusive, {n} bytes": midi_monitor: a line.
    public static func midiSysex(n: String) -> String { words("midi_sysex", ["n": n]) }
    /// "ch {channel}": midi_monitor: a line, after what it is.
    public static func midiChannel(channel: String) -> String { words("midi_channel", ["channel": channel]) }
    /// "{before}, {after}": parts of one thing that are read out after each other, from the first on: what stat has, a moment of timeline, a row with its detail and value.
    public static func joined(before: String, after: String) -> String { words("joined", ["before": before, "after": after]) }
    /// "{before}. {after}": the same for what are sentences of their own: the title and the text of dialog, alert, card and empty.
    public static func sentences(before: String, after: String) -> String { words("sentences", ["before": before, "after": after]) }
    /// "{before} {after}": the same if the first ends with a . ! ? or : of its own.
    public static func sentencesAfterAMark(before: String, after: String) -> String { words("sentences_after_a_mark", ["before": before, "after": after]) }
    /// "up {change}": stat with an arrow up.
    public static func upBy(change: String) -> String { words("up_by", ["change": change]) }
    /// "down {change}": stat with an arrow down.
    public static func downBy(change: String) -> String { words("down_by", ["change": change]) }
    /// "peak {peak}": level_meter, after its value.
    public static func peak(peak: String) -> String { words("peak", ["peak": peak]) }
    /// "{value}, between {low} and {high}": range_bar while the value is within what is usual.
    public static func between(value: String, low: String, high: String) -> String { words("between", ["value": value, "low": low, "high": high]) }
    /// "{value}, below {low}": range_bar while it is less.
    public static func below(value: String, low: String) -> String { words("below", ["value": value, "low": low]) }
    /// "{value}, above {high}": range_bar while it is more.
    public static func above(value: String, high: String) -> String { words("above", ["value": value, "high": high]) }
    /// "open": accordion while it shows what is in it.
    public static var isOpen: String { words("is_open") }
    /// "closed": accordion while it doesn't.
    public static var isClosed: String { words("is_closed") }
    /// "Changed": the dot of what wasn't sent yet.
    public static var changed: String { words("changed") }
    /// "Busy": a button that is loading.
    public static var busy: String { words("busy") }
    /// "Loading": spinner and skeleton.
    public static var loading: String { words("loading") }
    /// "Show": secret_field's eye while the text is hidden.
    public static var show: String { words("show") }
    /// "Hide": secret_field's eye while the text shows.
    public static var hide: String { words("hide") }
    /// "Signal": signal.
    public static var signal: String { words("signal") }
    /// "not known": everything that shows or sets a value, while nobody knows it: what a sensor says, a point of a chart, a fader, a toggle. On the screen the value is two hyphens then. Words of sensors that stand alone on the screen begin with a capital there.
    public static var notKnown: String { words("not_known") }
    /// "just now": how old a value is: less than a second.
    public static var justNow: String { words("just_now") }
    /// "{time} ago": how old a value is. The time is a length of time in words, by its largest unit.
    public static func ago(time: String) -> String { words("ago", ["time": time]) }
    /// "Set to zero": a button of level and axes.
    public static var setZero: String { words("set_zero") }
    /// "Calibrate": a button of compass and air_quality, that has to be held.
    public static var calibrate: String { words("calibrate") }
    /// "level": level while it is as good as level, and attitude with neither pitch nor roll.
    public static var isLevel: String { words("is_level") }
    /// "{angle} higher at the right": level.
    public static func higherRight(angle: String) -> String { words("higher_right", ["angle": angle]) }
    /// "{angle} higher at the left": level.
    public static func higherLeft(angle: String) -> String { words("higher_left", ["angle": angle]) }
    /// "{angle} higher at the top": level with two axes: the side away from who looks at it.
    public static func higherTop(angle: String) -> String { words("higher_top", ["angle": angle]) }
    /// "{angle} higher at the bottom": the same for the near side.
    public static func higherBottom(angle: String) -> String { words("higher_bottom", ["angle": angle]) }
    /// "nose up {angle}": attitude.
    public static func noseUp(angle: String) -> String { words("nose_up", ["angle": angle]) }
    /// "nose down {angle}": attitude.
    public static func noseDown(angle: String) -> String { words("nose_down", ["angle": angle]) }
    /// "rolled right {angle}": attitude.
    public static func rolledRight(angle: String) -> String { words("rolled_right", ["angle": angle]) }
    /// "rolled left {angle}": attitude.
    public static func rolledLeft(angle: String) -> String { words("rolled_left", ["angle": angle]) }
    /// "heading {n} degrees, {point}": compass.
    public static func heading(n: String, point: String) -> String { words("heading", ["n": n, "point": point]) }
    /// "target {n} degrees": compass with a target.
    public static func targetAt(n: String) -> String { words("target_at", ["n": n]) }
    /// "{angle} to the right": compass: how far to turn to its target.
    public static func toTheRight(angle: String) -> String { words("to_the_right", ["angle": angle]) }
    /// "{angle} to the left": the same the other way.
    public static func toTheLeft(angle: String) -> String { words("to_the_left", ["angle": angle]) }
    /// "straight on": compass when it points to its target.
    public static var straightOn: String { words("straight_on") }
    /// "north": a point of the compass: compass, wind.
    public static var north: String { words("north") }
    /// "north-northeast": a point of the compass: compass, wind.
    public static var northNortheast: String { words("north_northeast") }
    /// "northeast": a point of the compass: compass, wind.
    public static var northeast: String { words("northeast") }
    /// "east-northeast": a point of the compass: compass, wind.
    public static var eastNortheast: String { words("east_northeast") }
    /// "east": a point of the compass: compass, wind.
    public static var east: String { words("east") }
    /// "east-southeast": a point of the compass: compass, wind.
    public static var eastSoutheast: String { words("east_southeast") }
    /// "southeast": a point of the compass: compass, wind.
    public static var southeast: String { words("southeast") }
    /// "south-southeast": a point of the compass: compass, wind.
    public static var southSoutheast: String { words("south_southeast") }
    /// "south": a point of the compass: compass, wind.
    public static var south: String { words("south") }
    /// "south-southwest": a point of the compass: compass, wind.
    public static var southSouthwest: String { words("south_southwest") }
    /// "southwest": a point of the compass: compass, wind.
    public static var southwest: String { words("southwest") }
    /// "west-southwest": a point of the compass: compass, wind.
    public static var westSouthwest: String { words("west_southwest") }
    /// "west": a point of the compass: compass, wind.
    public static var west: String { words("west") }
    /// "west-northwest": a point of the compass: compass, wind.
    public static var westNorthwest: String { words("west_northwest") }
    /// "northwest": a point of the compass: compass, wind.
    public static var northwest: String { words("northwest") }
    /// "north-northwest": a point of the compass: compass, wind.
    public static var northNorthwest: String { words("north_northwest") }
    /// "N": the same as letters: compass, wind, position.
    public static var northShort: String { words("north_short") }
    /// "NNE": the same as letters: compass, wind, position.
    public static var northNortheastShort: String { words("north_northeast_short") }
    /// "NE": the same as letters: compass, wind, position.
    public static var northeastShort: String { words("northeast_short") }
    /// "ENE": the same as letters: compass, wind, position.
    public static var eastNortheastShort: String { words("east_northeast_short") }
    /// "E": the same as letters: compass, wind, position.
    public static var eastShort: String { words("east_short") }
    /// "ESE": the same as letters: compass, wind, position.
    public static var eastSoutheastShort: String { words("east_southeast_short") }
    /// "SE": the same as letters: compass, wind, position.
    public static var southeastShort: String { words("southeast_short") }
    /// "SSE": the same as letters: compass, wind, position.
    public static var southSoutheastShort: String { words("south_southeast_short") }
    /// "S": the same as letters: compass, wind, position.
    public static var southShort: String { words("south_short") }
    /// "SSW": the same as letters: compass, wind, position.
    public static var southSouthwestShort: String { words("south_southwest_short") }
    /// "SW": the same as letters: compass, wind, position.
    public static var southwestShort: String { words("southwest_short") }
    /// "WSW": the same as letters: compass, wind, position.
    public static var westSouthwestShort: String { words("west_southwest_short") }
    /// "W": the same as letters: compass, wind, position.
    public static var westShort: String { words("west_short") }
    /// "WNW": the same as letters: compass, wind, position.
    public static var westNorthwestShort: String { words("west_northwest_short") }
    /// "NW": the same as letters: compass, wind, position.
    public static var northwestShort: String { words("northwest_short") }
    /// "NNW": the same as letters: compass, wind, position.
    public static var northNorthwestShort: String { words("north_northwest_short") }
    /// "{name} {value}": one of several values that are read out: axes, power_meter, donut, usage_bar, and a point of a line_chart with several lines.
    public static func nameAndValue(name: String, value: String) -> String { words("name_and_value", ["name": name, "value": value]) }
    /// "in all {value}": axes: how much it is, whichever way.
    public static func inAll(value: String) -> String { words("in_all", ["value": value]) }
    /// "feels like {value}": thermometer.
    public static func feelsLike(value: String) -> String { words("feels_like", ["value": value]) }
    /// "dew point {value}": hygrometer with a temperature.
    public static func dewPoint(value: String) -> String { words("dew_point", ["value": value]) }
    /// "dry": hygrometer. A word of humidity_zones().
    public static var dry: String { words("dry") }
    /// "comfortable": hygrometer. A word of humidity_zones().
    public static var comfortable: String { words("comfortable") }
    /// "humid": hygrometer. A word of humidity_zones().
    public static var humid: String { words("humid") }
    /// "rising very rapidly": barometer: how the pressure changes.
    public static var risingVeryRapidly: String { words("rising_very_rapidly") }
    /// "rising quickly": barometer: how the pressure changes.
    public static var risingQuickly: String { words("rising_quickly") }
    /// "rising": barometer: how the pressure changes.
    public static var rising: String { words("rising") }
    /// "rising slowly": barometer: how the pressure changes.
    public static var risingSlowly: String { words("rising_slowly") }
    /// "steady": barometer: how the pressure changes.
    public static var steady: String { words("steady") }
    /// "falling slowly": barometer: how the pressure changes.
    public static var fallingSlowly: String { words("falling_slowly") }
    /// "falling": barometer: how the pressure changes.
    public static var falling: String { words("falling") }
    /// "falling quickly": barometer: how the pressure changes.
    public static var fallingQuickly: String { words("falling_quickly") }
    /// "falling very rapidly": barometer: how the pressure changes.
    public static var fallingVeryRapidly: String { words("falling_very_rapidly") }
    /// "{change} in {n} hours": barometer, after how it changes.
    public static func inHours(change: String, n: String) -> String { words("in_hours", ["change": change, "n": n]) }
    /// "At sea level": altimeter, over the pressure that it is set to.
    public static var reference: String { words("reference") }
    /// "{value} at sea level": altimeter without on_reference, and when it is read out.
    public static func referenceIs(value: String) -> String { words("reference_is", ["value": value]) }
    /// "CO2": air_quality without a label.
    public static var co2: String { words("co2") }
    /// "VOC index": air_quality without a label.
    public static var vocIndex: String { words("voc_index") }
    /// "PM2.5": air_quality without a label.
    public static var particles: String { words("particles") }
    /// "good": air_quality. A word of air_zones().
    public static var good: String { words("good") }
    /// "fair": air_quality. A word of air_zones().
    public static var fair: String { words("fair") }
    /// "poor": air_quality. A word of air_zones().
    public static var poor: String { words("poor") }
    /// "as usual, or less": air_quality with the VOC index: up to its average.
    public static var asUsual: String { words("as_usual") }
    /// "more than usual": the same above that.
    public static var moreThanUsual: String { words("more_than_usual") }
    /// "Light": light_level without a label.
    public static var light: String { words("light") }
    /// "UV index": light_level without a label.
    public static var uvIndex: String { words("uv_index") }
    /// "low": light_level with the UV index.
    public static var uvLow: String { words("uv_low") }
    /// "moderate": light_level with the UV index.
    public static var uvModerate: String { words("uv_moderate") }
    /// "high": light_level with the UV index.
    public static var uvHigh: String { words("uv_high") }
    /// "very high": light_level with the UV index.
    public static var uvVeryHigh: String { words("uv_very_high") }
    /// "extreme": light_level with the UV index.
    public static var uvExtreme: String { words("uv_extreme") }
    /// "pitch black": light_level with lux.
    public static var pitchBlack: String { words("pitch_black") }
    /// "very dark": light_level with lux.
    public static var veryDark: String { words("very_dark") }
    /// "dark indoors": light_level with lux.
    public static var darkIndoors: String { words("dark_indoors") }
    /// "dim indoors": light_level with lux.
    public static var dimIndoors: String { words("dim_indoors") }
    /// "normal indoors": light_level with lux.
    public static var normalIndoors: String { words("normal_indoors") }
    /// "bright indoors": light_level with lux.
    public static var brightIndoors: String { words("bright_indoors") }
    /// "dim outdoors": light_level with lux.
    public static var dimOutdoors: String { words("dim_outdoors") }
    /// "cloudy outdoors": light_level with lux.
    public static var cloudyOutdoors: String { words("cloudy_outdoors") }
    /// "direct sunlight": light_level with lux.
    public static var directSunlight: String { words("direct_sunlight") }
    /// "calm": wind. A word of the Beaufort scale.
    public static var calm: String { words("calm") }
    /// "light air": wind. A word of the Beaufort scale.
    public static var lightAir: String { words("light_air") }
    /// "light breeze": wind. A word of the Beaufort scale.
    public static var lightBreeze: String { words("light_breeze") }
    /// "gentle breeze": wind. A word of the Beaufort scale.
    public static var gentleBreeze: String { words("gentle_breeze") }
    /// "moderate breeze": wind. A word of the Beaufort scale.
    public static var moderateBreeze: String { words("moderate_breeze") }
    /// "fresh breeze": wind. A word of the Beaufort scale.
    public static var freshBreeze: String { words("fresh_breeze") }
    /// "strong breeze": wind. A word of the Beaufort scale.
    public static var strongBreeze: String { words("strong_breeze") }
    /// "near gale": wind. A word of the Beaufort scale.
    public static var nearGale: String { words("near_gale") }
    /// "gale": wind. A word of the Beaufort scale.
    public static var gale: String { words("gale") }
    /// "strong gale": wind. A word of the Beaufort scale.
    public static var strongGale: String { words("strong_gale") }
    /// "storm": wind. A word of the Beaufort scale.
    public static var storm: String { words("storm") }
    /// "violent storm": wind. A word of the Beaufort scale.
    public static var violentStorm: String { words("violent_storm") }
    /// "hurricane": wind. A word of the Beaufort scale.
    public static var hurricane: String { words("hurricane") }
    /// "from the {point}": wind: where it comes from.
    public static func fromThe(point: String) -> String { words("from_the", ["point": point]) }
    /// "gusts {value}": wind.
    public static func gusts(value: String) -> String { words("gusts", ["value": value]) }
    /// "nearly empty": battery up to 10 percent.
    public static var batteryEmpty: String { words("battery_empty") }
    /// "low": battery up to 20 percent.
    public static var batteryLow: String { words("battery_low") }
    /// "charging": battery.
    public static var charging: String { words("charging") }
    /// "{time} until full": battery while it is charging. Otherwise it is time_left.
    public static func timeToFull(time: String) -> String { words("time_to_full", ["time": time]) }
    /// "voltage": power_meter.
    public static var voltage: String { words("voltage") }
    /// "current": power_meter.
    public static var current: String { words("current") }
    /// "power": power_meter.
    public static var power: String { words("power") }
    /// "energy": power_meter.
    public static var energy: String { words("energy") }
    /// "Reset": power_meter's button for its energy, that has to be held.
    public static var reset: String { words("reset") }
    /// "no fix": position while it is looking for satellites.
    public static var noFix: String { words("no_fix") }
    /// "2D fix": position with enough satellites to say where it is, and not how high.
    public static var fix2d: String { words("fix_2d") }
    /// "3D fix": position.
    public static var fix3d: String { words("fix_3d") }
    /// "{n} satellites": position.
    public static func satellites(n: String) -> String { words("satellites", ["n": n]) }
    /// "{degrees} {point}": position: a latitude or a longitude.
    public static func place(degrees: String, point: String) -> String { words("place", ["degrees": degrees, "point": point]) }
    /// "{degrees} {point}": position: where it goes.
    public static func course(degrees: String, point: String) -> String { words("course", ["degrees": degrees, "point": point]) }
    /// "{value} high": position: how high it is.
    public static func high(value: String) -> String { words("high", ["value": value]) }
    /// "near": distance.
    public static var near: String { words("near") }
    /// "out of range": distance: farther away than the sensor can see, or nearer.
    public static var outOfRange: String { words("out_of_range") }
    /// "somebody": presence.
    public static var somebody: String { words("somebody") }
    /// "nobody": presence.
    public static var nobody: String { words("nobody") }
    /// "since {time}": presence. The time is written by the app.
    public static func since(time: String) -> String { words("since", ["time": time]) }
    /// "{amount} of {all}": tank and usage_bar: how much of all there is.
    public static func amountOf(amount: String, all: String) -> String { words("amount_of", ["amount": amount, "all": all]) }
    /// "Tare": scale's button.
    public static var tare: String { words("tare") }
    /// "stable": scale when the weight doesn't change any more.
    public static var stable: String { words("stable") }
    /// "settling": scale before that.
    public static var settling: String { words("settling") }
    /// "too heavy": scale beyond what it can carry.
    public static var tooHeavy: String { words("too_heavy") }
    /// "tare {value}": scale: the tare that was taken away.
    public static func tareOf(value: String) -> String { words("tare_of", ["value": value]) }
    /// "{n} beats per minute": pulse.
    public static func beats(n: String) -> String { words("beats", ["n": n]) }
    /// "bpm": pulse: the same as a unit.
    public static var bpm: String { words("bpm") }
    /// "oxygen": pulse, below the oxygen in the blood.
    public static var oxygen: String { words("oxygen") }
    /// "oxygen {value}": the same when it is read out.
    public static func oxygenIs(value: String) -> String { words("oxygen_is", ["value": value]) }
    /// "not on a finger": pulse while there is nothing to measure.
    public static var notWorn: String { words("not_worn") }
    /// "measuring": pulse while it is worn and there is no value yet.
    public static var measuring: String { words("measuring") }
    /// "{n} of {all} bars": signal: its strength.
    public static func barsOf(n: String, all: String) -> String { words("bars_of", ["n": n, "all": all]) }
    /// "{rank} of {suit}": what a playing card is called: playing_card, card_hand, card_pile.
    public static func cardName(rank: String, suit: String) -> String { words("card_name", ["rank": rank, "suit": suit]) }
    /// "Ace": the rank of a card, in card_name.
    public static var rankAce: String { words("rank_ace") }
    /// "Two": the same.
    public static var rank2: String { words("rank_2") }
    /// "Three": the same.
    public static var rank3: String { words("rank_3") }
    /// "Four": the same.
    public static var rank4: String { words("rank_4") }
    /// "Five": the same.
    public static var rank5: String { words("rank_5") }
    /// "Six": the same.
    public static var rank6: String { words("rank_6") }
    /// "Seven": the same.
    public static var rank7: String { words("rank_7") }
    /// "Eight": the same.
    public static var rank8: String { words("rank_8") }
    /// "Nine": the same.
    public static var rank9: String { words("rank_9") }
    /// "Ten": the same.
    public static var rank10: String { words("rank_10") }
    /// "Jack": the same.
    public static var rankJack: String { words("rank_jack") }
    /// "Queen": the same.
    public static var rankQueen: String { words("rank_queen") }
    /// "King": the same.
    public static var rankKing: String { words("rank_king") }
    /// "A": at the corners of a card. One letter or two. From 2 to 10 it is the number.
    public static var rankShortAce: String { words("rank_short_ace") }
    /// "J": at the corners of a card. One letter or two. From 2 to 10 it is the number.
    public static var rankShortJack: String { words("rank_short_jack") }
    /// "Q": at the corners of a card. One letter or two. From 2 to 10 it is the number.
    public static var rankShortQueen: String { words("rank_short_queen") }
    /// "K": at the corners of a card. One letter or two. From 2 to 10 it is the number.
    public static var rankShortKing: String { words("rank_short_king") }
    /// "spades": the suit of a card, in card_name.
    public static var suitSpades: String { words("suit_spades") }
    /// "hearts": the same.
    public static var suitHearts: String { words("suit_hearts") }
    /// "diamonds": the same.
    public static var suitDiamonds: String { words("suit_diamonds") }
    /// "clubs": the same.
    public static var suitClubs: String { words("suit_clubs") }
    /// "Joker": a black joker.
    public static var cardJoker: String { words("card_joker") }
    /// "Red joker": a red one.
    public static var cardJokerRed: String { words("card_joker_red") }
    /// "no card": a place for a card, to others.
    public static var cardNone: String { words("card_none") }
    /// "{card}, face up": a card that can be seen, to others.
    public static func cardUp(card: String) -> String { words("card_up", ["card": card]) }
    /// "a card, face down": one that can't. Never which one it is.
    public static var cardDown: String { words("card_down") }
    /// "{n} cards": card_hand and card_pile: how many there are.
    public static func cards(n: String) -> String { words("cards", ["n": n]) }
    /// "{n} cards face down": card_hand: those that can't be seen.
    public static func cardsDown(n: String) -> String { words("cards_down", ["n": n]) }
    /// "picked": card_hand: after a card that is.
    public static var cardPicked: String { words("card_picked") }
    /// "{card} on top": card_pile: the one on top, if it is face up, to others.
    public static func cardOnTop(card: String) -> String { words("card_on_top", ["card": card]) }
    /// "face down": card_pile: if it isn't, to others.
    public static var pileDown: String { words("pile_down") }
    /// "empty": card_pile without cards, to others.
    public static var pileEmpty: String { words("pile_empty") }
    /// "Hand": card_hand without a label, to others.
    public static var hand: String { words("hand") }
    /// "Pile": card_pile without a label, to others.
    public static var pile: String { words("pile") }
    /// "put back": card_hand: what takes a picked card back into the hand, to others.
    public static var partPutBack: String { words("part_put_back") }
}
