#pragma once

// Sound and MIDI: included by test_arx.cpp, after test_sixth.hpp

static lv_area_t area_of(const Component &one)
{
    lv_obj_update_layout(one.obj());
    lv_area_t area;
    lv_obj_get_coords(one.obj(), &area);
    return area;
}

static std::vector<std::string> ids_now(Screen &screen)
{
    std::vector<std::string> all;
    for (const Affordance &one : screen.registry().list()) {
        CHECK(std::find(all.begin(), all.end(), one.id) == all.end());
        all.push_back(one.id);
    }
    return all;
}

static void envelopes_by_hand()
{
    Screen screen;
    std::string heard;
    const auto one = envelope(screen.root, {.label = "Filter", .stages = envelopes::ahdsr(10, 1, 100, 0.5f, 1000), .on_change = [&](const std::string &stage, const std::string &what, float value) { heard += stage + " " + what + " " + number_text(value, 0.01f) + "; "; }});
    one->set_width(354);
    lv_obj_center(one->obj());
    button(screen.root, {.label = "Next"});
    const auto said = [&] { return std::exchange(heard, {}); };
    CHECK((ids_now(screen) == std::vector<std::string>{"filter-attack", "filter-hold", "filter-decay", "filter-sustain", "filter-release", "next"}));
    // Those that are one envelope say so
    CHECK(screen.find("filter-decay").together == "filter" && screen.find("next").together.empty());
    CHECK(screen.find("filter-attack").steps == 200 && screen.find("filter-attack").says == "10 ms" && screen.find("filter-sustain").says == "50%" && screen.find("filter-sustain").max == 1 && screen.find("filter-sustain").steps == 0 && screen.find("filter-attack").label == "Filter, Attack");
    CHECK(one->reads() == "Filter: Attack 10 ms, Hold 1.0 ms, Decay 100 ms, Sustain 50%, Release 1.00 s");
    // The dial goes from one to the next, and holds it
    Stage &stage = *screen.stage;
    stage.turn(1), stage.turn(1), stage.press(), stage.turn(5);
    CHECK(said() != "" && stage.held() && stage.focused_stop() == 1 && screen.find("filter-hold").at == 5);
    stage.press(), stage.turn(2), stage.press(), stage.turn(1);
    CHECK(said() == "sustain level 0.51; " && one->stages()[3].level == 0.51f);
    stage.back();
    // What others say
    const auto send = [&](const char *id, Operation operation) { return screen.registry().operate(id, operation); };
    CHECK(*send("filter-attack", {.op = Op::Set, .value = 10000}).at == 200 && send("filter-attack", {.op = Op::Nudge, .delta = 1}) == Result::NoEffect && send("filter-attack", {.op = Op::Set, .at = 100}) == Result::Done && fabsf(*one->stages()[0].time - 100) < 0.01f);
    CHECK(send("filter-sustain", {.op = Op::Set, .at = 3}) == Result::BadArguments && send("filter-sustain", {.op = Op::Set, .option = "loud"}) == Result::BadArguments && send("filter-sustain", {.op = Op::Set, .value = 9}) == Result::Done && one->stages()[3].level == 1 && send("filter-attack", {}) == Result::Unsupported);
    said();
    CHECK(one->set("decay", 250, {}) && !one->set("nothing", 1, 1) && one->set("sustain", {}, 0.25f) && said().empty() && one->stages()[3].level == 0.25f);
    // A finger takes a decay by its end: to the side is its time, and up and down where it goes to
    stage.let_go(), sim::run(100);
    lv_point_t at = middle(*one, 2);
    const float before = *one->stages()[2].time;
    sim::drag(at.x, at.y, 20, -40);
    CHECK(*one->stages()[2].time > before && *one->stages()[3].level > 0.4f && *one->stages()[3].level < 0.75f && heard.find("decay time") != std::string::npos && heard.find("sustain level") != std::string::npos && heard.find("attack") == std::string::npos);
    said();
    // Other stages: the dial stays on the one that it was on
    stage.focus(one.get(), 3);
    one->set_stages(envelopes::adsr(1, 2, 0.5f, 3));
    CHECK(stage.focused_stop() == 2 && screen.find("filter-hold").id.empty());
    // With a level of its own, and curves: one place, and a press goes on
    std::vector<EnvelopeStage> own = {{.id = "rise", .label = "Rise", .time = 10, .level = 0.8f, .default_time = 50}, {.id = "", .label = "Fall away", .time = 100, .level = 0, .fixed = true}};
    const auto two = envelope(screen.root, {.label = "Pitch", .stages = own, .curves = true, .on_change = [&](const std::string &stage, const std::string &what, float) { heard += stage + "/" + what + " "; }});
    CHECK(two->stops() == 2 && screen.find("pitch-rise-level").value == 0.8f && screen.find("pitch-fall-away-curve").min == -1 && screen.find("pitch-fall-away-level").id.empty() && screen.find("pitch-rise").standard);
    stage.focus(two.get(), 0, true);
    stage.turn(1), stage.press(), stage.turn(1), stage.press(), stage.turn(1), stage.press();
    CHECK(said() == "rise/time rise/level rise/curve " && !stage.held());
    two->reset();
    CHECK(said() == "rise/time rise/curve " && fabsf(*two->stages()[0].time - 50) < 2);
    CHECK(envelope(screen.root, {})->id() == "envelope" && envelope(screen.root, {})->stages().size() == 4);
}

// Which way it goes and bends, by pixels and in every skin. What is written here is by hand
static void envelopes_are_drawn_right()
{
    struct Seen {
        float curve;                    // Of an attack that takes half of the picture, and a decay the other
        float x, y;                     // In shares of the picture, to the right and up
        bool inside;                    // Below the line
    };
    const Seen all[] = {
        {0, 0.1f, 0.4f, false}, {0, 0.4f, 0.6f, true}, {0, 0.4f, 0.95f, false}, {0, 0.6f, 0.6f, true}, {0, 0.9f, 0.4f, false},          // Up to the middle, and down again
        {0.8f, 0.1f, 0.4f, true}, {0.8f, 0.1f, 0.8f, false}, {0.8f, 0.7f, 0.4f, false},                                                 // Quick at first: above the straight line while it rises, and below it while it falls
        {-0.8f, 0.4f, 0.6f, false}, {-0.8f, 0.8f, 0.6f, true}, {-0.8f, 0.6f, 0.9f, true}, {-0.8f, 0.95f, 0.9f, false},                     // And slow at first
    };
    for (int i = 0; i < Skins::COUNT; i++) {
        for (const Seen &seen : all) {
            Screen screen(Skins::at(i));
            std::vector<EnvelopeStage> stages = envelopes::ad(10000, 10000);
            stages[0].curve = stages[1].curve = seen.curve;
            const auto one = envelope(screen.root, {.stages = stages, .width = 354, .height = 200});
            lv_obj_center(one->obj());
            sim::run(100);
            const lv_area_t area = area_of(*one);
            const Box first = one->stop_box(0), last = one->stop_box(1);                    // The top in the middle, and the end at the lower right
            const int left = 2 * first.cx() - last.cx(), wide = last.cx() - left, high = last.cy() - first.cy();
            const uint32_t is = pixel(area.x1 + left + static_cast<int>(seen.x * static_cast<float>(wide)), area.y1 + last.cy() - static_cast<int>(seen.y * static_cast<float>(high)));
            const Theme &t = screen.stage->theme();
            CHECK(high > 100 && first.cy() < last.cy());
            if (!t.skin.one_bit()) {                    // With one bit only the line is drawn
                CHECK(alike(is, seen.inside ? area_color(t, Tone::Primary, t.colors().background.color) : t.colors().background.color));
            }
        }
    }
}

