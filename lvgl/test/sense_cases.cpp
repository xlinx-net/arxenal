// Writes the catalogue's cases for what sensors measure: run.sh sense_cases. What is `published` was looked up, and is what test/sensing holds the arithmetic to
#include <cmath>
#include <tuple>
#include "recorder.hpp"
#include "cases.hpp"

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

static std::string maybe(const Maybe &value, int digits)
{
    return value ? number(static_cast<double>(*value), digits) : "null";
}

static std::string object(const Texts &all)
{
    const std::string list = list_of(all, false);
    return "{" + list.substr(1, list.size() - 2) + "}";
}

static std::string zones_of(const std::vector<Zone> &zones)
{
    Texts all;
    for (const Zone &one : zones) {
        Json json;
        json.open('{');
        write_zone(json, one);
        json.close('}');
        all.push_back(json.out);
    }
    return list_of(all, false);
}

static void in_units()
{
    Texts quantities, shown, rounded, among, changes, ages, zones;
    for (int i = 0; i < measures::COUNT; i++) {
        const Quantity quantity = static_cast<Quantity>(i);
        const std::string name = json_text(measures::name_of(quantity));
        Texts units;
        for (const Unit &one : measures::units_of(quantity)) {
            Json json;
            json.open('{');
            json.add("id", one.id), json.add("label", one.label), json.add("factor", one.factor), json.add("offset", one.offset), json.add("step", one.step);
            json.close('}');
            units.push_back(json.out);
            for (const float value : quantity == Quantity::Temperature ? std::vector<float>{-40, 0, 21.4f, 100} : quantity == Quantity::Pressure ? std::vector<float>{1013.25f, 990} : std::vector<float>{0, 1, 37.5f, 1852}) {
                shown.push_back("{\"quantity\": " + name + ", \"value\": " + number(static_cast<double>(value)) + ", \"unit\": " + json_text(one.id) + ", \"shows\": " + json_text(written(value, one, 0)) + "}");
            }
        }
        quantities.push_back(name + ": " + list_of(units, false));
    }
    for (const auto &[value, step] : std::vector<std::pair<float, float>>{{2.5f, 1}, {-2.5f, 1}, {2.4f, 1}, {1.005f, 0.01f}, {1013.25f, 0.1f}, {482, 5}, {-0.04f, 0.1f}}) {
        rounded.push_back("{\"value\": " + number(static_cast<double>(value)) + ", \"step\": " + number(static_cast<double>(step)) + ", \"gives\": " + number(static_cast<double>(measures::rounded(value, step))) + "}");
    }
    const std::vector<measures::Span> spans = {{0, 3}, {3, 6}, {8, 11}};
    for (const float value : {-5.0f, 0.0f, 2.9f, 3.0f, 6.0f, 7.0f, 8.0f, 11.0f, 99.0f}) {
        among.push_back("{\"value\": " + number(static_cast<double>(value)) + ", \"gives\": " + std::to_string(measures::among(spans, value)) + "}");
    }
    using Samples = std::vector<measures::Sample>;
    for (const auto &[samples, seconds] : std::vector<std::pair<Samples, int64_t>>{{{{0, 1010}, {3600, 1011}, {10800, 1012}}, 10800}, {{{0, 1010}, {7200, 1012}, {14400, 1011}}, 10800}, {{{0, 1010}, {10799, 1012}}, 10800}, {{{0, 1010}}, 10800}, {{}, 10800}, {{{5, 1}, {5, 2}}, 1}, {{{9, 1}, {5, 2}}, 1}}) {
        Texts each;
        for (const measures::Sample &one : samples) {
            each.push_back("{\"at\": " + std::to_string(one.at) + ", \"value\": " + number(static_cast<double>(one.value)) + "}");
        }
        changes.push_back("{\"samples\": " + list_of(each, false) + ", \"seconds\": " + std::to_string(seconds) + ", \"gives\": " + maybe(measures::change(samples, seconds), 3) + "}");
    }
    for (const int seconds : {0, 1, 59, 60, 119, 3600, 86399, 86400, 200000}) {
        ages.push_back("{\"seconds\": " + std::to_string(seconds) + ", \"words\": " + json_text(age_words(seconds)) + "}");
    }
    zones.push_back("\"hygrometer\": " + zones_of(humidity_zones())), zones.push_back("\"barometer\": " + zones_of(pressure_trends())), zones.push_back("\"wind\": " + zones_of(beaufort())), zones.push_back("\"battery\": " + zones_of(battery_zones()));
    for (const AirKind kind : {AirKind::Co2, AirKind::Voc, AirKind::Particles}) {
        zones.push_back(json_text("air_quality " + name_of(kind)) + ": " + zones_of(air_zones(kind)));
    }
    for (const LightKind kind : {LightKind::Lux, LightKind::Uv}) {
        zones.push_back(json_text("light_level " + name_of(kind)) + ": " + zones_of(light_zones(kind)));
    }
    std::ofstream(out + "/measures.json") << "{\"about\": \"arx::measures\", \"quantities\": " << object(quantities) << ", \"shown\": " << list_of(shown, false) << ", \"rounded\": " << list_of(rounded, false)
                                           << ", \"spans\": [{\"from\": 0, \"to\": 3}, {\"from\": 3, \"to\": 6}, {\"from\": 8, \"to\": 11}], \"among\": " << list_of(among, false) << ", \"changes\": " << list_of(changes, false) << ", \"ages\": " << list_of(ages, false) << ", \"zones\": " << object(zones) << "}\n";
}

