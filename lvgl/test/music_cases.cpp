// Writes the catalogue's cases for sound and MIDI: run.sh music_cases. What is `published` was looked up, and is what test/music holds the arithmetic to
#include <cmath>
#include <tuple>
#include "recorder.hpp"
#include "cases.hpp"
#include "arxenal/waves.hpp"

using namespace musical;

static std::string number(double value, int digits = 6)
{
    char text[40];
    snprintf(text, sizeof(text), "%.*f", digits, value);
    std::string all = text;
    if (all.find('.') != std::string::npos) {
        all.erase(all.find_last_not_of('0') + 1);
        all.erase(all.find_last_not_of('.') + 1);
    }
    return all == "-0" ? "0" : all;
}

static std::string whole(const std::vector<int> &all)
{
    Texts texts;
    for (const int one : all) {
        texts.push_back(std::to_string(one));
    }
    return list_of(texts, false);
}

static std::string signature_of(const Signature &one)
{
    return "\"beats\": " + std::to_string(one.beats) + ", \"unit\": " + std::to_string(one.unit);
}

static void arithmetic()
{
    Texts notes, parsed, refused, nearest, cents_of, modes_of, levels, lengths, places, taps, scales;
    for (const int note : {0, 21, 48, 59, 60, 61, 69, 70, 108, 127}) {
        notes.push_back("{\"note\": " + std::to_string(note) + ", \"hz\": " + number(static_cast<double>(frequency(static_cast<float>(note))), 4) + ", \"at_442\": " + number(static_cast<double>(frequency(static_cast<float>(note), 442)), 4) + ", \"c3\": " + json_text(name_of(note, MiddleC::C3)) + ", \"c4\": " + json_text(name_of(note, MiddleC::C4)) +
                        ", \"flat\": " + json_text(name_of(note, MiddleC::C3, true)) + ", \"black\": " + yes(is_black(note)) + "}");
    }
    for (const char *text : {"C#3", "c#3", "Db3", "db3", "F\xE2\x99\xAF" "3", "E\xE2\x99\xAD" "3", "Cb3", "B#2", "b3", "bb3", "C-2", "G8", "0", "61", "127"}) {
        const std::optional<int> four = parse_note(text, MiddleC::C4);
        parsed.push_back("{\"text\": " + json_text(text) + ", \"c3\": " + std::to_string(*parse_note(text, MiddleC::C3)) + ", \"c4\": " + (four ? std::to_string(*four) : "null") + "}");
    }
    for (const char *text : {"", "C", "C#", "#3", "H3", "C##3", "C 3", "C3 ", "3C", "C3.5", "G#8", "Cb-2", "128", "-1", "1000"}) {
        if (parse_note(text, MiddleC::C3)) {
            fprintf(stderr, "\"%s\" is a note\n", text);
            exit(1);
        }
        refused.push_back(text);
    }
    for (const float hz : {440.0f, 450.0f, 261.6256f, 100.0f, 5.0f, 20000.0f}) {
        const std::optional<Near> near = nearest_note(hz);
        nearest.push_back("{\"hz\": " + number(static_cast<double>(hz), 4) + ", \"note\": " + (near ? std::to_string(near->note) + ", \"cents\": " + number(static_cast<double>(near->cents), 2) : "null") + "}");
    }
    for (const auto &[a, b] : std::vector<std::pair<float, float>>{{440, 880}, {440, 220}, {200, 300}, {440, 442}}) {
        cents_of.push_back("{\"from\": " + number(static_cast<double>(a)) + ", \"to\": " + number(static_cast<double>(b)) + ", \"cents\": " + number(static_cast<double>(cents(a, b)), 3) + "}");
    }
    for (const Mode &one : modes()) {
        modes_of.push_back("{\"id\": " + json_text(one.id) + ", \"notes\": " + whole(std::vector<int>(one.notes, one.notes + one.count)) + ", \"on_d\": " + whole(notes_of(2, one)) + "}");
    }
    for (const auto &[db, published] : std::vector<std::pair<float, const char *>>{{-30, "0.03162"}, {-20, "0.1"}, {-10, "0.3162"}, {-6, "0.501"}, {0, "1"}, {3, "1.413"}, {6, "1.995"}, {10, "3.162"}, {20, "10"}, {-60, nullptr}}) {
        const float to = gain(db);
        if (published && std::fabs(static_cast<double>(to) - std::atof(published)) > std::atof(published) * 0.001) {
            fprintf(stderr, "%g dB is something else than published\n", static_cast<double>(db));
            exit(1);
        }
        levels.push_back("{\"db\": " + number(static_cast<double>(db)) + ", \"gain\": " + number(static_cast<double>(to), 6) + (published ? std::string(", \"published\": ") + published : "") + "}");
    }
    for (const auto &[part, dots, triplet, tempo] : std::vector<std::tuple<int, int, bool, int>>{{1, 0, false, 120}, {2, 0, false, 120}, {4, 0, false, 120}, {4, 1, false, 120}, {4, 2, false, 120}, {4, 0, true, 120}, {8, 0, false, 90}, {8, 1, false, 90}, {8, 0, true, 90}, {16, 0, false, 174}}) {
        const Length length{part, dots, triplet};
        lengths.push_back("{\"part\": " + std::to_string(part) + ", \"dots\": " + std::to_string(dots) + ", \"triplet\": " + yes(triplet) + ", \"quarters\": " + number(quarters(length)) + ", \"tempo\": " + std::to_string(tempo) + ", \"ms\": " + number(ms_of(quarters(length), tempo), 3) + "}");
    }
    for (const auto &[ticks, signature, resolution] : std::vector<std::tuple<int, Signature, int>>{{0, {}, 480}, {479, {}, 480}, {480, {}, 480}, {1920, {}, 480}, {4440, {}, 480}, {-1, {}, 480}, {-1920, {}, 480}, {-1921, {}, 480}, {1440, {6, 8}, 480}, {240, {6, 8}, 480}, {1439, {6, 8}, 480}, {1440, {3, 4}, 480}, {100000, {7, 8}, 960}, {96, {}, 96}, {5, {5, 16}, 24}}) {
        const Place place = place_of(ticks, signature, resolution);
        places.push_back("{\"ticks\": " + std::to_string(ticks) + ", " + signature_of(signature) + ", \"resolution\": " + std::to_string(resolution) + ", \"bar\": " + std::to_string(place.bar) + ", \"beat\": " + std::to_string(place.beat) + ", \"tick\": " + std::to_string(place.tick) + ", \"text\": " + json_text(text_of(place)) + ", \"ms_at_120\": " +
                         number(ms_of_ticks(ticks, 120, resolution), 3) + "}");
    }
    for (const std::vector<int> &at : std::vector<std::vector<int>>{{1000, 1500, 2000, 2520}, {0, 400, 800, 1200, 1600, 2000, 2400, 2800, 3300, 3800}, {0, 500, 3000, 3600}, {0, 2000, 4001}, {500, 500, 900}}) {
        Taps all;
        Texts gives;
        for (const int ms : at) {
            const std::optional<float> tempo = all.tap(ms);
            gives.push_back(tempo ? number(static_cast<double>(*tempo), 3) : "null");
        }
        taps.push_back("{\"at\": " + whole(at) + ", \"gives\": " + list_of(gives, false) + "}");
    }
    // The tables of M2-115-U 1.0.2, and then those that MIDI 1.0 needs
    const auto add = [&](uint32_t value, int from, int to, const char *table) {
        scales.push_back("{\"value\": " + std::to_string(value) + ", \"from_bits\": " + std::to_string(from) + ", \"to_bits\": " + std::to_string(to) + ", \"gives\": " + std::to_string(scaled(value, from, to)) + (table ? std::string(", \"published\": ") + json_text(table) : "") + "}");
    };
    for (const uint32_t value : {0, 5, 30, 32, 64, 70, 96, 120, 127}) {
        add(value, 7, 16, "table 5"), add(value, 7, 32, "table 6");
    }
    for (const uint32_t value : {0, 5, 30, 16384, 32768, 40000, 49152, 65000, 65535}) {
        add(value, 16, 32, "table 7");
    }
    for (const uint32_t value : {5120, 32768, 44730, 65535}) {
        add(value, 16, 7, "table 8");
    }
    for (const uint32_t value : {0u, 1u, 63u, 64u, 65u, 127u}) {
        add(value, 7, 14, nullptr);
    }
    for (const uint32_t value : {0u, 8191u, 8192u, 8193u, 16383u}) {
        add(value, 14, 32, nullptr), add(value, 14, 7, nullptr);
    }
    for (const uint32_t value : {0u, 0x7FFFFFFFu, 0x80000000u, 0xFFFFFFFFu}) {
        add(value, 32, 14, nullptr), add(value, 32, 7, nullptr);
    }
    add(1, 1, 7, nullptr), add(1, 1, 32, nullptr);
    // Where keys lie, and what a finger on a keybed is
    Texts boards, bends, slides, zones, messages, given;
    for (const auto &[from, to] : std::vector<std::pair<int, int>>{{48, 72}, {61, 63}, {60, 71}}) {
        const Board board(from, to);
        Texts each, pitches;
        for (int note = board.from(); note <= board.to(); note++) {
            each.push_back("{\"note\": " + std::to_string(note) + ", \"middle\": " + number(static_cast<double>(board.middle(note)), 5) + "}");
        }
        for (const float x : {0.0f, 0.1f, 0.25f, 0.5f, 0.77f, 1.0f}) {
            pitches.push_back("{\"x\": " + number(static_cast<double>(x)) + ", \"pitch\": " + number(static_cast<double>(board.pitch(x)), 4) + ", \"low\": " + std::to_string(board.under(x, 0.2f)) + ", \"high\": " + std::to_string(board.under(x, 0.8f)) + "}");
        }
        boards.push_back("{\"from\": " + std::to_string(from) + ", \"to\": " + std::to_string(to) + ", \"has_from\": " + std::to_string(board.from()) + ", \"has_to\": " + std::to_string(board.to()) + ", \"whites\": " + std::to_string(board.whites()) + ", \"keys\": " + list_of(each, false) + ", \"at\": " + list_of(pitches, false) + "}");
    }
    const Board board(48, 72);
    for (const auto &[note, beside, x] : std::vector<std::tuple<int, float, float>>{{48, 0, 0.1f}, {48, 0.3f, 0}, {48, 0.3f, 0.02f}, {48, 0.3f, 0.5f}, {60, -0.4f, 0.4f}, {61, 0.2f, 0.6f}, {72, 0, 0}, {52, 0.4f, 0.2f}}) {
        const float began = board.middle(note) + beside / static_cast<float>(board.whites());
        bends.push_back("{\"note\": " + std::to_string(note) + ", \"began\": " + number(static_cast<double>(began), 6) + ", \"x\": " + number(static_cast<double>(x)) + ", \"bend\": " + number(static_cast<double>(mpe::bend_at(board, note, began, x)), 3) + "}");
    }
    for (const auto &[began, up] : std::vector<std::pair<float, float>>{{0.75f, 0.75f}, {0.75f, 1}, {0.75f, 0.375f}, {0.2f, 0.6f}, {0, 0}}) {
        slides.push_back("{\"began\": " + number(static_cast<double>(began)) + ", \"up\": " + number(static_cast<double>(up)) + ", \"absolute\": " + number(static_cast<double>(mpe::slide_at(began, up, false)), 5) + ", \"relative\": " + number(static_cast<double>(mpe::slide_at(began, up, true)), 5) + "}");
    }
    const auto bytes = [](const std::vector<mpe::Message> &all) {
        std::vector<int> each;
        for (const mpe::Message &one : all) {
            each.insert(each.end(), one.bytes, one.bytes + one.count);
        }
        return whole(each);
    };
    // The examples of M1-100-UM, appendix B, one after the other from nothing
    for (const auto &[example, steps] : std::vector<std::pair<const char *, std::vector<std::pair<mpe::Zone, int>>>>{{"B.1", {{mpe::Zone::Lower, 15}}}, {"B.2", {{mpe::Zone::Lower, 7}, {mpe::Zone::Upper, 0}}}, {"B.3", {{mpe::Zone::Lower, 7}, {mpe::Zone::Upper, 7}}}, {"B.4", {{mpe::Zone::Upper, 15}}}, {"B.5", {{mpe::Zone::Lower, 7}, {mpe::Zone::Upper, 11}}}, {"B.6", {{mpe::Zone::Lower, 7}, {mpe::Zone::Upper, 14}}}}) {
        mpe::Zones now = {0, 0};
        Texts each;
        for (const auto &[zone, members] : steps) {
            now = mpe::configured(now, zone, members);
            each.push_back(std::string("{\"zone\": \"") + (zone == mpe::Zone::Lower ? "lower" : "upper") + "\", \"members\": " + std::to_string(members) + ", \"bytes\": " + bytes(mpe::configuration(zone, members)) + ", \"lower\": " + whole(mpe::members_of(now, mpe::Zone::Lower)) + ", \"upper\": " + whole(mpe::members_of(now, mpe::Zone::Upper)) + "}");
        }
        zones.push_back(std::string("{\"published\": \"") + example + "\", \"steps\": " + list_of(each, false) + "}");
    }
    for (const auto &[semitones, range] : std::vector<std::pair<float, int>>{{0, 48}, {1, 48}, {0.5f, 48}, {-12, 48}, {48, 48}, {-48, 48}, {60, 48}, {2, 2}, {1, 0}}) {
        const int bend = mpe::bend_of(semitones, range);
        messages.push_back("{\"semitones\": " + number(static_cast<double>(semitones)) + ", \"range\": " + std::to_string(range) + ", \"bend\": " + std::to_string(bend) + ", \"bytes_on_channel_3\": " + bytes({mpe::bend(3, semitones, range)}) + "}");
    }
    mpe::Channels channels({2, 3, 4});
    for (const auto &[note, channel] : std::vector<std::pair<int, int>>{{60, 0}, {62, 0}, {64, 0}, {65, 0}, {62, 3}, {60, 2}, {64, 4}, {64, 0}, {70, 0}, {71, 0}}) {
        if (channel) {
            channels.give_back(channel, note);
            given.push_back("{\"ends\": " + std::to_string(note) + ", \"on\": " + std::to_string(channel) + "}");
        } else {
            given.push_back("{\"begins\": " + std::to_string(note) + ", \"gets\": " + std::to_string(channels.take(note)) + "}");
        }
    }
    const std::string of_mpe = "{\"bend_range\": " + std::to_string(mpe::BEND) + ", \"manager_bend_range\": " + std::to_string(mpe::MANAGER_BEND) + ", \"slide_controller\": " + std::to_string(mpe::SLIDE) + ", \"zones\": " + list_of(zones, false) + ", \"bends\": " + list_of(messages, false) + ", \"set_bend_range\": " + bytes(mpe::bend_range(3, 48)) +
                               ", \"channels\": {\"members\": [2, 3, 4], \"steps\": " + list_of(given, false) + "}, \"fingers\": {\"from\": 48, \"to\": 72, \"bends\": " + list_of(bends, false) + ", \"slides\": " + list_of(slides, false) + "}}";
    std::ofstream(out + "/music.json") << "{\"about\": \"arx::music\", \"notes\": " << list_of(notes, false) << ", \"parsed\": " << list_of(parsed, false) << ", \"not_a_note\": " << list_of(refused) << ", \"nearest\": " << list_of(nearest, false) << ", \"cents\": " << list_of(cents_of, false) << ", \"modes\": " << list_of(modes_of, false)
                                       << ", \"levels\": " << list_of(levels, false) << ", \"lengths\": " << list_of(lengths, false) << ", \"places\": " << list_of(places, false) << ", \"taps\": {\"most\": " << Taps::MOST << ", \"pause\": " << Taps::PAUSE << ", \"each\": " << list_of(taps, false) << "}, \"scaled\": " << list_of(scales, false) << ", \"boards\": " << list_of(boards, false) << ", \"mpe\": " << of_mpe << "}\n";
}

