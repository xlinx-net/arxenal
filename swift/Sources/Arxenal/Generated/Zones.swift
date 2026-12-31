// Written by Scripts/generate.py from the catalogue. Change that and run it again, never this file.

extension Zone {
    /// Those of hygrometer, if an app hands in no others. Whom they follow is in the catalogue.
    public static let hygrometer: [Zone] = [
        Zone(from: 0, to: 30, word: "dry", tone: .warning),
        Zone(from: 30, to: 60, word: "comfortable", tone: .success),
        Zone(from: 60, to: 101, word: "humid", tone: .warning)
    ]

    /// Those of barometer, if an app hands in no others. Whom they follow is in the catalogue.
    public static let barometer: [Zone] = [
        Zone(from: -1000, to: -6.05, word: "falling_very_rapidly", tone: .danger),
        Zone(from: -6.05, to: -3.55, word: "falling_quickly", tone: .warning),
        Zone(from: -3.55, to: -1.55, word: "falling"),
        Zone(from: -1.55, to: -0.05, word: "falling_slowly"),
        Zone(from: -0.05, to: 0.05, word: "steady"),
        Zone(from: 0.05, to: 1.55, word: "rising_slowly"),
        Zone(from: 1.55, to: 3.55, word: "rising"),
        Zone(from: 3.55, to: 6.05, word: "rising_quickly", tone: .warning),
        Zone(from: 6.05, to: 1000, word: "rising_very_rapidly", tone: .danger)
    ]

    /// Those of wind, if an app hands in no others. Whom they follow is in the catalogue.
    public static let wind: [Zone] = [
        Zone(from: 0, to: 0.3, word: "calm", tone: .success),
        Zone(from: 0.3, to: 1.6, word: "light_air", tone: .success),
        Zone(from: 1.6, to: 3.4, word: "light_breeze", tone: .success),
        Zone(from: 3.4, to: 5.5, word: "gentle_breeze", tone: .success),
        Zone(from: 5.5, to: 8, word: "moderate_breeze", tone: .success),
        Zone(from: 8, to: 10.8, word: "fresh_breeze", tone: .success),
        Zone(from: 10.8, to: 13.9, word: "strong_breeze", tone: .warning),
        Zone(from: 13.9, to: 17.2, word: "near_gale", tone: .warning),
        Zone(from: 17.2, to: 20.8, word: "gale", tone: .danger),
        Zone(from: 20.8, to: 24.5, word: "strong_gale", tone: .danger),
        Zone(from: 24.5, to: 28.5, word: "storm", tone: .danger),
        Zone(from: 28.5, to: 32.7, word: "violent_storm", tone: .danger),
        Zone(from: 32.7, to: 100, word: "hurricane", tone: .danger)
    ]

    /// Those of battery, if an app hands in no others. Whom they follow is in the catalogue.
    public static let battery: [Zone] = [
        Zone(from: 0, to: 11, word: "battery_empty", tone: .danger),
        Zone(from: 11, to: 21, word: "battery_low", tone: .warning),
        Zone(from: 21, to: 101, tone: .success)
    ]

    /// Those of air quality co2, if an app hands in no others. Whom they follow is in the catalogue.
    public static let airQualityCo2: [Zone] = [
        Zone(from: 0, to: 1000, word: "good", tone: .success),
        Zone(from: 1000, to: 2001, word: "fair", tone: .warning),
        Zone(from: 2001, to: 40000, word: "poor", tone: .danger)
    ]

    /// Those of air quality voc, if an app hands in no others. Whom they follow is in the catalogue.
    public static let airQualityVoc: [Zone] = [
        Zone(from: 0, to: 101, word: "as_usual", tone: .success),
        Zone(from: 101, to: 501, word: "more_than_usual", tone: .warning)
    ]

    /// Those of air quality particles, if an app hands in no others. Whom they follow is in the catalogue.
    public static let airQualityParticles: [Zone] = [
        Zone(from: 0, to: 16, word: "good", tone: .success),
        Zone(from: 16, to: 76, word: "fair", tone: .warning),
        Zone(from: 76, to: 1000, word: "poor", tone: .danger)
    ]

    /// Those of light level lux, if an app hands in no others. Whom they follow is in the catalogue.
    public static let lightLevelLux: [Zone] = [
        Zone(from: 0, to: 11, word: "pitch_black"),
        Zone(from: 11, to: 51, word: "very_dark"),
        Zone(from: 51, to: 201, word: "dark_indoors"),
        Zone(from: 201, to: 401, word: "dim_indoors", tone: .primary),
        Zone(from: 401, to: 1001, word: "normal_indoors", tone: .primary),
        Zone(from: 1001, to: 5001, word: "bright_indoors", tone: .primary),
        Zone(from: 5001, to: 10001, word: "dim_outdoors", tone: .warning),
        Zone(from: 10001, to: 30001, word: "cloudy_outdoors", tone: .warning),
        Zone(from: 30001, to: 100001, word: "direct_sunlight", tone: .warning)
    ]

    /// Those of light level uv, if an app hands in no others. Whom they follow is in the catalogue.
    public static let lightLevelUv: [Zone] = [
        Zone(from: 0, to: 3, word: "uv_low", tone: .success),
        Zone(from: 3, to: 6, word: "uv_moderate", tone: .warning),
        Zone(from: 6, to: 8, word: "uv_high", tone: .warning),
        Zone(from: 8, to: 11, word: "uv_very_high", tone: .danger),
        Zone(from: 11, to: 20, word: "uv_extreme", tone: .danger)
    ]
}
