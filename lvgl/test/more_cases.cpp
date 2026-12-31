// Writes the catalogue's cases for what has no program of its own: run.sh more_cases
#include <tuple>
#include "../src/json_writer.hpp"
#include "cases.hpp"

static std::string bytes_of(const std::vector<uint8_t> &all)
{
    std::vector<std::string> each;
    for (const uint8_t one : all) {
        each.push_back(std::to_string(one));
    }
    return list_of(each, false);
}

static void qr_codes()
{
    static const char *const levels[] = {"low", "medium", "quartile", "high"};
    Texts most, formats, versions, codes, blocks;
    for (int level = 0; level < 4; level++) {
        Texts each, masks;
        for (int version = 1; version <= qr::LARGEST; version++) {
            each.push_back(std::to_string(qr::most_bytes(version, static_cast<qr::Level>(level))));
        }
        for (int mask = 0; mask < 8; mask++) {
            masks.push_back(std::to_string(qr::format_bits(static_cast<qr::Level>(level), mask)));
        }
        most.push_back(json_text(levels[level]) + ": " + list_of(each, false));
        formats.push_back(json_text(levels[level]) + ": " + list_of(masks, false));
    }
    for (int version = 7; version <= qr::LARGEST; version++) {
        versions.push_back("{\"version\": " + std::to_string(version) + ", \"bits\": " + std::to_string(qr::version_bits(version)) + "}");
    }
    for (const auto &[data, count] : std::vector<std::pair<std::vector<uint8_t>, int>>{{{0x10, 0x20, 0x0C, 0x56, 0x61, 0x80, 0xEC, 0x11, 0xEC, 0x11, 0xEC, 0x11, 0xEC, 0x11, 0xEC, 0x11}, 10}, {{0}, 7}, {{1, 2, 3}, 17}}) {
        blocks.push_back("{\"data\": " + bytes_of(data) + ", \"count\": " + std::to_string(count) + ", \"gives\": " + bytes_of(qr::correction(data, count)) + "}");
    }
    const struct {
        std::string text;
        qr::Level level;
        int version, mask;
    } some[] = {{"", qr::Level::Medium, 0, -1}, {"kit", qr::Level::High, 0, 0}, {"kit", qr::Level::High, 0, 5}, {"Caf\xC3\xA9", qr::Level::Medium, 0, -1}, {"https://arx.invalid/pair?code=1234", qr::Level::Medium, 0, -1}, {"WIFI:T:WPA;S:Attic;P:hunter2;;", qr::Level::Quartile, 0, 3},
                {std::string(100, 'x'), qr::Level::Medium, 0, 7}, {std::string(70, 'k'), qr::Level::High, 0, 2}, {std::string(271, 'q'), qr::Level::Low, 0, 6}, {"small in a large one", qr::Level::Low, 5, 4}, {std::string(272, 'q'), qr::Level::Low, 0, -1}};
    for (const auto &one : some) {
        qr::Code code;
        std::string found = "{\"text\": " + json_text(one.text) + ", \"level\": " + json_text(levels[static_cast<int>(one.level)]) + (one.version ? ", \"ask_version\": " + std::to_string(one.version) : "") + (one.mask >= 0 ? ", \"ask_mask\": " + std::to_string(one.mask) : "");
        if (qr::encode(one.text, one.level, code, one.version, one.mask)) {
            Texts rows;
            for (int y = 0; y < code.size; y++) {
                std::string row;
                for (int x = 0; x < code.size; x++) {
                    row += code.at(x, y) ? '#' : '.';
                }
                rows.push_back(row);
            }
            found += ", \"version\": " + std::to_string(code.version) + ", \"mask\": " + std::to_string(code.mask) + ", \"rows\": " + list_of(rows);
        } else {
            found += ", \"why\": \"too_long\"";
        }
        codes.push_back(found + "}");
    }
    const auto object = [](const Texts &all) {
        const std::string list = list_of(all, false);
        return "{" + list.substr(1, list.size() - 2) + "}";
    };
    std::ofstream(out + "/qr.json") << "{\"about\": \"arx::qr\", \"most_bytes\": " << object(most) << ", \"format_bits\": " << object(formats) << ", \"version_bits\": " << list_of(versions, false) << ", \"correction\": " << list_of(blocks, false) << ", \"codes\": " << list_of(codes, false) << "}\n";
}

