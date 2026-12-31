#pragma once

#include <vector>
#include "arxenal/arxenal.hpp"

// Which component can stand for one control of xlinx, or for several that are one thing, and with which of its options an app may ask for it. run.sh components takes this into components.json, and says what doesn't fit: every component
// has to be here once, in shown() or in wholes(). Decided in 174 to 188, 207 and 288 of docs/catalogue-round-2.md
//
// `is` is a kind of control: action, toggle, choice, range, list, reading. Or it is why there is none, in a word:
//   container    it is for what is put into it
//   over         it lies over the page, or beside what it is about, and takes the hand by itself
//   either       it is one control, and an option that is no look says of which kind
//   repeats      it is as many controls as the app has rows, steps, notes or colours, and a part is there once
//   one_after_another   one of its controls is a list. That comes by itself once somebody opened it, and not beside the others
//   input_only   what a hand does there is an event, and no control says that
//   confirms     it asks a person to mean it. That is a promise, and a look is kept by one device and not by the next
//   typed        its value is of a type of its own, such as an address or a colour. A device takes it because of the type, and not because an app asked for a look. Also if its parts are controls besides: one of them is the whole. All of these are in typed() as well, with that type
//   measured     what it shows is measured, in a unit that it knows. A reading has any words for that
//   needs_more   it can't be drawn from what the control says, such as a bar without its end
//   message      something to know in between, and no control
//   nameless     it has no name, so a value in it would be one of nothing
//   decoration   nothing of it is said by a control
struct Shown {
    const char *name, *is;
    std::vector<const char *> looks{};          // Options that are looks and nothing else. All others an app can't ask for
    const char *note = nullptr;                 // Which controls of that kind it is for, if not for all, and what is good to know
    // Of a list
    const char *items = nullptr;                // The option that has them
    std::vector<const char *> of_item{};        // What of one of them is looks
    bool window = false;                        // It can do with those around the focus. Otherwise it needs them all
    int most = 0;                               // More than these are no good in it. Of a choice as well
    // Of a choice
    bool always_one = false;                    // One of its options is always seen as chosen, so a choice without one can't look like it
};