static void waveforms_by_hand()
{
    Screen screen;
    std::string heard;
    std::vector<float> samples(1000, 0.0f);
    std::fill(samples.begin(), samples.begin() + 250, 0.8f);            // The first quarter is up, and the last one down
    std::fill(samples.end() - 250, samples.end(), -0.8f);
    const auto one = waveform(screen.root, {.label = "Sample", .samples = samples, .length = 1000, .unit = "ms", .start = 100, .end = 900, .loop_from = 400, .loop_to = 300, .width = 354, .on_change = [&](const std::string &mark, float value) { heard += mark + " " + number_text(value, 1) + "; "; }});
    lv_obj_center(one->obj());
    button(screen.root, {.label = "Next"});
    sim::run(100);
    // One that would go back past the one before it begins there
    CHECK(*one->mark("loop_to") == 400 && one->stops() == 4 && (ids_now(screen) == std::vector<std::string>{"sample-start", "sample-loop-from", "sample-loop-to", "sample-end", "next"}) && screen.find("sample-loop-to").together == "sample");
    CHECK(one->reads() == "Sample: start 100 ms, loop from 400 ms, loop to 400 ms, end 900 ms");
    // None goes past another
    CHECK(screen.registry().operate("sample-loop-to", {.op = Op::Set, .value = 700}) == Result::Done && screen.registry().operate("sample-start", {.op = Op::Set, .value = 5000}) == Result::Done && *one->mark("start") == 400 && heard == "loop_to 700; start 400; ");
    CHECK(screen.registry().operate("sample-start", {.op = Op::Nudge, .delta = 1}) == Result::NoEffect && one->set_mark("start", 100) && !one->set_mark("nowhere", 1) && !one->mark("nowhere"));
    // What is up in the samples is up in the picture, and at the left
    const lv_area_t area = area_of(*one);
    const uint32_t ink = readable(screen.stage->theme().colors().primary.color, screen.stage->theme().colors().background.color, 3);
    const Box mark = one->stop_box(0);
    const int cy = area.y1 + mark.cy();
    const auto drawn = [&](int x, int from, int to) {
        for (int y = from; y != to; y += to > from ? 1 : -1) {
            if (alike(pixel(area.x1 + x, y), ink)) {
                return true;
            }
        }
        return false;
    };
    CHECK(drawn(60, cy - 20, area.y1 + mark.y) && !drawn(60, cy + 20, area.y2) && !drawn(300, cy - 20, area.y1 + mark.y) && drawn(300, cy + 20, area.y2) && !drawn(177, cy - 20, area.y1 + mark.y));
    // A finger drags the mark that it is on, and turning goes on from there
    heard.clear();
    sim::drag(area.x1 + mark.cx(), cy, 33, 0);
    CHECK(heard.find("start") == 0 && *one->mark("start") > 180 && *one->mark("start") < 220 && heard.find("loop") == std::string::npos);
    const float now = *one->mark("start");
    screen.stage->turn(1);
    CHECK(*one->mark("start") == now + 1);
    // Closer: what is held stays in view
    one->set_view(10, 0);
    CHECK(one->zoom() == 10 && *one->mark("start") > one->view() && *one->mark("start") < one->view() + 100 && one->stop_box(0).cx() > 0 && one->stop_box(0).cx() < 354);
    screen.stage->let_go();
    CHECK(one->view() == 0);
    // An oscillator needs no samples
    const auto lfo = waveform(screen.root, {.label = "LFO", .shape = WaveShape::Saw});
    CHECK(lfo->stops() == 0 && lfo->reads() == "LFO: saw" && waveform(screen.root, {})->reads() == "Waveform: Nothing yet" && waveform(screen.root, {.start = 3})->id() == "waveform-2");
}

static void what_a_signal_looks_like()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    CHECK(scope(in, {.label = "Out", .samples = {0, -0.6f, 0.8f, 0.1f}})->reads() == "Out: from -0.60 to 0.80" && scope(in, {})->reads() == "Scope: Nothing yet");
    CHECK(spectrum(in, {.label = "Out", .levels = {-40, -12, -60}, .low = 100, .high = 10000})->reads() == "Out: highest -12 dB at 1.0 kHz" && spectrum(in, {})->reads() == "Spectrum: Nothing yet");
    CHECK(screen.registry().list().empty() && hz_text(440) == "440 Hz" && hz_text(1234) == "1.2 kHz" && time_text(3.27f) == "3.3 ms" && time_text(999.6f) == "1.00 s" && time_text(12345) == "12.3 s");
    // Loud at the left, silent at the right, in each skin: a level is as high as it is loud
    for (int i = 0; i < Skins::COUNT; i++) {
        Screen other(Skins::at(i));
        const auto one = spectrum(other.root, {.levels = {-9, -9, -9, -81, -81, -81}, .width = 354, .height = 200});
        lv_obj_center(one->obj());
        sim::run(100);
        const lv_area_t area = area_of(*one);
        const Theme &t = other.stage->theme();
        const uint32_t ink = t.skin.one_bit() ? 0xFFFFFF : readable(t.colors().primary.color, t.colors().background.color, 3);
        const auto top = [&](int x) {
            int y = area.y1;
            while (y < area.y1 + 199 && !alike(pixel(area.x1 + x, y), ink)) {
                y++;
            }
            return y - area.y1;
        };
        CHECK(abs(top(60) - 20) < 6 && abs(top(300) - 180) < 6);
    }
}