// A number in one unit and in another
static void in_units()
{
    const auto number = [](float value) {
        Json json;
        json.value(value);
        return json.out;
    };
    Texts converted, stepped;
    const Unit fahrenheit = {.factor = 0.5555556f, .offset = -17.77778f}, feet = {.factor = 0.3048f}, down = {.factor = -1, .offset = 100};
    for (const auto &[value, unit] : std::vector<std::pair<float, Unit>>{{0, fahrenheit}, {20, fahrenheit}, {-40, fahrenheit}, {1, feet}, {3.048f, feet}, {30, down}}) {
        const float shown = units::from_base(value, unit);
        converted.push_back("{\"value\": " + number(value) + ", \"factor\": " + number(unit.factor) + ", \"offset\": " + number(unit.offset) + ", \"shows\": " + json_text(number_text(shown, 0.1f)) + ", \"back\": " + json_text(number_text(units::to_base(shown, unit), 0.001f)) + "}");
    }
    for (const auto &[value, step, steps] : std::vector<std::tuple<float, float, int>>{{20, 1, 1}, {20.4f, 1, 1}, {20.4f, 1, -1}, {20.4f, 1, 2}, {67.99999f, 1, 1}, {68.00001f, 1, -1}, {0.3f, 0.1f, 1}, {12, 5, -1}, {-7, 5, 1}}) {
        stepped.push_back("{\"value\": " + number(value) + ", \"step\": " + number(step) + ", \"steps\": " + std::to_string(steps) + ", \"gives\": " + number(units::stepped(value, step, steps)) + "}");
    }
    // How a number is written, and that what a stepper tells comes back as it was set
    Texts written, told;
    for (const auto &[value, step, unit] : std::vector<std::tuple<float, float, const char *>>{{38, 1, "\xC2\xB5T"}, {15, 1, "\xC2\xB5g/m\xC2\xB3"}, {21.5f, 0.5f, "\xC2\xB0" "C"}, {90, 1, "\xC2\xB0/s"}, {6, 1, "\xE2\x80\xB2"}, {6, 1, "\xE2\x80\xB3"}, {50, 1, "%"}, {5, 1, "min"}, {5, 1, ""}, {2.5f, 1, "g"},
                                                                                             {-2.5f, 1, ""}, {0.25f, 0.1f, ""}, {-0.04f, 0.1f, ""}, {273.15f, 0.1f, "K"}, {294.55f, 0.1f, "K"}, {52.5f, 1, "%"}, {1.005f, 0.01f, ""}, {0.003f, 0.001f, "inHg"}, {0.4825f, 0.001f, "kg"}, {0.0005f, 0.0005f, ""}, {1, 0.25f, ""}, {482, 5, "g"}, {0.3333333f, 0.3333333f, ""}}) {
        written.push_back("{\"value\": " + number(value) + ", \"step\": " + number(step) + ", \"unit\": " + json_text(unit) + ", \"shows\": " + json_text(number_text(value, step, unit)) + "}");
    }
    const Unit mercury = {.factor = 33.86389f, .step = 0.01f};
    for (const float shown : {29.92f, 30.15f, 28.5f, 31.01f}) {
        char exact[32];
        snprintf(exact, sizeof(exact), "%.9g", static_cast<double>(units::to_base(shown, mercury)));
        told.push_back("{\"shown\": " + number(shown) + ", \"factor\": " + number(mercury.factor) + ", \"offset\": 0, \"step\": 0.01, \"value\": " + exact + ", \"shows\": " + json_text(number_text(units::from_base(strtof(exact, nullptr), mercury), 0.01f)) + ", \"again\": " + number(units::from_base(strtof(exact, nullptr), mercury)) + "}");
    }
    std::ofstream(out + "/units.json") << "{\"about\": \"arx::units\", \"converted\": " << list_of(converted, false) << ", \"stepped\": " << list_of(stepped, false) << ", \"written\": " << list_of(written, false) << ", \"told\": " << list_of(told, false) << "}\n";
}

