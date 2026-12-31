// Notes, levels, tempo, bars, MIDI's values and shapes, without LVGL. What is published was looked up: each says where
#include <climits>
#include <cmath>
#include <cstdio>
#include <utility>
#include "arxenal/music.hpp"
#include "arxenal/waves.hpp"

using namespace arx;

static int failures, checks;

#define CHECK(what)                                                                                                    \
    do {                                                                                                               \
        checks++;                                                                                                      \
        if (!(what)) {                                                                                                 \
            failures++;                                                                                                \
            printf("music, line %d: %s\n", __LINE__, #what);                                                           \
        }                                                                                                              \
    } while (0)

static bool near(double value, double wanted, double by = 1e-4)
{
    if (std::fabs(value - wanted) <= by) {
        return true;
    }
    printf("%.9g isn't %.9g\n", value, wanted);
    return false;
}

static void notes()
{
    using namespace musical;
    CHECK(near(frequency(69), 440) && near(frequency(57), 220) && near(frequency(81), 880) && near(frequency(69, 442), 442) && near(frequency(60), 261.6256, 1e-3) && near(frequency(0), 8.1758, 1e-4) && near(frequency(69.5f), 440 * std::pow(2, 0.5 / 12), 1e-3));
    CHECK(near(note_at(440), 69) && near(note_at(261.6256f), 60, 1e-3) && std::isnan(note_at(0)) && std::isnan(note_at(-3)) && near(note_at(432, 432), 69));
    CHECK(near(cents(440, 880), 1200) && near(cents(440, 220), -1200) && near(cents(440, 440), 0) && near(cents(1, 1.5f), 701.955, 1e-2) && std::isnan(cents(0, 1)));
    for (int i = 0; i < NOTES; i++) {
        const std::optional<Near> found = nearest_note(frequency(static_cast<float>(i)));
        CHECK(found && found->note == i && std::fabs(found->cents) < 0.02f);
        for (const MiddleC middle : {MiddleC::C3, MiddleC::C4}) {
            CHECK(parse_note(name_of(i, middle), middle) == i && parse_note(name_of(i, middle, true), middle) == i && note_of(i % 12, octave_of(i, middle), middle) == i);
        }
        CHECK(parse_note(std::to_string(i), MiddleC::C3) == i);
    }
    CHECK(nearest_note(450)->note == 69 && near(nearest_note(450)->cents, 38.9058, 1e-2) && !nearest_note(5) && !nearest_note(20000) && !nearest_note(NAN));
    CHECK(name_of(60, MiddleC::C3) == "C3" && name_of(60, MiddleC::C4) == "C4" && name_of(61, MiddleC::C3) == "C#3" && name_of(61, MiddleC::C3, true) == "Db3" && name_of(0, MiddleC::C3) == "C-2" && name_of(127, MiddleC::C3) == "G8" && name_of(69, MiddleC::C4) == "A4" && name_of(-1, MiddleC::C4) == "B-2");
    const auto c3 = [](const char *text) { return parse_note(text, MiddleC::C3).value_or(-1); };
    CHECK(c3("C#3") == 61 && c3("db3") == 61 && c3("F\xE2\x99\xAF" "3") == 66 && c3("E\xE2\x99\xAD" "3") == 63 && c3("Cb3") == 59 && c3("B#3") == 72 && c3("B#2") == 60 && c3("b3") == 71 && c3("bb3") == 70 && c3("c-2") == 0 && c3("g8") == 127);
    for (const char *wrong : {"", "g#8", "Cb-2", "128", "-1", "H3", "C", "C#", "#3", "C##3", "C3 ", " C3", "3C", "C3.5", "1000", "C 3", "\xE2\x99\xAF" "3"}) {
        CHECK(c3(wrong) == -1);
    }
    CHECK(!is_black(60) && is_black(61) && !is_black(64) && !is_black(65) && is_black(66) && !is_black(71) && is_black(-2));
}

static void scales_of_notes()
{
    using namespace musical;
    CHECK(modes().size() == 14 && mode_named("dorian") && !mode_named("Dorian") && !mode_named(""));
    CHECK((notes_of(0, *mode_named("major")) == std::vector<int>{0, 2, 4, 5, 7, 9, 11}) && (notes_of(2, *mode_named("dorian")) == std::vector<int>{0, 2, 4, 5, 7, 9, 11}) && (notes_of(9, *mode_named("minor")) == std::vector<int>{0, 2, 4, 5, 7, 9, 11}));
    // The seven modes are the white keys, from each of them on
    const std::pair<int, const char *> white[] = {{0, "major"}, {2, "dorian"}, {4, "phrygian"}, {5, "lydian"}, {7, "mixolydian"}, {9, "minor"}, {11, "locrian"}};
    for (const auto &[root, mode] : white) {
        for (int note = 0; note < NOTES; note++) {
            CHECK(in_scale(note, root, *mode_named(mode)) == !is_black(note));
        }
    }
    CHECK(in_scale(61, 1, *mode_named("major")) && !in_scale(62, 1, *mode_named("major")) && notes_of(5, *mode_named("chromatic")).size() == 12);
}

static void levels()
{
    using namespace musical;
    CHECK(near(decibels(1), 0) && near(decibels(10), 20) && near(decibels(0.5f), -6.0206, 1e-3) && std::isinf(decibels(0)) && decibels(0) < 0 && near(gain(0), 1) && near(gain(-20), 0.1) && near(gain(6), 1.995, 1e-3) && near(gain(3), 1.413, 1e-3) && near(gain(-30), 0.03162, 1e-5) && gain(-INFINITY) == 0);
}

static void time()
{
    using namespace musical;
    CHECK(near(ms_of(1, 120), 500) && near(ms_of(quarters({8, 0, false}), 120), 250) && near(ms_of(quarters({4, 1, false}), 120), 750) && near(ms_of(quarters({4, 2, false}), 120), 875) && near(ms_of(quarters({8, 0, true}), 120), 500.0 / 3) && near(quarters({1, 0, false}), 4) && near(quarters({2, 0, true}), 4.0 / 3) && ms_of(1, 0) == 0);
    CHECK(near(quarters_of(500, 120), 1) && near(quarters_of(ms_of(3.25, 97), 97), 3.25));
    // 480 ticks in a quarter
    const auto text = [](int64_t ticks, Signature signature = {}, int resolution = 480) { return text_of(place_of(ticks, signature, resolution)); };
    CHECK(text(0) == "1.1.0" && text(479) == "1.1.479" && text(480) == "1.2.0" && text(1920) == "2.1.0" && text(4440) == "3.2.120" && text(-1) == "0.4.479" && text(-1920) == "0.1.0" && text(-1921) == "-1.4.479");
    CHECK(text(1440, {6, 8}) == "2.1.0" && text(240, {6, 8}) == "1.2.0" && text(1439, {6, 8}) == "1.6.239" && text(1440, {3, 4}) == "2.1.0" && text(96, {}, 96) == "1.2.0" && text(3, {4, 4}, 0) == "1.4.0" && ticks_in_beat({4, 32}, 4) == 1);
    CHECK(text_of(place_of(4440), false) == "3.2" && near(ms_of_ticks(960, 120), 1000) && near(ms_of_ticks(480, 60, 960), 500));
    for (const Signature signature : {Signature{4, 4}, Signature{3, 4}, Signature{7, 8}, Signature{5, 16}, Signature{2, 2}}) {
        for (int64_t ticks = -5000; ticks < 20000; ticks += 37) {
            const Place place = place_of(ticks, signature, 480);
            CHECK(ticks_of(place, signature, 480) == ticks && place.beat >= 1 && place.beat <= signature.beats && place.tick >= 0 && place.tick < ticks_in_beat(signature, 480));
        }
    }
    Taps taps;
    CHECK(!taps.tap(1000) && near(*taps.tap(1500), 120) && near(*taps.tap(2000), 120) && near(*taps.tap(2520), 60000.0 * 3 / 1520, 1e-3) && taps.count() == 4);
    CHECK(!taps.tap(4521) && taps.count() == 1);                // More than two seconds: somebody begins anew
    CHECK(near(*taps.tap(6521), 30) && !taps.tap(6521) && !taps.tap(100));      // The same moment, or one before, is no distance
    for (int i = 1; i < 20; i++) {
        CHECK(near(*taps.tap(100 + i * 400), 150) && taps.count() == (i + 1 < 8 ? i + 1 : 8));
    }
}

// M2-115-U, version 1.0.2, tables 5 to 8, as they are printed there
static void midi_values()
{
    using namespace musical;
    const struct {
        uint32_t value;
        int from, to;
        uint32_t gives;
    } published[] = {
        {0, 7, 16, 0}, {5, 7, 16, 2560}, {30, 7, 16, 15360}, {32, 7, 16, 16384}, {64, 7, 16, 32768}, {70, 7, 16, 35888}, {96, 7, 16, 49412}, {120, 7, 16, 61895}, {127, 7, 16, 65535},
        {0, 7, 32, 0}, {5, 7, 32, 167772160}, {30, 7, 32, 1006632960}, {32, 7, 32, 1073741824}, {64, 7, 32, 2147483648u}, {70, 7, 32, 2352005900u}, {96, 7, 32, 3238268993u}, {120, 7, 32, 4056358001u}, {127, 7, 32, 4294967295u},
        {5, 16, 32, 327680}, {30, 16, 32, 1966080}, {16384, 16, 32, 1073741824}, {32768, 16, 32, 2147483648u}, {40000, 16, 32, 2621454464u}, {49152, 16, 32, 3221258241u}, {65000, 16, 32, 4259904465u}, {65535, 16, 32, 4294967295u},
        {5120, 16, 7, 10}, {32768, 16, 7, 64}, {44730, 16, 7, 87}, {65535, 16, 7, 127},
    };
    for (const auto &one : published) {
        CHECK(scaled(one.value, one.from, one.to) == one.gives);
    }
    // Lowest, middle and highest stay, it always rises, and the way back leads to where it was
    for (const auto &[from, to] : std::vector<std::pair<int, int>>{{7, 14}, {7, 16}, {7, 32}, {14, 16}, {14, 32}, {16, 32}, {2, 7}, {12, 32}}) {
        const uint32_t most = (1u << from) - 1, end = to == 32 ? UINT32_MAX : (1u << to) - 1;
        CHECK(scale_up(0, from, to) == 0 && scale_up(1u << (from - 1), from, to) == 1u << (to - 1) && scale_up(most, from, to) == end);
        for (uint32_t i = 0; i <= most; i++) {
            CHECK(scale_down(scale_up(i, from, to), to, from) == i && (!i || scale_up(i, from, to) > scale_up(i - 1, from, to)));
        }
    }
    CHECK(scale_up(1, 1, 16) == 0xFFFF && scale_up(0, 1, 16) == 0 && scale_up(1, 1, 32) == UINT32_MAX && scaled(99, 7, 7) == 99);
}

static void envelope_shapes()
{
    using namespace envelopes;
    const Travel times(1, 10000, 0.1f, ScaleKind::Log);
    const std::vector<EnvelopeStage> four = adsr(10, 100, 0.5f, 1000);
    CHECK(level_of(four, 0) == 1 && level_of(four, 1) == 0.5f && level_of(four, 2) == 0.5f && level_of(four, 3) == 0 && level_of(ahdsr(1, 2, 3, 0.4f, 5), 1) == 1 && level_of(ad(1, 2), 1) == 0 && level_of({}, 0) == 0);
    const std::vector<Span> spans = picture_of(four, times);
    CHECK(spans.size() == 4 && spans[0].from_x == 0 && spans[0].from_y == 0 && spans[0].to_y == 1 && spans[1].from_y == 1 && spans[1].to_y == 0.5f && spans[2].from_y == 0.5f && spans[2].to_y == 0.5f && spans[3].to_y == 0);
    // Each begins where the one before ended, ten times as long is as much wider everywhere, and what lasts is as wide as the longest
    CHECK(near(spans[1].to_x - spans[1].from_x - spans[0].to_x, spans[3].to_x - spans[3].from_x - (spans[1].to_x - spans[1].from_x), 1e-5) && near(spans[2].to_x - spans[2].from_x, 0.25, 1e-6) && spans[3].to_x < 1);
    for (size_t i = 0; i < 4; i++) {
        CHECK((i == 0 || spans[i].from_x == spans[i - 1].to_x) && spans[i].to_x > spans[i].from_x + 0.03f);
        CHECK(!four[i].time || near(time_share(spans[i].to_x - spans[i].from_x, 3, 1), times.share(*four[i].time), 1e-5));
    }
    const std::vector<Span> longest = picture_of(adsr(10000, 10000, 1, 10000), times);
    CHECK(near(longest[3].to_x, 1) && time_share(0, 3, 1) == 0 && time_share(9, 3, 1) == 1);
    // Which way it bends: above 0 it is quick at first, for a rise and a fall alike
    CHECK(bend(0, 0.7f) == 0 && near(bend(1, 0.7f), 1) && near(bend(0.5f, 0), 0.5) && bend(0.5f, 1) > 0.9f && bend(0.5f, -1) < 0.1f && near(bend(0.3f, 0.4f) + bend(0.7f, -0.4f), 1, 1e-5) && bend(-1, 0) == 0 && bend(2, 0) == 1);
}

static void wave_shapes()
{
    using namespace waves;
    CHECK(near(at(WaveShape::Sine, 0.25f), 1, 1e-5) && near(at(WaveShape::Sine, 0.75f), -1, 1e-5) && at(WaveShape::Triangle, 0) == 0 && at(WaveShape::Triangle, 0.25f) == 1 && at(WaveShape::Triangle, 0.75f) == -1 && at(WaveShape::Triangle, 1.25f) == 1 && at(WaveShape::Triangle, -0.25f) == -1);
    CHECK(at(WaveShape::Saw, 0) == -1 && at(WaveShape::Saw, 0.75f) == 0.5f && at(WaveShape::SawDown, 0) == 1 && at(WaveShape::SawDown, 0.75f) == -0.5f && at(WaveShape::Square, 0.1f) == 1 && at(WaveShape::Square, 0.6f) == -1 && at(WaveShape::None, 0.3f) == 0);
    CHECK(samples_of(WaveShape::Saw, 4).size() == 4 && samples_of(WaveShape::Saw, 4, 2)[2] == -1);
    // One loud sample among thousands is seen, in its column and no other
    std::vector<float> quiet(10000, 0.0f);
    quiet[7005] = 1;
    const std::vector<Column> columns = columns_of(quiet, 0, 1, 100);
    int loud = 0;
    for (size_t i = 0; i < columns.size(); i++) {
        loud += columns[i].high == 1 ? 1 : 0;
    }
    CHECK(columns.size() == 100 && loud == 1 && columns[70].high == 1 && columns[70].low == 0);
    // Few samples are joined by straight lines
    const std::vector<Column> line = columns_of({0, 1}, 0, 1, 4);
    CHECK(near(line[0].low, 0) && near(line[0].high, 0.25) && near(line[3].low, 0.75) && near(line[3].high, 1));
    const std::vector<Column> half = columns_of({0, 1, 2, 3, 4}, 0.5f, 1, 2);
    CHECK(near(half[0].low, 2) && near(half[1].high, 4) && columns_of({}, 0, 1, 5).empty() && columns_of({5}, 0, 1, 2)[1].high == 5 && columns_of({NAN, 1}, 0, 1, 1)[0].low == 0);
    CHECK(first_rise({1, -1, -0.5f, 0.2f, 1}, 0) == 3 && first_rise({1, 2, 3}, 0) == 0 && first_rise({}, 0) == 0);
    // Levels that are as many Hz from each other: that of 1000 Hz is at two thirds from 10 Hz to 10 kHz
    std::vector<float> levels(1000, -90.0f);
    levels[99] = 0;
    CHECK(near(hz_of(99, 1000, true, 10, 10000), 1000, 1) && near(hz_of(1, 3, false, 10, 1000), 100, 1e-2));
    const std::vector<Column> seen = spectrum_of(levels, true, 10, 10000, 300);
    size_t highest = 0;
    for (size_t i = 0; i < seen.size(); i++) {
        highest = seen[i].high > seen[highest].high ? i : highest;
    }
    CHECK(seen.size() == 300 && highest >= 199 && highest <= 200);
}

static void taking_over()
{
    const Travel way(0, 100, 1);
    Pickup one;
    CHECK(!one.is_there() && one.way(way, 50) == 0);
    CHECK(!one.moved(way, 20, 50) && one.way(way, 50) == 1 && !one.moved(way, 49, 50) && one.way(way, 50) == 1 && !one.moved(way, 50, 50) && one.has_it() && one.way(way, 50) == 0 && one.moved(way, 70, 50));
    one.value_is(way, 10);                                      // Other values were recalled
    CHECK(!one.has_it() && one.way(way, 10) == -1 && !one.moved(way, 80, 10) && !one.moved(way, 11, 10) && one.moved(way, 3, 10));       // Past it counts as well
    one.value_is(way, 3);
    CHECK(one.has_it());
    Pickup on_it;
    CHECK(!Pickup().moved(way, NAN, 3) && !on_it.moved(way, 3, 3) && on_it.has_it());
    // Between two steps: it has the value on the nearest one, and leaves it as it is until it goes to another
    Pickup between;
    CHECK(!between.moved(way, 40, 40.3f) && between.has_it() && between.way(way, 40.3f) == 0 && !between.moved(way, 40.4f, 40.3f) && between.moved(way, 41, 40.3f) && between.target(way) == 41);
    const Travel tones(20, 20000, 1, ScaleKind::Log, 200);
    for (const TakesHold how : {TakesHold::Pickup, TakesHold::Jump, TakesHold::Scaled}) {
        Pickup tone;
        CHECK(!tone.moved(tones, 100, 440, how) && !tone.moved(tones, tones.value(tones.at(440)), 440, how) && tone.has_it() && tone.moved(tones, tones.value(tones.at(440) + 1), 440, how));
    }
    // Where it lies while there is nothing that it may change
    Pickup lying;
    lying.lies(way, 60, 40), lying.lies(way, 40, 40);
    CHECK(lying.has_it() && lying.moved(way, 41, 40));
    lying.lies(way, 80, 41);
    CHECK(!lying.has_it() && lying.way(way, 41) == -1);
    one.forget();
    CHECK(!one.is_there() && !one.has_it());
}

// By all places from all places: what is true of each way, whatever happened
static void taking_hold()
{
    const Travel way(0, 100, 0.5f);
    for (int v = 0; v <= 100; v += 5) {
        for (int a = 0; a <= 100; a += 5) {
            const auto value = static_cast<float>(v), from = static_cast<float>(a);
            Pickup scaled, jump;
            CHECK(!scaled.moved(way, from, value, TakesHold::Scaled) && !jump.moved(way, from, value, TakesHold::Jump) && scaled.has_it() == (a == v) && jump.has_it() == (a == v));
            CHECK(!scaled.way(way, value, TakesHold::Scaled) && !jump.way(way, value, TakesHold::Jump));
            if (a != v) {
                CHECK(!scaled.moved(way, from + (a > 50 ? -1.5f : 1.5f), value, TakesHold::Scaled) && !jump.moved(way, from + (a > 50 ? -1.5f : 1.5f), value, TakesHold::Jump));
            }
            // One small move further it has it, and the value is still nearly what it was
            const float to = from + (a > 50 ? -2.0f : 2.0f);
            CHECK(jump.moved(way, to, value, TakesHold::Jump) && near(jump.target(way), to));
            const bool past = (from < value) == (value <= to) && a != v;
            const bool sets = scaled.moved(way, to, value, TakesHold::Scaled);
            CHECK(scaled.has_it() && sets == (scaled.target(way) != value));            // At an end a share of nothing is nothing
            CHECK(std::fabs(scaled.target(way) - value) <= (past ? 2.5f : a > 50 ? 2 * value / from + 0.5f : 2 * (100 - value) / (100 - from) + 0.5f));
            // It never goes back while the control goes on, and the same place gives the same again
            std::vector<float> there;
            float before = -1;
            for (int i = 1; i < 100; i++) {
                scaled.moved(way, static_cast<float>(i), {}, TakesHold::Scaled);
                CHECK(scaled.target(way) >= before);
                before = scaled.target(way), there.push_back(before);
            }
            for (int i = 99; i-- > 1;) {
                scaled.moved(way, static_cast<float>(i), {}, TakesHold::Scaled);
                CHECK(scaled.target(way) == there[static_cast<size_t>(i - 1)]);
            }
            // At an end they are together, and stay so
            scaled.moved(way, a == 100 ? 0 : 100, {}, TakesHold::Scaled), scaled.moved(way, 37, {}, TakesHold::Scaled);
            CHECK(scaled.target(way) == 37);
        }
    }
    // While it has to reach the value the place that it is counted from goes along: a hand moved it far and held nothing, and then only trembling must not set the value as soon as the way is another, or nobody knows the value
    for (const TakesHold how : {TakesHold::Jump, TakesHold::Scaled}) {
        Pickup hand;
        CHECK(!hand.moved(way, 20, 90) && !hand.moved(way, 80, 90) && !hand.moved(way, 80.5f, 90, how) && hand.moved(way, 82, 90, how));
    }
    Pickup lost;
    CHECK(!lost.moved(way, 20, 90) && !lost.moved(way, 60, 90) && !lost.moved(way, 60.5f, {}) && lost.moved(way, 62, {}));
    // On a way that goes nowhere, and with what isn't a number
    const Travel none(5, 5, 1);
    Pickup one;
    one.moved(none, 5, 5, TakesHold::Scaled), one.moved(none, 7, {}, TakesHold::Scaled);
    CHECK(one.target(none) == 5 && !one.moved(way, INFINITY, 3, TakesHold::Jump) && one.at() == 7);
    one.lies(way, NAN, 3);
    CHECK(one.at() == 7);
}

static void keys_and_their_places()
{
    using namespace musical;
    const Board board(48, 72), ends(49, 70), one(60, 60);
    CHECK(board.whites() == 15 && board.keys() == 25 && ends.from() == 48 && ends.to() == 71 && one.keys() == 1 && one.whites() == 1 && near(one.middle(60), 0.5));
    CHECK(near(board.middle(48), 0.5 / 15) && near(board.middle(49), 1.0 / 15) && near(board.middle(53), 3.5 / 15) && near(board.middle(72), 14.5 / 15) && near(board.middle(47), -0.5 / 15));
    for (const Board &each : {board, Board(0, 127), Board(60, 64), Board(-5, 300)}) {
        float before = -1000;
        for (int note = each.from(); note <= each.to(); note++) {
            CHECK(near(each.pitch(each.middle(note)), note, 1e-2));             // Its middle is that very note
            CHECK(each.under(each.middle(note), is_black(note) ? 0.9f : 0.1f) == note);
        }
        for (int i = -20; i <= 120; i++) {                                      // And it rises all the way, over its ends too
            const float pitch = each.pitch(static_cast<float>(i) / 100);
            CHECK(pitch > before);
            before = pitch;
        }
    }
    CHECK(board.under(board.middle(49), 0.1f) == 50 && board.under(board.middle(49) - 0.001f, 0.1f) == 48 && board.under(1, 0) == -1 && board.under(-0.01f, 0) == -1 && board.under(NAN, 0) == -1 && board.under(0.5f, 1.1f) == -1);
    CHECK(near(board.pitch((board.middle(48) + board.middle(49)) / 2), 48.5, 1e-3) && std::isfinite(board.pitch(NAN)) && std::isfinite(board.pitch(INFINITY)));
}

static void zones_and_members()
{
    using namespace musical;
    using V = std::vector<int>;
    const auto is = [](const mpe::Zones &zones, int lower, int upper) { return zones.lower == lower && zones.upper == upper; };
    const auto bytes = [](const std::vector<mpe::Message> &all) {
        std::vector<int> each;
        for (const mpe::Message &one : all) {
            each.insert(each.end(), one.bytes, one.bytes + one.count);
        }
        return each;
    };
    // The examples of M1-100-UM, appendix B
    CHECK((bytes(mpe::configuration(mpe::Zone::Lower, 15)) == V{0xB0, 0x65, 0, 0xB0, 0x64, 6, 0xB0, 6, 0x0F}) && (mpe::members_of({15, 0}, mpe::Zone::Lower) == V{2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16}));
    CHECK((bytes(mpe::configuration(mpe::Zone::Upper, 0)) == V{0xBF, 0x65, 0, 0xBF, 0x64, 6, 0xBF, 6, 0}));
    const mpe::Zones none = {0, 0}, seven = mpe::configured(none, mpe::Zone::Lower, 7);
    CHECK(is(mpe::configured(seven, mpe::Zone::Upper, 7), 7, 7) && (mpe::members_of({7, 7}, mpe::Zone::Lower) == V{2, 3, 4, 5, 6, 7, 8}) && (mpe::members_of({7, 7}, mpe::Zone::Upper) == V{15, 14, 13, 12, 11, 10, 9}));
    CHECK(is(mpe::configured(none, mpe::Zone::Upper, 15), 0, 15) && mpe::members_of({0, 15}, mpe::Zone::Upper).back() == 1);
    CHECK(is(mpe::configured(seven, mpe::Zone::Upper, 11), 3, 11) && is(mpe::configured(seven, mpe::Zone::Upper, 14), 0, 14) && is(mpe::configured({15, 0}, mpe::Zone::Upper, 0), 14, 0) == false);
    CHECK(is(mpe::configured({15, 0}, mpe::Zone::Upper, 0), 15, 0) && is(mpe::configured({15, 0}, mpe::Zone::Upper, 1), 13, 1) && is(mpe::configured(none, mpe::Zone::Lower, 99), 15, 0));
    // No channel is in two zones, whatever comes after whatever
    for (int first = -1; first <= 16; first++) {
        for (int second = -1; second <= 16; second++) {
            for (const mpe::Zone last : {mpe::Zone::Lower, mpe::Zone::Upper}) {
                const mpe::Zones both = mpe::configured(mpe::configured(none, last == mpe::Zone::Lower ? mpe::Zone::Upper : mpe::Zone::Lower, first), last, second);
                std::vector<int> times(17, 0);
                for (const mpe::Zone zone : {mpe::Zone::Lower, mpe::Zone::Upper}) {
                    const V its = mpe::members_of(both, zone);
                    for (const int channel : its) {
                        CHECK(channel >= 1 && channel <= 16);
                        times[static_cast<size_t>(channel)]++;
                    }
                    times[static_cast<size_t>(mpe::manager_of(zone))] += its.empty() ? 0 : 1;
                }
                for (const int count : times) {
                    CHECK(count <= 1);
                }
            }
        }
    }
    CHECK((bytes(mpe::bend_range(3, 48)) == V{0xB2, 0x65, 0, 0xB2, 0x64, 0, 0xB2, 6, 48}) && bytes(mpe::bend_range(3, 200)).back() == 96);
    CHECK((bytes({mpe::note_on(3, 60, 56), mpe::slide(3, 0.5f), mpe::pressure(3, 0), mpe::note_off(16, 60, 64)}) == V{0x92, 0x3C, 0x38, 0xB2, 0x4A, 0x40, 0xD2, 0, 0x8F, 0x3C, 0x40}) && mpe::note_on(1, 60, 0).bytes[2] == 1);
    // Table 4 there has E2 2B 41 for a quarter of a tone up with 48 semitones. That is 8363, and by the range of 2.2.5 it is a semitone: half of that is 8277
    CHECK((bytes({mpe::bend(3, 1, 48)}) == V{0xE2, 0x2B, 0x41}) && mpe::bend_of(0.5f, 48) == 8277);
    CHECK(mpe::bend_of(0, 48) == 8192 && mpe::bend_of(48, 48) == 16383 && mpe::bend_of(-48, 48) == 0 && mpe::bend_of(99, 48) == 16383 && mpe::bend_of(-99, 2) == 0 && mpe::bend_of(1, 0) == 8192 && mpe::bend_of(NAN, 48) == 8192 && near(mpe::semitones_of(0, 48), -48) && near(mpe::semitones_of(8192, 48), 0));
    for (int bend = 0; bend <= 16383; bend += 7) {
        CHECK(mpe::bend_of(mpe::semitones_of(bend, 48), 48) == bend);
    }
    CHECK(mpe::in_seven(0) == 0 && mpe::in_seven(1) == 127 && mpe::in_seven(0.75f) == 95 && mpe::in_seven(2) == 127 && mpe::in_seven(-1) == 0 && mpe::in_seven(NAN) == 0);
}

static void channels_for_notes()
{
    using namespace musical;
    mpe::Channels all({2, 3, 4});
    CHECK(all.take(60) == 2 && all.take(62) == 3 && all.take(64) == 4);
    CHECK(all.take(65) == 2 && all.sounding(2) == 2);                           // More notes than channels: two share one
    all.give_back(2, 65), all.give_back(3, 62), all.give_back(2, 60), all.give_back(4, 64);
    CHECK(all.take(64) == 4 && all.take(70) == 3 && all.take(71) == 2);         // The one that had this note last, and then the one that has been free for longest
    all.give_back(9, 1), all.give_back(4, 64), all.give_back(4, 64);
    CHECK(all.sounding(4) == 0 && all.sounding(9) == 0 && mpe::Channels({}).take(60) == 0);
}

static void fingers_that_bend()
{
    using namespace musical;
    const Board board(48, 72);
    for (int note = 48; note <= 72; note++) {
        for (const float beside : {-0.3f, -0.1f, 0.0f, 0.2f, 0.3f}) {
            const float began = board.middle(note) + beside / static_cast<float>(board.whites());
            CHECK(near(mpe::bend_at(board, note, began, began), 0, 1e-3));      // In tune where it came down
            for (int to = 48; to <= 72; to++) {
                CHECK(std::abs(to - note) < 3 || near(mpe::bend_at(board, note, began, board.middle(to)), to - note, 1e-2));
            }
            float before = -1000;
            for (int i = 0; i <= 200; i++) {                                    // And never back while it goes on
                const float bend = mpe::bend_at(board, note, began, static_cast<float>(i) / 200);
                CHECK(bend >= before - 1e-4f);
                before = bend;
            }
        }
    }
    CHECK(near(mpe::slide_at(0.75f, 0.75f, false), 0.75) && near(mpe::slide_at(0.75f, 0.75f, true), 0.5) && near(mpe::slide_at(0.75f, 1, true), 1) && near(mpe::slide_at(0.75f, 0, true), 0) && near(mpe::slide_at(0, 0, true), 0.5) && near(mpe::slide_at(1, 1, true), 0.5) && near(mpe::slide_at(0.5f, NAN, false), 0.5));
}

int main()
{
    keys_and_their_places(), zones_and_members(), channels_for_notes(), fingers_that_bend();
    notes(), scales_of_notes(), levels(), time(), midi_values(), envelope_shapes(), wave_shapes(), taking_over(), taking_hold();
    printf("music: %d checks, %d failed\n", checks, failures);
    return failures ? 1 : 0;
}