inline const std::vector<Shown> &shown()
{
    static const std::vector<Shown> all = {
        {"button", "action", {"variant", "tone"}},
        {"icon_button", "action", {"variant"}, "An action that has an icon. Its label isn't drawn."},
        {"playing_card", "action", {"card", "face_up"}, "One that lies face down doesn't say which one it is. Its label isn't drawn."},

        {"toggle", "toggle"},
        {"checkbox", "toggle"},
        {"chip", "toggle"},

        {.name = "segmented", .is = "choice", .note = "A few options with short names. Whether they fit says `fits`.", .most = arx::Segmented::MOST},
        {.name = "radio", .is = "choice", .most = arx::Radio::MOST},
        {.name = "tabs", .is = "choice", .note = "Its label isn't drawn.", .most = arx::Tabs::MOST},
        {.name = "bottom_bar", .is = "choice", .note = "A few options with short names, best each with an icon. Its label isn't drawn. Whether they fit says `fits`.", .most = arx::BottomBar::MOST},
        {.name = "wheel", .is = "choice", .note = "Something is always in its middle, so it is for a choice of which one is chosen.", .most = arx::Wheel::MOST, .always_one = true},

        {"slider", "range", {"fill"}},
        {"fader", "range", {"ruler", "tone", "fill"}},
        {"dial", "range", {"tone", "fill"}},
        {"number", "range"},
        {"rating", "range", {}, "A range from 0 to a few, in whole steps. Its label isn't drawn."},
        {"pager", "range", {}, "A range from 1 to how many there are, in whole steps. Its label isn't drawn."},

        {"reading", "reading", {"tone"}},
        {"stat", "reading"},
        {"sparkline", "reading", {"bars", "tone"}, "A reading with a number and a past. Neither its label nor its value is drawn."},
        {"qr_code", "reading", {}, "A text to scan, up to 271 bytes long. What it says can't be read there."},
        {"code_block", "reading", {"numbers"}, "A text."},

        {"list", "list", {}, nullptr, "item", {"icon", "tone"}, true, arx::List::MOST},
        {"radial", "list", {}, nullptr, "items", {"icon", "tone"}, false, arx::Radial::MOST},
        {"breadcrumb", "list", {}, "The way to the last item, which is where one is. Its label isn't drawn.", "path", {"icon"}, false, arx::Breadcrumb::MOST},
        {"swatches", "list", {}, "Each item says its colour.", "colors", {"color"}, false, arx::Swatches::MOST},
        {"log_view", "list", {}, "Lines, the oldest first. Nothing in it can be picked.", "lines", {}, false, arx::LogView::MOST},
        {"card_hand", "list", {"fan"}, "One that lies face down doesn't say which one it is.", "cards", {"card", "face_up"}, false, arx::CardHand::MOST},

        {"page", "container"}, {"card", "container"}, {"carousel", "container"}, {"accordion", "container"},

        {"dialog", "over"}, {"sheet", "over"}, {"popover", "over"}, {"chooser", "over"}, {"toast", "over"}, {"hint", "over"}, {"drawer", "over"},

        {"row", "either", {}, "An action or a toggle, by what is at its end."},

        {"cell_grid", "repeats", {}, "A toggle and a range for each cell. One alone is a cell."},
        {"table", "repeats", {}, "Rows of text. None of it is a control to others."},
        {"key_values", "repeats", {}, "As many readings as it has rows."},
        {"tree", "repeats", {}, "A list, and a toggle for each row that has others in it."},
        {"gradient_field", "repeats", {}, "A range and an action for each colour."},
        {"step_sequencer", "repeats"}, {"piano_roll", "repeats"}, {"clip_grid", "repeats"},

        {"select", "one_after_another", {}, "An action and the list that it chooses from. For a choice there are segmented, radio, tabs and wheel."},
        {"combo_box", "one_after_another", {}, "As select."},
        {"menu", "one_after_another", {}, "An action and the list that it opens."},
        {"transfer_list", "one_after_another", {}, "Two lists, and what goes from one to the other is in both of them."},
        {"reorder_list", "one_after_another", {}, "A list, and two actions that have to be told which of its items."},
        {"tag_field", "one_after_another", {}, "Actions that take a text, and a list of what is there."},
        {"xy_field", "one_after_another", {}, "What it moves is chosen from lists. With `can_choose` off it has none, and that is what an app's `pad` is drawn with: it has a name, a scale and a unit for each way."},

        {"pin_pad", "input_only"}, {"keypad", "input_only"}, {"keyboard", "input_only"},
        {"keys", "input_only", {}, "Its notes are events. The range that it offers is only which octave it shows."},
        {"mpe_keys", "input_only", {}, "As keys."},
        {"xyz_surface", "input_only", {}, "Its touches are events. What it offers besides is its mode, and one of as many faders or pads as the app has."},

        {"hold_to_confirm", "confirms"}, {"slide_to_confirm", "confirms"}, {"read_first", "confirms"},

        {"text_field", "typed"}, {"secret_field", "typed"}, {"unseen_field", "typed", {}, "The value is never told to a device, so this is for a text that says only that there is one."}, {"search_field", "typed"}, {"code_field", "typed"}, {"hex_field", "typed"},
        {"ipv6_field", "typed"}, {"mac_field", "typed"}, {"host_field", "typed"},
        {"prefix_field", "typed", {}, "A range, but always from 0 to 32 or to 128, whatever the control says."},
        {"mask_field", "typed", {}, "As prefix_field."},
        {"port_field", "typed", {}, "A range, but always up to 65535."},
        {"color_field", "typed"}, {"color_well", "typed"},
        {"alpha_slider", "typed", {}, "A range, but always from 0 to 100, and of a colour that no range says."},
        {"calendar", "typed", {}, "A list, but its items are days."},
        {"clock", "typed"},
        {"date_field", "typed", {}, "The whole date is an action that takes a text. Its parts lead there, and how many days there are goes by the month."},
        {"date_range", "typed", {}, "As date_field, with two dates."},
        {"time_field", "typed", {}, "As date_field. Its parts are what a time_picker has as wheels, and that is several controls."},
        {"date_picker", "typed", {}, "As date_field."},
        {"duration_field", "typed", {}, "As date_field, with a length of time."},
        {"ipv4_field", "typed", {}, "The whole address is an action that takes a text."},
        {"cidr_field", "typed", {}, "As ipv4_field."},
        {"note_field", "typed", {}, "The note is an action that takes a text such as C#3."},
        {"scale_chooser", "typed", {}, "The scale is an action that takes a text such as Bb dorian."},

        {"level", "measured"}, {"attitude", "measured"}, {"compass", "measured"}, {"axes", "measured"}, {"thermometer", "measured"}, {"hygrometer", "measured"}, {"barometer", "measured"},
        {"altimeter", "measured"}, {"air_quality", "measured"}, {"light_level", "measured"}, {"wind", "measured"}, {"battery", "measured"}, {"power_meter", "measured"}, {"position", "measured"},
        {"distance", "measured"}, {"presence", "measured"}, {"tank", "measured"}, {"scale", "measured"}, {"pulse", "measured"}, {"signal", "measured"},

        {"progress", "needs_more"}, {"progress_ring", "needs_more"}, {"gauge", "needs_more"}, {"level_meter", "needs_more"}, {"range_bar", "needs_more"}, {"donut", "needs_more"}, {"usage_bar", "needs_more"},
        {"line_chart", "needs_more", {}, "A list, but no item says a number."},
        {"bar_chart", "needs_more", {}, "As line_chart."},
        {"scope", "needs_more"}, {"spectrum", "needs_more"}, {"stereo_meter", "needs_more"}, {"note_lanes", "needs_more"},
        {"midi_monitor", "needs_more", {}, "A list, but no item says a message. As lines they are a log_view."},
        {"card_pile", "needs_more", {}, "An action, but none says how many there are, and without that it would show an empty place."},
        {"network_row", "needs_more", {}, "An action, but none says how strong it is or that it has a lock."},
        {"stepper", "needs_more", {}, "A range and a choice, but no option of a choice says what its unit is worth."},
        {"waveform", "needs_more", {}, "Its marks are ranges, but none says what the sound looks like that they lie on."},
        {"now_playing", "needs_more", {}, "A transport and a range, but none says what is playing, by whom, and its picture. The buttons alone are a transport."},
        {"timeline", "needs_more"}, {"steps", "needs_more"}, {"step_progress", "needs_more"}, {"dots", "needs_more"}, {"countdown", "needs_more"}, {"stopwatch", "needs_more"},

        {"alert", "message"}, {"empty", "message"},

        {"badge", "nameless"}, {"badge_row", "nameless"}, {"status_dot", "nameless"}, {"text", "nameless"}, {"marquee", "nameless"},

        {"avatar", "decoration"}, {"section", "decoration"}, {"divider", "decoration"}, {"spinner", "decoration"}, {"skeleton", "decoration"},
    };
    return all;
}

