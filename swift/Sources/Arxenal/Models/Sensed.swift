import ArxenalMath
import SwiftUI

// What all displays of what a sensor says share. None of them reads a sensor, a clock or a radio: an app hands in what it knows, and what it doesn't know it leaves out.
// That is drawn as two hyphens and said as "not known", and never as 0

/// Options of what shows what a sensor says.
public protocol SensorOptions: ArxOptions {
    /// What it is called.
    var label: String { get }
    /// How old what it shows is, in seconds, as the app says.
    var age: Int? { get set }
    /// How wide it is.
    var width: ArxWidth { get }
}

/// The id that somebody gave, or what it is if neither that nor a label makes one.
func ownID(_ id: String, or label: String, is what: String) -> String { id.isEmpty && Words.id(label).isEmpty ? what : id }

/// What stands in place of a value that nobody knows.
let unknownText = "--"

extension Double? {
    /// What isn't a number, as some sensors say while they have nothing to say, isn't known either.
    var known: Double? { flatMap { $0.isFinite ? $0 : nil } }
}

extension Zone {
    /// Its word in the app's language, or the app's own words.
    var words: String {
        let found = ArxWords.words(word)
        return found.isEmpty ? word : found
    }
}

extension [Zone] {
    /// The one that a value belongs to.
    func at(_ value: Double?) -> Zone? { value.flatMap { value in Measures.among(map { Measures.Span(from: $0.from, to: $0.to) }, value).map { self[$0] } } }
}

extension Words {
    /// With a capital, for what stands alone on the screen. Only a letter of ASCII, as others may have none.
    static func sentence(_ words: String) -> String {
        guard let first = words.first, ("a"..."z").contains(first) else { return words }
        return first.uppercased() + words.dropFirst()
    }

    /// "2 minutes ago", by the largest unit that it has.
    static func age(_ seconds: Int) -> String {
        guard seconds > 0 else { return ArxWords.justNow }
        let time = seconds >= 86400 ? ArxWords.nDays(n: String(seconds / 86400)) : seconds >= 3600 ? ArxWords.nHours(n: String(seconds / 3600))
            : seconds >= 60 ? ArxWords.nMinutes(n: String(seconds / 60)) : ArxWords.nSeconds(n: String(seconds))
        return ArxWords.ago(time: time)
    }

    /// An angle, or how much of something, always without a sign.
    static func degrees(_ value: Double, step: Double = 1) -> String { number(abs(value), step: step, unit: "\u{B0}") }
}

/// A value on its way to another one. One that wasn't known before is there at once.
struct Moving: Equatable {
    /// Where it is going. For angles this goes on past a whole turn, so that whatever moves there takes the shorter way.
    private(set) var at = 0.0
    private(set) var isKnown = false
    /// It was somewhere before, so it moves there.
    private(set) var moves = false

    mutating func go(_ to: Double?) { put(to) { _, new in new } }
    /// The same for degrees: the shorter way around.
    mutating func turn(_ to: Double?) { put(to) { old, new in old + Orientation.turn(from: old, to: new) } }

    private mutating func put(_ to: Double?, _ way: (Double, Double) -> Double) {
        moves = isKnown && to != nil
        if let to { at = isKnown ? way(at, to) : to }
        isKnown = to != nil
    }
}

/// What a display of a sensor is to whatever draws it.
@MainActor protocol SensedDrawing: Component {
    var age: Int? { get }
    /// What the sensor can be told, as a component of its own.
    var part: Component? { get }
}

/// What shows what a sensor says. Beside what it can be told, others get nothing of it but what it reads.
@MainActor @Observable public class SensedModel<Options: SensorOptions>: OptionsComponent<Options>, SensedDrawing {
    private(set) var part: Component?

    /// `what` is its id if neither an id nor a label gives one.
    init(_ options: Options, what: String, id: String = "") {
        super.init(options, id: ownID(id, or: options.label, is: what), label: options.label, width: options.width)
        moved()
        arrange()
    }

    override func given(_ new: Options, before old: Options) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        moved()
        arrange()
    }

    /// How old what it shows is, in seconds, as the app says.
    public var age: Int? { options.age }
    /// Says how old it is. Nothing: it isn't written.
    public func setAge(_ seconds: Int?) { options.age = seconds }

    /// What it shows, in words and without its label. Empty: it isn't known.
    var says: String { "" }
    /// Its label, what it shows, and how old that is.
    override public var reads: String {
        let words = says, value = words.isEmpty ? ArxWords.notKnown : words
        return ArxWords.joined([label.isEmpty ? value : ArxWords.labelAndValue(label: label, value: value), age.map(Words.age) ?? ""])
    }

    /// What it shows is something else now: whatever moves goes there.
    func moved() {}

    // MARK: What the sensor can be told

    /// The ending of the id of what it can be told. Empty: nothing.
    var partEnding: String { "" }
    /// Whether the app wants to hear it.
    var hasPart: Bool { false }
    func makePart() -> Component { Plain() }

    /// Setting something to zero is a press, as it can be done again.
    func press(_ label: String, _ told: @escaping @MainActor () -> Void) -> Component {
        ButtonModel(ButtonOptions(label: label, variant: .soft, tone: .neutral, size: .small, onPress: told))
    }
    /// What a sensor forgets can't be brought back, so that has to be held.
    func hold(_ label: String, _ told: @escaping @MainActor () -> Void) -> Component { HoldToConfirmModel(HoldToConfirmOptions(label: label, onConfirm: told)) }

    private func arrange() {
        guard hasPart != (part != nil) else { return }
        if let part {
            self.part = nil
            part.isNamed = false        // Its name stays this one's
            stage?.release(part)
            return changed()
        }
        let new = makePart()
        new.parent = self
        part = new
        if isNamed { (new.id, new.isNamed) = (id + partEnding, true) }
        stage?.adopt(new)
    }

    override var parts: [Component] { part.map { [$0] } ?? [] }
    override func ending(of part: Component) -> String? { partEnding }
    override var endings: [String] { partEnding.isEmpty ? [""] : ["", partEnding] }
}

/// A label with its value across from it, a picture below, and up to two notes under that.
@MainActor protocol MeasuredDrawing: SensedDrawing {
    /// What stands at the left. Its label, or what it measures.
    var title: String { get }
    /// Empty: it isn't known.
    var valueText: String { get }
    /// The colour of the value, if it isn't that of text.
    var valueTone: Tone? { get }
    var isValueMuted: Bool { get }
    var note: String { get }
    var aside: String { get }
    var hasNotes: Bool { get }
}

extension MeasuredDrawing {
    var title: String { label }
    var valueTone: Tone? { nil }
    var isValueMuted: Bool { valueText.isEmpty }
    var note: String { "" }
    var aside: String { "" }
    var hasNotes: Bool { true }
}

/// Something round or wide with its label and a line of words under it. On a tiny screen they are beside it.
@MainActor protocol FacedDrawing: Component {
    /// Across, in points. 0 is what the catalogue says.
    var size: Int { get }
    /// `tiny` is for where nothing can be written in the picture.
    func caption(tiny: Bool) -> String
    var captionTone: Tone? { get }
    var isCaptionMuted: Bool { get }
}

extension FacedDrawing {
    var captionTone: Tone? { nil }
}
