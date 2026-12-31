import ArxenalMath
import SwiftUI

/// The model of a QR code. It never says what is in it, as that may be a password.
@MainActor @Observable public final class QrCodeModel: OptionsComponent<QrCodeOptions> {
    /// The code itself, or nothing if the text is too long.
    public private(set) var code: QRCode?

    /// Makes one.
    public init(_ options: QrCodeOptions = QrCodeOptions()) {
        code = QRCode(options.text, level: options.level)
        super.init(options, id: "", label: options.label)
    }

    override func given(_ new: QrCodeOptions, before old: QrCodeOptions) {
        relabel(new.label, before: old.label)
        if new.text != old.text || new.level != old.level { code = QRCode(new.text, level: new.level) }
    }

    /// Another one. False if it is too long: then it says so, and shows no code.
    @discardableResult public func setText(_ text: String) -> Bool {
        options.text = text
        code = QRCode(text, level: options.level)
        return fits
    }
    /// Whether there is a code.
    public var fits: Bool { code != nil }

    /// Its label, and that it is one.
    override public var reads: String { ArxWords.joined([label, fits ? ArxWords.qrCode : Reason.words("too_long")]) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(QrCodeFace(model: self)) }
}

/// Whatever is printed or looked at in a debugger has only how long it is, as it may be a password.
extension QrCodeOptions: CustomStringConvertible, CustomDebugStringConvertible {
    /// Without what is in it.
    public var description: String { "\(Self.self)(\(label), \(text.utf8.count))" }
    /// Without what is in it.
    public var debugDescription: String { description }
}

/// Options of lines that arrive.
public protocol LogOptions: ControlOptions {
    /// Above it.
    var label: String { get }
    /// Its id for others.
    var id: String { get }
    /// What is there already, in words, the oldest first.
    var written: [String] { get }
    /// How many are in view.
    var rows: Int { get }
    /// How many it keeps.
    var most: Int { get }
    /// How wide it is.
    var width: ArxWidth { get }
}

extension LogViewOptions: LogOptions {
    /// What is there already.
    public var written: [String] { lines }
}

/// What such lines are to whatever draws them.
@MainActor protocol LogDrawing: Component {
    var lines: [String] { get }
    var rows: Int { get }
    var last: Int { get }
    var count: Int { get }
    var unseen: Int { get }
    var unseenWords: String { get }
    var seen: [String] { get }
    var pull: RowPull { get }
    func toEnd()
}

/// The model of lines that arrive, with the newest in view until somebody scrolls up. Then what is in view stays, and it says how many are new.
@MainActor @Observable public class LoggedModel<Options: LogOptions>: OptionsComponent<Options>, LogDrawing {
    let pull = RowPull()
    /// What it has, the oldest first.
    public private(set) var lines: [String]
    /// How many went already. Lines keep their number when the oldest go.
    private var gone = 0
    /// The last one in view, while it doesn't follow.
    private var stays = 0
    /// How many arrived below since somebody scrolled up. Nothing while it follows.
    private var new: Int?

    init(_ options: Options) {
        lines = options.written
        super.init(options, id: Arxenal.id(options.id, or: options.label, is: "log"), label: options.label, width: options.width)
        trim()
    }

    /// How many lines are in view.
    var rows: Int { max(1, options.rows) }
    private var most: Int { Swift.max(rows, options.most) }