// Where a component has ends of its own for a part, so that only a range with these can be drawn by it
struct ShownWay {
    std::vector<std::pair<float, float>> ends{};        // One of these
    float step = 1;                             // The least that a hand sets there: a step of the control goes into it a whole number of times
    bool takes_step = false;                    // Or the component has an option for it, and any step will do
    float times = 1;                            // One of the control's is so much in the component
    const char *unit = nullptr;                 // What the component says besides the number. The control has to have the same
};

// One of the controls that a component is made of
struct ShownPart {
    const char *name;                           // The component's own word for it
    const char *kind;
    bool optional = false;                      // The component is there without it
    const char *of = nullptr;                   // What its id ends with, if not in "-" and its name
    const char *says = nullptr;                 // The option that takes the app's own words for it. With these it is a place, and has any ends. Of another component where that is what draws it: "xy_field.targets.says"
    ShownWay way{};
    const char *same_as = nullptr;              // It has the ends, the steps and the unit of this one
    int since = 0;                              // The catalogue that brought it, where the component is older
    bool writes = false;                        // The component writes its value itself, at the latest when it has the mark, in every layout and skin and at every size but on a tiny screen. So nobody has to write it again
    const char *takes_unit = nullptr;           // The option that takes the control's unit, which is written as it is given
    bool names = false;                         // The component writes what the part is called, in words and as `writes` says. A letter that stands for it is none
};

