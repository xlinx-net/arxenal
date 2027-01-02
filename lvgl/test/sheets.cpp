// Draws every component in every skin: run.sh pictures
#include <functional>
#include <string>
#include <vector>
#include "arxenal/arxenal.hpp"
#include "sim.hpp"
#include "specimens.hpp"

// What a very small screen makes of it, in black and white
static std::vector<std::function<void(lv_obj_t *, Stage &)>> tiny_screens()
{
    return {
        [](lv_obj_t *root, Stage &stage) {
            lv_obj_t *in = page(root)->content();
            toggle(in, {.label = "Fan", .on = true, .width = FILL});
            slider(in, {.label = "Level", .value = 40, .unit = "%"});
            stage.turn_to(button(in, {.label = "Timer", .width = FILL}).get(), 0);
        },
        [](lv_obj_t *root, Stage &) {
            list(root, "Songs", {{.label = "Aurora"}, {.label = "Borealis"}, {.label = "Comet"}, {.label = "Dusk"}}, {})->show(1);
        },
        [](lv_obj_t *root, Stage &stage) { dialog(stage, {.title = "Delete it?", .buttons = {{.label = "No"}, {.label = "Yes"}}}); (void)root; },
        [](lv_obj_t *root, Stage &) { lv_obj_center(keypad(root, {.label = "Code"})->obj()); },
        [](lv_obj_t *root, Stage &stage) {
            const auto time = time_picker(root, {.hour = 6, .minute = 45});
            lv_obj_center(time->obj());
            stage.focus(time.get(), 0, true);
        },
        [](lv_obj_t *root, Stage &) {
            now_playing(root, {.title = "Night Drive", .artist = "Lanterns", .seconds = 230, .at = 84, .transport = {.playing = true, .on_previous = [] {}, .on_next = [] {}}});
        },
    };
}

// The same of what a panel has, and of a horizon
static std::vector<std::function<void(lv_obj_t *, Stage &)>> tiny_panels()
{
    return {
        [](lv_obj_t *root, Stage &stage) {
            lv_obj_t *in = in_a_row(root, 2);
            lv_obj_center(in);
            fader(in, {.label = "Vol", .value = -6, .min = -60, .max = 6, .unit = "dB", .marks = {{0}}});
            stage.focus(fader(in, {.label = "Pan", .value = 0, .min = -50, .max = 50, .fill = FillFrom::None, .marks = {{0}}}).get(), 0, true);
        },
        [](lv_obj_t *root, Stage &) {
            const auto one = dial(root, {.label = "Shape", .value = 2, .max = 4, .endless = true, .marks = {{0}, {2}, {4}}, .says = {{2, "Saw"}}});
            one->turned(1), one->set_value(2);
            lv_obj_center(one->obj());
        },
        [](lv_obj_t *root, Stage &stage) {
            const auto grid = cell_grid(root, {.label = "Matrix", .rows = {{"", "LFO"}, {"", "Env"}, {"", "Vel"}}, .columns = {{"", "Pitch"}, {"", "Cut"}, {"", "Pan"}, {"", "Vol"}, {"", "Res"}},
                                               .cells = {{"lfo", "pitch", true, 0.5f}, {"lfo", "pan", true, -1}, {"env", "cut", false, 0.75f}, {"env", "vol", true, 1}, {"vel", "res", false, 0}}, .two_sided = true});
            lv_obj_center(grid->obj());
            stage.turn_to(grid.get(), 6);
        },
        [](lv_obj_t *root, Stage &) {
            lv_obj_t *in = page(root)->content();
            slider(in, {.label = "Pan", .value = 0, .min = -50, .max = 50, .marks = {{-25}, {0, "Middle"}, {25}}});
            number(in, {.label = "Tune", .value = 0, .min = -9, .max = 9, .marks = {{0, "In tune"}}});
        },
        [](lv_obj_t *root, Stage &) {
            lv_obj_t *in = in_a_row(root, 3);
            lv_obj_center(in);
            cell(in, {.label = "A", .on = true, .amount = 0.7f}), cell(in, {.label = "B", .amount = 0.7f}), cell(in, {.label = "C"}), cell(in, {.label = "D", .on = true, .held = true}), cell(in, {.label = "E", .amount = -0.5f, .two_sided = true});
        },
        [](lv_obj_t *root, Stage &) { lv_obj_center(attitude(root, {.label = "Boat", .pitch = 8, .roll = 25, .width = NATURAL})->obj()); },
    };
}