static void keys_are_played()
{
    Screen screen;
    std::string heard;
    const auto one = keys(screen.root, {.label = "Keys", .from = 48, .to = 71, .on_note = [&](int note, int velocity, bool on) { heard += std::to_string(note) + (on ? "+" + std::to_string(velocity) : "-") + " "; }, .on_octave = [&](int octave) { heard += "octave " + std::to_string(octave) + " "; }});
    one->set_width(420);
    lv_obj_center(one->obj());
    button(screen.root, {.label = "Next"});
    sim::run(100);
    const auto said = [&] { return std::exchange(heard, {}); };
    // Which key is which note, from what is seen: a white one below the black ones, and black ones between C and D, and D and E, but none between E and F
    const lv_area_t area = area_of(*one);
    const KeyColors look = key_colors(screen.stage->theme(), screen.stage->theme().colors().background.color);
    const int white = 420 / 14, top = area.y1 + one->stop_box(one->places() ? 1 : 0).y + 10, low = area.y2 - 50;
    const int notes[] = {48, 50, 52, 53, 55, 57, 59};
    for (int octave = 0; octave < 2; octave++) {
        for (int i = 0; i < 7; i++) {
            const int x = area.x1 + (octave * 7 + i) * white;
            CHECK(alike(pixel(x + white / 2, low), look.white));
            sim::tap(x + white / 2, low);
            CHECK(said() == std::to_string(notes[i] + 12 * octave) + "+100 " + std::to_string(notes[i] + 12 * octave) + "- ");
            const bool sharp = i != 2 && i != 6;
            CHECK(alike(pixel(x + white, top), look.black) == sharp || (octave == 1 && i == 6));
            if (sharp) {
                sim::tap(x + white, top);
                CHECK(said() == std::to_string(notes[i] + 12 * octave + 1) + "+100 " + std::to_string(notes[i] + 12 * octave + 1) + "- ");
            }
        }
    }
    // A finger slides from one to the next, and each ends. Beside the keys the last one goes on
    sim::press(area.x1 + white / 2, low);
    CHECK(said() == "48+100 " && one->sounding() == 48 && one->reads() == "Keys: C2 - B3, held C2");
    sim::finger = {area.x1 + white / 2 + white, low}, sim::run(60);
    CHECK(said() == "48- 50+100 ");
    sim::finger = {area.x1 + white / 2 + white, area.y2 + 60}, sim::run(60);
    CHECK(said().empty());
    // The octave changes meanwhile: what ends is what began
    screen.registry().operate("keys-octave", {.op = Op::Set, .value = 2});
    sim::release();
    CHECK(said() == "octave 2 50- " && one->sounding() == -1 && screen.find("keys-octave").says == "C4 - B5");
    // It can't be used any more while a finger is on it: no note stays
    sim::press(area.x1 + white / 2, low);
    CHECK(said() == "72+100 ");
    one->set_enabled(false);
    CHECK(said() == "72- ");
    sim::release(), one->set_enabled(true);
    CHECK(said().empty());
    // By dial: the octave is held, and a key sounds as long as the dial is down
    Stage &stage = *screen.stage;
    stage.turn_to(one.get(), 0);
    stage.press(), stage.turn(-1), stage.press(), stage.turn(1), stage.press_down();
    CHECK(said() == "octave 1 60+100 " && one->sounding() == 60);
    sim::run(5000);
    CHECK(said().empty());
    stage.press_up();
    CHECK(said() == "60- ");
    stage.press_down(), stage.turn(1);                      // A turn ends it and goes on
    CHECK(said() == "60+100 60- " && stage.focused_stop() == 2);
    stage.press();                                          // Who hears one end only plays a short one
    CHECK(said() == "61+100 61- ");
    // There is only the octave for others, and no way to play
    CHECK((ids_now(screen) == std::vector<std::string>{"keys-octave", "next"}) && screen.registry().operate("keys-octave", {}) == Result::Unsupported);
    // Louder further down, and only as far as there are notes
    std::string also;
    const auto two = keys(screen.root, {.id = "pad", .from = 61, .to = 126, .least_octave = 0, .most_octave = 0, .by_place = true, .on_note = [&](int note, int velocity, bool on) { also += on ? std::to_string(note) + "/" + std::to_string(velocity) + " " : ""; }});
    two->set_width(440);
    CHECK(two->keys() == 68 && two->places() == 0 && two->note_at(0) == 60 && two->note_at(67) == 127 && screen.find("pad-octave").id.empty());
    lv_obj_align(two->obj(), LV_ALIGN_TOP_MID, 0, 0);
    sim::run(100);
    const lv_area_t where = area_of(*two);
    sim::tap(where.x1 + 4, where.y2 - 1), sim::tap(where.x1 + 4, where.y2 - 60);
    const int loud = std::atoi(also.c_str() + 3), soft = std::atoi(also.c_str() + also.find(' ') + 4);
    CHECK(loud > 120 && soft > 50 && soft < 100);
    // One beyond the last note doesn't sound
    also.clear();
    const auto three = keys(screen.root, {.id = "high", .from = 60, .to = 72, .octave = 5, .most_octave = 5, .on_note = [&](int, int, bool) { also += "!"; }});
    CHECK(three->note_at(12) == 132);
    three->activate(13);
    CHECK(also.empty());
    three->activate(1);
    CHECK(also == "!!");
}

static void steps_of_a_pattern()
{
    Screen screen;
    std::string heard;
    lv_obj_t *in = screen.column();
    const auto one = step_sequencer(in, {.label = "Beat", .rows = {{"", "Kick"}, {"", "Hat"}}, .length = 12, .on = {{"kick", 1}, {"hat", 3, false, 0.5f}, {"nobody", 2}}, .amounts = true, .playhead = 1,
                                         .on_change = [&](const std::string &row, int step, bool on) { heard += row + " " + std::to_string(step) + (on ? "+ " : "- "); }, .on_amount = [&](const std::string &row, int step, float amount) { heard += row + " " + std::to_string(step) + " " + number_text(amount * 100, 1, "% "); }, .on_length = [&](int length) { heard += "length " + std::to_string(length) + " "; }});
    button(in, {.label = "Next"});
    const auto said = [&] { return std::exchange(heard, {}); };
    CHECK(one->stops() == 33 && ids_now(screen).size() == 32 * 2 + 1 + 1 && one->reads() == "Beat: Kick 1" && screen.find("beat-kick-1").on && screen.find("beat-hat-3-amount").value == 0.5f && screen.find("beat-length").value == 12 && screen.find("beat-hat-16").together == "beat" && screen.find("beat-hat-16").label == "Hat 16");
    // One that is switched on without any gets all of it, and one that kept some gets that
    tap(*one, 4), tap(*one, 16 + 2);
    CHECK(said() == "kick 5+ hat 3+ " && screen.find("beat-kick-5-amount").value == 1 && screen.find("beat-hat-3-amount").value == 0.5f);
    Stage &stage = *screen.stage;
    stage.turn_to(one.get(), 0);
    stage.press_down(), stage.turn(-4), stage.press_up();
    CHECK(said() == "kick 1 80% " && screen.find("beat-kick-1").on);
    stage.press();
    CHECK(said() == "kick 1- ");
    // How many are played
    stage.turn_to(one.get(), 32), stage.press(), stage.turn(2), stage.turn(9), stage.press();
    CHECK(said() == "length 14 length 16 " && !stage.held() && screen.registry().operate("beat-length", {.op = Op::Nudge, .delta = 1}) == Result::NoEffect && screen.registry().operate("beat-length", {.op = Op::Set, .value = 0}) == Result::Done && one->length() == 1);
    // The app says where it is, and nothing else follows from that
    said(), one->set_playhead(7), one->set_playhead(0), sim::run(3000);
    CHECK(said().empty());
    // In reading order: the ninth step is below the first one here, and the second to its right
    const Box a = one->stop_box(0), b = one->stop_box(1), ninth = one->stop_box(8), hat = one->stop_box(16);
    CHECK(b.x > a.x && b.y == a.y && ninth.x == a.x && ninth.y > hat.y && hat.y > a.y && hat.x == a.x);
    // Without amounts or names it is only switches, one id for each
    const auto two = step_sequencer(in, {.id = "row", .steps = 8, .on = {{.step = 2}}});
    CHECK(two->stops() == 8 && screen.find("row-2").on && screen.find("row-2").label == "Step 2" && screen.find("row-2-amount").id.empty() && two->on().size() == 1 && two->on()[0].amount == 1);
    CHECK(screen.registry().operate("row-2", {.op = Op::Flip, .on = false}) == Result::Done && two->on().empty() && two->reads() == "Steps: all off" && screen.registry().operate("row-2", {}) == Result::Unsupported);
    tap(*two, 7);
    CHECK(two->on().size() == 1 && two->on()[0].step == 8);
}