// A component that several controls are together, each as one of its parts. All of them are here once: with a part that is there as often as an app likes it is one that `repeats`
struct ShownTogether {
    const char *name;
    std::vector<ShownPart> parts;
    std::vector<const char *> looks{};
    const char *note = nullptr;                 // Which controls it is for, what it doesn't draw, and what of it an app can't ask for
};

inline const std::vector<ShownTogether> &wholes()
{
    static const std::vector<ShownTogether> all = {
        {"envelope", {{.name = "attack", .kind = "range", .says = "stages.time_says", .writes = true, .names = true}, {.name = "hold", .kind = "range", .optional = true, .says = "stages.time_says", .writes = true, .names = true}, {.name = "decay", .kind = "range", .optional = true, .says = "stages.time_says", .writes = true, .names = true}, {.name = "sustain", .kind = "range", .optional = true, .says = "stages.level_says", .writes = true, .names = true}, {.name = "release", .kind = "range", .optional = true, .says = "stages.time_says", .writes = true, .names = true}}, {"tone"},
         "Stages with other names, the level of a stage that has a time, and how each bends have no part."},
        {"pad", {{.name = "x", .kind = "range", .says = "xy_field.targets.says", .writes = true, .takes_unit = "xy_field.targets.unit"}, {.name = "y", .kind = "range", .says = "xy_field.targets.says", .writes = true, .takes_unit = "xy_field.targets.unit"}}, {},
         "Two ranges of any kind. Where they have other steps, scales or units from each other, which `pad` has no option for, a device draws it with `xy_field` and `can_choose` off."},
        {"range_slider", {{.name = "low", .kind = "range", .says = "low_says", .writes = true, .takes_unit = "unit"}, {.name = "high", .kind = "range", .says = "high_says", .same_as = "low", .writes = true, .takes_unit = "unit"}}, {}, "Two ranges on one track: both have the ends, the step and the unit of all of it. What they are at is written beside its label, so give it one."},
        {"mixer_strip", {{"pan", "range", true, nullptr, "pan_says"}, {"mute", "toggle", true}, {"solo", "toggle", true}, {"arm", "toggle", true}, {.name = "level", .kind = "range", .says = "level_says", .writes = true, .takes_unit = "level_unit"}}, {"tone"},
         "Its meter has no part, as it is no control to others. Its pan is written in the knob as long as that has room for it."},
        {"transport", {{"previous", "action", true}, {"play", "toggle"}, {"next", "action", true}, {"stop", "action", true}, {"record", "toggle", true}, {"loop", "toggle", true}, {"metronome", "toggle", true}, {.name = "tempo", .kind = "range", .optional = true, .says = "tempo_says", .writes = true, .takes_unit = "tempo_unit"}}, {},
         "Its label isn't drawn. The position has no part, and neither have the ends of the loop: they are there both or not at all, and in ticks."},

        {"cell", {{"on", "toggle", false, ""}, {"amount", "range", false, nullptr, "amount_says", {{{0, 100}}, 1, true, 0.01f, "%"}}}, {"tone", "color"}, "One that is momentary is an action, and a button does that."},
        {"time_picker", {{.name = "hour", .kind = "range", .way = {{{0, 23}}}, .writes = true}, {.name = "minute", .kind = "range", .way = {{{0, 59}}, 1, true}, .writes = true}, {.name = "second", .kind = "range", .optional = true, .way = {{{0, 59}}}, .since = 15, .writes = true}}, {}, "The hour from 0 to 23, the minute and the second from 0 to 59, in whole steps. Without a second there is no wheel for it. Its label isn't drawn."},
        {"weekdays", {{"monday", "toggle"}, {"tuesday", "toggle"}, {"wednesday", "toggle"}, {"thursday", "toggle"}, {"friday", "toggle"}, {"saturday", "toggle"}, {"sunday", "toggle"}}},
        {"channels", {{.name = "red", .kind = "range", .way = {{{0, 255}}}, .writes = true}, {.name = "green", .kind = "range", .way = {{{0, 255}}}, .writes = true}, {.name = "blue", .kind = "range", .way = {{{0, 255}}}, .writes = true}, {.name = "alpha", .kind = "range", .optional = true, .way = {{{0, 100}}}, .writes = true}}, {}, "Each colour from 0 to 255, and alpha from 0 to 100, in whole steps. By hue it is a color_picker."},
        {"color_picker", {{"hue", "range", false, nullptr, nullptr, {{{0, 359}, {0, 360}}}}, {"saturation", "range", true, nullptr, nullptr, {{{0, 100}}}}, {"light", "range", false, nullptr, nullptr, {{{0, 100}}}}, {"alpha", "range", true, nullptr, nullptr, {{{0, 100}}}}}, {"empty_middle"},
         "The hue from 0 to 359, the others from 0 to 100, in whole steps. What it writes in its middle goes by how much room is there. Its square has other parts, so nobody can ask for a layout."},
    };
    return all;
}