    override func given(_ new: Options, before old: Options) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        guard new.written != old.written else {
            // With more room those are back that went, unless the app added others by itself
            if lines.count < new.written.count, most > lines.count, lines == new.written.suffix(lines.count) {
                let back = new.written.count - lines.count
                (lines, gone, stays) = (new.written, gone - back, stays + back)
            }
            return trim()
        }
        // The app gives all of them each time: those that were there already are the end of the ones before
        let before = old.written, now = new.written
        let same = (0...min(before.count, now.count)).reversed().first { before.suffix($0) == now.prefix($0) } ?? 0
        if same == 0, !before.isEmpty { clear() }
        now.dropFirst(same).forEach(append)
    }

    private func trim() {
        guard lines.count > most else { return }
        let over = lines.count - most
        lines.removeFirst(over)
        gone += over
        stays = max(min(rows, lines.count) - 1, stays - over)       // What is in view stays, until it is what goes
    }

    /// One more line. If the last one was in view this one is, and otherwise it counts as new.
    func append(_ line: String) {
        lines.append(line)
        if let new { self.new = new + 1 }
        trim()
        changed()
    }

    /// Takes all lines away.
    public func clear() {
        gone += lines.count
        lines = []
        new = nil
        changed()
    }

    /// Goes to the last line, and follows again.
    public func toEnd() {
        new = nil
        changed()
    }

    /// Whether the last line is in view, so that new ones will be.
    public var follows: Bool { new == nil }
    /// How many arrived below since somebody scrolled up.
    public var unseen: Int { new ?? 0 }
    /// How many lines there are.
    public var count: Int { lines.count }

    /// The last one in view.
    var last: Int { follows ? lines.count - 1 : stays }
    private func id(of index: Int) -> String { "line-\(gone + index + 1)" }

    private func show(last wanted: Int) {
        let to = clamp(min(rows, count) - 1, wanted, count - 1)
        guard to != last else { return }
        guard to < count - 1 else { return toEnd() }
        new = min(unseen, count - 1 - to)       // Those that came into view aren't new any more
        stays = to
        changed()
    }

    /// What it says about those that arrived below.
    var unseenWords: String { unseen > 0 ? ArxWords.nNew(n: String(unseen)) : "" }
    /// What is in view, for who hears it.
    var seen: [String] { lines.isEmpty ? [] : Array(lines[max(0, last - rows + 1)...last]) }

    override var stops: Int { 1 }
    override var holds: Bool { true }
    override func turned(_ steps: Int) { if count > 0 { show(last: last + clamp(-count, steps, count)) } }

    /// A list of its lines. While there are new ones its label says so.
    override public var affordances: [Affordance] {
        var one = about(.list)
        if one.label.isEmpty { one.label = ArxWords.log }
        if unseen > 0 { one.label = ArxWords.labelAndValue(label: one.label, value: unseenWords) }
        let from = max(0, last - 100)
        one.items = (from..<max(from, min(count, from + ArxCatalogue.Most.logView))).map { AffordanceItem(id: id(of: $0), label: lines[$0]) }
        (one.itemsStart, one.total) = (from, count)
        one.focused = count > 0 ? last : nil
        return [one]
    }

    /// Goes to a line.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        switch operation {
        case .move(let delta):
            guard count > 0 else { return .noEffect }
            turned(delta)
        case .focus(let index):
            guard let index, lines.indices.contains(index) else { return .badArguments }
            show(last: index)
        case .select(let option):
            guard count > 0 else { return .noEffect }
            guard let option, !option.isEmpty else { return .done }
            guard let index = lines.indices.first(where: { self.id(of: $0) == option }) else { return .unknownOption }
            show(last: index)
        default: return .unsupported
        }
        return .done
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(LogViewFace(model: self)) }
}

/// The model of lines of text that arrive.
@MainActor @Observable public final class LogViewModel: LoggedModel<LogViewOptions> {
    /// Makes one.
    override public init(_ options: LogViewOptions = LogViewOptions()) { super.init(options) }
    /// One more line. If the last one was in view this one is, and otherwise it counts as new.
    public func add(_ line: String) { append(line) }
}

/// The model of names, and across from each its value.
@MainActor @Observable public final class KeyValuesModel: OptionsComponent<KeyValuesOptions> {
    /// From top to bottom, each with an id.
    public private(set) var rows: [KeyValue]

    /// Makes one.
    public init(_ options: KeyValuesOptions = KeyValuesOptions()) {
        rows = Self.named(options.rows)
        super.init(options, id: "", label: options.title, width: options.width)
    }

    private static func named(_ rows: [KeyValue]) -> [KeyValue] {
        zip(rows, Words.unique(rows.enumerated().map { Words.item(id: $1.id, label: $1.label, $0) })).map { row, id in
            var one = row
            one.id = id
            return one
        }
    }

    override func given(_ new: KeyValuesOptions, before old: KeyValuesOptions) {
        relabel(new.title, before: old.title)
        rewidth(new.width, before: old.width)
        if new.rows != old.rows { setRows(new.rows) }
    }

    /// Other rows.
    public func setRows(_ rows: [KeyValue]) { self.rows = Self.named(rows) }
    /// Another value for one row, by its id. False if there is none with that.
    @discardableResult public func setValue(_ id: String, _ value: String) -> Bool {
        guard let index = rows.firstIndex(where: { $0.id == id }) else { return false }
        rows[index].value = value
        return true
    }

