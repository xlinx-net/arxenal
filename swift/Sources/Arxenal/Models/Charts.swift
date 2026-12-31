import ArxenalMath
import SwiftUI

// Values to look at: charts that the dial can go through, and bars that show one

extension [ChartPoint] {
    /// Each with an id of its own, made from its label if it has none.
    var named: [ChartPoint] {
        let ids = Words.unique(enumerated().map { Words.item(id: $1.id, label: $1.label, $0) })
        return zip(self, ids).map { point, id in
            var one = point
            one.id = id
            return one
        }
    }
}

/// Options of a chart.
public protocol ChartOptions: ControlOptions {
    /// Above it.
    var label: String { get }
    /// What it shows, from left to right.
    var points: [ChartPoint] { get set }
    /// Several lines, each with its values. Then the points only say what they stand for.
    var series: [ChartSeries] { get }
    /// Which one it is on at first. -1 is the last.
    var point: Int { get }
    /// The lower end of its scale.
    var min: Double { get }
    /// The upper end.
    var max: Double { get }
    /// How exact values are written.
    var step: Double { get }
    /// What the values differ by at least.
    var leastStep: Double? { get }
    /// Each of several lines has a scale of its own.
    var ownScales: Bool { get }
    /// Written after a value.
    var unit: String { get }
    /// Its colour.
    var tone: Tone { get }
    /// How wide it is.
    var width: ArxWidth { get }
    /// Of the picture. 0 is what the catalogue says.
    var height: Int { get }
    /// Called when a person went to another point.
    var onChange: (@MainActor (Int) -> Void)? { get }
}

extension ChartOptions {
    /// It has only the values of its points.
    public var series: [ChartSeries] { [] }
    /// Nobody said it.
    public var leastStep: Double? { nil }
    /// There is only one.
    public var ownScales: Bool { false }

    /// As many as the longest line has values.
    var fitted: [ChartPoint] { points + Array(repeating: ChartPoint(value: nil), count: Swift.max(0, (series.map(\.values.count).max() ?? 0) - points.count)) }
}

/// One line of a chart, as it is drawn.
struct ChartLine: Equatable {
    /// Empty if it is the only one.
    var name = ""
    /// One for each point. Nothing where nobody knew it.
    var values: [Double?]
    /// Nothing: by its place among the others.
    var tone: Tone?
    var step: Double
    var unit: String
    /// From where to where it goes.
    var scale = Series.Scale()

    /// A value of it as it is written, or as it is read out.
    @MainActor func text(_ point: Int, read: Bool) -> String {
        let value = values.indices.contains(point) ? values[point] ?? .nan : .nan
        return read && !value.isFinite ? ArxWords.notKnown : Words.number(value, step: step, unit: unit)
    }
}

extension LineChartOptions: ChartOptions {}
extension BarChartOptions: ChartOptions {}

/// What a chart is to whatever draws it.
@MainActor protocol ChartDrawing: Component {
    var points: [ChartPoint] { get }
    var point: Int { get }
    var isBars: Bool { get }
    var isFilled: Bool { get }
    var tone: Tone { get }
    var height: Int { get }
    /// What is drawn: one line, or several with a name each.
    var lines: [ChartLine] { get }
    /// Whether there are names below, also for a single one of several.
    var hasSeries: Bool { get }
    /// Each has a scale of its own, so no numbers stand beside them.
    var isApart: Bool { get }
    /// What stands across from the label.
    func aside(brief: Bool) -> String
    /// What a point is called to others.
    func words(of point: Int) -> String
    /// A finger is at this share of the way from the first to the last.
    func reached(_ share: Double)
}

/// What a line and bars share. By dial a press holds it, and turning goes from point to point. It is on the last one until somebody goes elsewhere, and then stays on that one
/// while others come. To others it is a list of its points.
@MainActor @Observable public class ChartModel<Options: ChartOptions>: OptionsComponent<Options>, ChartDrawing {
    /// What it shows.
    public private(set) var points: [ChartPoint]
    /// The number of the point that it is on, or -1 without any.
    public private(set) var point: Int
    /// Somebody went elsewhere than to the last one, so it stays there.
    private var isMoved: Bool

    init(_ options: Options, id: String) {
        let points = options.fitted.named, last = points.count - 1
        self.points = points
        isMoved = options.point >= 0 && options.point < last
        point = options.point >= 0 && options.point < last ? options.point : last
        super.init(options, id: id, label: options.label, width: options.width)
    }