// A word that a field of xlinx can have beside its value, and the option that takes it
struct ShownTake {
    const char *word;
    const char *option = nullptr;               // Called the same if left out
    bool turned_round = false;                  // The option is on where the field hasn't got the word, or has the first of `only`
    std::vector<int> only{};                    // A number that has to be one of these. The option is a switch between the two, one of two words, or a number itself
    const char *before = nullptr;               // The option that said it the other way round before there was this one. The component could do it since then
    std::vector<int> more{};                    // And one of these since there is the option that is here now
    bool number = false;                        // How many of something, and no value of the type
};

// A component whose value has a type of its own. All that are `typed` in shown() are here once. Decided in 217 to 230, 264 to 270 and 324 to 327 of docs/catalogue-round-2.md
struct ShownTyped {
    const char *name;
    const char *type;                           // The one of xlinx that it is for, by its name there. Or nullptr: there is none yet, and
    const char *needs = nullptr;                // it would take one of this name
    const char *form = nullptr;                 // What is written like this can be one: a regular expression for all of the text, the same for all of a type. Whether it is one says the component
    // What it can hold by itself, whatever the app says: from and to, in that form, or so many letters
    const char *least = nullptr, *most = nullptr;
    int most_letters = 0;
    const char *gives = nullptr;                // What its value is in the kit, if that is no text: "seconds" or "number". Whoever sends it writes it as `form` says
    std::vector<ShownTake> takes{};             // What of a field's words it goes by. With any other it would let somebody enter what the app refuses
    bool empty = false;                         // It can show that there is none
    bool shows = true;                          // It says what its value is
    const char *rows = nullptr;                 // Of wholes(): what makes rows of numbers of it where there is only a dial. Its own `parts` do, if they are numbers
    std::vector<const char *> looks{};          // As in Shown
    const char *note = nullptr;
    int unknown = 0;                            // The catalogue since which it can show that nobody knows it. 0: it can't
    const char *only_if = nullptr;              // It is only for a field that has this word, and no other of its type is for one that has it
    const char *ends = nullptr;                 // How its `first` and `last` are written, if that isn't its own form
    const char *without_first = nullptr, *without_last = nullptr;       // How far it goes where the field says none
    bool begins_with_one = false;               // Where there has to be one it begins with one of its own. So it isn't for a field that has none yet and may not stay like that
};

