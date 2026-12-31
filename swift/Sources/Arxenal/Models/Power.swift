import ArxenalMath
import SwiftUI

// What drives something, and where it is

/// The model of how full a battery is.
@MainActor @Observable public final class BatteryModel: SensedModel<BatteryOptions>, MeasuredDrawing {
    private(set) var at = Moving()

    /// Makes one.
    public init(_ options: BatteryOptions = BatteryOptions()) { super.init(options, what: "battery") }

    override func moved() { at.go(options.level.known) }
    /// Other values: percent, and seconds until it is empty or full. Nothing: it isn't known.
    public func set(_ level: Double?, charging: Bool = false, left: Int? = nil) {
        (options.level, options.charging, options.left) = (level, charging, left)
        moved()
    }

    private var level: Double? { options.level.known.map { Measures.rounded(clamp(0, $0, 100), to: 1) } }
    private var zone: Zone? { options.zones.at(options.level.known.map { Measures.rounded($0, to: 1) }) }
    var tone: Tone { options.charging ? .primary : zone?.tone ?? .primary }
    private var charges: String { options.charging ? ArxWords.charging : "" }

    /// Hours and minutes, or minutes, or seconds.
    private static func length(_ seconds: Int) -> String {
        guard seconds >= 60 else { return ArxWords.nSeconds(n: String(max(0, seconds))) }
        let minutes = (min(seconds, 1_000_000_000) + 30) / 60, hours = minutes / 60
        return ArxWords.joined([hours == 0 ? "" : ArxWords.nHours(n: String(hours)), minutes % 60 == 0 ? "" : ArxWords.nMinutes(n: String(minutes % 60))])
    }

    var valueText: String { level.map { Words.number($0, step: 1, unit: "%") } ?? "" }
    var note: String { ArxWords.joined([zone?.words ?? "", charges]) }
    var aside: String { options.left.map { options.charging ? ArxWords.timeToFull(time: Self.length($0)) : ArxWords.timeLeft(time: Self.length($0)) } ?? "" }
    override var says: String {
        let rest = ArxWords.joined([charges, aside])
        guard level != nil else { return rest.isEmpty ? "" : ArxWords.joined([ArxWords.notKnown, rest]) }
        return ArxWords.joined([valueText, zone?.words ?? "", rest])
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(BatteryFace(model: self)) }
}

/// The model of voltage, current, power and energy.
@MainActor @Observable public final class PowerMeterModel: SensedModel<PowerMeterOptions> {
    struct Cell {
        var name: String
        /// Empty: it isn't known.
        var number: String
        var unit: String
    }

    /// Makes one.
    public init(_ options: PowerMeterOptions = PowerMeterOptions()) { super.init(options, what: "power-meter", id: options.id) }

    /// Other values, in V, A, W and Wh. Nothing: it isn't known.
    public func set(voltage: Double?, current: Double?, power: Double?, energy: Double? = nil) {
        (options.voltage, options.current, options.power, options.energy) = (voltage, current, power, energy)
    }

    var cells: [Cell] {
        let shows = options.shows.isEmpty ? [.voltage, .current, .power] + (options.energy.known == nil ? [] : [.energy]) : options.shows
        func number(_ value: Double?, _ step: Double) -> String { value.known.map { Words.number(Measures.rounded($0, to: step), step: step) } ?? "" }
        return shows.map { (part: PowerPart) in
            switch part {
            case .voltage: return Cell(name: ArxWords.voltage, number: number(options.voltage, 0.01), unit: "V")
            case .current: return Cell(name: ArxWords.current, number: number(options.current, 0.01), unit: "A")
            case .power: return Cell(name: ArxWords.power, number: number(options.power, 0.1), unit: "W")
            case .energy:
                let unit = Quantity.energy.unit(options.unit.rawValue)
                return Cell(name: ArxWords.energy, number: options.energy.known.map { unit.text($0, withLabel: false) } ?? "", unit: unit.label)
            }
        }
    }
    /// How many are beside each other.
    func columns(tiny: Bool) -> Int {
        let count = max(1, cells.count)
        return options.block || tiny ? min(2, count) : count
    }

    override var says: String {
        let cells = cells
        guard cells.contains(where: { !$0.number.isEmpty }) else { return "" }
        return ArxWords.joined(cells.map { ArxWords.nameAndValue(name: $0.name, value: $0.number.isEmpty ? ArxWords.notKnown : $0.number + Words.after(unit: $0.unit)) })
    }

    override var partEnding: String { "-reset" }
    override var hasPart: Bool { options.onReset != nil }
    override func makePart() -> Component { hold(ArxWords.reset) { [weak self] in self?.calls.onReset?() } }
    override func view(_ content: AnyView?) -> AnyView { AnyView(PowerMeterFace(model: self)) }
}

/// The model of where something is, from a satellite receiver.
@MainActor @Observable public final class PositionModel: SensedModel<PositionOptions> {
    /// Makes one.
    public init(_ options: PositionOptions = PositionOptions()) { super.init(options, what: "position") }

    /// Somewhere else.
    public func set(_ fix: PlaceFix, latitude: Double, longitude: Double) { (options.fix, options.latitude, options.longitude) = (fix, latitude, longitude) }
    /// How many satellites it uses. Nothing: it isn't said.
    public func setSatellites(_ satellites: Int?) { options.satellites = satellites }
    /// How it moves: m/s, degrees and metres. Nothing: it isn't said.
    public func setMoving(speed: Double?, course: Double?, altitude: Double? = nil) { (options.speed, options.course, options.altitude) = (speed, course, altitude) }

    /// Whether it knows where it is.
    public var isKnown: Bool { (options.fix == .two || options.fix == .three) && PlaceText.isPlace(latitude: options.latitude, longitude: options.longitude) }

    var fixWords: String {
        let fix = options.fix == .unknown ? ArxWords.notKnown : options.fix == .none ? ArxWords.noFix : options.fix == .two ? ArxWords.fix2d : ArxWords.fix3d
        return ArxWords.joined([fix, options.satellites.map { ArxWords.satellites(n: String($0)) } ?? ""])
    }
    /// Latitude or longitude, with its direction.
    func place(north: Bool) -> String {
        guard isKnown, let text = PlaceText(north ? options.latitude : options.longitude, options.form) else { return unknownText }
        return ArxWords.place(degrees: text.text, point: CompassPoint.letters(north ? text.isNegative ? 8 : 0 : text.isNegative ? 12 : 4))
    }
    /// How fast, where to and how high, as far as that is said.
    var moving: String {
        guard isKnown else { return "" }
        let course = options.course.known.map {
            ArxWords.course(degrees: Words.degrees(Orientation.around(Measures.rounded($0, to: 1))), point: CompassPoint.letters(Orientation.point(of: $0)))
        }
        return ArxWords.joined([options.speed.known.map { Quantity.speed.unit(options.speedUnit.rawValue).text($0) } ?? "", course ?? "",
                                options.altitude.known.map { ArxWords.high(value: Quantity.length.unit(options.altitudeUnit.rawValue).text($0, step: 1)) } ?? ""])
    }
    override var says: String {
        guard options.fix != .unknown else { return "" }
        return ArxWords.joined([fixWords] + (isKnown ? [place(north: true), place(north: false)] : []) + [moving])
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(PositionFace(model: self)) }
}
