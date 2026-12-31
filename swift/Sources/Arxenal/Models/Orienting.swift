import ArxenalMath
import SwiftUI

// How something lies, where it points, and what pulls at it

/// The model of a spirit level for one axis, or a round one for two.
@MainActor @Observable public final class LevelModel: SensedModel<LevelOptions>, FacedDrawing {
    private(set) var x = Moving()
    private(set) var y = Moving()

    /// Makes one.
    public init(_ options: LevelOptions = LevelOptions()) { super.init(options, what: "level", id: options.id) }

    override func moved() {
        x.go(options.x.known)
        y.go(options.y.known)
    }
    /// Other values. Nothing: it isn't known.
    public func set(x: Double?, y: Double? = nil) {
        (options.x, options.y) = (x, y)
        moved()
    }

    /// Whether it knows all that it shows.
    public var isKnown: Bool { options.x.known != nil && (!options.twoAxes || options.y.known != nil) }
    private func at(_ value: Double?) -> Double { value.known.map { Measures.rounded($0, to: options.step) } ?? 0 }
    /// Whether it is as good as level.
    public var isLevel: Bool { isKnown && hypot(at(options.x), options.twoAxes ? at(options.y) : 0) <= options.within + options.step / 100 }

    private var sides: [String] {
        guard isKnown else { return [] }
        guard !isLevel else { return [ArxWords.isLevel] }
        let x = at(options.x), y = options.twoAxes ? at(options.y) : 0
        return [x == 0 ? "" : x > 0 ? ArxWords.higherRight(angle: Words.degrees(x, step: options.step)) : ArxWords.higherLeft(angle: Words.degrees(x, step: options.step)),
                y == 0 ? "" : y > 0 ? ArxWords.higherTop(angle: Words.degrees(y, step: options.step)) : ArxWords.higherBottom(angle: Words.degrees(y, step: options.step))]
    }
    override var says: String { ArxWords.joined(sides) }

    var size: Int { options.size }
    func caption(tiny: Bool) -> String { isKnown ? sides.filter { !$0.isEmpty }.map(Words.sentence).joined(separator: "\n") : Words.sentence(ArxWords.notKnown) }
    var captionTone: Tone? { isLevel ? .success : nil }
    var isCaptionMuted: Bool { !isKnown }

    override var partEnding: String { "-zero" }
    override var hasPart: Bool { options.onZero != nil }
    override func makePart() -> Component { press(ArxWords.setZero) { [weak self] in self?.calls.onZero?() } }
    override func view(_ content: AnyView?) -> AnyView { AnyView(LevelFace(model: self)) }
}

/// The model of an artificial horizon.
@MainActor @Observable public final class AttitudeModel: SensedModel<AttitudeOptions>, FacedDrawing {
    private(set) var pitch = Moving()
    private(set) var roll = Moving()

    /// Makes one.
    public init(_ options: AttitudeOptions = AttitudeOptions()) { super.init(options, what: "attitude") }

    override func moved() {
        pitch.go(options.pitch.known)
        roll.turn(options.roll.known)
    }
    /// Other values. Nothing: it isn't known.
    public func set(pitch: Double?, roll: Double?) {
        (options.pitch, options.roll) = (pitch, roll)
        moved()
    }

    /// Whether both are known.
    public var isKnown: Bool { options.pitch.known != nil && options.roll.known != nil }
    private var sides: [String] {
        guard let pitch = options.pitch.known, let roll = options.roll.known else { return [] }
        let step = options.step, up = Measures.rounded(pitch, to: step), right = Measures.rounded(Orientation.turn(from: 0, to: roll), to: step)
        let both = [up == 0 ? "" : up > 0 ? ArxWords.noseUp(angle: Words.degrees(up, step: step)) : ArxWords.noseDown(angle: Words.degrees(up, step: step)),
                    right == 0 ? "" : right > 0 ? ArxWords.rolledRight(angle: Words.degrees(right, step: step)) : ArxWords.rolledLeft(angle: Words.degrees(right, step: step))]
        return both == ["", ""] ? [ArxWords.isLevel] : both
    }
    override var says: String { ArxWords.joined(sides) }

    var size: Int { options.size }
    func caption(tiny: Bool) -> String {
        !isKnown ? Words.sentence(ArxWords.notKnown) : tiny ? sides.filter { !$0.isEmpty }.map(Words.sentence).joined(separator: "\n") : Words.sentence(says)
    }
    var isCaptionMuted: Bool { !isKnown }
    override func view(_ content: AnyView?) -> AnyView { AnyView(AttitudeFace(model: self)) }
}

/// The points of the compass, by their number among sixteen.
enum CompassPoint {
    private static let ids = ["north", "north_northeast", "northeast", "east_northeast", "east", "east_southeast", "southeast", "south_southeast", "south", "south_southwest", "southwest",
                              "west_southwest", "west", "west_northwest", "northwest", "north_northwest"]
    /// northeast
    static func name(_ point: Int) -> String { ArxWords.words(ids[around(point, 16)]) }
    /// NE
    static func letters(_ point: Int) -> String { ArxWords.words(ids[around(point, 16)] + "_short") }
}