// And of values to look at
static std::vector<std::function<void(lv_obj_t *, Stage &)>> tiny_readings()
{
    return {
        [](lv_obj_t *root, Stage &) {
            lv_obj_t *in = page(root)->content();
            reading(in, {.label = "Room", .value = 21.5f, .step = 0.5f, .unit = "C", .past = {19, 19, 20, NAN, 20.5f, 21, 21.5f}}), reading(in, {.label = "Door", .text = "Open"}), reading(in, {.label = "Damp", .unit = "%"});
        },
        [](lv_obj_t *root, Stage &) { lv_obj_center(line_chart(root, {.label = "Heat", .points = {{"", 3}, {"", 7}, {"", NAN}, {"", 9}, {"", NAN}, {"", 14}, {"", 13}}})->obj()); },
        [](lv_obj_t *root, Stage &) { lv_obj_center(line_chart(root, {.label = "Heat", .series = {{.label = "In", .values = {20, 21, 21, 20, 22, 21}}, {.label = "Out", .values = {3, 7, 12, 9, 14, 13}}}, .height = 28})->obj()); },
        [](lv_obj_t *root, Stage &) {
            lv_obj_t *in = page(root)->content();
            marquee(in, {.text = "These words are too long"}), slider(in, {.label = "Heat", .value = {}}), number(in, {.label = "Cups", .value = {}, .width = FILL}), toggle(in, {.label = "Pump", .on = {}, .width = FILL});
        },
    };
}

// And of sound and MIDI
static std::vector<std::function<void(lv_obj_t *, Stage &)>> tiny_sounds()
{
    return {
        [](lv_obj_t *root, Stage &stage) {
            const auto one = envelope(root, {.label = "Filter", .stages = envelopes::adsr(40, 400, 0.6f, 900), .height = 50});
            lv_obj_center(one->obj());
            stage.focus(one.get(), 1, true);
        },
        [](lv_obj_t *root, Stage &) {
            std::vector<float> samples = waves::samples_of(WaveShape::Sine, 600, 12);
            for (size_t i = 0; i < samples.size(); i++) {
                samples[i] *= 1 - static_cast<float>(i) / 600;
            }
            lv_obj_center(waveform(root, {.label = "Kick", .samples = samples, .start = 5, .end = 90, .height = 50})->obj());
        },
        [](lv_obj_t *root, Stage &) { lv_obj_center(keys(root, {.label = "Keys", .held = {48, 52, 55}, .highlight = {0, 7}, .height = 44})->obj()); },
        [](lv_obj_t *root, Stage &stage) {
            const auto one = step_sequencer(root, {.label = "Beat", .rows = {{"", "Kick"}, {"", "Hat"}}, .on = {{"kick", 1}, {"kick", 9}, {"hat", 5}, {"hat", 13}}, .playhead = 5, .on_length = [](int) {}});
            lv_obj_center(one->obj());
            stage.turn_to(one.get(), 20);
        },
        [](lv_obj_t *root, Stage &stage) {
            const auto one = piano_roll(root, {.label = "Bass", .notes = {{"", 48, 0, 1}, {"", 55, 1.5f, 1.5f}, {"", 60, 4, 2}}, .from = 46, .to = 62, .playhead = 3.3f, .height = 48});
            lv_obj_center(one->obj());
            stage.turn_to(one.get(), 1);
        },
        [](lv_obj_t *root, Stage &) {
            lv_obj_t *row = in_a_row(root, 2);
            lv_obj_center(row);
            const auto nothing = [](auto) {};
            for (const char *name : {"Dr", "Ba", "Ky", "Vx"}) {
                mixer_strip(row, {.label = name, .level = name[0] == 'B' ? -20.0f : -3.0f, .mute = name[0] == 'B', .left = -9, .right = -12, .on_mute = nothing, .on_solo = nothing});
            }
        },
        [](lv_obj_t *root, Stage &) { lv_obj_center(transport(root, {.playing = true, .on_stop = [] {}, .record = true, .on_record = [](bool) {}, .on_loop = [](bool) {}, .position = 4440})->obj()); },
        [](lv_obj_t *root, Stage &) {
            lv_obj_center(clip_grid(root, {.tracks = {{"", "a"}, {"", "b"}, {"", "c"}, {"", "d"}}, .scenes = {{"", "1"}, {"", "2"}, {"", "3"}}, .clips = {{"a", "1", "", ClipState::Playing}, {"b", "1", "", ClipState::Queued}, {"c", "2", "", ClipState::Stopped}, {"d", "3", "", ClipState::Recording}}, .on_scene = [](const std::string &) {}})->obj());
        },
        [](lv_obj_t *root, Stage &) {
            lv_obj_t *in = page(root)->content();
            stereo_meter(in, {.label = "Out", .left = -14, .right = -5, .peak_left = -4, .clip_right = true, .correlation = 0.5f});
            note_field(in, {.label = "Root", .value = 61});
        },
    };
}