    override func given(_ new: Options, before old: Options) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.points != old.points || new.series != old.series { setPoints(new.points) }
        if new.point != old.point { say(new.point) }
    }
    override var standing: [Double] { [Double(point)] }
    override func agree(with options: Options, on names: Set<String>) { if names.contains("point") { say(options.point) } }

    /// What the app says. -1 is the last one, also when others come.
    private func say(_ index: Int) {
        if waits(0, { [weak self] in self?.say(index) }) { return }
        if index < 0 { isMoved = false }
        show(index < 0 ? points.count - 1 : index)
    }

    /// Other points, or the same and more. It stays on its point by the id. If that is gone it stays at the number, and what was meant for it is refused.
    /// Doesn't call `onChange`.
    public func setPoints(_ new: [ChartPoint]) {
        let before = points
        var said = options
        said.points = new
        points = said.fitted.named
        let last = points.count - 1, same = before.indices.contains(point) ? points.firstIndex { $0.id == before[point].id } : nil
        let isGone = isMoved && same == nil && last >= 0
        point = isMoved ? same ?? Swift.min(point, last) : last
        isMoved = isMoved && point < last
        changed()
        if isGone { stage?.renew(in: self) }
    }

    /// Goes to a point from code. Doesn't call `onChange`.
    public func show(_ index: Int) { if !waits(0, { [weak self] in self?.show(index) }) { place(index) } }
    private func place(_ index: Int) {
        let last = points.count - 1, to = points.indices.contains(index) ? index : last         // As one that is made so: beyond is the last
        isMoved = to < last
        guard to != point else { return }
        point = to
        changed()
    }

    private func go(to index: Int) {
        guard index != point else { return }
        place(index)
        outdated()
        calls.onChange?(index)
    }

    var isBars: Bool { false }
    var isFilled: Bool { false }
    var tone: Tone { options.tone }
    var height: Int { options.height }
    var hasSeries: Bool { !options.series.isEmpty }
    var isApart: Bool { options.ownScales && options.series.count > 1 }

    /// Every line without its scale.
    private var named: [ChartLine] {
        guard hasSeries else { return [ChartLine(values: points.map(\.value), tone: options.tone, step: options.step, unit: options.unit)] }
        return options.series.enumerated().map { index, one in
            ChartLine(name: one.label.isEmpty ? ArxWords.lineN(n: String(index + 1)) : one.label, values: points.indices.map { one.values.indices.contains($0) ? one.values[$0] : nil }, tone: one.tone,
                      step: one.step > 0 ? one.step : options.step, unit: one.unit.isEmpty ? options.unit : one.unit)
        }
    }

    var lines: [ChartLine] {
        let all = named, steps = hasSeries ? options.series.map { $0.leastStep ?? options.leastStep } : [options.leastStep]
        // Of several on one scale the largest step counts
        let one = isApart ? nil : scale(all.flatMap(\.values), steps.compactMap(\.self).filter(\.isFinite).max())
        return zip(all, steps).map { line, step in
            var line = line
            line.scale = one ?? scale(line.values, step)
            return line
        }
    }

    /// Its ends as the app gave them, or round ones around the values, and around as many of their steps as there have to be.
    private func scale(_ values: [Double?], _ leastStep: Double?) -> Series.Scale {
        guard options.max <= options.min else { return Series.Scale(low: options.min, high: options.max, step: (options.max - options.min) / 2) }
        return Series.scale(values + (Series.span(values, leastStep: leastStep).map { [$0.low, $0.high] } ?? []), fromZero: isBars, most: 3)
    }

    private func name(of index: Int) -> String { points[index].label.isEmpty ? ArxWords.pointN(n: String(index + 1)) : points[index].label }
    func words(of index: Int) -> String { words(of: index, read: true) }
    /// What a point is called, with the value of every line.
    private func words(of index: Int, read: Bool) -> String {
        guard points.indices.contains(index) else { return "" }
        let values = named.map { hasSeries ? ArxWords.nameAndValue(name: $0.name, value: $0.text(index, read: read)) : $0.text(index, read: read) }
        return ArxWords.labelAndValue(label: name(of: index), value: ArxWords.joined(values))
    }
    func aside(brief: Bool) -> String {
        guard points.indices.contains(point) else { return ArxWords.noPoints }
        if hasSeries { return name(of: point) }                 // Their values stand below
        return brief || points[point].label.isEmpty ? named[0].text(point, read: false) : words(of: point, read: false)
    }
    /// How many points, from which value to which, the last one, and how many nobody knew: of each line. To others that is also its label.
    override public var reads: String {
        let all = named.map { hasSeries ? ArxWords.labelAndValue(label: $0.name, value: Words.said($0.values, step: $0.step, unit: $0.unit)) : Words.said($0.values, step: $0.step, unit: $0.unit) }
        return Words.named(label, ArxWords.sentences(all))
    }

    override var stops: Int { points.isEmpty ? 0 : 1 }
    override var holds: Bool { true }
    override func turned(_ steps: Int) {
        if !points.isEmpty { go(to: clamp(0, point + clamp(-points.count, steps, points.count), points.count - 1)) }
    }
    func reached(_ share: Double) { if !points.isEmpty {
        fingerHas()
        go(to: Series.nearest(share, of: points.count))
    } }

    /// A list of its points, each with its value.
    override public var affordances: [Affordance] {
        var one = about(.list)
        one.label = reads
        one.window(count: points.count, now: Swift.max(0, point)) { AffordanceItem(id: points[$0].id, label: words(of: $0)) }
        return [one]
    }

    /// Goes to a point.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        switch operation {
        case .move(let delta):
            guard !points.isEmpty else { return .noEffect }
            turned(delta)
        case .focus(let index):
            guard let index, points.indices.contains(index) else { return .badArguments }
            go(to: index)
        case .select(let option):
            guard !points.isEmpty else { return .noEffect }
            guard let option, !option.isEmpty else { return .done }         // It is on that already
            guard let index = points.firstIndex(where: { $0.id == option }) else { return .unknownOption }
            go(to: index)
        default: return .unsupported
        }
        return .done
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(ChartFace(model: self)) }
}