// Where the line of an envelope goes, and what a wave looks like, as numbers
static void shapes()
{
    Texts envelopes_of, bends, waves_of, columns, times, spectra;
    for (const auto &[why, stages] : std::vector<std::pair<const char *, std::vector<EnvelopeStage>>>{{"Four stages: up, down to where it stays, and down to nothing", envelopes::adsr(10, 100, 0.5f, 1000)}, {"A hold stays at the top", envelopes::ahdsr(1, 50, 200, 0.7f, 300)}, {"Two stages take all of the picture", envelopes::ad(5, 10000)},
                                                                                                     {"Levels of their own", {{.id = "rise", .time = 100, .level = 0.8f}, {.id = "dip", .time = 100, .level = 0.2f}, {.id = "end", .time = 100, .level = 0, .fixed = true}}},
                                                                                                     {"Places take the place of how far a time is on its way, and both can be in one", {{.id = "attack", .level = 1, .fixed = true, .place = 0}, {.id = "decay", .place = 0.445f}, {.id = "sustain", .level = 0.6f}, {.id = "release", .time = 100, .level = 0, .fixed = true}}},
                                                                                                     {"With both the place counts", {{.id = "attack", .time = 10000, .level = 1, .fixed = true, .place = 0.5f}, {.id = "release", .level = 0, .fixed = true, .place = 1}}}}) {
        Json json;
        json.open('[');
        for (const EnvelopeStage &one : stages) {
            json.open('{');
            Recorder::write_stage(json, one);
            json.close('}');
        }
        json.close(']');
        Texts spans;
        for (const envelopes::Span &one : envelopes::picture_of(stages, Travel(1, 10000, 0.1f, ScaleKind::Log, 200))) {
            const auto n = [](float value) { return number(static_cast<double>(value), 5); };
            spans.push_back("{\"from_x\": " + n(one.from_x) + ", \"from_y\": " + n(one.from_y) + ", \"to_x\": " + n(one.to_x) + ", \"to_y\": " + n(one.to_y) + "}");
        }
        envelopes_of.push_back("{\"why\": " + json_text(why) + ", \"stages\": " + json.out + ", \"spans\": " + list_of(spans, false) + "}");
    }
    for (const float curve : {-1.0f, -0.5f, 0.0f, 0.25f, 0.8f, 1.0f}) {
        Texts gives;
        for (int i = 0; i <= 4; i++) {
            gives.push_back(number(static_cast<double>(envelopes::bend(static_cast<float>(i) / 4, curve)), 5));
        }
        bends.push_back("{\"curve\": " + number(static_cast<double>(curve)) + ", \"at_quarters\": " + list_of(gives, false) + "}");
    }
    for (const WaveShape shape : {WaveShape::Sine, WaveShape::Triangle, WaveShape::Saw, WaveShape::SawDown, WaveShape::Square}) {
        Texts gives;
        for (int i = 0; i < 8; i++) {
            gives.push_back(number(static_cast<double>(waves::at(shape, static_cast<float>(i) / 8)), 5));
        }
        waves_of.push_back("{\"shape\": " + json_text(name_of(shape)) + ", \"at_eighths\": " + list_of(gives, false) + "}");
    }
    const auto as_list = [](const std::vector<waves::Column> &all) {
        Texts each;
        for (const waves::Column &one : all) {
            each.push_back("{\"low\": " + number(static_cast<double>(one.low), 5) + ", \"high\": " + number(static_cast<double>(one.high), 5) + "}");
        }
        return list_of(each, false);
    };
    const auto samples_text = [](const std::vector<float> &all) {
        Texts each;
        for (const float one : all) {
            each.push_back(number(static_cast<double>(one)));
        }
        return list_of(each, false);
    };
    for (const auto &[why, samples, from, to, count] : std::vector<std::tuple<const char *, std::vector<float>, float, float, int>>{{"No peak is lost", {0, 0, 0, 1, 0, 0, -1, 0, 0}, 0, 1, 2}, {"Between two samples it is straight", {0, 1}, 0, 1, 4}, {"A part of it", {0, 1, 2, 3, 4}, 0.5f, 1, 2}, {"One sample", {0.5f}, 0, 1, 2}, {"None", {}, 0, 1, 3}}) {
        columns.push_back("{\"why\": " + json_text(why) + ", \"samples\": " + samples_text(samples) + ", \"from\": " + number(static_cast<double>(from)) + ", \"to\": " + number(static_cast<double>(to)) + ", \"gives\": " + as_list(waves::columns_of(samples, from, to, count)) + "}");
    }
    for (const bool even : {false, true}) {
        const std::vector<float> levels = {-60, -40, 0, -40, -60};
        spectra.push_back("{\"levels\": " + samples_text(levels) + ", \"even\": " + yes(even) + ", \"low\": 100, \"high\": 10000, \"hz\": " + samples_text({waves::hz_of(0, 5, even, 100, 10000), waves::hz_of(1, 5, even, 100, 10000), waves::hz_of(2, 5, even, 100, 10000), waves::hz_of(3, 5, even, 100, 10000), waves::hz_of(4, 5, even, 100, 10000)}) + ", \"gives\": " + as_list(waves::spectrum_of(levels, even, 100, 10000, 4)) + "}");
    }
    for (const float ms : {1.0f, 8.55f, 9.94f, 9.95f, 250.4f, 999.4f, 999.5f, 1250.0f, 9994.0f, 9995.0f, 60000.0f}) {
        times.push_back("{\"ms\": " + number(static_cast<double>(ms), 2) + ", \"shows\": " + json_text(time_text(ms)) + "}");
    }
    std::ofstream(out + "/shapes.json") << "{\"about\": \"arx::waves\", \"least\": " << number(static_cast<double>(envelopes::LEAST)) << ", \"held\": " << number(static_cast<double>(envelopes::HELD)) << ", \"envelopes\": " << list_of(envelopes_of, false) << ", \"bends\": " << list_of(bends, false) << ", \"times\": " << list_of(times, false) << ", \"waves\": " << list_of(waves_of, false)
                                        << ", \"columns\": " << list_of(columns, false) << ", \"spectra\": " << list_of(spectra, false) << "}\n";
}