static void notes_in_a_roll()
{
    Screen screen;
    std::string heard;
    lv_obj_t *in = screen.column();
    const auto one = piano_roll(in, {.label = "Bass", .notes = {{"", 52, 2, 1}, {"low", 48, 0, 1}, {"low", 50, 1, 1}}, .on_change = [&](const std::vector<RollNote> &notes) {
        heard.clear();
        for (const RollNote &note : notes) {
            heard += musical::name_of(note.note, MiddleC::C3) + "@" + number_text(note.at, 0.25f) + "x" + number_text(note.length, 0.25f) + " ";
        }
    }});
    button(in, {.label = "Next"});
    Stage &stage = *screen.stage;
    const auto said = [&] { return std::exchange(heard, {}); };
    CHECK(one->stops() == 4 && one->notes()[0].id == "low" && one->notes()[1].id != "low" && ids_now(screen).size() == 1 + 9 + 2 + 1 && screen.find("bass").items[0].label == "C2, beat 1.00, 1.00 long" && screen.find("bass-low-pitch").says == "C2" && screen.find("bass-low-at").together == "bass");
    // A press takes one: first where it is, then how high, then how long
    stage.turn_to(one.get(), 0), stage.press(), stage.turn(2), stage.press(), stage.turn(3), stage.press(), stage.turn(-1), stage.press();
    CHECK(said() == "D#2@0.50x0.75 D2@1.00x1.00 E2@2.00x1.00 " && !stage.held() && stage.focused_stop() == 0);
    // Moved past another it stays the one that the dial is on
    stage.press(), stage.turn(10), stage.press(), stage.press(), stage.press();
    CHECK(stage.focused_stop() == 2 && one->notes()[2].id == "low" && one->notes()[2].at == 3);
    // Shortened to nothing it is only gone once it is let go of, and can come back until then
    stage.press(), stage.press(), stage.press(), stage.turn(-3);
    CHECK(said() == "D2@1.00x1.00 E2@2.00x1.00 " && one->notes().size() == 3 && screen.find("bass-low-length").value == 0);
    stage.turn(1);
    CHECK(said() == "D2@1.00x1.00 E2@2.00x1.00 D#2@3.00x0.25 ");
    stage.turn(-1), stage.press();
    CHECK(one->notes().size() == 2 && screen.find("bass-low-at").id.empty() && screen.find("bass").total == 2);
    // The last place adds one after the last, as high and as long, and holds it
    stage.turn_to(one.get(), 2), stage.press();
    CHECK(said() == "D2@1.00x1.00 E2@2.00x1.00 E2@3.00x1.00 " && stage.held() && stage.focused_stop() == 2);
    stage.back();
    // Others
    const auto send = [&](const char *id, Operation operation) { return screen.registry().operate(id, operation).result; };
    CHECK(send("bass-add", {.option = "C#3 1.5 0.5"}) == Result::Done && said() == "C#3@0.50x0.50 D2@1.00x1.00 E2@2.00x1.00 E2@3.00x1.00 " && send("bass-add", {.option = "61 99"}) == Result::BadArguments && send("bass-add", {.option = "H3 1"}) == Result::BadArguments && send("bass-add", {.option = "C3"}) == Result::BadArguments && send("bass-add", {.option = "C3 1 0.5 7"}) == Result::BadArguments && send("bass-add", {.option = "C6 1"}) == Result::BadArguments);
    const std::string id = one->notes()[0].id;
    CHECK(send(("bass-" + id + "-pitch").c_str(), {.op = Op::Nudge, .delta = -1}) == Result::Done && one->notes()[0].note == 60 && send(("bass-" + id + "-length").c_str(), {.op = Op::Set, .value = 0}) == Result::Done && one->notes()[0].length == 0.25f && send(("bass-" + id + "-length").c_str(), {.op = Op::Nudge, .delta = -1}) == Result::NoEffect);
    CHECK(send("bass-remove", {}) == Result::BadArguments && send("bass-remove", {.option = "gone"}) == Result::UnknownOption && send("bass-remove", {.option = id}) == Result::Done && one->notes().size() == 3 && send("bass-remove", {.option = id}) == Result::UnknownOption);
    CHECK(send("bass", {.op = Op::Select, .option = one->notes()[1].id}) == Result::Done && stage.focused_stop() == 1 && screen.find("bass").focused == 1 && send("bass", {.op = Op::Move, .delta = 9}) == Result::Done && send("bass", {.op = Op::Move, .delta = 1}) == Result::NoEffect);
    // A finger: one is moved up and to the right, its end makes it longer, and a tap beside all adds one there. Higher is higher
    one->set_notes({{"a", 55, 2, 2}});
    sim::run(100);
    lv_point_t at = middle(*one, 0);
    sim::drag(at.x - 5, at.y, 41, -28);
    CHECK(one->notes()[0].note > 56 && one->notes()[0].note < 60 && one->notes()[0].at == 3 && one->notes()[0].length == 2 && !stage.held());
    lv_area_t area = area_of(*one);
    Box box = one->stop_box(0);
    sim::drag(area.x1 + box.right() - 5, area.y1 + box.cy(), 42, 0);
    CHECK(one->notes()[0].length == 3 && one->notes()[0].at == 3);
    box = one->stop_box(0);
    sim::drag(area.x1 + box.right() - 5, area.y1 + box.cy(), -300, 0);
    CHECK(one->notes().empty());
    sim::tap(area.x1 + 60, area.y2 - 5);
    CHECK(one->notes().size() == 1 && one->notes()[0].note == 48 && one->notes()[0].at < 1.5f && stage.held());
    CHECK(piano_roll(in, {})->reads() == "Notes: Nothing yet");
}

static void clips_are_what_the_app_says()
{
    Screen screen;
    std::string heard;
    lv_obj_t *in = screen.column();
    const auto one = clip_grid(in, {.label = "Set", .tracks = {{"", "Drums"}, {"", "Bass"}}, .scenes = {{"", "Intro"}, {"", "Drop"}}, .clips = {{"drums", "intro", "Break"}, {"bass", "drop", "", ClipState::Playing}},
                                    .on_clip = [&](const std::string &track, const std::string &scene, bool on) { heard += track + "/" + scene + (on ? "+ " : "- "); }, .on_scene = [&](const std::string &scene) { heard += scene + " "; }, .on_stop = [&](const std::string &track) { heard += "stop " + track + " "; }});
    button(in, {.label = "Next"});
    const auto said = [&] { return std::exchange(heard, {}); };
    // What is empty is a place, and nothing to others
    CHECK(one->stops() == 8 && (ids_now(screen) == std::vector<std::string>{"set-drums-intro", "set-scene-intro", "set-bass-drop", "set-scene-drop", "set-stop-drums", "set-stop-bass", "next"}));
    CHECK(screen.find("set-drums-intro").label == "Drums, Intro: Break, stopped" && !screen.find("set-drums-intro").on && screen.find("set-bass-drop").on && screen.find("set-scene-drop").label == "Play Drop" && one->reads() == "Set: Bass, Drop: playing");
    // A press asks. What shows is what the app says
    tap(*one, 0);
    CHECK(said() == "drums/intro+ " && !screen.find("set-drums-intro").on);
    one->set_state("drums", "intro", ClipState::Queued);
    CHECK(screen.find("set-drums-intro").on && screen.find("set-drums-intro").label == "Drums, Intro: Break, waiting to play");
    tap(*one, 0), tap(*one, 1), tap(*one, 2), tap(*one, 7);
    CHECK(said() == "drums/intro- intro stop bass ");
    // One that comes late doesn't start what has stopped, or the other way round
    CHECK(screen.registry().operate("set-bass-drop", {.op = Op::Flip, .on = true}) == Result::Done && said().empty() && screen.registry().operate("set-bass-drop", {.op = Op::Flip}) == Result::BadArguments && screen.registry().operate("set-bass-drop", {}) == Result::Unsupported && screen.registry().operate("set-bass-drop", {.op = Op::Flip, .on = false}) == Result::Done && said() == "bass/drop- ");
    CHECK(!one->set_state("bass", "nowhere", ClipState::Playing) && one->set_state("bass", "intro", ClipState::Recording) && screen.find("set-bass-intro").on);
    // Other tracks: each stays what it is, and the dial on its own
    screen.stage->turn_to(one.get(), 4);
    one->set_names({{"", "Keys"}, {"", "Bass"}, {"", "Drums"}}, {{"", "Drop"}, {"", "Intro"}});
    CHECK(screen.stage->focused_stop() == 1 && screen.find("set-bass-drop").on && screen.find("set-keys-drop").id.empty());
    // Each state looks different, in every skin, also without colour
    for (int i = 0; i < Skins::COUNT; i++) {
        std::vector<std::vector<uint32_t>> looks;
        for (const ClipState state : {ClipState::Empty, ClipState::Stopped, ClipState::Queued, ClipState::Playing, ClipState::Recording}) {
            Screen other(Skins::at(i));
            const auto grid = clip_grid(other.root, {.tracks = {{"a"}}, .scenes = {{"b"}}, .clips = {{"a", "b", "", state}}, .width = 120});
            lv_obj_center(grid->obj());
            sim::run(100);
            const lv_area_t area = area_of(*grid);
            std::vector<uint32_t> look;
            for (int y = area.y1; y < area.y2; y++) {
                for (int x = area.x1; x < area.x2; x += 2) {
                    look.push_back(pixel(x, y));
                }
            }
            CHECK(std::find(looks.begin(), looks.end(), look) == looks.end());
            looks.push_back(std::move(look));
        }
    }
}