static const char *const ISO = "ISO 2533:1975, table 5", *const USSA = "U.S. Standard Atmosphere, 1976, table I", *const DEW = "DAfStb, guideline for protecting and mending concrete, part 3, table of dew points", *const HEAT = "U.S. National Weather Service, heat index chart, in whole degrees Fahrenheit and without what is added in humid air";

// With what somebody else says it is, if somebody does
static std::string published(double value, int digits, const char *source)
{
    return source ? ", \"published\": " + number(value, digits) + ", \"source\": " + json_text(source) : std::string();
}

static void in_the_air()
{
    Texts altitudes, sea, dew, heat, chill;
    for (const auto &[pressure, reference, high, source] : std::vector<std::tuple<float, float, float, const char *>>{{1013.25f, 1013.25f, 0, ISO}, {898.746f, 1013.25f, 1000, ISO}, {794.952f, 1013.25f, 2000, ISO}, {701.085f, 1013.25f, 3000, ISO}, {620.429f, 1013.25f, 3950, ISO}, {1087.4f, 1013.25f, -600, USSA}, {226.32f, 1013.25f, 11000, USSA},
                                                                                                                 {954.6f, 1021, 0, nullptr}, {1030, 1013.25f, 0, nullptr}, {200, 1013.25f, 0, nullptr}, {1100, 1000, 0, nullptr}, {0, 1013.25f, 0, nullptr}, {1000, 0, 0, nullptr}}) {
        altitudes.push_back("{\"pressure\": " + number(static_cast<double>(pressure), 3) + ", \"reference\": " + number(static_cast<double>(reference), 3) + ", \"gives\": " + maybe(air::altitude(pressure, reference), 1) + published(static_cast<double>(high), 0, source) + "}");
    }
    for (const auto &[pressure, high] : std::vector<std::pair<float, float>>{{898.746f, 1000}, {954.6f, 565}, {1013.25f, 0}, {1020, -100}, {900, 12000}}) {
        sea.push_back("{\"pressure\": " + number(static_cast<double>(pressure), 3) + ", \"altitude\": " + number(static_cast<double>(high), 0) + ", \"gives\": " + maybe(air::at_sea_level(pressure, high), 2) + "}");
    }
    for (const auto &[warm, humid, point] : std::vector<std::tuple<float, float, double>>{{10, 70, 4.79}, {15, 60, 7.36}, {20, 45, 7.73}, {20, 50, 9.30}, {20, 60, 12.00}, {20, 70, 14.40}, {23, 90, 21.34}, {24, 60, 15.73}, {21, 72, 0}, {-10, 80, 0}, {20, 100, 0}, {20, 0, 0}, {20, 101, 0}, {51, 50, 0}, {-41, 50, 0}}) {
        dew.push_back("{\"temperature\": " + number(static_cast<double>(warm)) + ", \"humidity\": " + number(static_cast<double>(humid)) + ", \"gives\": " + maybe(air::dew_point(warm, humid), 2) + published(point, 2, point != 0 ? DEW : nullptr) + "}");
    }
    for (const auto &[hot, humid, feels] : std::vector<std::tuple<int, int, int>>{{80, 40, 80}, {86, 60, 91}, {90, 50, 95}, {90, 70, 105}, {90, 100, 132}, {100, 40, 109}, {100, 55, 124}, {110, 40, 136}, {82, 90, 91}, {80, 100, 0}, {79, 60, 0}, {70, 50, 0}, {55, 80, 0}, {90, 30, 0}, {95, 5, 0}, {112, 12, 0}, {45, 50, 0}, {125, 20, 0}}) {
        const float warm = static_cast<float>(hot - 32) * 5 / 9;
        const Maybe is = air::heat_index(warm, static_cast<float>(humid));
        heat.push_back("{\"temperature\": " + number(static_cast<double>(warm), 4) + ", \"humidity\": " + std::to_string(humid) + ", \"gives\": " + maybe(is, 2) + published((feels - 32) * 5.0 / 9, 2, feels ? HEAT : nullptr) + "}");
    }
    for (const auto &[cold, wind, feels, source] : std::vector<std::tuple<float, float, double, const char *>>{{-160.0f / 9, 15 * 0.44704f, (-19 - 32) * 5.0 / 9, "U.S. National Weather Service, 0 F and 15 mph"}, {-20, 5 / 3.6f, -24, "Environment Canada's formula, 5 km/h"}, {-20, 30 / 3.6f, -33, "Environment Canada, 30 km/h"}, {10, 5, 0, nullptr}, {10.5f, 5, 0, nullptr}, {0, 1.3f, 0, nullptr}}) {
        chill.push_back("{\"temperature\": " + number(static_cast<double>(cold), 4) + ", \"wind\": " + number(static_cast<double>(wind), 4) + ", \"gives\": " + maybe(air::wind_chill(cold, wind), 2) + published(feels, 2, source) + "}");
    }
    std::ofstream(out + "/air.json") << "{\"about\": \"arx::air\", \"altitude\": " << list_of(altitudes, false) << ", \"at_sea_level\": " << list_of(sea, false) << ", \"dew_point\": " << list_of(dew, false) << ", \"heat_index\": " << list_of(heat, false) << ", \"wind_chill\": " << list_of(chill, false) << "}\n";
}

