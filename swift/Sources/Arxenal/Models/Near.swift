import ArxenalMath
import SwiftUI

// How far, who, how full, how heavy, and a pulse

/// The model of how far something is from a sensor.
@MainActor @Observable public final class DistanceModel: SensedModel<DistanceOptions>, MeasuredDrawing {
    private(set) var at = Moving()

    /// Makes one.
    public init(_ options: DistanceOptions = DistanceOptions()) { super.init(options, what: "distance") }

    override func moved() { at.go(options.value.known.map(share)) }
    /// Another distance, in metres. Nothing: it isn't known.
    public func set(_ value: Double?) {
        options.value = value
        moved()
    }

    /// Whether the sensor sees something.
    public var isInRange: Bool { options.value.known.map { $0 >= options.min && $0 <= options.max } ?? false }
    /// Whether that is near.
    public var isNear: Bool {
        guard isInRange, let value = options.value.known, let near = options.nearAt.known else { return false }
        return value <= near
    }

    func share(_ value: Double) -> Double { Series.share(of: value, options.min, options.max) }
    private func text(_ value: Double) -> String { Quantity.length.unit(options.unit.rawValue).text(value, step: options.step) }
    var valueText: String {
        guard let value = options.value.known else { return "" }
        return isInRange ? text(value) : value > options.max ? "> " + text(options.max) : "< " + text(options.min)
    }
    var valueTone: Tone? { isNear ? .warning : nil }
    var isValueMuted: Bool { !isInRange }
    var note: String { !isInRange ? ArxWords.outOfRange : isNear ? ArxWords.near : "" }
    override var says: String { options.value.known == nil ? "" : isInRange ? ArxWords.joined([valueText, note]) : note }
    override func view(_ content: AnyView?) -> AnyView { AnyView(DistanceFace(model: self)) }
}

/// The model of whether somebody is there.
@MainActor @Observable public final class PresenceModel: SensedModel<PresenceOptions> {
    /// Makes one.
    public init(_ options: PresenceOptions = PresenceOptions()) { super.init(options, what: "presence") }

    /// Somebody came or went. Nothing: it isn't known.
    public func set(_ there: Bool?, since: String = "") { (options.there, options.since) = (there, since) }

    var isThere: Bool { options.there == true }
    var state: String { options.there.map { $0 ? ArxWords.somebody : ArxWords.nobody } ?? ArxWords.notKnown }
    var since: String { options.there == nil || options.since.isEmpty ? "" : ArxWords.since(time: options.since) }
    override var says: String { options.there == nil ? "" : ArxWords.joined([state, since]) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(PresenceFace(model: self)) }
}

/// The model of how full a vessel is.
@MainActor @Observable public final class TankModel: SensedModel<TankOptions> {
    private(set) var at = Moving()

    /// Makes one.
    public init(_ options: TankOptions = TankOptions()) { super.init(options, what: "tank") }

    override func moved() { at.go(options.level.known) }
    /// Another level, in percent. Nothing: it isn't known.
    public func set(_ level: Double?) {
        options.level = level
        moved()
    }

    private var level: Double? { options.level.known.map { Measures.rounded($0, to: 1) } }
    private var zone: Zone? { options.zones.at(level) }
    var tone: Tone { zone?.tone ?? options.tone }
    /// Empty: it isn't known.
    var number: String { level.map { Words.number($0, step: 1) } ?? "" }
    var amount: String {
        guard let level = options.level.known, options.capacity > 0 else { return "" }
        let unit = Quantity.volume.unit(options.unit.rawValue)
        return ArxWords.amountOf(amount: unit.text(level / 100 * options.capacity, withLabel: false), all: unit.text(options.capacity))
    }
    var note: String { options.level.known == nil ? ArxWords.notKnown : zone?.words ?? "" }
    override var says: String { number.isEmpty ? "" : ArxWords.joined([number + Words.after(unit: "%"), note, amount]) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(TankFace(model: self)) }
}