static void scales_to_choose()
{
    Screen screen;
    std::string heard;
    lv_obj_t *in = screen.column();
    const auto one = scale_chooser(in, {.label = "Scale", .root = 2, .mode = "dorian", .on_change = [&](int root, const std::string &mode) { heard += std::to_string(root) + " " + mode + "; "; }, .changed = true});
    const auto said = [&] { return std::exchange(heard, {}); };
    CHECK((ids_now(screen) == std::vector<std::string>{"scale", "scale-root", "scale-mode"}) && screen.find("scale").label == "Scale: D dorian" && screen.find("scale").changed && !screen.find("scale-root").changed && screen.find("scale-root").together == "scale" && one->reads() == "Scale: D Dorian, D, E, F, G, A, B, C");
    CHECK((one->notes() == std::vector<int>{0, 2, 4, 5, 7, 9, 11}));
    screen.stage->turn(1), screen.stage->press(), screen.stage->turn(-1);
    CHECK(said() == "1 dorian; " && one->root() == 1);
    CHECK(screen.registry().operate("scale-mode", {.op = Op::Select, .option = "harmonic-minor"}) == Result::Done && said() == "1 harmonic_minor; " && one->value() == "C# harmonic_minor");
    CHECK(screen.registry().operate("scale", {.op = Op::Set, .option = "Bb blues"}) == Result::Done && said() == "10 blues; " && screen.find("scale-root").items[10].chosen && screen.find("scale-mode").label.find("mode") != std::string::npos);
    for (const char *wrong : {"blues", "H minor", "C", "C jazz", "C4 minor", " minor", "3 minor", ""}) {
        CHECK(screen.registry().operate("scale", {.op = Op::Set, .option = wrong}) == Result::BadArguments && one->value() == "A# blues");
    }
    CHECK(said().empty() && !one->set(12, "major") && one->set(0, "major") && said().empty());
    const auto few = scale_chooser(in, {.id = "few", .mode = "blues", .modes = {"minor", "major", "nothing"}});
    CHECK(few->mode() == "major" && screen.find("few-mode").total == 2 && !few->set(0, "blues"));
}

static void strips_of_a_mixer()
{
    Screen screen;
    std::string heard;
    lv_obj_t *in = in_a_row(screen.root, 10);
    lv_obj_center(in);
    const auto told = [&](const char *what) { return [&heard, what](auto value) { heard += std::string(what) + " " + number_text(static_cast<float>(value), 0.1f) + "; "; }; };
    const auto one = mixer_strip(in, {.label = "Drums", .left = -12, .right = -14, .on_level = told("level"), .on_pan = told("pan"), .on_mute = told("mute"), .on_solo = told("solo"), .on_arm = told("arm")});
    const auto two = mixer_strip(in, {.label = "Bass", .on_mute = told("bass mute")});
    const auto said = [&] { return std::exchange(heard, {}); };
    // Each part has an id of its own, and all of them say whose they are
    CHECK((ids_now(screen) == std::vector<std::string>{"drums-pan", "drums-mute", "drums-solo", "drums-arm", "drums-level", "bass-mute", "bass-level"}) && screen.find("drums-pan").together == "drums" && screen.find("bass-level").together == "bass" && screen.find("drums-level").label == "Drums, level");
    CHECK(one->reads() == "Drums: 0 dB, pan C" && screen.find("drums-pan").says == "C" && screen.find("drums-level").unit == "dB" && screen.find("drums-level").steps == 200);
    CHECK(screen.registry().operate("drums-mute", {.op = Op::Flip, .on = true}) == Result::Done && screen.registry().operate("drums-pan", {.op = Op::Set, .value = -20}) == Result::Done && screen.registry().operate("drums-level", {.op = Op::Set, .value = -10}) == Result::Done && said() == "mute 1.0; pan -20.0; level -10.0; " && one->mute() && one->pan() == -20 && one->reads() == "Drums: -10 dB, pan 20L, mute");
    one->set_solo(true), one->set_pan(0), one->set_level(-60), one->set_mute(false), two->set_pan(9), two->set_solo(true);
    CHECK(said().empty() && screen.find("drums-solo").on && !screen.find("drums-mute").on && one->level() == -60 && !two->solo());
    // The dial goes from above through one, and then through the next
    screen.stage->turn(1);
    CHECK(screen.stage->focused()->id() == "drums-pan");
    screen.stage->turn(5);
    CHECK(screen.stage->focused()->id() == "bass-mute");
    one->set_enabled(false, "Not now");
    CHECK(!screen.find("drums-arm").enabled && screen.find("drums-level").why_disabled == "Not now");
    one->set_enabled(true);
    // Recalled: the fader in the hand is somewhere else
    one->set_level(-10), one->control_at(-40);
    CHECK(one->level() == -10 && screen.find("drums-level").control);
    one->control_at(-8);
    CHECK(fabsf(one->level() + 8) < 0.2f && !screen.find("drums-level").control && said() == "level -8.0; ");
    sim::run(100);
    tap(*static_cast<Component *>(screen.stage->focused()));
}