static std::string three(const Three &of)
{
    return "[" + number(static_cast<double>(of.x), 4) + ", " + number(static_cast<double>(of.y), 4) + ", " + number(static_cast<double>(of.z), 4) + "]";
}

static void which_way()
{
    Texts tilts, headings, points, turns, names;
    for (const Three &gravity : std::vector<Three>{{0, 0, 9.81f}, {0, 0, -9.81f}, {0, 1, 0}, {0, -1, 0}, {-1, 0, 0}, {1, 0, 0}, {-1, 1, 1}, {0.1736f, 0, 0.9848f}, {0, 0, 0}}) {
        const std::optional<motion::Tilt> tilt = motion::tilt_of(gravity);
        tilts.push_back("{\"gravity\": " + three(gravity) + (tilt ? ", \"pitch\": " + number(static_cast<double>(tilt->pitch), 2) + ", \"roll\": " + number(static_cast<double>(tilt->roll), 2) + ", \"off_level\": " + number(static_cast<double>(motion::off_level(*tilt)), 2) : std::string(", \"pitch\": null, \"roll\": null")) + "}");
    }
    // What both sensors say with this heading, pitch and roll where the field dips by 60 degrees: equations 6 to 9 of AN4248
    constexpr double R = 3.14159265358979 / 180;
    for (const auto &[yaw, pitch, roll] : std::vector<std::tuple<int, int, int>>{{0, 0, 0}, {90, 0, 0}, {270, 0, 0}, {45, 30, 0}, {200, 0, -40}, {310, -25, 60}, {359, 60, 170}}) {
        const double cy = std::cos(yaw * R), sy = std::sin(yaw * R), cp = std::cos(pitch * R), sp = std::sin(pitch * R), cr = std::cos(roll * R), sr = std::sin(roll * R);
        const auto turned = [&](double x, double z) {
            const double x1 = cy * x, y1 = -sy * x, x2 = cp * x1 - sp * z, z2 = sp * x1 + cp * z;
            // As it is written here, so that others start with the same
            const auto digits = [](double value) { return static_cast<float>(std::round(value * 10000) / 10000); };
            return Three{digits(x2), digits(cr * y1 + sr * z2), digits(-sr * y1 + cr * z2)};
        };
        const Three gravity = turned(0, 9.81), field = turned(25, 50 * std::sin(60 * R));
        headings.push_back("{\"gravity\": " + three(gravity) + ", \"field\": " + three(field) + ", \"gives\": " + maybe(motion::heading(gravity, field), 1) + "}");
    }
    headings.push_back("{\"gravity\": [0, 0, 1], \"field\": [0, 0, 50], \"gives\": " + maybe(motion::heading({0, 0, 1}, {0, 0, 50}), 1) + "}");
    for (const float degrees : {0.0f, 11.2f, 11.25f, 22.4f, 22.5f, 44.0f, 45.0f, 100.0f, 200.0f, 271.0f, 337.4f, 337.5f, 348.75f, 359.9f, 360.0f, -90.0f}) {
        points.push_back("{\"degrees\": " + number(static_cast<double>(degrees), 2) + ", \"of_4\": " + std::to_string(motion::point_of(degrees, 4)) + ", \"of_8\": " + std::to_string(motion::point_of(degrees, 8)) + ", \"of_16\": " + std::to_string(motion::point_of(degrees, 16)) + "}");
    }
    for (int i = 0; i < 16; i++) {
        names.push_back("{\"name\": " + json_text(point_name(i)) + ", \"letters\": " + json_text(point_letters(i)) + "}");
    }
    for (const auto &[from, to] : std::vector<std::pair<float, float>>{{350, 10}, {10, 350}, {0, 180}, {180, 0}, {271, 300}, {5, 5}, {0, 181}}) {
        turns.push_back("{\"from\": " + number(static_cast<double>(from)) + ", \"to\": " + number(static_cast<double>(to)) + ", \"gives\": " + number(static_cast<double>(motion::turn(from, to))) + "}");
    }
    // Words that go by: 340 pixels of them, a gap of 60, and 80 in a second go by in 5 seconds, after 2 at rest
    Texts gone;
    for (const auto &[words, gap, each] : std::vector<std::tuple<int, int, int>>{{340, 60, 80}, {101, 12, 20}, {100, 60, 0}}) {
        for (const int64_t after : std::vector<int64_t>{-1, 0, 1999, 2000, 2013, 3000, 6999, 7000, 9000, 9500, 7000LL * 100000 + 3000}) {
            gone.push_back("{\"words\": " + std::to_string(words) + ", \"gap\": " + std::to_string(gap) + ", \"each\": " + std::to_string(each) + ", \"after\": " + std::to_string(after) + ", \"gives\": " + std::to_string(motion::gone_by(after, words, gap, each)) + "}");
        }
    }
    std::ofstream(out + "/motion.json") << "{\"about\": \"arx::motion\", \"tilt\": " << list_of(tilts, false) << ", \"heading\": " << list_of(headings, false) << ", \"names\": " << list_of(names, false) << ", \"points\": " << list_of(points, false) << ", \"turn\": " << list_of(turns, false) << ", \"gone_by\": " << list_of(gone, false) << "}\n";
}

