import ArxenalMath
import SwiftUI

// What somebody else says: a value with its name, and words that go by

/// The model of a reading: a value to look at. Others get it as what it is, and can do nothing with it. The dial passes it by.
@MainActor @Observable public final class ReadingModel: OptionsComponent<ReadingOptions> {
    /// Makes one.
    public init(_ options: ReadingOptions = ReadingOptions()) { super.init(options, id: options.id, label: options.label, width: options.width) }
    override var unnamed: String { "reading" }

    /// How it came there, and how that is drawn, is nothing that others hear of.
    override func take(_ new: ReadingOptions) {
        var same = new
        (same.past, same.leastStep, same.tone) = (options.past, options.leastStep, options.tone)
        guard same == options else { return super.take(new) }
        options = new
        hand(new)
    }
    override func given(_ new: ReadingOptions, before old: ReadingOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
    }

    /// The number. Nothing if nobody knows it, or if a text stands in its place.
    public var value: Double? { options.text.isEmpty ? options.value.flatMap { $0.isFinite ? $0 : nil } : nil }
    /// Whether somebody knows it, as a number or as a text.
    public var isKnown: Bool { value != nil || !options.text.isEmpty }
    /// As it is written, with its unit, or `--`. The number is the one that others get.
    public var text: String { options.text.isEmpty ? value.map { number($0, unit: options.unit) } ?? unknownText : options.text + Words.after(unit: options.unit) }
    private func number(_ value: Double, unit: String = "") -> String { Words.number(Measures.rounded(value, to: options.step), step: options.step, unit: unit) }

    /// Another number, also in place of a text. Nothing: nobody knows it.
    public func set(_ value: Double?) { put(value, "") }
    /// Another text, also in place of a number. An empty one is not known.
    public func setText(_ text: String) { put(nil, text) }
    private func put(_ value: Double?, _ text: String) {
        guard value != options.value || text != options.text else { return }
        (options.value, options.text) = (value, text)
        changed()
    }
    /// How it came there, the oldest first. One that is nothing is a hole. Others hear nothing of that.
    public func setPast(_ past: [Double?]) { options.past = past }

    /// A reading. It is as true in something that is disabled, and there is nothing about it that could be.
    override public var affordances: [Affordance] {
        var one = about(.reading)
        (one.enabled, one.whyDisabled) = (true, "")
        (one.isKnown, one.text, one.unit) = (isKnown, options.text, options.unit)
        one.value = value.map { Measures.rounded($0, to: options.step) } ?? 0
        return [one]
    }

    /// Its name and its value, and between which it was lately.
    override public var reads: String {
        let lately = Series.summary(options.past).map { ArxWords.lately(low: number($0.low), high: number($0.high, unit: options.unit)) }
        return ArxWords.joined([Words.named(label, isKnown ? text : ArxWords.notKnown), lately ?? ""])
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(ReadingFace(model: self)) }
}

/// The model of one line of words that go by while they are too long for their place. Nothing follows from where they are: it calls nobody, and others hear nothing of it.
@MainActor @Observable public final class MarqueeModel: OptionsComponent<MarqueeOptions> {
    /// How long all of the words are, and how much room there is, as far as they are drawn.
    var length = 0.0
    var room = 0.0
    /// What the clock said when they were first there. Nothing while they stand still. Only ``gone`` remembers it, so nothing is drawn again for that.
    @ObservationIgnored private var since: Int?

    /// Makes one.
    public init(_ options: MarqueeOptions = MarqueeOptions()) { super.init(options, id: "marquee", label: "", width: options.width) }

    override func given(_ new: MarqueeOptions, before old: MarqueeOptions) {
        rewidth(new.width, before: old.width)
        if new.text != old.text { since = nil }
    }

    /// Other words, from their beginning.
    public func setText(_ text: String) {
        guard text != options.text else { return }
        options.text = text
        since = nil
    }
    /// Lets them go by, or stand still, such as after somebody has stopped them.
    public func setMoves(_ moves: Bool) { if moves != options.moves { options.moves = moves } }

    /// Whether they are too long for their place, and nothing says that they stand still: neither the app, nor the system, nor the skin.
    public var isMoving: Bool { options.moves && room > 0 && length > room + 0.5 && stage?.theme.moves == true }

    /// Between the words and the same words again.
    var gap: Double { stage?.theme.px(60, tiny: 12).rounded() ?? 0 }
    private var each: Int { options.speed > 0 ? options.speed : whole(stage?.theme.px(60, tiny: 20) ?? 0) }

    /// How many points they have gone to the left by now. It is asked of the clock each time and never added up, so a busy program isn't slower. Asked while they stand still, they begin anew after that.
    public var gone: Int {
        guard isMoving else {
            since = nil
            return 0
        }
        let now = (calls.clock ?? ArxClock.running)()
        guard let since, now >= since else {
            since = now
            return 0
        }
        return GoingBy.gone(after: now - since, words: Int(length.rounded(.up)), gap: Int(gap), each: each)
    }

    /// All of the words, whatever shows of them.
    override public var reads: String { options.text }
    override func view(_ content: AnyView?) -> AnyView { AnyView(MarqueeFace(model: self)) }
}
