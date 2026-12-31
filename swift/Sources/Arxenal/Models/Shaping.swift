import ArxenalMath
import SwiftUI

// How a sound begins, lasts and ends, what it looks like, and how loud each frequency is

extension [EnvelopeStage] {
    /// An attack of 10 ms, a decay of 200 ms, a sustain of 0.7 and a release of 300 ms.
    public static let adsr = [
        EnvelopeStage(id: "attack", time: 10, level: 1, fixed: true), EnvelopeStage(id: "decay", time: 200), EnvelopeStage(id: "sustain", level: 0.7),
        EnvelopeStage(id: "release", time: 300, level: 0, fixed: true)
    ]

    /// Each with an id of its own.
    fileprivate var named: [EnvelopeStage] {
        let ids = Words.unique(enumerated().map { Words.item(id: $1.id, label: $1.label, $0) })
        return zip(self, ids).map { stage, id in
            var one = stage
            one.id = id
            return one
        }
    }
    /// One that is a place has that for its time, which only says how wide it is.
    var shapes: [StageShape] { map { StageShape(time: $0.place ?? $0.time, level: $0.level, curve: $0.lasts ? 0 : $0.curve) } }
}

extension EnvelopeStage {
    /// It lasts as long as the note is held: it has neither a time nor a place.
    var lasts: Bool { time == nil && place == nil }
}

/// The model of how a sound begins, lasts and ends: a shape with something to take hold of at each stage.
@MainActor @Observable public final class EnvelopeModel: PartedModel<EnvelopeOptions> {
    /// The names that `onChange` has for them.
    private enum Part: String { case time, place, level, curve }
    /// What it has now.
    public private(set) var stages: [EnvelopeStage] = []
    /// The same as the app or a person said it, also beyond the ends that there are now: with others it counts again.
    @ObservationIgnored private var said: [EnvelopeStage] = []
    /// Which stage and which of its values each part is.
    private var meant: [(stage: Int, part: Part)] = []
    /// For a binding: all of them, whenever a person changed one.
    @ObservationIgnored var kept: (@MainActor ([EnvelopeStage]) -> Void)?
    private typealias Says = @MainActor (Double) -> String
    /// The app's words for a time or a place, and for a level, by the id of the stage. The app hands in new ones each time.
    @ObservationIgnored private var words: [String: (length: Says?, level: Says?)] = [:]

    /// Makes one.
    public init(_ options: EnvelopeOptions = EnvelopeOptions()) {
        super.init(options, id: options.id, label: options.label, width: options.width)
        hear(options.stages)
        build(options.stages)
    }
    private func hear(_ stages: [EnvelopeStage]) { words = Dictionary((stages.isEmpty ? .adsr : stages).named.map { ($0.id, ($0.timeSays, $0.levelSays)) }) { first, _ in first } }
    override func hand(_ new: EnvelopeOptions) {
        super.hand(new)
        hear(new.stages)
    }
    override var unnamed: String { "envelope" }

    override func given(_ new: EnvelopeOptions, before old: EnvelopeOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        let isOther = new.shortest != old.shortest || new.longest != old.longest || new.steps != old.steps || new.marks != old.marks || new.curves != old.curves
        if new.stages != old.stages || isOther { if new.stages != old.stages { say(new.stages) } else { build(said) } }
    }
    override var standing: [Double] { stages.flatMap { [$0.place ?? $0.time ?? -1, $0.level ?? -1, $0.curve] } }
    override func agree(with options: EnvelopeOptions, on names: Set<String>) { if names.contains("stages") { say(options.stages) } }

    /// The way of all times: ten times as long is as far everywhere.
    private var times: Way { Way(min: options.shortest, max: options.longest, scale: .log, steps: options.steps, marks: options.marks.map(\.wanted)) }

    /// The way of how long this one is: that of all times, or its own if it says a place.
    private func way(of stage: EnvelopeStage) -> Way { stage.place == nil ? times : Way(min: 0, max: 1, step: 0.001, scale: .even, steps: stage.steps) }
    private func levels(of stage: EnvelopeStage) -> Way { stage.levelSteps > 0 ? Way(min: 0, max: 1, step: 0.001, scale: .even, steps: stage.levelSteps) : Way(min: 0, max: 1, step: 0.01) }