/// The model of values as one line or several.
@MainActor @Observable public final class LineChartModel: ChartModel<LineChartOptions> {
    /// Makes one.
    public init(_ options: LineChartOptions = LineChartOptions()) { super.init(options, id: options.id) }
    override var isFilled: Bool { options.filled && options.series.isEmpty }
    /// Its lines, if there are several.
    public var series: [ChartSeries] { options.series }
    /// Other lines, and what their values stand for, both at once as one goes with the other. It stays on its point as with ``ChartModel/setPoints(_:)``. Doesn't call `onChange`.
    public func setSeries(_ series: [ChartSeries], points: [ChartPoint] = []) {
        options.series = series
        setPoints(points)
    }
}

/// The model of values as bars.
@MainActor @Observable public final class BarChartModel: ChartModel<BarChartOptions> {
    /// Makes one.
    public init(_ options: BarChartOptions = BarChartOptions()) { super.init(options, id: options.id) }
    override var isBars: Bool { true }
}

/// The model of how much there is right now, and how much there was at most.
@MainActor @Observable public final class LevelMeterModel: OptionsComponent<LevelMeterOptions> {
    /// How much there is now.
    public private(set) var value: Double
    /// The most there was of late. Nothing if nobody said it.
    public private(set) var peak: Double?

    /// Makes one.
    public init(_ options: LevelMeterOptions = LevelMeterOptions()) {
        (value, peak) = (options.value, options.peak)
        super.init(options, id: "", label: options.label, width: options.width)
    }

    override func given(_ new: LevelMeterOptions, before old: LevelMeterOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.value != old.value || new.peak != old.peak { set(new.value, peak: new.peak) }
    }

    /// Another value, and the peak. What isn't a number isn't known.
    public func set(_ value: Double, peak: Double? = nil) { (self.value, self.peak) = (value, peak) }

    /// The mark for it, if it is more than the value.
    var mark: Double? { peak.flatMap { $0.isFinite && $0 > value ? $0 : nil } }
    var words: String { Words.number(value, step: options.step, unit: options.unit) }
    func share(_ value: Double) -> Double { Series.share(of: value, options.min, options.max) }
    /// Its colour where a value is.
    func tone(at value: Double) -> Tone { options.bands.first { value <= $0.to }?.tone ?? options.bands.last?.tone ?? options.tone }

    /// The value, and the peak if that is more.
    override public var reads: String {
        let says = value.isFinite ? words : ArxWords.notKnown
        return ArxWords.joined([label.isEmpty ? says : ArxWords.labelAndValue(label: label, value: says), mark.map { ArxWords.peak(peak: Words.number($0, step: options.step, unit: options.unit)) } ?? ""])
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(LevelMeterFace(model: self)) }
}

/// The model of where a value lies: within what is usual, or beside it.
@MainActor @Observable public final class RangeBarModel: OptionsComponent<RangeBarOptions> {
    /// The value.
    public private(set) var value: Double

    /// Makes one.
    public init(_ options: RangeBarOptions = RangeBarOptions()) {
        value = options.value
        super.init(options, id: "", label: options.label, width: options.width)
    }

    override func given(_ new: RangeBarOptions, before old: RangeBarOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.value != old.value { set(new.value) }
    }

    /// Another value.
    public func set(_ value: Double) { self.value = value }
    /// Whether it is within what is usual, both ends of that included.
    public var isInside: Bool { value >= options.low && value <= options.high }

    func words(_ value: Double) -> String { Words.number(value, step: options.step, unit: options.unit) }
    func share(_ value: Double) -> Double { Series.share(of: value, options.min, options.max) }

    /// The value, and that it is between, below or above.
    override public var reads: String {
        let now = words(value), low = words(options.low), high = words(options.high)
        let says = !value.isFinite ? ArxWords.notKnown : isInside ? ArxWords.between(value: now, low: low, high: high) : value < options.low ? ArxWords.below(value: now, low: low) : ArxWords.above(value: now, high: high)
        return label.isEmpty ? says : ArxWords.labelAndValue(label: label, value: says)
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(RangeBarFace(model: self)) }
}