static void note_fields()
{
    const auto way = [](const char *options, NoteFieldOptions with) {
        return Way<NoteField>{options, [with](lv_obj_t *in) { return note_field(in, with); }, [](NoteField &one, const std::string &text) { return one.stage()->registry().operate(one.id(), {.op = Op::Set, .option = text}) == Result::Done; }, [](NoteField &one) { return std::to_string(one.value()); }, [](NoteField &one) { return one.text(); }};
    };
    const Way<NoteField> plain = way("", {}), other = way("{\"middle_c\": \"c4\", \"flats\": true, \"min\": 48, \"max\": 72}", {.min = 48, .max = 72, .middle_c = MiddleC::C4, .flats = true});
    const std::string more = "{" + cases_of<NoteField>(other, {"C4", "Db4", "61", "C3", "C5"}, {"C#5", "B2", "73", "Do4"}, {"61", "C#4"}, {{"60", {-1}}, {"72", {PRESS, 1}}, {"70", {PRESS, 4}}, {"49", {PRESS, PRESS, PRESS, 1, PRESS, 1}}}) + typing_of<NoteField>(other, {{"60", 0, {{Key::Paste, "C#5"}}}}) + holds_of<NoteField>(other, "60", {"61", "100", "C5", "nothing"}) + "}";
    const std::string says = said<NoteField>(plain, "61", [](NoteField &one) { return "\"text\": " + json_text(one.text()) + ", \"aside_words\": " + json_text(one.aside_words()); });
    write("note_field", cases_of<NoteField>(plain, {"C#3", "Db3", "61", "g8", "C-2", "B#2"}, {"H3", "C", "C##3", "128", "G#8", "C#3 60", ""}, {"61", "Db3", "0", "127"}, {{"60", {PRESS, 1}}, {"60", {PRESS, -1}}, {"60", {1, PRESS, 1}}, {"127", {PRESS, 1}}, {"127", {1, PRESS, 1}}, {"0", {1, PRESS, -1}}}) +
                            typing_of<NoteField>(plain, {{"60", 0, {{Key::Type, "f#5"}}}, {"60", 0, {{Key::Type, "a2"}}}, {"60", 1, {{Key::Type, "-1"}}}, {"60", 0, {{Key::Type, "h"}}}, {"66", 1, {{Key::Backspace, "", 2}}}, {"60", 0, {{Key::Paste, " Eb4 "}}}, {"60", 1, {{Key::Paste, "72"}}}, {"60", 0, {{Key::Paste, "C#3 60"}}}, {"60", 0, {{Key::Paste, "200"}}}}) +
                            holds_of<NoteField>(plain, "60", {"61", "127", "C3", "nothing"}) + asides_of<NoteField>(plain, {{"61"}, {"61", 1}}),
          {more}, {says});
}

int main(int count, char **arguments)
{
    if (count < 3) {
        fprintf(stderr, "music_cases <font> <directory>\n");
        return 2;
    }
    start_cases(arguments);
    arithmetic();
    shapes();
    note_fields();
    return 0;
}
