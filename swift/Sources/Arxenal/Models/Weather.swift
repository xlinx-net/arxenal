import ArxenalMath
import SwiftUI

// The air: how warm, how damp, how heavy, how good, how bright and how fast

/// A value that lies on a line, with what it counts as.
@MainActor protocol ZonedDrawing: MeasuredDrawing {
    /// Where the value is on the line, from 0 to 1.
    var at: Moving { get }
    var zones: [Zone] { get }
    var zone: Zone? { get }
    /// Where a value is on the line, from 0 to 1.
    func share(_ value: Double) -> Double
}

/// The model of a temperature, in a tube.
@MainActor @Observable public final class ThermometerModel: SensedModel<ThermometerOptions>, MeasuredDrawing {
    private(set) var at = Moving()

    /// Makes one.
    public init(_ options: ThermometerOptions = ThermometerOptions()) { super.init(options, what: "thermometer") }

    override func moved() { at.go(options.value.known) }
    /// Another value, in °C, and how it feels. Nothing: it isn't known.
    public func set(_ value: Double?, feels: Double? = nil) {
        (options.value, options.feels) = (value, feels)
        moved()
    }

    private func text(_ value: Double) -> String { Quantity.temperature.unit(options.unit.rawValue).text(value, step: options.step) }
    private var zone: Zone? { options.zones.at(options.value.known) }
    var tone: Tone { zone?.tone ?? options.tone }
    /// How full the tube is.
    func share(_ value: Double) -> Double { Series.share(of: value, options.min, options.max) }

    var valueText: String { options.value.known.map(text) ?? "" }
    var note: String { zone?.words ?? "" }
    var aside: String { options.value.known == nil ? "" : options.feels.known.map { ArxWords.feelsLike(value: text($0)) } ?? "" }
    var hasNotes: Bool { !options.zones.isEmpty || options.feels.known != nil || options.value.known == nil }
    override var says: String { valueText.isEmpty ? "" : ArxWords.joined([valueText, note, aside]) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(ThermometerFace(model: self)) }
}

/// The model of the humidity of the air.
@MainActor @Observable public final class HygrometerModel: SensedModel<HygrometerOptions>, ZonedDrawing {
    private(set) var at = Moving()

    /// Makes one.
    public init(_ options: HygrometerOptions = HygrometerOptions()) { super.init(options, what: "hygrometer") }

    override func moved() { at.go(options.value.known.map(share)) }
    /// Other values, in percent and °C. Nothing: it isn't known.
    public func set(_ value: Double?, temperature: Double? = nil) {
        (options.value, options.temperature) = (value, temperature)
        moved()
    }

    /// In °C, if both are known.
    public var dewPoint: Double? {
        guard let value = options.value.known, let temperature = options.temperature.known else { return nil }
        return Air.dewPoint(temperature: temperature, humidity: value)
    }

    var zones: [Zone] { options.zones }
    var zone: Zone? { zones.at(options.value.known.map { Measures.rounded($0, to: 1) }) }
    func share(_ value: Double) -> Double { value / 100 }
    var valueText: String { options.value.known.map { Words.number(Measures.rounded($0, to: 1), step: 1, unit: "%") } ?? "" }
    var note: String { zone?.words ?? "" }
    var aside: String { dewPoint.map { ArxWords.dewPoint(value: Quantity.temperature.unit(options.unit.rawValue).text($0)) } ?? "" }
    override var says: String { valueText.isEmpty ? "" : ArxWords.joined([valueText, note, aside]) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(ZonedFace(model: self)) }
}

/// The model of the pressure of the air, and how it changes. It never asks what time it is: the last sample is now.
@MainActor @Observable public final class BarometerModel: SensedModel<BarometerOptions>, FacedDrawing {
    /// What a trend goes by everywhere.
    private static let hours = 3
    private(set) var at = Moving()

    /// Makes one.
    public init(_ options: BarometerOptions = BarometerOptions()) { super.init(options, what: "barometer") }

    override func moved() { at.go(options.value.known) }
    /// Another value, in hPa. Nothing: it isn't known.
    public func set(_ value: Double?) {
        options.value = value
        moved()
    }
    /// Other samples, the oldest first.
    public func setSamples(_ samples: [Sample]) { options.samples = samples }

    /// How many hPa it changed in three hours. Nothing if the samples don't go back that far.
    public var change: Double? { Measures.change(options.samples.map { Measures.Sample(at: $0.at, value: $0.value) }, in: Self.hours * 3600) }
    /// The same as it is written and counts.
    var changed3: Double? { change.map { Measures.rounded($0, to: 0.1) } }
    var trend: Zone? { options.trends.at(changed3) }