// Which way a bar goes, by pixels
static void meters_hang_and_stand()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    bool cleared = false;
    const auto one = stereo_meter(in, {.label = "Out", .left = -12, .right = -14, .peak_left = -3, .clip_right = true, .correlation = -0.25f, .on_clear = [&] { cleared = true; }});
    CHECK(one->reads() == "Out: left -12 dB, peak -3 dB, right -14 dB, too loud, correlation -0.3" && (ids_now(screen) == std::vector<std::string>{"out-clear"}) && one->stops() == 1);
    tap(*one);
    CHECK(cleared && one->reads().find("too loud") != std::string::npos);         // It asks. The app puts it out
    one->set_clip(false, false), one->set({}, {}), one->set_correlation({});
    CHECK(one->reads() == "Out: left not known, right not known" && stereo_meter(in, {.left = -6})->reads() == "Meter: -6 dB" && screen.registry().operate("out-clear", {.option = "x"}) == Result::BadArguments);
    // 0 dB is at four fifths, wherever its ends are
    CHECK(fabs(level_scale().points[3].at - 0.8) < 1e-9 && level_scale(-24, 0).points.front().value == -24 && level_scale(-24, 0).points.back().at == 1 && level_scale(-24, 0).points.size() == 3 && scales::fitted(level_scale(-3, 3), -3, 3).kind == ScaleKind::Points && scales::fitted(level_scale(-90, 12), -90, 12).kind == ScaleKind::Points);
    for (int i = 0; i < Skins::COUNT; i++) {
        for (const bool hangs : {false, true}) {
            for (const bool upright : {false, true}) {
                Screen other(Skins::at(i));
                const auto meter = stereo_meter(other.root, {.left = hangs ? -4.0f : -20.0f, .min = -24, .max = 0, .scale = ScaleKind::Even, .hangs = hangs, .upright = upright, .ruler = false, .length = 240, .width = 300});
                lv_obj_center(meter->obj());
                sim::run(100);
                const lv_area_t area = area_of(*meter);
                // A sixth of its way is lit: at the bottom or the left if it stands, at the top or the right if it hangs
                const uint32_t ink = other.stage->theme().skin.one_bit() ? 0xFFFFFF : readable(tone_color(other.stage->theme(), hangs ? Tone::Warning : Tone::Success), other.stage->theme().colors().background.color, 3);
                const auto lit = [&](float share) {
                    for (int k = -8; k <= 8; k++) {     // Some skins draw a bar in pieces
                        const int along = static_cast<int>(share * (upright ? 240 : 274)) + k;
                        if (alike(upright ? pixel((area.x1 + area.x2) / 2, area.y2 - along) : pixel(area.x1 + along, area.y1 + 11), ink)) {
                            return true;
                        }
                    }
                    return false;
                };
                CHECK(lit(0.08f) == !hangs && lit(0.92f) == hangs && !lit(0.5f));
            }
        }
    }
}

static void a_sequencer_has_a_transport()
{
    Screen screen;
    std::string heard;
    int64_t now = 0;
    const auto told = [&](const char *what) { return [&heard, what](bool on) { heard += std::string(what) + (on ? "+ " : "- "); }; };
    const auto one = transport(screen.root, {.id = "song", .on_next = [] {}, .on_play = told("play"), .on_stop = [&] { heard += "stop "; }, .loop = true, .on_record = told("record"), .on_loop = told("loop"), .on_metronome = told("metronome"), .tempo = 120, .on_tempo = [&](float tempo) { heard += number_text(tempo, 1, "bpm "); }, .clock = [&] { return now; },
                                                .position = 4440, .loop_from = 0, .loop_to = 1920, .length = 9600, .on_loop_ends = [&](int from, int to) { heard += std::to_string(from) + "-" + std::to_string(to) + " "; }});
    lv_obj_center(one->obj());
    button(screen.root, {.label = "Next"});
    const auto said = [&] { return std::exchange(heard, {}); };
    // A tap for the tempo isn't for others, as it would come late
    CHECK((ids_now(screen) == std::vector<std::string>{"song-play", "song-next", "song-stop", "song-record", "song-loop", "song-metronome", "song-tempo", "song-loop-from", "song-loop-to", "next"}) && one->stops() == 10);
    CHECK(one->reads() == "Position 3.2.120, 0:04, 120 bpm, Loop 1.1 - 2.1" && screen.find("song-loop-to").says == "2.1" && screen.find("song-loop").on && screen.find("song-play").primary);
    const auto send = [&](const char *id, Operation operation) { return screen.registry().operate(id, operation).result; };
    CHECK(send("song-record", {.op = Op::Flip, .on = true}) == Result::Done && send("song-record", {.op = Op::Flip, .on = true}) == Result::Done && send("song-stop", {}) == Result::Done && send("song-tempo", {.op = Op::Set, .value = 1000}) == Result::Done && said() == "record+ stop 300 bpm " && send("song-tap", {}) == Result::Unknown && send("song-play", {}) == Result::Unsupported);
    // Taps come with their times, from the app's clock or handed in. No time of its own is in it
    one->set_tempo(100);
    tap(*one, 7);
    now = 400, sim::run(9000);
    tap(*one, 7);
    CHECK(said() == "150 bpm " && *one->tempo() == 150);
    one->tap(10000), one->tap(10600);
    CHECK(said() == "100 bpm ");
    // The ends of the loop go by beats, and never past each other
    CHECK(send("song-loop-from", {.op = Op::Nudge, .delta = 9}) == Result::Done && send("song-loop-from", {.op = Op::Nudge, .delta = 1}) == Result::NoEffect && send("song-loop-to", {.op = Op::Set, .value = 99999}) == Result::Done && said() == "1440-1920 1440-9600 ");
    one->set_loop_ends(0, 480), one->set_position(-1), one->set_loop(false), one->set_playing(true);
    CHECK(said().empty() && one->reads() == "Position 0.4.479, 0:00, 100 bpm, Loop 1.1 - 1.2" && !screen.find("song-loop").on && one->playing());
    sim::run(20000);
    CHECK(one->reads().find("0.4.479") != std::string::npos);           // It stands still until the app says something else
    // By dial: the tempo is held, a switch isn't
    screen.stage->turn_to(one.get(), 6), screen.stage->press(), screen.stage->turn(2);
    CHECK(said() == "102 bpm " && screen.stage->held());
    screen.stage->press(), screen.stage->turn(-1), screen.stage->press();
    CHECK(said() == "metronome+ " && !screen.stage->held());
    // As it was, it has three buttons and nothing to read
    const auto plain = transport(screen.root, {.on_previous = [] {}, .on_next = [] {}});
    CHECK(plain->stops() == 3 && plain->reads().empty() && transport(screen.root, {.tempo = 90})->stops() == 1);
}