static void gradients()
{
    const auto way = [](const char *options, GradientFieldOptions given) {
        return Way<GradientField>{options, [given](lv_obj_t *in) { return gradient_field(in, given); }, [](GradientField &one, const std::string &text) { return one.set_value(text); }, [](GradientField &one) { return one.value(); }, [](GradientField &one) { return one.value(); }};
    };
    const auto plain = way("", {});
    const auto clear = way("{\"alpha\": true}", {.alpha = true});
    const std::string three = "#ff0000 0%, #00ff00 50%, #0000ff 100%";
    const auto typing = [&](const Way<GradientField> &field) {
        return typing_of(field, {{three, 0, {{Key::Paste, "#fff 0%, #000 100%"}}}, {three, 1, {{Key::Paste, "#fff"}}}, {three, 0, {{Key::Paste, "#ffff 0%, #0008 100%"}}}, {three, 0, {{Key::Type, "f"}}}});
    };
    write("gradient_field", cases_of(plain, {three, "#fff, #000", "#fff,#888,#000", "fff 10%, 000 20.5%", "#111 50%, #222 50%", "#000, #111, #222, #333, #444, #555, #666, #777"},
                                    {"", "#fff", "#fff 0%, red 100%", "#fff 0%, #000", "#fff 60%, #000 40%", "#fff 0%, #000 101%", "#fff 0, #000 1", "#fff 0%, #000 100%,", "#fff80 0%, #000 100%", "#ffff 0%, #0008 100%", "#000, #111, #222, #333, #444, #555, #666, #777, #888"},
                                    {"#fff, #000", "#fff,#888,#000", "fff 10%, 000 20.55%"},
                                    {{three, {1, PRESS, 7}}, {three, {1, PRESS, 90}}, {three, {PRESS, -1}}, {three, {PRESS, 51}}, {three, {3, PRESS}}, {"#fff 0%, #000 100%", {2, PRESS, PRESS, 5}}, {"#fff 0%, #888 12.5%, #000 100%", {1, PRESS, 1}}, {"#fff 0%, #888 12.5%, #000 100%", {1, PRESS, -1}}}) +
                                typing(plain) + holds_of(plain, three, {"#fff, #000", "", "nothing"}) + asides_of(plain, {{three}, {three, 1}, {three, 3}}),
          {"{" + cases_of(clear, {"#ffff 0%, #0008 100%", "#fff, #000"}, {"#ff 0%, #000 100%"}, {"#ffff, #0008"}, {}) + "}"});
    Texts between, at;
    const auto number = [](float value) {
        Json json;
        json.value(value);
        return json.out;
    };
    for (const char *text : {"#ff0000 0%, #0000ff 100%", "#ff0000 0%, #00ff00 50%, #0000ff 100%", "#ff0000 40%, #0000ff 60%", "#ff0000 90%, #0000ff 100%", "#ff0000 10%, #00ff00 30%, #0000ff 31%"}) {
        std::vector<gradient::Stop> stops;
        gradient::parse(text, stops);
        const gradient::Stop one = gradient::between(stops);
        between.push_back("{\"gradient\": " + json_text(text) + ", \"place\": " + number(one.at) + ", \"color\": " + json_text(colour::rgba_text(one.rgba)) + "}");
        for (const float share : {0.0f, 0.25f, 0.5f, 0.55f, 1.0f}) {
            at.push_back("{\"gradient\": " + json_text(text) + ", \"place\": " + number(share) + ", \"color\": " + json_text(colour::rgba_text(gradient::at(stops, share))) + "}");
        }
    }
    std::ofstream(out + "/gradients.json") << "{\"about\": \"arx::gradient\", \"at\": " << list_of(at, false) << ", \"between\": " << list_of(between, false) << "}\n";
}

int main(int count, char **arguments)
{
    if (count < 3) {
        fprintf(stderr, "more_cases <font> <directory>\n");
        return 2;
    }
    start_cases(arguments);
    qr_codes();
    in_units();
    gradients();
    return 0;
}