    private var unit: MeasureUnit { Quantity.pressure.unit(options.unit.rawValue) }
    var valueText: String { options.value.known.map { unit.text($0, step: options.step) } ?? unknownText }
    /// Without its unit, where there is no room.
    var valueNumber: String { options.value.known.map { unit.text($0, step: options.step, withLabel: false) } ?? unknownText }
    /// Ten times as exact as the value, but never more than a hundredth: a thousandth would be written without any digits.
    private var trendWords: String {
        guard let by = changed3 else { return "" }
        return ArxWords.joined([trend?.words ?? "", by == 0 ? "" : ArxWords.inHours(change: unit.text(abs(by), step: unit.step / 10), n: String(Self.hours))])
    }
    override var says: String { options.value.known == nil ? "" : ArxWords.joined([valueText, trendWords]) }

    func share(_ value: Double) -> Double { Series.share(of: value, options.min, options.max) }
    var size: Int { options.size }
    func caption(tiny: Bool) -> String { Words.sentence(options.value.known == nil ? ArxWords.notKnown : trendWords) }
    var isCaptionMuted: Bool { options.value.known == nil }
    override func view(_ content: AnyView?) -> AnyView { AnyView(BarometerFace(model: self)) }
}

/// The model of how high something is, by the pressure of the air. The pressure at sea level can be set, if the app wants to hear it.
@MainActor @Observable public final class AltimeterModel: SensedModel<AltimeterOptions> {
    /// What was ever measured at sea level lies between these.
    private static let ends = (870.0, 1085.0)
    /// hPa at sea level.
    public private(set) var reference: Double

    /// Makes one.
    public init(_ options: AltimeterOptions = AltimeterOptions()) {
        reference = Self.kept(options.reference)
        super.init(options, what: "altimeter", id: options.id)
    }

    private static func kept(_ value: Double) -> Double { value.isFinite ? clamp(ends.0, value, ends.1) : Air.standard }

    override func given(_ new: AltimeterOptions, before old: AltimeterOptions) {
        super.given(new, before: old)
        if new.reference != old.reference { setReference(new.reference) }
        if new.referenceUnit != old.referenceUnit { (part as? StepperModel)?.follow(stepper) }
    }
    override var standing: [Double] { [reference] }
    override func agree(with options: AltimeterOptions, on names: Set<String>) { if names.contains("reference") { setReference(options.reference) } }

    /// Another pressure where it is, in hPa. Nothing: it isn't known.
    public func set(_ pressure: Double?) { options.pressure = pressure }
    /// Another pressure at sea level. Doesn't call `onReference`.
    public func setReference(_ reference: Double) {
        self.reference = Self.kept(reference)
        (part as? StepperModel)?.setValue(self.reference)
        changed()
    }

    /// Metres, or nothing.
    public var altitude: Double? { options.pressure.known.flatMap { Air.altitude(pressure: $0, reference: reference) } }

    private var unit: MeasureUnit { Quantity.length.unit(options.unit.rawValue) }
    private var referenceUnit: MeasureUnit { Quantity.pressure.unit(options.referenceUnit.rawValue) }
    /// Empty: it isn't known.
    var number: String { altitude.map { unit.text($0, step: options.step, withLabel: false) } ?? "" }
    var unitLabel: String { unit.label }
    var referenceWords: String { ArxWords.referenceIs(value: referenceUnit.text(reference)) }
    override var says: String { number.isEmpty ? "" : ArxWords.joined([number + Words.after(unit: unit.label), referenceWords]) }

    private var stepper: StepperOptions {
        let unit = referenceUnit
        return StepperOptions(label: ArxWords.reference, value: reference, min: Self.ends.0, max: Self.ends.1,
                              units: [ArxUnit(label: unit.label, id: unit.id, factor: unit.conversion.factor, offset: unit.conversion.offset, step: unit.step)],
                              width: .fill, onChange: { [weak self] value, _ in if let value { self?.told(value) } })
    }
    private func told(_ value: Double) {
        reference = value
        calls.onReference?(value)
    }
    override var partEnding: String { "-reference" }
    override var hasPart: Bool { options.onReference != nil }
    override func makePart() -> Component { StepperModel(stepper) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(AltimeterFace(model: self)) }
}

/// The model of how good the air is.
@MainActor @Observable public final class AirQualityModel: SensedModel<AirQualityOptions>, ZonedDrawing {
    private(set) var at = Moving()

    /// Makes one.
    public init(_ options: AirQualityOptions = AirQualityOptions()) { super.init(options, what: "air-quality", id: options.id) }

    override func moved() { at.go(options.value.known.map(share)) }
    /// Another value, in the unit of its kind. Nothing: it isn't known.
    public func set(_ value: Double?) {
        options.value = value
        moved()
    }

    var zones: [Zone] { !options.zones.isEmpty ? options.zones : options.kind == .co2 ? Zone.airQualityCo2 : options.kind == .voc ? Zone.airQualityVoc : Zone.airQualityParticles }
    var zone: Zone? { zones.at(options.value.known.map { Measures.rounded($0, to: 1) }) }
    func share(_ value: Double) -> Double {
        if options.max > options.min { return Series.share(of: value, options.min, options.max) }
        return options.kind == .co2 ? Series.share(of: value, 400, 2600) : Series.share(of: value, 0, options.kind == .voc ? 500 : 100)
    }