static void springs_and_pickups()
{
    Screen screen;
    std::string heard;
    lv_obj_t *in = in_a_row(screen.root, 20);
    lv_obj_center(in);
    const auto bend = fader(in, {.label = "Bend", .value = 0, .min = -100, .max = 100, .length = 200, .fill = FillFrom::Zero, .sprung = true, .on_change = [&](float value) { heard += number_text(value, 1) + " "; }});
    button(in, {.label = "Next"});
    sim::run(100);
    const auto said = [&] { return std::exchange(heard, {}); };
    CHECK(screen.find("bend").sprung && *screen.find("bend").standard == 0);
    // By dial it is held as long as it is held, and no time lets go of it
    Stage &stage = *screen.stage;
    stage.turn(1), stage.press(), stage.turn(5), sim::run(20000);
    CHECK(said() == "5 " && bend->value() == 5 && stage.held());
    stage.press();
    CHECK(said() == "0 " && bend->value() == 0 && !stage.held());
    stage.press(), stage.turn(5), stage.back();
    CHECK(said() == "5 0 ");
    // By finger, and a tap doesn't move it
    const lv_point_t at = middle(*bend);
    sim::press(at.x, at.y);
    for (int i = 1; i <= 5; i++) {
        sim::finger = {at.x, at.y - 10 * i}, sim::run(35);
    }
    CHECK(bend->value() > 40 && bend->value() < 60);
    sim::run(10000);
    CHECK(bend->value() > 40);
    sim::release();
    CHECK(bend->value() == 0 && !stage.held() && heard.substr(heard.size() - 2) == "0 ");
    said(), sim::tap(at.x, at.y - 60);
    CHECK(said().empty() && bend->value() == 0);
    stage.let_go();
    // What others set stays, as nobody hears when their hand lets go
    CHECK(screen.registry().operate("bend", {.op = Op::Set, .value = 30}) == Result::Done && bend->value() == 30 && said() == "30 ");
    stage.focus(bend.get(), 0, true), bend->set_enabled(false);
    CHECK(said() == "0 " && bend->value() == 0);
    // Its callback may delete it, and all else
    Ref<Fader> gone;
    gone = fader(in, {.id = "gone", .sprung = true, .on_change = [&](float value) { value == 0 ? gone->remove() : void(); }});
    stage.focus(gone.get(), 0, true), stage.turn(3), stage.press();
    CHECK(!gone && !stage.held());
    const auto wheel = dial(in, {.id = "wheel", .value = 0, .min = -10, .max = 10, .size = 200, .sprung = true, .default_value = 2});
    stage.focus(wheel.get(), 0, true), stage.turn(3), stage.press();
    CHECK(wheel->value() == 2);

    // After a recall the fader in the hand is somewhere else, and counts from where it meets the value on
    Screen other;
    const auto one = fader(other.root, {.label = "Volume", .value = 70, .length = 200, .pickup = 20, .on_change = [&](float value) { heard += number_text(value, 1) + " "; }});
    lv_obj_center(one->obj());
    sim::run(400);
    CHECK(one->reads() == "Volume: 70, its control is at 20, move it up" && *other.find("volume").control == 20);
    // Its hollow cap is where the control is, below the full one, and points up
    const lv_area_t area = area_of(*one);
    const Box way = one->stop_box(0);
    const auto cap = [&](float value) { return pixel(area.x1 + way.x + 1, area.y1 + way.bottom() - 14 - static_cast<int>(value * 2)); };
    const uint32_t ground = other.stage->theme().colors().background.color;
    CHECK(!alike(cap(70), ground) && !alike(cap(20), ground) && alike(cap(45), ground) && alike(cap(95), ground));
    CHECK(alike(pixel(area.x1 + way.x + 12, area.y1 + way.bottom() - 14 - 40), ground) && !alike(pixel(area.x1 + way.x + 12, area.y1 + way.bottom() - 14 - 140), ground));
    said(), one->control_at(60), one->control_at(69);
    CHECK(said().empty() && one->value() == 70);
    one->control_at(73);
    CHECK(said() == "73 " && one->value() == 73 && one->reads().empty() && !other.find("volume").control);
    one->control_at(40);
    CHECK(said() == "40 ");
    one->set_value(10);
    CHECK(one->reads() == "Volume: 10, its control is at 40, move it down" && one->value() == 10);
    one->control_at(5), one->control_at(30);
    CHECK(said() == "5 30 ");
    // Set on the screen, the control in the hand has lost it again
    other.registry().operate("volume", {.op = Op::Set, .value = 90}), said();
    one->control_at(31);
    CHECK(said().empty() && one->value() == 90);
    one->control_at({});
    CHECK(one->reads().empty());
}

static void notes_as_a_field()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::string heard;
    const auto one = note_field(in, {.label = "Root", .value = 61, .on_change = [&](int note, bool valid) { heard += std::to_string(note) + (valid ? " " : "! "); }});
    button(in, {.label = "Next"});
    const auto said = [&] { return std::exchange(heard, {}); };
    CHECK(one->text() == "C#3" && one->aside_words() == "61" && screen.find("root").label == "Root: C#3" && screen.find("root-pitch").says == "C#" && screen.find("root-octave").value == 3 && screen.find("root-octave").min == -2 && screen.find("root-octave").max == 8);
    const auto send = [&](const char *id, Operation operation) { return screen.registry().operate(id, operation).result; };
    CHECK(send("root", {.op = Op::Set, .option = "62"}) == Result::Done && send("root", {.op = Op::Set, .option = "Eb3"}) == Result::Done && send("root", {.op = Op::Set, .option = "H3"}) == Result::BadArguments && said() == "62 63 " && one->value() == 63);
    // By dial: the note and then the octave, each around
    screen.stage->focus(one.get(), 0, true), screen.stage->turn(9);
    CHECK(one->value() == 60 && said() == "60 ");
    screen.stage->press(), screen.stage->turn(1), screen.stage->press(), screen.stage->turn(6);
    CHECK(one->text() == "C-2");
    // Pasted whole or not at all
    said(), one->paste("C#3 60"), one->paste("  ");
    CHECK(said().empty() && one->refused().id == "not_a_note" && one->text() == "C-2");
    one->paste(" 61 ");
    CHECK(said() == "61 " && one->text() == "C#3" && !one->refused());
    // The other convention: the number is the same, and the name isn't
    const auto four = note_field(in, {.label = "Four", .value = 61, .max = 72, .middle_c = MiddleC::C4, .flats = true});
    CHECK(four->text() == "Db4" && four->why_not("C#5").id == "too_high" && !four->why_not("C5") && !four->set_value(73) && four->set_value(72) && four->is_valid());
    four->hold_value("100");
    CHECK(four->value() == 100 && four->why_not().id == "too_high");
    // Its words are the app's, and what it is doesn't change
    set_words([](const std::string &id, const std::string &) { return id == "note_c_sharp" ? std::string("Do#") : std::string(); });
    CHECK(note_text(61, MiddleC::C3) == "Do#3" && one->text() == "C#3");
    one->hold_value("61");
    CHECK(screen.find("root-pitch").says == "Do#" && screen.find("root").label == "Root: C#3");
    set_words({});
    const auto log = midi_monitor(in, {.label = "In", .events = {{MidiKind::NoteOn, 1, 61, 100}}});
    log->add({MidiKind::Bend, 2, 0, -8192, "0:01", "USB"}), log->add({MidiKind::Sysex, 0, 0, 1}), log->add({MidiKind::Clock});
    const Affordance lines = screen.find("in");
    CHECK(lines.total == 4 && lines.items[0].label == "Note on C#3, velocity 100, ch 1" && lines.items[1].label == "0:01 Bend -8192, ch 2, USB" && lines.items[2].label == "System exclusive, 1 byte" && lines.items[3].label == "Clock" && log->follows());
}

static void waiting_and_belonging()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto one = slider(in, {.label = "Cutoff", .value = 40, .learning = true});
    const auto two = toggle(in, {.label = "Hold", .width = FILL});
    CHECK(one->learning() && screen.find("cutoff").learning && to_json(screen.registry(), {.app = "x", .more = true}).find("\"learning\":true") != std::string::npos && to_json(screen.registry(), {.app = "x"}).find("learning") == std::string::npos);
    // It is drawn, it can be used meanwhile, and no time ends it
    sim::run(300);
    const std::vector<uint16_t> waiting = sim::pixels;
    sim::run(60000);
    CHECK(one->learning() && screen.registry().operate("cutoff", {.op = Op::Set, .value = 40}) == Result::Done && one->learning());
    one->assign("CC 74");
    sim::run(100);
    CHECK(!one->learning() && one->assigned() == "CC 74" && screen.find("cutoff").assigned == "CC 74" && sim::pixels != waiting && to_json(screen.registry(), {.app = "x", .more = true}).find("\"assigned\":\"CC 74\"") != std::string::npos);
    two->set_learning(true), two->set_learning(false);
    CHECK(!two->learning() && two->assigned().empty());
    one->assign("");
    CHECK(screen.find("cutoff").assigned.empty());
    // The pads of a grid belong together, and so do a pad's switch and its amount
    cell_grid(in, {.label = "Matrix", .rows = {{"", "LFO"}}, .columns = {{"", "Pitch"}}}), cell(in, {.label = "Kick"});
    CHECK(screen.find("matrix-lfo-pitch").together == "matrix" && screen.find("matrix-lfo-pitch-amount").together == "matrix" && screen.find("kick-amount").together == "kick" && screen.find("cutoff").together.empty() && to_json(screen.registry(), {.app = "x", .more = true}).find("\"together\":\"matrix\"") != std::string::npos);
}