/// The model of where something points, and where it should.
@MainActor @Observable public final class CompassModel: SensedModel<CompassOptions>, FacedDrawing {
    private(set) var at = Moving()
    private(set) var to = Moving()

    /// Makes one.
    public init(_ options: CompassOptions = CompassOptions()) { super.init(options, what: "compass", id: options.id) }

    override func moved() {
        at.turn(options.heading.known)
        to.turn(options.target.known)
    }
    /// Points elsewhere. It turns the shorter way. Nothing: it isn't known.
    public func set(_ heading: Double?) {
        options.heading = heading
        moved()
    }
    /// Another target, or none.
    public func setTarget(_ degrees: Double?) {
        options.target = degrees
        moved()
    }

    /// Where it points, or nothing.
    public var heading: Double? { options.heading.known }
    /// The same as it is written.
    var degrees: Int? { heading.map { whole(Orientation.around(Measures.rounded($0, to: 1))) } }
    var point: Int { Orientation.point(of: Double(degrees ?? 0), among: options.points) }

    private var target: Double? { options.target.known.map { Orientation.around(Measures.rounded($0, to: 1)) } }
    private var turnWords: String {
        guard let degrees, let target else { return "" }
        let turn = Orientation.turn(from: Double(degrees), to: target)
        return turn == 0 ? ArxWords.straightOn : turn > 0 ? ArxWords.toTheRight(angle: Words.degrees(turn)) : ArxWords.toTheLeft(angle: Words.degrees(turn))
    }
    override var says: String {
        guard let degrees else { return "" }
        return ArxWords.joined([ArxWords.heading(n: String(degrees), point: CompassPoint.name(point)), target.map { ArxWords.targetAt(n: String(whole($0))) } ?? "", turnWords])
    }

    var size: Int { options.size }
    func caption(tiny: Bool) -> String {
        guard let degrees else { return Words.sentence(ArxWords.notKnown) }
        let turn = Words.sentence(turnWords)
        return tiny ? Words.degrees(Double(degrees)) + " " + CompassPoint.letters(point) + (turn.isEmpty ? "" : "\n" + turn) : turn
    }
    var isCaptionMuted: Bool { true }

    override var partEnding: String { "-calibrate" }
    override var hasPart: Bool { options.onCalibrate != nil }
    override func makePart() -> Component { hold(ArxWords.calibrate) { [weak self] in self?.calls.onCalibrate?() } }
    override func view(_ content: AnyView?) -> AnyView { AnyView(CompassFace(model: self)) }
}

/// The model of three values as bars to both sides of zero.
@MainActor @Observable public final class AxesModel: SensedModel<AxesOptions>, MeasuredDrawing {
    private(set) var x = Moving()
    private(set) var y = Moving()
    private(set) var z = Moving()

    /// Makes them.
    public init(_ options: AxesOptions = AxesOptions()) { super.init(options, what: "axes", id: options.id) }

    override func moved() {
        x.go(options.x.known)
        y.go(options.y.known)
        z.go(options.z.known)
    }
    /// Other values. Nothing: it isn't known.
    public func set(x: Double?, y: Double?, z: Double?) {
        (options.x, options.y, options.z) = (x, y, z)
        moved()
    }

    /// How much it is in all, in the first unit, if that is wanted and all three are known.
    public var magnitude: Double? {
        guard options.magnitude, let x = options.x.known, let y = options.y.known, let z = options.z.known else { return nil }
        return Vector(x, y, z).magnitude
    }

    /// Where a bar ends.
    var range: Double { options.range > 0 ? options.range : options.kind == .acceleration ? 20 : options.kind == .rotation ? 250 : 100 }
    var axes: [(name: String, value: Double?)] { [("x", options.x.known), ("y", options.y.known), ("z", options.z.known)] }
    func text(_ value: Double, withUnit: Bool = true) -> String { options.kind.quantity.unit(options.unit).text(value, step: options.step, withLabel: withUnit) }

    override var says: String {
        guard axes.contains(where: { $0.value != nil }) else { return "" }
        return ArxWords.joined(axes.map { ArxWords.nameAndValue(name: $0.name, value: $0.value.map { text($0) } ?? ArxWords.notKnown) } + [magnitude.map { ArxWords.inAll(value: text($0)) } ?? ""])
    }

    /// Each of the three says by itself whether it is known.
    var valueText: String { magnitude.map { text($0) } ?? " " }
    var hasNotes: Bool { false }

    override var partEnding: String { "-zero" }
    override var hasPart: Bool { options.onZero != nil }
    override func makePart() -> Component { press(ArxWords.setZero) { [weak self] in self?.calls.onZero?() } }
    override func view(_ content: AnyView?) -> AnyView { AnyView(AxesFace(model: self)) }
}