// Of surfaces, an editor and cards
static std::vector<std::function<void(lv_obj_t *, Stage &)>> tiny_surfaces()
{
    return {
        [](lv_obj_t *root, Stage &) {
            lv_obj_t *in = in_a_column(root, 0);
            lv_obj_center(in);
            note_lanes(in, {.notes = {{"", 48, 0, 1, LaneHand::Left, LaneState::Due}, {"", 60, 1, 0.8f}, {"", 63, 2, 1}, {"", 67, 0, 1.5f, LaneHand::Right, LaneState::Hit}, {"", 71, 0, 1, LaneHand::Right, LaneState::Missed}, {"", 55, 2.5f, 1}}, .height = 38});
            keys(in, {.least_octave = 0, .most_octave = 0, .held = {48, 67}, .height = 24});
        },
        [](lv_obj_t *root, Stage &) {
            const auto one = mpe_keys(root, {.label = "Bed", .height = 48});
            one->finger_down({1, 0.2f, 0.4f, 0.9f}), one->finger_down({2, 0.5f, 0.3f}), one->finger_move({2, 0.7f, 0.4f});
        },
        [](lv_obj_t *root, Stage &stage) {
            stage.focus(xy_field(root, {.targets = {{.label = "Cut", .value = 70, .marks = {{50}}}, {.label = "Res", .value = 30}}, .size = 28}).get(), 0, true);
        },
        [](lv_obj_t *root, Stage &) {
            const auto one = xyz_surface(root, {.pads = {{.lit = true}, {}, {}, {}, {}, {}, {.lit = true}}, .height = 62});
            one->finger_down({1, 0.4f, 0.4f, 0.9f}), one->finger_down({2, 0.9f, 0.9f});
        },
        [](lv_obj_t *root, Stage &stage) {
            const auto one = piano_roll(root, {.notes = {{"a", 50, 0, 1}, {"b", 55, 1.5f, 1.5f}, {"c", 60, 4, 2, 40}}, .from = 46, .to = 62, .playhead = 3.3f, .loop_from = 1, .loop_to = 4, .selected = {"b"}, .velocities = true, .tools = true, .height = 22});
            stage.turn_to(one.get(), 4);
        },
        [](lv_obj_t *root, Stage &stage) {
            const auto one = card_hand(root, {.cards = {{"", "QH"}, {"", "10S"}, {"", "6D"}, {"", "9C"}, {"", "JOKER"}, {"", "2C", false}}});
            lv_obj_align(one->obj(), LV_ALIGN_TOP_MID, 0, 0);
            card_pile(root, {.count = 23}), lv_obj_align(lv_obj_get_child(root, -1), LV_ALIGN_BOTTOM_LEFT, 4, 14);
            stage.turn_to(one.get(), 2);
        },
    };
}