    /// What the app says of all of them. A value that a finger has stays where that is, and what this says of it waits.
    private func say(_ given: [EnvelopeStage]) {
        var given = (given.isEmpty ? .adsr : given).named
        for (piece, one) in meant.enumerated() where hasHand(piece) && one.part != .curve {
            let was = stages[one.stage]
            guard let at = given.firstIndex(where: { $0.id == was.id }) else { continue }
            let part = one.part, wanted: Double?
            switch part {
            case .time: (wanted, given[at].time) = (given[at].place == nil ? given[at].time : nil, given[at].time == nil ? nil : was.time)
            case .place: (wanted, given[at].place) = (given[at].place, given[at].place == nil ? nil : was.place)
            default: (wanted, given[at].level) = (given[at].level, given[at].level == nil ? nil : was.level)
            }
            if let wanted { _ = waits(piece) { [weak self] in if part == .level { self?.set(was.id, level: wanted) } else { self?.set(was.id, time: wanted) } } }
        }
        build(given)
    }

    private func build(_ given: [EnvelopeStage]) {
        let bends = Way(min: -1, max: 1, step: 0.05, marks: [.init(value: 0)])
        var pieces: [Piece] = [], places: [[Int]] = [], meant: [(stage: Int, part: Part)] = []
        var said = (given.isEmpty ? .adsr : given).named
        let all = said.enumerated().map { index, stage in
            var one = stage, place: [Int] = []
            let before = stages.first { $0.id == stage.id }
            // It is taken as it is, also between two steps. What isn't a number is what it was before
            func add(_ part: Part, _ ending: String, _ way: Way, _ value: Double, _ before: Double?, _ standard: Double?) -> Double {
                let kept = way.kept(value, or: way.kept(before ?? .nan, or: way.min))
                place.append(pieces.count)
                pieces.append(Piece(ending: "-" + one.id + ending, kind: .range(way, kept), unit: part == .time ? "ms" : "", standard: standard.flatMap { $0.isFinite ? $0 : nil }))
                meant.append((index, part))
                return kept
            }
            if let place = one.place {
                one.time = nil              // With both the place counts
                one.place = add(.place, "", way(of: one), place, before?.place, one.defaultPlace)
            } else if let time = one.time {
                one.time = add(.time, "", way(of: one), time, before?.time, one.defaultTime)
            }
            if let level = one.level {
                one.level = one.fixed ? (level.isFinite ? level : 0) : add(.level, one.lasts ? "" : "-level", levels(of: one), level, before?.level, one.defaultLevel)
            }
            if !one.curve.isFinite { one.curve = before?.curve ?? 0 }
            if !one.lasts, options.curves { one.curve = add(.curve, "-curve", bends, one.curve, before?.curve, 0) }
            if !place.isEmpty { places.append(place) }
            if one.place?.isFinite == true, said[index].place?.isFinite != true { said[index].place = one.place }
            if one.time?.isFinite == true, said[index].time?.isFinite != true { said[index].time = one.time }
            if one.level?.isFinite == true, said[index].level?.isFinite != true { said[index].level = one.level }
            if !said[index].curve.isFinite { said[index].curve = one.curve }
            return one
        }
        (stages, self.said, self.meant) = (all, said, meant)
        set(pieces, places: places)
    }

    /// Other stages, or the same with other values. The dial stays on its stage, by the id. Doesn't call `onChange`.
    public func setStages(_ stages: [EnvelopeStage]) {
        hear(stages)
        say(stages)
    }

    /// Other words for how long a stage is, its time or its place. Words are for the value that they name, so it doesn't matter whether they are said before it or after it. Nothing: the kit writes its
    /// number.
    public func setTimeSays(_ stage: String, _ says: (@MainActor (Double) -> String)?) {
        guard let at = stages.firstIndex(where: { $0.id == stage }) else { return }
        words[stage, default: (nil, nil)].length = says
        (stages[at].timeSays, said[at].timeSays) = (says, says)
        saysAnew()
    }
    /// The same for its level.
    public func setLevelSays(_ stage: String, _ says: (@MainActor (Double) -> String)?) {
        guard let at = stages.firstIndex(where: { $0.id == stage }) else { return }
        words[stage, default: (nil, nil)].level = says
        (stages[at].levelSays, said[at].levelSays) = (says, says)
        saysAnew()
    }
    override func own(_ piece: Int) -> String? {
        guard meant.indices.contains(piece), let value = pieces[piece].value else { return nil }
        let says = words[stages[meant[piece].stage].id]
        return switch meant[piece].part {
        case .time, .place: ask(says?.length, value, ends: pieces[piece].way?.ends)
        case .level: ask(says?.level, value, ends: pieces[piece].way?.ends)
        case .curve: nil
        }
    }

