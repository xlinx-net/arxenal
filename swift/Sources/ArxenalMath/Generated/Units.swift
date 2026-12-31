// Written by Scripts/generate.py from the catalogue. Change that and run it again, never this file.

/// What sensors measure. A value is always handed in in the first of its units.
public enum Quantity: String, CaseIterable, Hashable, Sendable {
    case temperature
    case pressure
    case length
    case speed
    case acceleration
    case rotation
    case magnetism
    case mass
    case volume
    case energy

    /// What it can be written in. Their labels are the same in every language.
    public var units: [MeasureUnit] {
        switch self {
        case .temperature: [
            MeasureUnit(id: "c", label: "°C", factor: 1, offset: 0, step: 0.1),
            MeasureUnit(id: "f", label: "°F", factor: 0.5555556, offset: -17.77778, step: 0.1),
            MeasureUnit(id: "k", label: "K", factor: 1, offset: -273.15, step: 0.1)
        ]
        case .pressure: [
            MeasureUnit(id: "hpa", label: "hPa", factor: 1, offset: 0, step: 1),
            MeasureUnit(id: "kpa", label: "kPa", factor: 10, offset: 0, step: 0.1),
            MeasureUnit(id: "inhg", label: "inHg", factor: 33.86389, offset: 0, step: 0.01),
            MeasureUnit(id: "mmhg", label: "mmHg", factor: 1.333224, offset: 0, step: 1)
        ]
        case .length: [
            MeasureUnit(id: "m", label: "m", factor: 1, offset: 0, step: 0.01),
            MeasureUnit(id: "cm", label: "cm", factor: 0.01, offset: 0, step: 1),
            MeasureUnit(id: "ft", label: "ft", factor: 0.3048, offset: 0, step: 0.1),
            MeasureUnit(id: "in", label: "in", factor: 0.0254, offset: 0, step: 0.1)
        ]
        case .speed: [
            MeasureUnit(id: "ms", label: "m/s", factor: 1, offset: 0, step: 0.1),
            MeasureUnit(id: "kmh", label: "km/h", factor: 0.2777778, offset: 0, step: 1),
            MeasureUnit(id: "mph", label: "mph", factor: 0.44704, offset: 0, step: 1),
            MeasureUnit(id: "kn", label: "kn", factor: 0.5144445, offset: 0, step: 1)
        ]
        case .acceleration: [
            MeasureUnit(id: "ms2", label: "m/s²", factor: 1, offset: 0, step: 0.1),
            MeasureUnit(id: "g", label: "g", factor: 9.80665, offset: 0, step: 0.01)
        ]
        case .rotation: [
            MeasureUnit(id: "dps", label: "°/s", factor: 1, offset: 0, step: 1),
            MeasureUnit(id: "rads", label: "rad/s", factor: 57.29578, offset: 0, step: 0.01)
        ]
        case .magnetism: [
            MeasureUnit(id: "ut", label: "µT", factor: 1, offset: 0, step: 1),
            MeasureUnit(id: "gauss", label: "G", factor: 100, offset: 0, step: 0.01)
        ]
        case .mass: [
            MeasureUnit(id: "g", label: "g", factor: 1, offset: 0, step: 1),
            MeasureUnit(id: "kg", label: "kg", factor: 1000, offset: 0, step: 0.01),
            MeasureUnit(id: "oz", label: "oz", factor: 28.34952, offset: 0, step: 0.1),
            MeasureUnit(id: "lb", label: "lb", factor: 453.5924, offset: 0, step: 0.01)
        ]
        case .volume: [
            MeasureUnit(id: "l", label: "l", factor: 1, offset: 0, step: 1),
            MeasureUnit(id: "m3", label: "m³", factor: 1000, offset: 0, step: 0.01),
            MeasureUnit(id: "gal", label: "gal", factor: 3.785412, offset: 0, step: 0.1),
            MeasureUnit(id: "impgal", label: "imp gal", factor: 4.54609, offset: 0, step: 0.1)
        ]
        case .energy: [
            MeasureUnit(id: "wh", label: "Wh", factor: 1, offset: 0, step: 1),
            MeasureUnit(id: "kwh", label: "kWh", factor: 1000, offset: 0, step: 0.01),
            MeasureUnit(id: "kj", label: "kJ", factor: 0.2777778, offset: 0, step: 1)
        ]
        }
    }
}
