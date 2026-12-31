import ArxenalMath
import SwiftUI

// How a whole is divided, and a dot that says how something is

/// Options of what shows the parts of a whole.
public protocol SharesOptions: ArxOptions {
    /// What it is called.
    var label: String { get }
    /// The parts, in their order.
    var shares: [Share] { get set }
    /// What all of it is, if that is more than the parts.
    var total: Double { get }
    /// How exact values are written.
    var step: Double { get }
    /// Written after a value.
    var unit: String { get }
    /// Whether it says below what each part is.
    var legend: Bool { get }
    /// Of a donut, across.
    var size: Int { get }
    /// How wide it is.
    var width: ArxWidth { get }
}

extension DonutOptions: SharesOptions {}
extension UsageBarOptions: SharesOptions {}

/// One part as it is drawn.
struct SharePart: Identifiable, Equatable {
    var id: String
    var label: String
    /// What isn't a number, or less than nothing, has no part of it.
    var value: Double
    var text: String
    var percent: String
}

/// What a ring and a bar share. The parts are known by their order as well as by their colours: the legend is in the same one.
@MainActor @Observable public class SharesModel<Options: SharesOptions>: OptionsComponent<Options> {
    init(_ options: Options, what: String) { super.init(options, id: ownID("", or: options.label, is: what), label: options.label, width: options.width) }

    override func given(_ new: Options, before old: Options) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
    }

    /// Other parts.
    public func setShares(_ shares: [Share]) { options.shares = shares }

    private static func size(_ value: Double) -> Double { value.isFinite && value > 0 ? value : 0 }
    var sum: Double { options.shares.map { Self.size($0.value) }.reduce(0, +) }
    var all: Double { options.total.isFinite ? max(options.total, sum) : sum }
    private func text(_ value: Double) -> String { Words.number(value, step: options.step, unit: options.unit) }
    var shown: [SharePart] {
        let ids = Words.unique(options.shares.enumerated().map { Words.item(id: $1.id, label: $1.label, $0) }), all = all
        return zip(options.shares, ids).map { share, id in
            let value = Self.size(share.value)
            return SharePart(id: id, label: share.label, value: value, text: text(value), percent: Self.percent(value, of: all))
        }
    }
    /// Counted as on the other platforms, whose numbers have seven digits: 42 of 80 is a little less than 52.5 there, and so 52% everywhere.
    private static func percent(_ value: Double, of all: Double) -> String { Words.number(all > 0 ? Measures.rounded(value / all * 100, to: 1) : 0, step: 1, unit: "%") }
    /// Without its unit where that has no room: the legend has it.
    func sumText(withUnit: Bool = true) -> String { Words.number(sum, step: options.step, unit: withUnit ? options.unit : "") }
    /// How much of how much.
    var headText: String { options.total > sum ? ArxWords.amountOf(amount: sumText(withUnit: false), all: text(options.total)) : sumText() }

    /// Each part with its value and its percentage.
    override public var reads: String {
        let says = shown.isEmpty ? ArxWords.noPoints : ArxWords.joined(shown.flatMap { [ArxWords.nameAndValue(name: $0.label, value: $0.text), $0.percent] })
        return label.isEmpty ? says : ArxWords.labelAndValue(label: label, value: says)
    }
}

/// The model of how a whole is divided, as a ring.
@MainActor @Observable public final class DonutModel: SharesModel<DonutOptions> {
    /// Makes one.
    public init(_ options: DonutOptions = DonutOptions()) { super.init(options, what: "donut") }
    override func view(_ content: AnyView?) -> AnyView { AnyView(DonutFace(model: self)) }
}

/// The model of how a whole is divided, as one bar.
@MainActor @Observable public final class UsageBarModel: SharesModel<UsageBarOptions> {
    /// Makes one.
    public init(_ options: UsageBarOptions = UsageBarOptions()) { super.init(options, what: "usage-bar") }
    override func view(_ content: AnyView?) -> AnyView { AnyView(UsageBarFace(model: self)) }
}

/// The model of a dot with a colour, and a word.
@MainActor @Observable public final class StatusDotModel: OptionsComponent<StatusDotOptions> {
    /// Makes one.
    public init(_ options: StatusDotOptions = StatusDotOptions()) { super.init(options, id: "status", label: "") }
    /// Something else.
    public func set(_ text: String, tone: Tone, hollow: Bool = false) { (options.text, options.tone, options.hollow) = (text, tone, hollow) }
    /// The word.
    override public var reads: String { options.text }
    override func view(_ content: AnyView?) -> AnyView { AnyView(StatusDotFace(options: options)) }
}