    /// The time and the level of one. `time` is the place of a stage that says that. Nothing: that stays. False if there is no stage with this id. Doesn't call `onChange`.
    @discardableResult public func set(_ stage: String, time: Double? = nil, level: Double? = nil) -> Bool {
        guard let at = said.firstIndex(where: { $0.id == stage }) else { return false }
        var all = said
        /// What a finger has waits.
        func isFree(_ parts: [Part], _ say: @escaping @MainActor () -> Void) -> Bool { !(meant.firstIndex { $0.stage == at && parts.contains($0.part) }.map { waits($0, say) } ?? false) }
        if let time, !all[at].lasts, isFree([.time, .place], { [weak self] in self?.set(stage, time: time) }) { if all[at].place == nil { all[at].time = time } else { all[at].place = time } }
        if let level, all[at].level != nil, !all[at].fixed, isFree([.level], { [weak self] in self?.set(stage, level: level) }) { all[at].level = level }
        build(all)
        return true
    }

    /// Everything that has a default goes back to it, as if a person did it. A curve goes back to 0.
    public func reset() {
        for ending in pieces.map(\.ending) {
            guard let index = index(ending), let standard = pieces[index].standard, let way = pieces[index].way else { continue }
            put(index, way.taken(standard, or: way.min))
        }
    }

    private func called(_ stage: Int) -> String {
        guard stages.indices.contains(stage) else { return "" }
        let one = stages[stage]
        guard one.label.isEmpty else { return one.label }
        let word = ArxWords.words("stage_" + one.id)
        return word.isEmpty ? one.id : word
    }
    /// To others: never nothing.
    private func heardName(_ stage: Int) -> String { stages.indices.contains(stage) ? heardName(stages[stage].id, or: called(stage)) : "" }
    /// What is written below each stage. Nothing for one that the app writes itself.
    var names: [String] { stages.indices.map { writtenName(stages[$0].id, or: called($0)) } }
    /// The same where they have no room.
    var letters: [String] { stages.indices.map { letter(of: stages[$0].id, or: String(called($0).prefix(1))) } }

    override func name(of piece: Int) -> String {
        guard meant.indices.contains(piece) else { return "" }
        let (stage, part) = meant[piece], name = ArxWords.labelAndPart(label: label.isEmpty ? ArxWords.envelope : label, part: heardName(stage))
        switch part {
        case .curve: return ArxWords.labelAndPart(label: name, part: heardName(stages[stage].id + "-curve", or: ArxWords.partCurve))
        case .level where !stages[stage].lasts: return ArxWords.labelAndPart(label: name, part: heardName(stages[stage].id + "-level", or: ArxWords.partLevel))
        default: return name
        }
    }
    override func says(_ value: Double, for piece: Int) -> String {
        guard meant.indices.contains(piece) else { return "" }
        switch meant[piece].part {
        case .time: return ShortText.time(value)
        case .place: return Words.place(value, steps: stages[meant[piece].stage].steps)
        case .level: return Words.place(value, steps: max(100, stages[meant[piece].stage].levelSteps))
        case .curve: return Words.number(value * 100, step: 5)
        }
    }

    override func changed(_ piece: Int) {
        guard meant.indices.contains(piece), let value = pieces[piece].value else { return }
        let (stage, part) = meant[piece], id = stages[stage].id
        switch part {
        case .time: (stages[stage].time, said[stage].time) = (value, value)
        case .place: (stages[stage].place, said[stage].place) = (value, value)
        case .level: (stages[stage].level, said[stage].level) = (value, value)
        case .curve: (stages[stage].curve, said[stage].curve) = (value, value)
        }
        kept?(stages.map { stage in        // With the functions that the app gave last
            var one = stage
            if let says = words[one.id] { (one.timeSays, one.levelSays) = says }
            return one
        })
        if !isGone { calls.onChange?(id, part.rawValue, value) }
    }

