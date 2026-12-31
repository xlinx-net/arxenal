// The arithmetic of what sensors measure, without LVGL, against values that others published
#include <cmath>
#include <cstdio>
#include <string>
#include "arxenal/air.hpp"
#include "arxenal/clocks.hpp"
#include "arxenal/measures.hpp"
#include "arxenal/motion.hpp"
#include "arxenal/places.hpp"

using namespace arx;

static int failures, checks;

#define CHECK(what)                                                                                                    \
    do {                                                                                                               \
        checks++;                                                                                                      \
        if (!(what)) {                                                                                                 \
            failures++;                                                                                                \
            printf("sensing, line %d: %s\n", __LINE__, #what);                                                         \
        }                                                                                                              \
    } while (0)

static bool near(std::optional<float> value, double wanted, double by)
{
    if (value && std::fabs(static_cast<double>(*value) - wanted) <= by) {
        return true;
    }
    printf("%g isn't %g\n", value ? static_cast<double>(*value) : NAN, wanted);
    return false;
}

static void in_units()
{
    const auto shows = [](Quantity what, int unit, float value) { return std::optional<float>(measures::shown(value, measures::unit_at(what, unit))); };
    // Where water freezes and boils, and where both scales meet
    CHECK(near(shows(Quantity::Temperature, 1, 0), 32, 1e-4) && near(shows(Quantity::Temperature, 1, 100), 212, 1e-4) && near(shows(Quantity::Temperature, 1, -40), -40, 1e-4) && near(shows(Quantity::Temperature, 2, 0), 273.15, 1e-4));
    // The standard atmosphere is 1013.25 hPa, 101.325 kPa, 29.9213 inHg and 760 mmHg
    CHECK(near(shows(Quantity::Pressure, 1, 1013.25f), 101.325, 1e-4) && near(shows(Quantity::Pressure, 2, 1013.25f), 29.9213, 1e-4) && near(shows(Quantity::Pressure, 3, 1013.25f), 760, 1e-3));
    CHECK(near(shows(Quantity::Length, 2, 8848.86f), 29031.7, 0.05) && near(shows(Quantity::Length, 3, 1), 39.37008, 1e-4) && near(shows(Quantity::Length, 1, 1.5f), 150, 1e-4));
    // A knot is 1852 metres in an hour, and a mile 1609.344
    CHECK(near(shows(Quantity::Speed, 1, 10), 36, 1e-4) && near(shows(Quantity::Speed, 2, 0.44704f * 60), 60, 1e-4) && near(shows(Quantity::Speed, 3, 1852.0f / 360), 10, 1e-4));
    CHECK(near(shows(Quantity::Acceleration, 1, 9.80665f), 1, 1e-6) && near(shows(Quantity::Rotation, 1, 180), 3.14159265, 1e-5) && near(shows(Quantity::Magnetism, 1, 50), 0.5, 1e-6));
    CHECK(near(shows(Quantity::Mass, 3, 1000), 2.204623, 1e-5) && near(shows(Quantity::Mass, 2, 453.59237f), 16, 1e-4) && near(shows(Quantity::Volume, 2, 1), 0.2641721, 1e-6) && near(shows(Quantity::Volume, 3, 4.54609f), 1, 1e-6) && near(shows(Quantity::Energy, 2, 1), 3.6, 1e-5));
    for (int i = 0; i < measures::COUNT; i++) {
        const std::vector<Unit> &all = measures::units_of(static_cast<Quantity>(i));
        CHECK(all.size() > 1 && all[0].factor == 1 && all[0].offset == 0);
        for (const Unit &one : all) {
            CHECK(!one.id.empty() && !one.label.empty() && one.step > 0 && near(units::to_base(measures::shown(37.5f, one), one), 37.5, 1e-3));
        }
    }
    CHECK(measures::unit_at(Quantity::Mass, 99).id == "g" && std::string(measures::name_of(Quantity::Energy)) == "energy");
    // The middle is that of the decimal numbers, also after a conversion: 273.15 K to a tenth is 273.2, and 294.55 is 294.6
    const auto kelvin = [&](float celsius) { return measures::rounded(*shows(Quantity::Temperature, 2, celsius), 0.1f); };
    CHECK(kelvin(0) == 273.2f && kelvin(21.4f) == 294.6f && kelvin(100) == 373.2f && kelvin(-40) == 233.2f && kelvin(-0.1f) == 273.1f);
    CHECK(measures::rounded(52.5f, 1) == 53 && measures::rounded(0.15f, 0.1f) == 0.2f && measures::rounded(-0.15f, 0.1f) == -0.2f && measures::rounded(0.0625f, 0.001f) == 0.063f && measures::rounded(52.4f, 1) == 52 && measures::rounded(1e9f, 0.001f) == 1e9f);
    // As many digits as a step has, however small, and 3 for one that no digits can say
    CHECK(units::digits_of(1) == 0 && units::digits_of(5) == 0 && units::digits_of(0.5f) == 1 && units::digits_of(0.25f) == 2 && units::digits_of(0.05f) == 2 && units::digits_of(0.001f) == 3 && units::digits_of(0.0005f) == 4 && units::digits_of(0.000001f) == 6);
    CHECK(units::digits_of(1.0f / 3) == 3 && units::digits_of(1000.5f) == 1 && units::digits_of(0) == 0 && units::digits_of(NAN) == 0 && units::digits_of(-0.1f) == 1);
    CHECK(measures::rounded(2.5f, 1) == 3 && measures::rounded(-2.5f, 1) == -3 && near(measures::rounded(1.005f, 0.01f), 1.01, 1e-6) && measures::rounded(2.4f, 1) == 2 && std::isnan(measures::rounded(NAN, 1)) && measures::rounded(2.4f, 0) == 2.4f);
}

static void lying_among()
{
    const std::vector<measures::Span> all = {{0, 3}, {3, 6}, {8, 11}};
    CHECK(measures::among(all, 2.9f) == 0 && measures::among(all, 3) == 1 && measures::among(all, 7) == -1 && measures::among(all, -5) == 0 && measures::among(all, 11) == 2 && measures::among(all, 99) == 2);
    CHECK(measures::among({}, 1) == -1 && measures::among(all, NAN) == -1);
    const std::vector<measures::Sample> samples = {{0, 1010}, {3600, 1011}, {7200, 1011.5f}, {10800, 1012}, {14400, 1014}};
    CHECK(near(measures::change(samples, 10800), 3, 1e-4) && near(measures::change(samples, 12600), 3.5, 1e-4) && near(measures::change(samples, 14400), 4, 1e-4) && !measures::change(samples, 14401));
    CHECK(!measures::change({{0, 1}}, 10) && !measures::change({}, 10) && !measures::change({{5, 1}, {5, 2}}, 1) && !measures::change({{0, 1}, {5, NAN}}, 1) && !measures::change(samples, 0));
}

static void in_the_air()
{
    // ISO 2533:1975, table 5, by geopotential altitude, in mbar
    const float table[][2] = {{1000, 898.746f}, {1500, 845.560f}, {2000, 794.952f}, {2500, 746.825f}, {3000, 701.085f}, {3500, 657.641f}, {3950, 620.429f}};
    for (const auto &[high, pressure] : table) {
        CHECK(near(air::pressure_at(high), static_cast<double>(pressure), 0.002) && near(air::altitude(pressure), static_cast<double>(high), 0.05));
    }
    // U.S. Standard Atmosphere, 1976, table I, by geopotential altitude: 11000 m, where its lowest layer ends, has 226.32 hPa, and 600 m below the sea 1087.4
    CHECK(near(air::pressure_at(11000), 226.32, 0.005) && near(air::altitude(226.32f), 11000, 0.4) && near(air::altitude(1013.25f), 0, 1e-3));
    CHECK(near(air::pressure_at(-600), 1087.4, 0.05) && near(air::altitude(1087.4f), -600, 0.5));
    for (float high = -600; high <= 11000; high += 100) {
        for (const float reference : {980.0f, 1013.25f, 1040.0f}) {
            const std::optional<float> pressure = air::pressure_at(high, reference);
            CHECK(pressure && near(air::altitude(*pressure, reference), static_cast<double>(high), 0.05) && near(air::at_sea_level(*pressure, high), static_cast<double>(reference), 0.01));
        }
    }
    CHECK(!air::altitude(0) && !air::altitude(-5) && !air::altitude(NAN) && !air::altitude(1000, 0) && !air::altitude(100) && !air::pressure_at(12000) && !air::pressure_at(NAN) && !air::at_sea_level(1000, 20000) && !air::altitude(INFINITY));
    // The dew points in the guideline of the German committee for structural concrete for protecting and mending concrete (DAfStb, part 3), above 0
    const float dew[][3] = {{10, 70, 4.79f}, {15, 60, 7.36f}, {20, 45, 7.73f}, {20, 50, 9.30f}, {20, 60, 12.00f}, {20, 70, 14.40f}, {20, 80, 16.46f}, {23, 90, 21.34f}, {24, 60, 15.73f}};
    for (const auto &[warm, humid, point] : dew) {
        CHECK(near(air::dew_point(warm, humid), static_cast<double>(point), 0.1));
    }
    CHECK(near(air::dew_point(12.5f, 100), 12.5, 1e-4) && !air::dew_point(20, 0) && !air::dew_point(20, 101) && !air::dew_point(60, 50) && !air::dew_point(NAN, 50) && !air::dew_point(20, NAN));
    // The heat index chart of the U.S. National Weather Service, in °F and percent, whole degrees. 1.3 °F is the error that Rothfusz states for his regression. The chart leaves out what the
    // service adds above 85 percent: at 80 °F and 100 percent it has 87, and its own rule, which is what is here, gives 89.3
    const int chart[][3] = {{80, 40, 80}, {86, 60, 91}, {90, 40, 91}, {90, 50, 95}, {90, 70, 105}, {90, 100, 132}, {96, 50, 108}, {100, 40, 109}, {100, 55, 124}, {100, 65, 136}, {104, 55, 137}, {110, 40, 136}, {88, 75, 103}, {94, 85, 135}, {82, 90, 91}, {84, 100, 103}};
    for (const auto &[hot, humid, feels] : chart) {
        const std::optional<float> value = air::heat_index(static_cast<float>(hot - 32) * 5 / 9, static_cast<float>(humid));
        CHECK(value && near(*value * 9 / 5 + 32, feels, 1.3));
    }
    const auto heat = [](float hot, float humid) {
        const std::optional<float> value = air::heat_index((hot - 32) * 5 / 9, humid);
        return value ? std::optional<float>(*value * 9 / 5 + 32) : value;
    };
    CHECK(near(heat(80, 100), 89.3, 0.05));
    // Where it isn't that hot the service has a simple formula and its mean with the temperature, by hand: ((70 + 61 + 2 * 1.2 + 50 * 0.094) / 2 + 70) / 2
    CHECK(near(heat(70, 50), 69.525, 0.01) && near(heat(80, 0), ((80 + 61 + 12 * 1.2) / 2 + 80) / 2, 0.01));
    // From one formula to the next there is a small step, and none where the air gets dry. In dry air it takes off what follows from its rule: at 95 °F and 5 percent (13 - 5) / 4 = 2
    CHECK(std::fabs(*heat(100, 12.99f) - *heat(100, 13.01f)) < 0.05f && std::fabs(*heat(86.9f, 90) - *heat(87.1f, 90)) < 0.8f);
    CHECK(near(heat(95, 5), -42.379 + 2.04901523 * 95 + 10.14333127 * 5 - 0.22475541 * 95 * 5 - 0.00683783 * 95 * 95 - 0.05481717 * 25 + 0.00122874 * 95 * 95 * 5 + 0.00085282 * 95 * 25 - 0.00000199 * 95 * 95 * 25 - 2, 0.02));
    CHECK(air::heat_index(20, 60) && air::heat_index(30, 20) && !air::heat_index(9, 50) && !air::heat_index(50, 50) && !air::heat_index(30, 101) && !air::heat_index(30, -1) && !air::heat_index(NAN, 50) && !air::heat_index(30, NAN));
    // The same service names 0 °F and 15 mph: -19 °F. Environment Canada: -20 °C with 30 km/h is -33. With 5 km/h its formula gives -24: its table no longer has that row
    CHECK(near(*air::wind_chill(-160.0f / 9, 15 * 0.44704f) * 9 / 5 + 32, -19, 0.5) && near(air::wind_chill(-20, 5 / 3.6f), -24, 0.5) && near(air::wind_chill(-20, 30 / 3.6f), -33, 0.5));
    CHECK(!air::wind_chill(11, 10) && !air::wind_chill(0, 1) && !air::wind_chill(NAN, 5) && !air::wind_chill(0, NAN));
}

static void which_way()
{
    // Six ways to lie, with what AN4248 says of the signs: flat, face down, on each side and on both ends
    const auto lies = [](Three gravity, float pitch, float roll) {
        const std::optional<motion::Tilt> tilt = motion::tilt_of(gravity);
        return tilt && near(tilt->pitch, static_cast<double>(pitch), 1e-3) && near(std::fabs(motion::turn(roll, tilt->roll)), 0, 1e-3);
    };
    CHECK(lies({0, 0, 1}, 0, 0) && lies({0, 0, -1}, 0, 180) && lies({0, 1, 0}, 0, 90) && lies({0, -1, 0}, 0, -90) && lies({-1, 0, 0}, 90, 0) && lies({1, 0, 0}, -90, 0));
    CHECK(!motion::tilt_of({0, 0, 0}) && !motion::tilt_of({NAN, 0, 1}));
    // Everywhere: gravity and a field that dips by 60 degrees are turned by equations 6 to 9 of the note, and have to give the same angles again
    constexpr double R = 3.14159265358979 / 180;
    for (int yaw = 0; yaw < 360; yaw += 15) {
        for (int pitch = -75; pitch <= 75; pitch += 15) {
            for (int roll = -165; roll <= 180; roll += 15) {
                const auto turned = [&](double x, double y, double z) {
                    const double cy = std::cos(yaw * R), sy = std::sin(yaw * R), cp = std::cos(pitch * R), sp = std::sin(pitch * R), cr = std::cos(roll * R), sr = std::sin(roll * R);
                    const double x1 = cy * x + sy * y, y1 = -sy * x + cy * y, x2 = cp * x1 - sp * z, z2 = sp * x1 + cp * z;
                    return Three{static_cast<float>(x2), static_cast<float>(cr * y1 + sr * z2), static_cast<float>(-sr * y1 + cr * z2)};
                };
                const Three gravity = turned(0, 0, 9.81), field = turned(50 * std::cos(60 * R), 0, 50 * std::sin(60 * R));
                const std::optional<float> found = motion::heading(gravity, field);
                CHECK(found && std::fabs(motion::turn(static_cast<float>(yaw), *found)) < 0.01f);
                const std::optional<motion::Tilt> tilt = motion::tilt_of(gravity);
                CHECK(tilt && std::fabs(tilt->pitch - static_cast<float>(pitch)) < 0.01f && std::fabs(motion::turn(static_cast<float>(roll), tilt->roll)) < 0.01f);
            }
        }
    }
    CHECK(!motion::heading({0, 0, 1}, {0, 0, 50}) && !motion::heading({0, 0, 0}, {20, 0, 40}) && !motion::heading({0, 0, 1}, {0, 0, 0}));
    CHECK(near(motion::off_level({0, 5}), 5, 1e-3) && near(motion::off_level({-7, 0}), 7, 1e-3) && near(motion::off_level({0, 180}), 180, 1e-3) && near(motion::off_level({30, 40}), 48.44, 0.01));
    CHECK(motion::around(-90) == 270 && motion::around(720) == 0 && motion::around(359.5f) == 359.5f && motion::around(-1e-9f) == 0 && motion::around(NAN) == 0);
    CHECK(motion::turn(350, 10) == 20 && motion::turn(10, 350) == -20 && motion::turn(0, 180) == 180 && motion::turn(180, 0) == 180 && motion::turn(5, 5) == 0);
    // A point has 22.5 degrees on both sides among 8, and 11.25 among 16
    CHECK(motion::point_of(271, 8) == 12 && motion::point_of(22.4f, 8) == 0 && motion::point_of(22.5f, 8) == 2 && motion::point_of(337.4f, 8) == 14 && motion::point_of(337.5f, 8) == 0 && motion::point_of(359, 4) == 0 && motion::point_of(44, 4) == 0 && motion::point_of(45, 4) == 4);
    CHECK(motion::point_of(11.25f, 16) == 1 && motion::point_of(11.2f, 16) == 0 && motion::point_of(200, 16) == 9 && motion::point_of(348.75f, 16) == 0 && motion::point_of(100, 7) == 4);
    CHECK(near(motion::magnitude({3, 4, 12}), 13, 1e-5));
}

static void on_the_map()
{
    using places::text_of;
    // +27.5916+086.5640 is an example that is often shown for ISO 6709. The standard itself costs money and wasn't read: the same text is on a wiki of W3C. It is said to be Mount Everest, but
    // that isn't where the mountain is, so it is only a pair of numbers here
    CHECK(text_of(27.5916, PlaceForm::Decimal) == "27.59160\xC2\xB0" && text_of(27.5916, PlaceForm::Minutes) == "27\xC2\xB0 35.496'" && text_of(27.5916, PlaceForm::Seconds) == "27\xC2\xB0 35' 29.8\"" && text_of(86.564, PlaceForm::Seconds) == "86\xC2\xB0 33' 50.4\"");
    CHECK(text_of(-0.5, PlaceForm::Minutes) == "0\xC2\xB0 30.000'" && places::parts_of(-0.5, PlaceForm::Minutes).negative && !places::parts_of(-1e-9, PlaceForm::Seconds).negative);
    // Never 60 of something
    CHECK(text_of(9.9999999, PlaceForm::Seconds) == "10\xC2\xB0 00' 00.0\"" && text_of(9.9999999, PlaceForm::Minutes) == "10\xC2\xB0 00.000'" && text_of(12.0166665, PlaceForm::Seconds) == "12\xC2\xB0 01' 00.0\"" && text_of(NAN, PlaceForm::Seconds).empty());
    CHECK(places::is_place(-90, 180) && !places::is_place(90.1, 0) && !places::is_place(0, -181) && !places::is_place(NAN, 0));
}

static void of_the_day()
{
    // Every second of a day: the hands go around twice and once an hour, and never backwards
    float before = -1;
    for (int second = 0; second < 86400; second += 7) {
        char text[12];
        snprintf(text, sizeof(text), "%02d:%02d:%02d", second / 3600, second / 60 % 60, second % 60);
        clocks::Time time;
        CHECK(clocks::parse(text, time));
        const clocks::Hands hands = clocks::hands_of(time);
        CHECK(std::fabs(hands.hour - static_cast<float>(second % 43200) / 120) < 0.001f && std::fabs(hands.minute - static_cast<float>(second % 3600) / 10) < 0.001f && (hands.hour > before || second % 43200 < 7));
        before = hands.hour;
    }
    clocks::Time time = {1, 2, 3};
    for (const char *text : {"", "10", "24:00", "10:60", "10:9", "10:09:60", "10:09:", ":09", "10.09", "1:002"}) {
        CHECK(!clocks::parse(text, time) && (time == clocks::Time{1, 2, 3}));
    }
    CHECK(clocks::hour_of_twelve(0) == 12 && clocks::hour_of_twelve(12) == 12 && clocks::hour_of_twelve(13) == 1 && clocks::hour_of_twelve(23) == 11);
}

int main()
{
    of_the_day();
    in_units();
    lying_among();
    in_the_air();
    which_way();
    on_the_map();
    printf("%d checks of what sensors measure, %d failed\n", checks, failures);
    return failures ? 1 : 0;
}