/// The model of a weight.
@MainActor @Observable public final class ScaleModel: SensedModel<ScaleOptions> {
    /// Makes one.
    public init(_ options: ScaleOptions = ScaleOptions()) { super.init(options, what: "scale", id: options.id) }

    /// Another weight, in grams and without the tare. Nothing: it isn't known.
    public func set(_ weight: Double?, stable: Bool = true) { (options.weight, options.stable) = (weight, stable) }
    /// How much was taken away, in grams.
    public func setTare(_ tare: Double) { options.tare = tare }
    /// Whether it is more than it can carry.
    public var isTooHeavy: Bool { options.weight.known.map { options.capacity > 0 && $0 + options.tare > options.capacity } ?? false }

    private var unit: MeasureUnit { Quantity.mass.unit(options.unit.rawValue) }
    private func text(_ weight: Double, withUnit: Bool = true) -> String { unit.text(weight, step: options.step, withLabel: withUnit) }
    /// Empty: it isn't known, or nobody can say.
    var number: String { isTooHeavy ? "" : options.weight.known.map { text($0, withUnit: false) } ?? "" }
    var unitLabel: String { unit.label }
    var note: String {
        guard options.weight.known != nil else { return ArxWords.notKnown }
        return ArxWords.joined([isTooHeavy ? ArxWords.tooHeavy : options.stable ? ArxWords.stable : ArxWords.settling, options.tare > 0 ? ArxWords.tareOf(value: text(options.tare)) : ""])
    }
    override var says: String { options.weight.known.map { isTooHeavy ? note : ArxWords.joined([text($0), note]) } ?? "" }

    override var partEnding: String { "-tare" }
    override var hasPart: Bool { options.onTare != nil }
    override func makePart() -> Component { press(ArxWords.tare) { [weak self] in self?.calls.onTare?() } }
    override func view(_ content: AnyView?) -> AnyView { AnyView(ScaleFace(model: self)) }
}

/// The model of a pulse, and the oxygen in the blood. It shows what a sensor says, and isn't for a diagnosis.
@MainActor @Observable public final class PulseModel: SensedModel<PulseOptions> {
    /// Makes one.
    public init(_ options: PulseOptions = PulseOptions()) { super.init(options, what: "pulse") }

    /// Other values: beats per minute, and percent. Nothing: it isn't known.
    public func set(_ rate: Double?, oxygen: Double? = nil) { (options.rate, options.oxygen) = (rate, oxygen) }
    /// Says whether it is on a finger or a wrist. What was measured before is gone.
    public func setWorn(_ worn: Bool) {
        guard worn != options.worn else { return }
        (options.worn, options.rate, options.oxygen) = (worn, nil, nil)
    }

    private var rate: Double? { options.worn ? options.rate.known.map { Measures.rounded($0, to: 1) } : nil }
    private var oxygen: Double? { options.worn ? options.oxygen.known.map { Measures.rounded($0, to: 1) } : nil }
    private var zone: Zone? { options.zones.at(rate) }
    var tone: Tone { zone?.tone ?? .danger }
    /// Empty: it isn't known.
    var rateNumber: String { rate.map { Words.number($0, step: 1) } ?? "" }
    var oxygenNumber: String { oxygen.map { Words.number($0, step: 1) } ?? "" }
    var hasOxygen: Bool { options.withOxygen || options.oxygen.known != nil }
    var note: String { !options.worn ? ArxWords.notWorn : rate == nil ? ArxWords.measuring : zone?.words ?? "" }
    override var says: String {
        guard options.worn else { return ArxWords.notWorn }
        return ArxWords.joined([rate == nil ? "" : ArxWords.beats(n: rateNumber), zone?.words ?? "", oxygen == nil ? "" : ArxWords.oxygenIs(value: oxygenNumber + Words.after(unit: "%"))])
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(PulseFace(model: self)) }
}