    /// What stands across from its label.
    var aside: String {
        guard let index = inView, meant.indices.contains(index) else { return "" }
        let stage = meant[index].stage, id = stages[stage].id, value = written(index)
        let name = meant[index].part == .curve ? writtenName(id + "-curve", or: ArxWords.partCurve) : writtenName(id, or: called(stage))
        return value.isEmpty || name.isEmpty ? name + value : ArxWords.nameAndValue(name: name, value: value)
    }
    /// Whether anything of a stage can be changed. One that has nothing is as it always was.
    func canChange(stage: Int) -> Bool {
        let own = meant.indices.filter { meant[$0].stage == stage }
        return own.isEmpty || own.contains(where: can)
    }
    /// Which stage the dial is on, or a hand has.
    var stageInView: Int? { inView.flatMap { meant.indices.contains($0) ? meant[$0].stage : nil } }

    /// What each stage has.
    override public var reads: String {
        func says(_ stage: Int, _ parts: [Part]) -> String? { meant.firstIndex { $0.stage == stage && parts.contains($0.part) }.map(heard) }
        let shapes = stages.shapes, all = stages.enumerated().map { index, one in
            let level = says(index, [.level]) ?? (one.lasts ? Words.number(EnvelopeShape.level(of: index, in: shapes) * 100, step: 1, unit: "%") : "")
            return ArxWords.nameAndValue(name: heardName(index), value: ArxWords.joined([says(index, [.time, .place]) ?? "", level]))
        }
        return ArxWords.labelAndValue(label: label.isEmpty ? ArxWords.envelope : label, value: ArxWords.joined(all))
    }

    // MARK: The picture

    /// Where each stage is, in shares of it.
    var spans: [EnvelopeShape.Span] {
        let times = times, stages = stages
        return EnvelopeShape.spans(stages.shapes) { length, stage in stages[stage].place == nil ? times.share(of: length) : length }
    }
    /// Where there is something to take hold of at a place of the dial.
    func handle(_ place: Int) -> CGPoint {
        guard places.indices.contains(place), let first = places[place].first, meant.indices.contains(first) else { return .zero }
        let stage = meant[first].stage, span = spans[stage]
        return CGPoint(x: stages[stage].lasts ? (span.fromX + span.toX) / 2 : span.toX, y: span.toY)
    }

    /// Where the handle was that a finger drags.
    @ObservationIgnored var dragStart: CGPoint?
    /// A finger drags the end of a stage: to the side for its time, and up and down for its level, or for that of the one that it goes to.
    func drag(_ place: Int, to at: CGPoint) {
        guard places.indices.contains(place), let first = places[place].first(where: can), meant.indices.contains(first) else { return }
        if grip == nil { guard take(first) else { return } }
        guard drags(place) else { return }
        let stage = meant[first].stage
        if let time = meant.firstIndex(where: { $0.stage == stage && ($0.part == .time || $0.part == .place) }), can(time) {
            fingerHas(time)
            put(time, way(of: stages[stage]).under(share: EnvelopeShape.share(ofWidth: at.x - spans[stage].fromX, in: stages.shapes)))
        }
        guard drags(place), let to = stages.indices.first(where: { $0 >= stage && stages[$0].level != nil }), let level = meant.firstIndex(where: { $0.stage == to && $0.part == .level }),
              can(level), let way = pieces[level].way else { return }
        fingerHas(level)
        put(level, way.under(share: at.y))
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(EnvelopeFace(model: self)) }
}

/// The model of a sound, or the shape of an oscillator, with marks that can be moved.
@MainActor @Observable public final class WaveformModel: PartedModel<WaveformOptions> {
    /// A mark, in the order in which they are.
    private static let all = ["start", "loop_from", "loop_to", "end"]
    private static func ending(_ mark: String) -> String { "-" + mark.replacing("_", with: "-") }
    /// Those that the app gave.
    private(set) var marks: [String] = []
    private var zoomed: Double
    private var from: Double
    /// For a binding: which one a person moved, and where to.
    @ObservationIgnored var kept: (@MainActor (String, Double) -> Void)?

    /// Makes one.
    public init(_ options: WaveformOptions = WaveformOptions()) {
        (zoomed, from) = (options.zoom, options.view)
        super.init(options, id: options.id, label: options.label, width: options.width)
        say(Array(zip(Self.all, [options.start, options.loopFrom, options.loopTo, options.end])))
    }
    override var unnamed: String { "waveform" }