static void on_the_map()
{
    Texts all;
    for (const double degrees : {27.5916, 86.564, 54.31872, -10.14033, 0.0, -0.5, 9.9999999, -0.0000001, 180.0, -89.99999}) {
        all.push_back("{\"degrees\": " + number(degrees, 7) + ", \"decimal\": " + json_text(places::text_of(degrees, PlaceForm::Decimal)) + ", \"minutes\": " + json_text(places::text_of(degrees, PlaceForm::Minutes)) + ", \"seconds\": " + json_text(places::text_of(degrees, PlaceForm::Seconds)) +
                      ", \"negative\": " + (places::parts_of(degrees, PlaceForm::Seconds).negative ? "true" : "false") + "}");
    }
    std::ofstream(out + "/places.json") << "{\"about\": \"arx::places\", \"written\": " << list_of(all, false) << "}\n";
}

static void of_the_day()
{
    Texts all, invalid;
    for (const char *text : {"00:00", "9:05", "10:09", "10:09:36", "12:00", "15:30:45", "23:59:59"}) {
        clocks::Time time;
        clocks::parse(text, time);
        const clocks::Hands hands = clocks::hands_of(time);
        all.push_back("{\"time\": " + json_text(text) + ", \"hour\": " + number(static_cast<double>(hands.hour), 2) + ", \"minute\": " + number(static_cast<double>(hands.minute), 2) + ", \"second\": " + (time.second < 0 ? "null" : number(static_cast<double>(hands.second), 2)) + ", \"of_twelve\": " + std::to_string(clocks::hour_of_twelve(time.hour)) + "}");
    }
    for (const char *text : {"", "10", "24:00", "10:60", "10:9", "10:09:60", "10:09:", ":09", "10.09", "10:09 ", "-1:00", "010:09", "10:09:30:00"}) {
        clocks::Time time;
        if (clocks::parse(text, time)) {
            fprintf(stderr, "%s is a time\n", text);
            exit(1);
        }
        invalid.push_back(text);
    }
    std::ofstream(out + "/clocks.json") << "{\"about\": \"arx::clocks\", \"hands\": " << list_of(all, false) << ", \"invalid\": " << list_of(invalid) << "}\n";
}

int main(int count, char **arguments)
{
    if (count < 3) {
        fprintf(stderr, "sense_cases <font> <directory>\n");
        return 2;
    }
    start_cases(arguments);
    in_units();
    in_the_air();
    which_way();
    on_the_map();
    of_the_day();
    return 0;
}