// A dial that only turns has no two ends of a press. One tap beside all controls takes a pad and the next one lets go
static void a_crown_on_a_pad()
{
    Screen screen;
    Theme theme = screen.stage->theme();
    theme.metrics.dial_turns_only = true;
    screen.stage->set_theme(theme);
    lv_obj_t *in = screen.column();
    std::string heard;
    cell(in, {.label = "Kick", .amount = 0.5f, .on_change = [&](bool on) { heard += on ? "on " : "off "; }, .on_amount = [&](float amount) { heard += number_text(amount * 100, 1, "% "); }});
    button(in, {.label = "Next", .on_press = [&] { heard += "next "; }});
    Stage &stage = *screen.stage;
    const auto said = [&] { return std::exchange(heard, {}); };
    stage.turn(1), stage.tapped_beside();
    CHECK(said().empty() && screen.find("kick").held);
    stage.turn(2), sim::run(20000), stage.turn(-1), stage.tapped_beside();
    CHECK(said() == "55% 60% 55% " || !screen.find("kick").held);
    CHECK(!screen.find("kick").held && !screen.find("kick").on && fabsf(screen.find("kick-amount").value - 0.55f) < 1e-5f);
    said(), stage.tapped_beside(), stage.tapped_beside();
    CHECK(said() == "on " && screen.find("kick").on);
    stage.turn(1), stage.tapped_beside();
    CHECK(said() == "next ");
}

static void sound_everywhere()
{
    everywhere([](lv_obj_t *in) {
        envelope(in, {.label = "Filter", .curves = true});
        envelope(in, {.label = "Something that is much too long for this", .stages = envelopes::ad(1, 10000), .height = 20, .learning = true});
        waveform(in, {.label = "Sample", .samples = waves::samples_of(WaveShape::Sine, 5000, 40), .start = 0, .end = 100, .loop_from = 50, .loop_to = 50, .playhead = 200, .zoom = 4});
        waveform(in, {.shape = WaveShape::Square, .height = 12});
        scope(in, {.label = "Out", .samples = {1, -1, NAN, 5}, .trigger = 0});
        spectrum(in, {.label = "Out", .levels = std::vector<float>(1024, -20.0f), .peaks = {0, 0}, .even = true});
        spectrum(in, {.levels = {-3}, .low = -1, .high = -5});
    });
    everywhere([](lv_obj_t *in) {
        keys(in, {.label = "Keys", .held = {48, 61}, .highlight = {0, 1}, .names = KeyNames::All});
        keys(in, {.from = 0, .to = 127, .octave = 3, .least_octave = 3, .most_octave = 3, .height = 9});
        step_sequencer(in, {.label = "Beat", .rows = {{"", "A drum with a long name"}, {"", "", &icons::flame}}, .steps = 13, .length = 5, .on = {{"item-2", 3}}, .amounts = true, .playhead = 13, .on_length = [](int) {}});
        step_sequencer(in, {.steps = 64, .group = 1});
        piano_roll(in, {.label = "Bass", .notes = {{"", 48, 0, 1}, {"", 200, 99, 99, 999}}, .highlight = {0, 7}, .playhead = 3});
        piano_roll(in, {.from = 60, .to = 60, .length = 0.1f, .snap = 1, .height = 8});
    });
    everywhere([](lv_obj_t *in) {
        clip_grid(in, {.label = "Set", .tracks = {{"", "Drums"}, {"", "Something long"}}, .scenes = {{"", "Intro"}, {"", "Drop"}}, .clips = {{"drums", "intro", "Break", ClipState::Queued}, {"drums", "drop", "", ClipState::Recording, 0}}, .can_record = true, .on_scene = [](const std::string &) {}, .on_stop = [](const std::string &) {}});
        clip_grid(in, {});
        scale_chooser(in, {.label = "Scale", .root = 99, .mode = "nothing", .flats = true});
        lv_obj_t *row = in_a_row(in, 2);
        mixer_strip(row, {.label = "Drums", .left = 3, .right = -90, .clip_left = true, .on_pan = [](float) {}, .on_mute = [](bool) {}, .on_solo = [](bool) {}, .on_arm = [](bool) {}});
        mixer_strip(row, {.level = -99});
        stereo_meter(in, {.label = "Out", .left = -200, .right = 200, .peak_left = 3, .correlation = 7, .on_clear = [] {}});
        stereo_meter(in, {.left = -3, .min = -20, .max = 0, .hangs = true, .upright = true, .length = 20});
    });
    everywhere([](lv_obj_t *in) {
        transport(in, {.on_previous = [] {}, .on_next = [] {}, .on_stop = [] {}, .on_record = [](bool) {}, .on_loop = [](bool) {}, .on_metronome = [](bool) {}, .tempo = 9999, .on_tempo = [](float) {}, .clock = [] { return static_cast<int64_t>(3); }, .position = 123456, .resolution = 0, .beats = 0, .beat_unit = 0, .loop_from = 5, .loop_to = 5, .on_loop_ends = [](int, int) {}});
        transport(in, {.id = "shown", .tempo = 90, .position = 0, .loop_from = 0, .loop_to = 480});
        note_field(in, {.label = "Root", .required = true, .changed = true, .now = "D3"});
        note_field(in, {.value = 0, .min = 90, .max = 91});
        midi_monitor(in, {.label = "In", .events = {{}, {MidiKind::PolyPressure, 99, 999, -1}}, .rows = 2});
        fader(in, {.label = "Volume", .value = 70, .length = 30, .sprung = true, .pickup = 5}), fader(in, {.label = "Heater", .value = {}, .length = 30, .pickup = 5}), dial(in, {.value = {}, .size = 40});
        dial(in, {.label = "Cutoff", .size = 60, .shows_label = false, .pickup = 80, .learning = true});
    });
}

// The examples are whole on a round screen, without scrolling
static void specimens_on_a_round_screen()
{
    std::vector<std::string> found;
    for (const Specimen &one : specimens()) {
        if (!one.in_column) {
            continue;                                   // It is made for the whole screen
        }
        Screen screen;
        one.show(screen.root, *screen.stage);
        lv_obj_update_layout(screen.root);
        bool fits = true;
        const std::function<void(lv_obj_t *)> look = [&](lv_obj_t *in) {
            for (uint32_t i = 0; i < lv_obj_get_child_count(in); i++) {
                lv_obj_t *child = lv_obj_get_child(in, static_cast<int32_t>(i));
                if (!Component::of(child)) {
                    look(child);
                    continue;
                }
                lv_area_t area;
                lv_obj_get_coords(child, &area);
                for (const int x : {area.x1, area.x2}) {
                    for (const int y : {area.y1, area.y2}) {
                        fits = fits && (x - 233) * (x - 233) + (y - 233) * (y - 233) <= 240 * 240;       // The corners of a component have mostly nothing in them
                    }
                }
            }
        };
        look(screen.root);
        if (!fits) {
            found.push_back(one.name);
        }
    }
    for (const std::string &one : found) {
        printf("%s is larger than a round screen\n", one.c_str());
        CHECK(false);
    }
}