inline const std::vector<ShownTyped> &typed()
{
    static constexpr const char *TEXT = "^[^\\x00-\\x1f\\x7f-\\x9f]*$", *COLOR = "^#[0-9a-f]{6}([0-9a-f]{2})?$", *DATE = "^[0-9]{4}-[0-9]{2}-[0-9]{2}$";
    static const ShownTake MAX_LENGTH = {.word = "max_length", .number = true}, EMPTY = {"empty", "allow_empty"}, NOT_REQUIRED = {.word = "empty", .option = "allow_empty", .before = "required"};         // Letters could be none before, by the other word
    static constexpr const char *TIME = "^([01][0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$";
    static constexpr int NOW = 17, PICKERS = 18;            // The round that told none and what nobody knows apart, and the one that did it for pickers
    static constexpr const char *V4 = "^[0-9]{1,3}(\\.[0-9]{1,3}){3}$";
    static constexpr const char *FIRST_DAY = "0001-01-01", *LAST_DAY = "9999-12-31";
    static const std::vector<ShownTyped> all = {
        {.name = "text_field", .type = "text", .form = TEXT, .most_letters = 200, .takes = {MAX_LENGTH, NOT_REQUIRED}, .empty = true, .note = "It could hold more: whoever draws it gives it 200 as `max_length`.", .unknown = NOW},
        {.name = "search_field", .type = "text", .form = TEXT, .most_letters = 200, .takes = {MAX_LENGTH, NOT_REQUIRED}, .empty = true, .note = "As text_field. Its list is another control.", .unknown = NOW},
        {.name = "unseen_field", .type = "text", .form = TEXT, .most_letters = 200, .takes = {MAX_LENGTH, EMPTY}, .empty = true, .shows = false, .note = "For a text that is `private`: its value never comes to the device, only that there is one, and its `mark`.", .unknown = NOW, .only_if = "private"},
        {.name = "color_field", .type = "color", .form = COLOR, .takes = {{"alpha"}, EMPTY}, .empty = true, .rows = "color_picker", .note = "Its own parts are six digits, or eight.", .unknown = NOW},
        {.name = "color_well", .type = "color", .form = COLOR, .takes = {{"alpha"}, EMPTY}, .empty = true, .rows = "color_picker", .note = "Each step in its picker is told at once.", .unknown = PICKERS, .begins_with_one = true},
        {.name = "date_field", .type = "date", .form = DATE, .least = FIRST_DAY, .most = LAST_DAY, .takes = {{"first"}, {"last"}, EMPTY}, .empty = true, .unknown = NOW},
        {.name = "time_field", .type = "time", .form = TIME, .least = "00:00", .most = "23:59:59", .takes = {{"first"}, {"last"}, {.word = "step", .only = {1, 60}}, EMPTY}, .empty = true, .rows = "time_picker", .note = "A value has seconds or it hasn't, and that never changes here. `first` and `last` are of one day: a night isn't one time.", .unknown = NOW},
        {.name = "date_picker", .type = "date", .form = DATE, .least = FIRST_DAY, .most = LAST_DAY, .takes = {{"first"}, {"last"}, EMPTY}, .empty = true, .unknown = PICKERS, .without_first = "1900-01-01", .without_last = "2099-12-31", .begins_with_one = true},
        {.name = "calendar", .type = "date", .form = DATE, .least = FIRST_DAY, .most = LAST_DAY, .takes = {{"first"}, {"last"}, EMPTY}, .empty = true, .unknown = PICKERS, .begins_with_one = true},
        {.name = "clock", .type = "time", .form = TIME, .least = "00:00", .most = "23:59:59", .empty = true, .rows = "time_picker", .looks = {"digits"},
         .note = "It only shows it, and none looks as one that nobody knows. A time_field sets it, or a time_picker with a wheel for the seconds if it has some.", .unknown = 5},
        {.name = "duration_field", .type = "duration", .form = "^(0|[1-9][0-9]*):[0-5][0-9]:[0-5][0-9]$", .least = "0:00:00", .most = "2399:59:59", .gives = "seconds", .takes = {{"min"}, {"max"}, {.word = "step", .only = {1, 60}, .before = "seconds", .more = {2, 3, 4, 5, 6, 10, 12, 15, 20, 30, 120, 180, 240, 300, 360, 600, 720, 900, 1200, 1800}}, EMPTY}, .empty = true, .note = "Hours, minutes and seconds, without zeros before the hours and with as many of these as it takes. More than 99:59:59 only with `days`.", .unknown = NOW},
        {.name = "ipv4_field", .type = "ipv4", .form = V4, .takes = {{"kind"}, EMPTY}, .empty = true, .unknown = NOW},
        {.name = "ipv6_field", .type = "ipv6", .form = "^[0-9a-f:.]{2,45}$", .takes = {EMPTY}, .empty = true, .unknown = NOW},
        {.name = "cidr_field", .type = "cidr", .form = "^[0-9a-f:.]{2,45}/[0-9]{1,3}$", .takes = {EMPTY}, .empty = true, .unknown = NOW},
        {.name = "mac_field", .type = "mac", .form = "^[0-9a-f]{2}(:[0-9a-f]{2}){5}$", .takes = {EMPTY}, .empty = true, .note = "With colons, whatever a person sees: `separator` is for the device to give, and changes what it says.", .unknown = NOW},
        {.name = "host_field", .type = "host", .form = "^[0-9a-z.:-]*$", .most_letters = 253, .takes = {EMPTY}, .empty = true, .unknown = NOW},
        {.name = "port_field", .type = "port", .form = "^(0|[1-9][0-9]{0,4})$", .least = "1", .most = "65535", .gives = "number", .takes = {EMPTY}, .empty = true, .unknown = NOW},
        {.name = "prefix_field", .type = "prefix", .form = "^(0|[1-9][0-9]{0,2})$", .least = "0", .most = "128", .gives = "number", .takes = {{.word = "version", .option = "family", .only = {4, 6}}, EMPTY}, .empty = true, .note = "Without a slash. Up to 32, and up to 128 with version 6.", .unknown = NOW},
        {.name = "mask_field", .type = "mask", .form = V4, .takes = {EMPTY}, .empty = true, .unknown = NOW},
        {.name = "date_range", .type = "date_range", .form = "^[0-9]{4}-[0-9]{2}-[0-9]{2}/[0-9]{4}-[0-9]{2}-[0-9]{2}$", .takes = {{"first"}, {"last"}, EMPTY}, .empty = true, .note = "`first` and `last` are dates, for both.", .unknown = NOW, .ends = DATE},
        {.name = "hex_field", .type = "bytes", .form = "^([0-9a-f]{2}){1,32}$", .takes = {{.word = "bytes", .number = true}, EMPTY}, .empty = true, .note = "Small digits with nothing between them, whatever a person sees: `separator` is for the device to give, and changes what it says. Always as many as `bytes`, or as the value has.", .unknown = NOW},
        {.name = "note_field", .type = "note", .form = "^(0|[1-9][0-9]{0,2})$", .least = "0", .most = "127", .gives = "number", .takes = {{"min"}, {"max"}, EMPTY}, .empty = true, .note = "The number of the note, as makers differ in what 60 is called. `middle_c` and `flats` are for the device to give.", .unknown = NOW},
        {.name = "scale_chooser", .type = "scale", .form = "^[A-G]#? [a-z_]+$", .note = "C# harmonic_minor: with sharps, whatever a person sees, and the id of the mode. `flats` is for the device to give, and changes what it says. It always has one."},

        {.name = "secret_field", .type = nullptr, .needs = "secret", .shows = false},
        {.name = "code_field", .type = nullptr, .needs = "code", .note = "Mostly it is as good as a secret, so it waits for the same decision."},
        {.name = "alpha_slider", .type = nullptr, .needs = "alpha", .note = "A part of a colour, and no value by itself. A colour with `alpha` has it."},
    };
    return all;
}