// Places with words for some, parts that are dim, and cards that nobody was told
static std::vector<std::function<void(lv_obj_t *, Stage &)>> tiny_parts()
{
    return {
        [](lv_obj_t *root, Stage &stage) {
            const auto one = envelope(root, {.label = "Amp", .stages = {{.id = "attack", .level = 1, .fixed = true, .place = 0.2f, .time_says = {{0.2f, "5 ms"}}}, {.id = "decay", .level = 0.4f, .place = 0.6f}, {.id = "release", .level = 0, .fixed = true, .place = 0.5f}}, .height = 48, .disabled_parts = {{"decay"}, {"decay-level"}}});
            stage.focus(one.get(), 0, true);
        },
        [](lv_obj_t *root, Stage &stage) {
            lv_obj_t *in = in_a_column(root, 3);
            lv_obj_center(in);
            stage.focus(range_slider(in, {.label = "Band", .low = 20, .high = 70, .low_says = {{20, "80 Hz"}}, .high_says = {{71, "3 kHz"}}, .disabled_parts = {{"high"}}}).get(), 0, true);
            weekdays(in, {.days = {"monday", "friday"}, .disabled_parts = {{"monday"}, {"tuesday"}}});
        },
        [](lv_obj_t *root, Stage &) {
            lv_obj_t *row = in_a_row(root, 4);
            lv_obj_center(row);
            const auto nothing = [](auto) {};
            mixer_strip(row, {.level = 0.8f, .min = 0, .max = 1, .level_steps = 100, .on_level = nothing, .on_pan = nothing, .on_mute = nothing, .disabled_parts = {{"pan"}}});
            card_hand(row, {.cards = {{"", "7H"}, {"", "", false}, {"", "", false}}, .width = 80});
        },
        [](lv_obj_t *root, Stage &) {                       // What somebody else marks, and what lets a finger through
            lv_obj_t *row = in_a_row(root, 6);
            lv_obj_center(row);
            pad(row, {.x = 20, .y = 30, .size = 48, .width = 40, .marked_part = "x"});
            cell(row, {.on = true, .amount = 0.6f, .marked_part = "amount", .marked_part_held = true});
            dial(row, {.value = 40, .size = 40, .lets_through = true});
        },
        [](lv_obj_t *root, Stage &) {
            lv_obj_t *in = in_a_column(root, 4);
            lv_obj_center(in);
            range_slider(in, {.label = "Band", .low = 20, .high = 70, .marked_part = "high"});
            weekdays(in, {.days = {"monday", "friday"}, .marked_part = "tuesday"});
        },
        [](lv_obj_t *root, Stage &stage) {                  // Fields that can have none, and one that is kept elsewhere
            lv_obj_t *in = in_a_column(root, 2);
            lv_obj_center(in);
            stage.turn_to(time_field(in, {.label = "Wake", .value = "06:45", .allow_empty = true, .twelve = true}).get(), 3);
            port_field(in, {.label = "Port", .value = FieldNumber::none(), .allow_empty = true});
        },
        [](lv_obj_t *root, Stage &stage) {
            lv_obj_t *in = in_a_column(root, 2);
            lv_obj_center(in);
            stage.turn_to(unseen_field(in, {.label = "Search", .entered = true, .allow_empty = true}).get(), 0);
            ipv4_field(in, {.label = "Host", .value = std::nullopt});
        },
        [](lv_obj_t *root, Stage &stage) {                  // Pickers that can have none
            const auto days = calendar(root, {.date = {2027, 3, 4}, .allow_empty = true, .last = "2027-03-20"});
            lv_obj_center(days->obj());
            stage.turn_to(days->none_place(), 0);
        },
        [](lv_obj_t *root, Stage &stage) {
            lv_obj_t *in = in_a_column(root, 2);
            lv_obj_center(in);
            stage.turn_to(color_well(in, {.label = "Lamp", .value = "#ffcc33", .allow_empty = true}).get(), 1);
            date_picker(in, {.allow_empty = true, .rows = 1});
        },
    };
}