    override func given(_ new: WaveformOptions, before old: WaveformOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.zoom != old.zoom { zoomed = new.zoom }
        if new.view != old.view { from = new.view }
        let given = [new.start, new.loopFrom, new.loopTo, new.end], before = [old.start, old.loopFrom, old.loopTo, old.end]
        guard given != before || new.length != old.length || new.step != old.step || new.unit != old.unit else { return }
        // One that is no other in the options stays where it was said to be, by the app or by a person, on the length that there is now
        say(zip(Self.all, zip(given, before)).filter { mark, values in values.0 != values.1 || (values.0 == nil) != (said[mark] == nil) }.map { ($0, $1.0) })
    }
    override var standing: [Double] { pieces.compactMap(\.value) }
    override func agree(with options: WaveformOptions, on names: Set<String>) {
        let given = [options.start, options.loopFrom, options.loopTo, options.end], now = zip(Self.all, given).filter { names.contains($0.0) }
        if !now.isEmpty { say(now.map { ($0, $1) }) }
    }

    /// How long all of it is.
    var length: Double { options.length > 0 && options.length.isFinite ? options.length : 100 }

    /// Where each mark was said to be last, by the app or by a person.
    @ObservationIgnored private var said: [String: Double] = [:]

    /// What the app says of some marks. Without a place there is none. One that a finger has stays where that is, and this waits.
    private func say(_ new: [(mark: String, value: Double?)]) {
        for (mark, value) in new {
            guard let value else {
                said[mark] = nil
                continue
            }
            if let index = marks.firstIndex(of: mark), waits(index, { [weak self] in self?.setMark(mark, value) }) { continue }
            if value.isFinite || said[mark] == nil { said[mark] = value.isFinite ? value : 0 }
        }
        lay()
    }
    /// Each mark where it was said to be, but none before the one that it comes after. So it doesn't matter which was said first, and one that was pushed is back as soon as there is room.
    private func lay() {
        let way = Way(min: 0, max: length, step: options.step), some = Self.all.filter { said[$0] != nil }
        var before = 0.0
        let all = some.map { mark in
            let held = marks.firstIndex(of: mark).flatMap { hasHand($0) ? self.mark(mark) : nil }
            before = held ?? clamp(before, said[mark] ?? 0, length)
            return Piece(ending: Self.ending(mark), kind: .range(way, before), unit: options.unit)
        }
        if marks != some { marks = some }
        set(all)
    }

    override var endings: [String] { [""] + Self.all.map(Self.ending) }
    private func called(_ mark: String) -> String { ArxWords.words("mark_" + mark) }
    override func name(of piece: Int) -> String { ArxWords.labelAndPart(label: label.isEmpty ? ArxWords.waveform : label, part: marks.indices.contains(piece) ? called(marks[piece]) : "") }
    /// None goes past the one beside it.
    override func kept(_ value: Double, for piece: Int) -> Double {
        let low = pieces.indices.contains(piece - 1) ? pieces[piece - 1].value ?? 0 : 0, high = pieces.indices.contains(piece + 1) ? pieces[piece + 1].value ?? length : length
        return clamp(low, value, high)
    }
    override func changed(_ piece: Int) {
        guard marks.indices.contains(piece), let value = pieces[piece].value else { return }
        let mark = marks[piece]
        said[mark] = value
        lay()
        kept?(mark, value)
        calls.onChange?(mark, value)
    }

    /// Puts a mark somewhere, but not before the one that it comes after: then it is there once that is moved away. False if it doesn't have this one. Doesn't call `onChange`.
    @discardableResult public func setMark(_ mark: String, _ value: Double) -> Bool {
        guard marks.contains(mark), value.isFinite else { return false }
        say([(mark, value)])
        return true
    }
    /// Where that mark is. Nothing if it has none.
    public func mark(_ mark: String) -> Double? { value(Self.ending(mark)) }
    /// Other samples.
    public func setSamples(_ samples: [Double]) { options.samples = samples }
    /// Another shape.
    public func setShape(_ shape: WaveShape) { options.shape = shape }
    /// Where it is now, as the app says.
    public func setPlayhead(_ at: Double?) { options.playhead = at }
    /// How close it is, and where what shows begins.
    public func setView(zoom: Double, from view: Double) { (zoomed, from) = (zoom, view) }
    /// How many times closer it is than all of it.
    public var zoom: Double { zoomed.isFinite ? max(1, zoomed) : 1 }
    /// Where what shows begins now. What a hand holds is in view, with a little of what is beside it.
    public var viewStart: Double {
        let wide = length / zoom, most = length - wide, start = clamp(0, from.isFinite ? from : 0, most)
        guard zoom > 1, let index = inHand, let value = pieces[index].value else { return start }
        return clamp(0, value < start + wide * 0.1 ? value - wide * 0.1 : value > start + wide * 0.9 ? value - wide * 0.9 : start, most)
    }
    /// Where a place of the sound is, in shares of the picture.
    func share(of value: Double) -> Double { (value - viewStart) / length * zoom }

