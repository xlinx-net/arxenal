import ArxenalMath
import SwiftUI

private func share(_ dbm: Int, or share: Double) -> Double { dbm != 0 ? Strength.share(dbm: dbm) : share.isFinite ? clamp(0, share, 1) : 0 }

/// The model of how strong a connection is.
@MainActor @Observable public final class SignalModel: OptionsComponent<SignalOptions> {
    /// The strength, from 0 to 1.
    public private(set) var share: Double

    /// Makes one.
    public init(_ options: SignalOptions = SignalOptions()) {
        share = Self.share(options)
        super.init(options, id: "signal", label: options.label)
    }

    /// By another scale than that of Wi-Fi, if it is told so.
    private static func share(_ options: SignalOptions) -> Double {
        if options.dbm == 0 || (options.noneAt, options.bestAt) == (-90, -30) { return Arxenal.share(options.dbm, or: options.share) }
        return clamp(0, Double(options.dbm - options.noneAt) / Double(max(1, options.bestAt - options.noneAt)), 1)
    }

    override func given(_ new: SignalOptions, before old: SignalOptions) {
        relabel(new.label, before: old.label)
        if (new.dbm, new.share, new.noneAt, new.bestAt) != (old.dbm, old.share, old.noneAt, old.bestAt) { share = Self.share(new) }
    }

    /// Changes the strength, by its scale.
    public func setDbm(_ dbm: Int) {
        (options.dbm, options.share) = (dbm, 0)
        share = dbm == 0 ? Strength.share(dbm: 0) : Self.share(options)         // Here 0 is a strength
    }
    /// Changes the strength, kept between 0 and 1.
    public func setShare(_ share: Double) {
        options.dbm = 0
        self.share = Arxenal.share(0, or: share)
    }
    /// Says whether the radio has said it.
    public func setKnown(_ known: Bool) { options.known = known }
    /// How many bars are lit, from 0 to 4. 0 only without any signal.
    public var bars: Int { Strength.bars(share) }

    /// Beside the bars, if that is wanted. Nothing for a strength that wasn't given in dBm.
    var number: String { !options.showsDbm ? "" : !options.known ? unknownText : options.dbm == 0 ? "" : "\(options.dbm) dBm" }

    /// How many bars are lit, or that nobody knows.
    override public var reads: String {
        let says = options.known ? ArxWords.joined([ArxWords.barsOf(n: String(bars), all: "4"), number]) : ArxWords.notKnown
        return ArxWords.labelAndValue(label: label.isEmpty ? ArxWords.signal : label, value: says)
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(SignalNumberFace(model: self)) }
}

/// The model of a Wi-Fi network in a list.
@MainActor @Observable public final class NetworkRowModel: OptionsComponent<NetworkRowOptions> {
    private var share: Double
    /// Whether it is the one in use.
    public private(set) var inUse: Bool

    /// Makes one.
    public init(_ options: NetworkRowOptions = NetworkRowOptions()) {
        share = Arxenal.share(options.dbm, or: options.share)
        inUse = options.inUse
        super.init(options, id: options.id, label: options.name, width: .fill)
    }

    override func given(_ new: NetworkRowOptions, before old: NetworkRowOptions) {
        relabel(new.name, before: old.name)
        if new.dbm != old.dbm || new.share != old.share { share = Arxenal.share(new.dbm, or: new.share) }
        if new.inUse != old.inUse { setInUse(new.inUse) }
    }

    /// Changes the strength: -30 is the best, and -90 is none.
    public func setDbm(_ dbm: Int) { share = Strength.share(dbm: dbm) }
    /// Changes the strength, kept between 0 and 1.
    public func setShare(_ share: Double) { self.share = Arxenal.share(0, or: share) }
    /// How many bars are lit, from 0 to 4.
    public var bars: Int { Strength.bars(share) }
    /// Changes whether it is the one in use.
    public func setInUse(_ inUse: Bool) {
        guard inUse != self.inUse else { return }
        self.inUse = inUse
        changed()
    }

    override var stops: Int { options.onPress == nil ? 0 : 1 }
    override func activate(_ stop: Int) { calls.onPress?() }

    /// An action, if it can be pressed. Its label says whether it is in use.
    override public var affordances: [Affordance] {
        guard stops > 0 else { return [] }
        var one = about(.action)
        if inUse { one.label = ArxWords.labelAndPart(label: one.label, part: ArxWords.inUse) }
        return [one]
    }
    /// Presses it.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome { pressed(operation) }

    override func view(_ content: AnyView?) -> AnyView { AnyView(NetworkRowFace(model: self)) }
}