// A panel for a larger screen: what the page `synth` of the catalogue has, beside each other
static void synth_panel(lv_obj_t *root, Stage &stage)
{
    const auto nothing = [](auto &&...) {};
    const auto column = [&](int x, int width) {
        lv_obj_t *in = in_a_column(root, 12);
        lv_obj_set_width(in, width);
        lv_obj_set_pos(in, x, 24);
        lv_obj_set_flex_align(in, LV_FLEX_ALIGN_START, LV_FLEX_ALIGN_CENTER, LV_FLEX_ALIGN_CENTER);
        return in;
    };
    const std::vector<Said> shapes = {{0, "Sine"}, {1, "Triangle"}, {2, "Saw"}, {3, "Square"}};
    lv_obj_t *in = column(24, 320);
    for (const bool second : {false, true}) {
        section(in, second ? "Oscillator 2" : "Oscillator 1");
        waveform(in, {.shape = second ? WaveShape::Square : WaveShape::Saw, .height = 56});
        lv_obj_t *row = in_a_row(in, 8);
        const auto shape = dial(row, {.label = "Wave", .value = second ? 3.0f : 2.0f, .max = 3, .size = 100, .endless = true, .fill = FillFrom::None, .marks = {{0}, {1}, {2}, {3}}, .says = shapes});
        shape->turned(1), shape->set_value(second ? 3 : 2);
        dial(row, {.label = "Tune", .value = second ? -12.0f : 0.0f, .min = -24, .max = 24, .size = 100, .endless = true, .marks = {{0}}});
        dial(row, {.label = "Drive", .value = 35, .size = 100, .endless = true});
    }
    waveform(in, {.label = "LFO", .shape = WaveShape::Triangle, .turns = 2, .playhead = 30, .tone = Tone::Success, .height = 56});
    in = column(368, 340);
    slider(in, {.label = "Cutoff", .value = 1200, .min = 20, .max = 20000, .unit = "Hz", .marks = {{100, "100"}, {1000, "1k"}, {10000, "10k"}}, .scale = ScaleKind::Log});
    const auto held = envelope(in, {.label = "Filter", .stages = envelopes::adsr(5, 400, 0.3f, 600), .height = 96});
    envelope(in, {.label = "Loudness", .stages = envelopes::adsr(12, 250, 0.8f, 350), .tone = Tone::Success, .height = 96});
    cell_grid(in, {.label = "Matrix", .rows = {{"", "LFO"}, {"", "Env"}, {"", "Wheel"}}, .columns = {{"", "Pitch"}, {"", "Cut"}, {"", "Pan"}, {"", "Vol"}}, .cells = {{"lfo", "pitch", true, 0.1f}, {"env", "cut", true, 0.7f}, {"wheel", "cut", false, -0.4f}, {"lfo", "pan", true, 0.4f}}, .two_sided = true, .size = 44});
    in = column(732, 340);
    transport(in, {.playing = true, .on_stop = [] {}, .loop = true, .on_record = nothing, .on_loop = nothing, .on_metronome = nothing, .tempo = 112, .on_tempo = nothing, .clock = [] { return static_cast<int64_t>(0); }, .position = 4440});
    lv_obj_t *row = in_a_row(in, 12);
    mixer_strip(row, {.label = "Osc 1", .level = -6, .pan = -15, .left = -14, .right = -18, .length = 130, .on_pan = nothing, .on_mute = nothing, .on_solo = nothing});
    mixer_strip(row, {.label = "Osc 2", .level = -12, .pan = 15, .left = -24, .right = -20, .length = 130, .on_pan = nothing, .on_mute = nothing, .on_solo = nothing});
    stereo_meter(row, {.label = "Out", .left = -9, .right = -11, .peak_left = -4, .peak_right = -6, .upright = true, .length = 210});
    in = column(24, 1048);
    lv_obj_set_y(in, 706);
    keys(in, {.label = "Keys", .from = 36, .to = 84, .held = {57, 60, 64}, .highlight = musical::notes_of(9, *musical::mode_named("minor")), .height = 130});
    stage.focus(held.get(), 1, true);
}

// Six fill a sheet. xlinx, the seventh, draws its boxes as Paper does, in other colours
static constexpr int PICTURED = 6;