    var aside: String {
        guard let index = inView, marks.indices.contains(index) else { return "" }
        return ArxWords.nameAndValue(name: called(marks[index]), value: written(index))
    }
    /// What it is of, and its marks.
    override public var reads: String {
        let shape = options.shape, what = !options.samples.isEmpty ? "" : shape == .none ? ArxWords.noPoints : ArxWords.words("wave_" + shape.rawValue)
        let all = marks.indices.map { ArxWords.nameAndValue(name: called(marks[$0]), value: written($0)) }
        return ArxWords.labelAndValue(label: label.isEmpty ? ArxWords.waveform : label, value: ArxWords.joined([what] + all))
    }
    /// What it is drawn of.
    var drawn: [Double] { !options.samples.isEmpty || options.shape == .none ? options.samples : options.shape.samples(512, turns: clamp(0.1, options.turns.isFinite ? options.turns : 1, 64)) }

    /// Where the mark was that a finger drags.
    @ObservationIgnored var dragStart: Double?
    /// A finger drags one of its marks to a share of the picture.
    func drag(_ index: Int, to share: Double) {
        if grip == nil { guard take(index) else { return } }
        guard drags(index), let way = pieces[index].way else { return }
        fingerHas(index)
        put(index, way.fit(viewStart + clamp(0, share, 1) * length / zoom))
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(WaveformFace(model: self)) }
}

/// The model of what a signal looks like right now. It keeps nothing of what was before.
@MainActor @Observable public final class ScopeModel: OptionsComponent<ScopeOptions> {
    /// Makes one.
    public init(_ options: ScopeOptions = ScopeOptions()) { super.init(options, id: "", label: options.label, width: options.width) }
    override var unnamed: String { "scope" }
    override func given(_ new: ScopeOptions, before old: ScopeOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
    }

    /// What there is to see now, in place of what was there.
    public func set(_ samples: [Double]) { options.samples = samples }
    /// From the first rise through the trigger on, if there is one.
    var shown: [Double] { options.trigger.map { Array(options.samples.dropFirst(Samples.firstRise(options.samples, through: $0))) } ?? options.samples }
    /// The lowest and the highest that it shows.
    override public var reads: String {
        let says = Series.summary(options.samples).map { ArxWords.swing(low: Words.number($0.low, step: options.step), high: Words.number($0.high, step: options.step, unit: options.unit)) }
        return ArxWords.labelAndValue(label: label.isEmpty ? ArxWords.scope : label, value: says ?? ArxWords.noPoints)
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(ScopeFace(model: self)) }
}

/// The model of how loud each frequency is right now.
@MainActor @Observable public final class SpectrumModel: OptionsComponent<SpectrumOptions> {
    /// Makes one.
    public init(_ options: SpectrumOptions = SpectrumOptions()) { super.init(options, id: "", label: options.label, width: options.width) }
    override var unnamed: String { "spectrum" }
    override func given(_ new: SpectrumOptions, before old: SpectrumOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
    }

    /// Other levels, and their peaks.
    public func set(_ levels: [Double], peaks: [Double] = []) { (options.levels, options.peaks) = (levels, peaks) }
    /// The frequencies of its first and its last level.
    var ends: (low: Double, high: Double) {
        let low = options.low > 0 && options.low.isFinite ? options.low : 20
        return (low, options.high > low && options.high.isFinite ? options.high : low * 1000)
    }
    /// The highest one, and where that is.
    override public var reads: String {
        let ends = ends, highest = options.levels.indices.filter { options.levels[$0].isFinite }.max { options.levels[$0] < options.levels[$1] }
        let says = highest.flatMap { _ in options.levels.filter(\.isFinite).max() }.flatMap { top in options.levels.firstIndex(of: top).map { (top, $0) } }.map { top, at in
            ArxWords.highestAt(value: Words.number(top, step: options.step, unit: "dB"),
                               at: ShortText.frequency(SpectrumShape.frequency(of: at, count: options.levels.count, even: options.even, low: ends.low, high: ends.high)))
        }
        return ArxWords.labelAndValue(label: label.isEmpty ? ArxWords.spectrum : label, value: says ?? ArxWords.noPoints)
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(SpectrumFace(model: self)) }
}