    static func words(_ row: KeyValue) -> String {
        row.label.isEmpty ? row.value : ArxWords.labelAndValue(label: row.label, value: row.value.isEmpty ? ArxWords.notSet : row.value)
    }
    /// All of them.
    override public var reads: String { ArxWords.sentences([label] + rows.map(Self.words)) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(KeyValuesFace(model: self)) }
}

/// The model of text whose letters are all equally wide.
@MainActor @Observable public final class CodeBlockModel: OptionsComponent<CodeBlockOptions> {
    let scroller = Scroller()
    /// Rises with another text, which is shown from its beginning.
    private(set) var edition = 0

    /// Makes one.
    public init(_ options: CodeBlockOptions = CodeBlockOptions()) {
        super.init(options, id: Arxenal.id(options.id, or: options.label, is: "code"), label: options.label, width: options.width)
    }

    override func given(_ new: CodeBlockOptions, before old: CodeBlockOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.text != old.text { begin() }
    }

    private func begin() {
        scroller.start()
        edition += 1
    }

    /// Another text, from its beginning.
    public func setText(_ text: String) {
        guard text != options.text else { return }
        options.text = text
        begin()
    }

    var lines: [String] { options.text.split(separator: "\n", omittingEmptySubsequences: false).map { String($0).replacing("\t", with: "  ") } }

    override var stops: Int { options.rows > 0 ? 1 : 0 }
    override var holds: Bool { true }
    override func turned(_ steps: Int) {
        guard let stage else { return }
        scroller.scroll(by: Double(clamp(-100_000, steps, 100_000)) * CodeBlockFace.line(stage.theme), animated: stage.theme.moves)
    }

    /// Its label, and all of the text.
    override public var reads: String { ArxWords.sentences([label, options.text]) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(CodeBlockFace(model: self)) }
}

/// The model of several badges beside each other.
@MainActor @Observable public final class BadgeRowModel: OptionsComponent<BadgeRowOptions> {
    /// Makes one.
    public init(_ options: BadgeRowOptions = BadgeRowOptions()) { super.init(options, id: "", label: options.label, width: options.width) }

    override func given(_ new: BadgeRowOptions, before old: BadgeRowOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
    }

    /// Other badges.
    public func setBadges(_ badges: [BadgeOptions]) { options.badges = badges }

    /// Those that are shown, and after them how many more there are.
    var shown: [BadgeOptions] {
        let all = options.badges, most = options.most
        guard most > 0, all.count > most else { return all }
        return all.prefix(most) + [BadgeOptions(text: ArxWords.nMore(n: String(all.count - most)), tone: .neutral, variant: .soft)]
    }

    /// All of them, also those that aren't shown.
    override public var reads: String {
        let says = ArxWords.joined(options.badges.map(\.text))
        return label.isEmpty || says.isEmpty ? says : ArxWords.labelAndValue(label: label, value: says)
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(BadgeRowFace(model: self)) }
}

/// The model of a bar in as many parts as there are steps.
@MainActor @Observable public final class StepProgressModel: OptionsComponent<StepProgressOptions> {
    /// The step that is being done, from 0, or how many there are when all are done.
    public private(set) var step = 0
    /// How far along that one is, from 0 to 1.
    public private(set) var value = 0.0

    /// Makes one.
    public init(_ options: StepProgressOptions = StepProgressOptions()) {
        super.init(options, id: "step-progress", label: "", width: options.width)
        set(options.step, options.value)
    }

    override func given(_ new: StepProgressOptions, before old: StepProgressOptions) {
        rewidth(new.width, before: old.width)
        // What the app said also counts where there are other steps now, unless it called `set` since
        let isOther = new.step != old.step || new.value != old.value || step == clamp(0, old.step, old.steps.count)
        set(isOther ? new.step : step, isOther ? new.value : value)     // There may be fewer
    }

    /// Another step, and how far along it is.
    public func set(_ step: Int, _ value: Double = 0) {
        self.step = clamp(0, step, options.steps.count)
        self.value = value.isFinite && !isOver ? clamp(0, value, 1) : 0
    }

    var isOver: Bool { step >= options.steps.count }
    var stepWords: String { ArxWords.stepOf(n: String(step + 1), all: String(options.steps.count)) }

    /// Which step it is, its name, and how far along.
    override public var reads: String {
        guard !options.steps.isEmpty else { return "" }
        return isOver ? ArxWords.allDone : ArxWords.joined([stepWords, options.steps[step], value > 0 ? Words.percent(value) : ""])
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(StepProgressFace(model: self)) }
}