int main(int count, char **arguments)
{
    const std::string out = arguments[2], only = count > 3 ? arguments[3] : "";
    sim::start(466, 466, arguments[1]);
    const Fonts fonts(sim::font(20), sim::font(26), sim::font(34), sim::font(64));
    for (const Specimen &specimen : specimens()) {
        if (!only.empty() && only != specimen.name) {
            continue;
        }
        for (int i = 0; i < PICTURED; i++) {
            lv_obj_t *screen = lv_obj_create(nullptr);
            lv_screen_load(screen);
            const Ref<Stage> stage = Stage::create(screen, {Skins::at(i), Metrics::of(466, 466, true), fonts, {}});
            specimen.show(screen, *stage);
            sim::run(700);
            const int x = (466 - specimen.width) / 2, y = (466 - specimen.height) / 2;
            sim::save(out + "/" + specimen.name + "." + std::to_string(i) + ".ppm",
                      {x, y, x + specimen.width - 1, y + specimen.height - 1}, specimen.height == 466, Skins::at(i).one_bit());
            lv_obj_t *empty = lv_obj_create(nullptr);
            lv_screen_load(empty);
            lv_obj_delete(screen);
        }
    }
    if (only.empty() || only == "synth") {
        sim::start(1096, 900, nullptr);
        for (int i = 0; i < PICTURED; i++) {
            lv_obj_t *old = lv_screen_active(), *screen = lv_obj_create(nullptr);
            lv_screen_load(screen);
            lv_obj_delete(old);
            Metrics metrics = Metrics::of(466, 466, false);         // As large as on the small one, only with more room
            metrics.width = 1096, metrics.height = 900;
            const Ref<Stage> stage = Stage::create(screen, {Skins::at(i), metrics, fonts, {}});
            synth_panel(screen, *stage);
            sim::run(700);
            sim::save(out + "/synth." + std::to_string(i) + ".ppm", {0, 0, 1095, 899}, false, Skins::at(i).one_bit());
        }
    }
    if (only.empty() || only == "deck") {               // Every card there is
        sim::start(966, 400, nullptr);
        for (int i = 0; i < PICTURED; i++) {
            lv_obj_t *old = lv_screen_active(), *screen = lv_obj_create(nullptr);
            lv_screen_load(screen);
            lv_obj_delete(old);
            Metrics metrics = Metrics::of(466, 466, false);
            metrics.width = 966, metrics.height = 400;
            const Ref<Stage> stage = Stage::create(screen, {Skins::at(i), metrics, Fonts(sim::font(15), sim::font(26), sim::font(34), sim::font(64)), {}});
            const std::vector<CardFace> deck = decks::deck();
            for (size_t k = 0; k < deck.size(); k++) {
                lv_obj_set_pos(playing_card(screen, {.card = decks::code(deck[k]), .size = 66})->obj(), 6 + static_cast<int>(k % 13) * 73, 5 + static_cast<int>(k / 13) * 99);
            }
            sim::run(100);
            sim::save(out + "/deck." + std::to_string(i) + ".ppm", {0, 0, 965, 399}, false, Skins::at(i).one_bit());
        }
    }
    if (!only.empty() && only.rfind("tiny", 0) != 0) {
        return 0;
    }
    sim::start(128, 64, nullptr);
    const Fonts small(&lv_font_unscii_8, &lv_font_unscii_8, &lv_font_unscii_8, &lv_font_unscii_8);
    for (const auto &[name, screens] : {std::pair("tiny", tiny_screens()), std::pair("tiny_panel", tiny_panels()), std::pair("tiny_sound", tiny_sounds()), std::pair("tiny_surface", tiny_surfaces()), std::pair("tiny_reading", tiny_readings()), std::pair("tiny_part", tiny_parts())}) {
        int number = 0;
        for (const auto &build : screens) {
            lv_obj_t *old = lv_screen_active();
            lv_obj_t *screen = lv_obj_create(nullptr);
            lv_screen_load(screen);
            lv_obj_delete(old);
            build(screen, *Stage::create(screen, {ink(), Metrics::of(128, 64, false), small, {}}));
            sim::run(300);
            sim::save(out + "/" + name + "." + std::to_string(number++) + ".ppm", {0, 0, 127, 63}, false, true);
        }
    }
    return 0;
}