    var title: String { !label.isEmpty ? label : options.kind == .co2 ? ArxWords.co2 : options.kind == .voc ? ArxWords.vocIndex : ArxWords.particles }
    var valueText: String {
        guard let value = options.value.known else { return "" }
        return Words.number(Measures.rounded(value, to: 1), step: 1) + (options.kind == .co2 ? " ppm" : options.kind == .voc ? "" : " \u{B5}g/m\u{B3}")
    }
    var note: String { zone?.words ?? "" }
    override var says: String { valueText.isEmpty ? "" : ArxWords.joined([valueText, note]) }
    /// Without a label it says what it measures.
    override public var reads: String {
        label.isEmpty ? ArxWords.joined([ArxWords.labelAndValue(label: title, value: says.isEmpty ? ArxWords.notKnown : says), age.map(Words.age) ?? ""]) : super.reads
    }

    override var partEnding: String { "-calibrate" }
    override var hasPart: Bool { options.onCalibrate != nil }
    override func makePart() -> Component { hold(ArxWords.calibrate) { [weak self] in self?.calls.onCalibrate?() } }
    override func view(_ content: AnyView?) -> AnyView { AnyView(ZonedFace(model: self)) }
}

/// The model of how bright it is, or how strong the sun burns.
@MainActor @Observable public final class LightLevelModel: SensedModel<LightLevelOptions>, ZonedDrawing {
    private(set) var at = Moving()

    /// Makes one.
    public init(_ options: LightLevelOptions = LightLevelOptions()) { super.init(options, what: "light-level") }

    override func moved() { at.go(options.value.known.map(share)) }
    /// Another value: lux, or the index. Nothing: it isn't known.
    public func set(_ value: Double?) {
        options.value = value
        moved()
    }

    var zones: [Zone] { !options.zones.isEmpty ? options.zones : options.kind == .uv ? Zone.lightLevelUv : Zone.lightLevelLux }
    var zone: Zone? { zones.at(options.value.known.map { Measures.rounded($0, to: 1) }) }
    /// Lux from 1 to 100000, the index from 0 to 12.
    func share(_ value: Double) -> Double { options.kind == .uv ? Series.share(of: value, 0, 12) : value <= 1 ? 0 : Series.share(of: log10(value), 0, 5) }

    var title: String { !label.isEmpty ? label : options.kind == .uv ? ArxWords.uvIndex : ArxWords.light }
    var valueText: String { options.value.known.map { Words.number(Measures.rounded($0, to: 1), step: 1, unit: options.kind == .uv ? "" : "lx") } ?? "" }
    var note: String { zone?.words ?? "" }
    override var says: String { valueText.isEmpty ? "" : ArxWords.joined([valueText, note]) }
    /// Without a label it says what it measures.
    override public var reads: String {
        label.isEmpty ? ArxWords.joined([ArxWords.labelAndValue(label: title, value: says.isEmpty ? ArxWords.notKnown : says), age.map(Words.age) ?? ""]) : super.reads
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(ZonedFace(model: self)) }
}

/// The model of how fast the wind is, and where it comes from. North is up.
@MainActor @Observable public final class WindModel: SensedModel<WindOptions>, FacedDrawing {
    private(set) var from = Moving()

    /// Makes one.
    public init(_ options: WindOptions = WindOptions()) { super.init(options, what: "wind") }

    override func moved() { from.turn(options.from.known) }
    /// Other values, in m/s and in degrees clockwise from north. Nothing: it isn't known.
    public func set(speed: Double?, from: Double?, gust: Double? = nil) {
        (options.speed, options.from, options.gust) = (speed, from, gust)
        moved()
    }

    private var unit: MeasureUnit { Quantity.speed.unit(options.unit.rawValue) }
    var zone: Zone? { options.zones.at(options.speed.known.map { Measures.rounded($0, to: 0.1) }) }
    /// Empty: it isn't known.
    var number: String { options.speed.known.map { unit.text($0, withLabel: false) } ?? "" }
    var unitLabel: String { unit.label }
    private var about: String {
        ArxWords.joined([zone?.words ?? "", options.from.known.map { ArxWords.fromThe(point: CompassPoint.name(Orientation.point(of: $0, among: options.points))) } ?? "",
                         options.gust.known.map { ArxWords.gusts(value: unit.text($0)) } ?? ""])
    }
    override var says: String { options.speed.known.map { ArxWords.joined([unit.text($0), about]) } ?? (options.from.known == nil ? "" : ArxWords.joined([ArxWords.notKnown, about])) }

    var size: Int { options.size }
    func caption(tiny: Bool) -> String {
        guard let speed = options.speed.known else { return Words.sentence(ArxWords.notKnown) }
        return (tiny ? unit.text(speed) + "\n" : "") + Words.sentence(about)
    }
    var isCaptionMuted: Bool { options.speed.known == nil }
    override func view(_ content: AnyView?) -> AnyView { AnyView(WindFace(model: self)) }
}
