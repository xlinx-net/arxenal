import ArxenalMath
import SwiftUI

/// Things beside each other in a sheet.
@MainActor final class Beside: Component {
    init() { super.init(id: "", label: "") }
    override var isPlain: Bool { true }
    override func view(_ content: AnyView?) -> AnyView { AnyView(ArxFlow { Inside(model: self, content: nil) }) }
}

/// The model of two to eight colours along a line. Each keeps its name while others come and go, and stays between its neighbours. A press holds one, turning moves it, and the next press
/// opens a picker for it. A press on the plus adds one.
@MainActor @Observable public final class GradientFieldModel: FieldModel<GradientFieldOptions> {
    private(set) var gradient = begins
    /// The number of each colour, which is in its name.
    private var names = [1, 2]
    @ObservationIgnored private var next = 3
    @ObservationIgnored private weak var sheet: SheetModel?

    /// Makes one.
    public init(_ options: GradientFieldOptions = GradientFieldOptions()) {
        super.init(options, what: "gradient")
        hold(options.value)
    }

    override func given(_ new: GradientFieldOptions, before old: GradientFieldOptions) {
        if new.alpha != old.alpha {
            // What the app said counts again: it may have been one with a channel all the time, or be none now. What a person made of it keeps all but that
            if gradient == Self.made(old) { hold(Self.made(new).text(alpha: new.alpha)) } else if !new.alpha {
                gradient.stops = gradient.stops.map { ColorGradient.Stop(at: $0.at, color: RGBA(rgb: $0.color.rgb)) }
            }
        }
        super.given(new, before: old)
    }
    private static let begins = ColorGradient([ColorGradient.Stop(at: 0, color: RGBA(rgb: 0)), ColorGradient.Stop(at: 1, color: RGBA(rgb: 0xFFFFFF))])
    /// What one has that is made with these.
    private static func made(_ options: GradientFieldOptions) -> ColorGradient {
        guard let read = ColorGradient(options.value), options.alpha || read.stops.allSatisfy({ $0.color.alpha == 255 }) else { return begins }
        return read
    }
    override func value(in options: GradientFieldOptions) -> String? { options.value }
    /// It always has two colours.
    override func start(_ options: GradientFieldOptions) {}
    override var canHaveNone: Bool { false }
    override var canBeUnknown: Bool { false }
    override func begin(with options: GradientFieldOptions, without gone: Set<String>) { if gone.contains("value"), options.value.isEmpty { hold("#000000, #ffffff") } }

    /// The colours and their places.
    public var colors: [ColorGradient.Stop] { gradient.stops }
    /// All of it as a text. Colours have an alpha channel if `alpha` says so.
    public var value: String { gradient.text(alpha: options.alpha) }
    /// Sets it from code. False, and nothing changed, if the text isn't valid. Doesn't call `onChange`.
    @discardableResult public func setValue(_ text: String) -> Bool { put(text) }

    override public func whyNot(_ text: String) -> Reason? {
        guard !text.isEmpty else { return Reason("required") }
        guard let read = ColorGradient(text) else { return Reason("not_a_gradient") }
        return !options.alpha && read.stops.contains { $0.color.alpha < 255 } ? Reason("no_alpha_here") : nil
    }

    private var count: Int { gradient.stops.count }
    private func name(_ index: Int) -> String { "color-\(names[index])" }

    /// The dial stays on its colour, or on the plus.
    private func replace(_ stops: [ColorGradient.Stop], _ names: [Int]) {
        let before = self.names
        (gradient.stops, self.names) = (stops, names)
        stage?.stops(of: self) { stop in
            before.indices.contains(stop) ? names.firstIndex(of: before[stop]) : names.count < ColorGradient.most ? names.count : nil
        }
        changed()
    }

    override var written: String { value }
    /// What the app said last, and what the colours of that are called.
    @ObservationIgnored private var given: (stops: [ColorGradient.Stop], names: [Int]) = ([], [])
    /// Those at the same number stay the same ones, as nobody can say which is which. If there are others in number, a person added one or took one away, and the app says no to that: then each is the
    /// one that it was.
    @discardableResult override func hold(_ text: String?) -> Bool {
        guard let text, whyNot(text) == nil, let read = ColorGradient(text) else { return false }
        guard !waits(0, { [weak self] in self?.hold(text) }) else { return true }       // Its places are one thing, and a finger may be changing them
        var names = Array((self.names.count != read.stops.count && !given.names.isEmpty ? given.names : self.names).prefix(read.stops.count))
        while names.count < read.stops.count {
            names.append(next)
            next += 1
        }
        if read.stops == given.stops { names = given.names }
        if !isByPerson { given = (read.stops, names) }
        if read != gradient || names != self.names { replace(read.stops, names) }
        return true
    }
    override func tell() {
        outdated()
        calls.onChange?(value)
    }
    /// Only a paste is for it, so it shows a mark as all else does.
    override var takesLetters: Bool { false }
    /// Without a dial there is nothing that a first tap could wait for: it opens the colour.
    override func tappedWithoutDial(_ stop: Int) -> Bool {
        guard gradient.stops.indices.contains(stop) else { return false }
        if stage?.focus(self, stop: stop, hold: true) == true { open(stop) }
        return true
    }

    /// Moves a colour as far as its neighbours, to a share of the way.
    func move(_ index: Int, to share: Float) {
        guard gradient.stops.indices.contains(index), share.isFinite else { return }
        edit {
            var stops = gradient.stops
            stops[index].at = clamp(index > 0 ? stops[index - 1].at : 0, share, index + 1 < stops.count ? stops[index + 1].at : 1)
            replace(stops, names)
        }
    }
    private func paint(_ index: Int, _ color: RGBA) {
        guard gradient.stops.indices.contains(index) else { return }
        edit {
            var stops = gradient.stops
            stops[index].color = options.alpha ? color : RGBA(rgb: color.rgb)
            replace(stops, names)
        }
    }
    /// The name of the new one, or nothing if there is no room.
    @discardableResult private func add(_ stop: ColorGradient.Stop) -> Int? {
        guard count < ColorGradient.most else { return nil }
        let name = next, at = gradient.stops.firstIndex { $0.at > stop.at } ?? count
        next += 1
        edit {
            var stops = gradient.stops, names = names
            stops.insert(stop, at: at)
            names.insert(name, at: at)
            replace(stops, names)
        }
        return name
    }
    @discardableResult private func takeAway(_ index: Int) -> Bool {
        guard gradient.stops.indices.contains(index), count > ColorGradient.least else { return false }
        edit {
            var stops = gradient.stops, names = names
            stops.remove(at: index)
            names.remove(at: index)
            replace(stops, names)
        }
        return true
    }

    // MARK: The dial

    override var partCount: Int { count + (count < ColorGradient.most ? 1 : 0) }
    /// The plus is only pressed.
    override var holds: Bool { !(stage?.focused === self && dialed >= count) }
    /// By steps of a percent, from one to the next.
    override func change(_ part: Int, by steps: Int, place: Int?) {
        guard gradient.stops.indices.contains(part), steps != 0 else { return }
        let now = gradient.stops[part].at * 100, near = now.rounded(), from = abs(now - near) < 0.01 ? near : steps > 0 ? now.rounded(.down) : now.rounded(.up)
        move(part, to: (from + Float(clamp(-100, steps, 100))) / 100)
    }
    override func nextPart() -> Bool {
        if dialed < count { open(dialed) }
        return false
    }
    override func activate(_ stop: Int) {
        guard stop == count, let name = add(gradient.between), let index = names.firstIndex(of: name) else { return }
        stage?.turn(to: self, stop: index)          // On the new one, as it isn't where it should be yet
    }
    /// Only a paste is for it.
    override public func enter(_ letter: String) {}
    override public func erase() {}

    override func partName(_ part: Int) -> String {
        gradient.stops.indices.contains(part) ? ArxWords.partPlace(color: text(of: part)) : ArxWords.partAdd
    }
    func text(of index: Int) -> String { options.alpha ? gradient.stops[index].color.rgbaText : gradient.stops[index].color.rgbText }
    override var note: String { markedStop.flatMap { gradient.stops.indices.contains($0) ? Words.percent(Double(gradient.stops[$0].at)) : nil } ?? "" }
    override var hasNote: Bool { true }

    /// Opens the picker for a colour. What is set there counts at once.
    func open(_ index: Int) {
        guard let stage, stage.reaches(self), sheet?.stage == nil, gradient.stops.indices.contains(index) else { return }
        let name = names[index], sliders = options.layout == .sliders, tiny = stage.metrics.tiny
        let sheet = stage.sheet(SheetOptions(title: tiny ? "" : label, id: id + "-sheet"), for: self)
        self.sheet = sheet
        let picker = sheet.content.add(ColorPickerModel(ColorPickerOptions(
            id: id + "-picker", size: sliders || tiny ? 0 : Int(stage.metrics.px(280)), saturation: 100, alpha: options.alpha ? 100 : -1, layout: options.layout,
            onRgba: { [weak self] rgba in
                if let self, let index = names.firstIndex(of: name) { paint(index, RGBA(UInt32(truncatingIfNeeded: rgba))) }
            }
        )))
        picker.setRGBA(gradient.stops[index].color.value)
        let row = sheet.content.add(Beside())
        if count > ColorGradient.least {
            row.add(ButtonModel(ButtonOptions(label: ArxWords.remove, id: id + "-take-away", variant: .soft, tone: .danger, size: .small, onPress: { [weak self, weak sheet] in
                sheet?.close()
                if let self, let index = names.firstIndex(of: name) { takeAway(index) }
            })))
        }
        row.add(ButtonModel(ButtonOptions(label: ArxWords.done, id: id + "-done", size: .small, onPress: { [weak sheet] in sheet?.close() })))
    }

    // MARK: For others

    override var endings: [String] { ["", "-add", "-remove", "-colors"] }

    private func part(_ kind: AffordanceKind, _ ending: String, _ words: String) -> Affordance {
        var one = about(kind)
        one.id += ending
        one.label = ArxWords.labelAndPart(label: called, part: words)
        (one.changed, one.now) = (false, "")        // The first says so
        return one
    }

    /// An action with all of it, the place and the colour of each, one that adds one, and one that takes one away, with the list that this comes from.
    override public var affordances: [Affordance] {
        let stops = gradient.stops
        var all = super.affordances
        for index in stops.indices {
            var place = part(.range, "-" + name(index), ArxWords.partPlace(color: text(of: index)))
            place.value = stops[index].percent
            (place.min, place.max) = (index > 0 ? stops[index - 1].percent : 0, index + 1 < stops.count ? stops[index + 1].percent : 100)
            place.unit = "%"
            all += [place, part(.action, "-" + name(index) + "-is", text(of: index))]
        }
        if count < ColorGradient.most { all.append(part(.action, "-add", ArxWords.partAdd)) }
        if count > ColorGradient.least {
            var remove = part(.action, "-remove", ArxWords.partRemove)
            remove.chooseFrom = id + "-colors"
            all.append(remove)
        }
        var list = part(.list, "-colors", ArxWords.partColors)
        list.items = stops.indices.map { AffordanceItem(id: name($0), label: stops[$0].text(alpha: options.alpha)) }
        list.total = count
        return all + [list]
    }

    private func color(_ text: String) -> RGBA? {
        RGBA.read(text).flatMap { options.alpha || $0.color.alpha == 255 ? $0.color : nil }
    }

    /// Sets all of it, or one of its colours or places, adds one or takes one away.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard id != self.id else { return super.operate(id, operation) }
        let rest = String(id.dropFirst(self.id.count + 1))
        switch rest {
        case "colors": return .unsupported
        case "add":
            guard case .invoke(let option) = operation else { return .unsupported }
            return add(option ?? "")
        case "remove":
            guard case .invoke(let option) = operation else { return .unsupported }
            guard let option, !option.isEmpty else { return .badArguments }
            guard let index = names.indices.first(where: { name($0) == option }) else { return .unknownOption }
            return takeAway(index) ? .done : .noEffect
        default:
            if let index = names.indices.first(where: { name($0) == rest }) { return place(index, operation) }
            guard let index = names.indices.first(where: { name($0) + "-is" == rest }) else { return .unknown }
            return paint(index, operation)
        }
    }

    /// Where there is most room, or a colour with its place.
    private func add(_ text: String) -> Outcome {
        guard !text.isEmpty else { return add(gradient.between) == nil ? .noEffect : .done }
        // Read together with itself, as one alone is no gradient
        guard !text.contains(","), text.contains("%"), let stop = ColorGradient(text + "," + text)?.stops.first, options.alpha || stop.color.alpha == 255 else { return .badArguments }
        return add(stop) == nil ? .noEffect : .done
    }

    private func place(_ index: Int, _ operation: ArxOperation) -> Outcome {
        switch operation {
        case .nudge(let delta):
            let before = changes
            change(index, by: delta, place: nil)
            return changes == before ? .noEffect : .done            // By what the app was told, as it may have said no
        case .set(let percent):
            guard percent.isFinite else { return .badArguments }
            move(index, to: Float(clamp(-1000, percent, 1000)) / 100)
            return .done
        case .write: return .badArguments
        default: return .unsupported
        }
    }

    private func paint(_ index: Int, _ operation: ArxOperation) -> Outcome {
        let text: String
        switch operation {
        case .invoke(let option):
            guard let option, !option.isEmpty else {
                open(index)
                return .done
            }
            text = option
        case .write(let one): text = one
        case .set: return .badArguments
        default: return .unsupported
        }
        guard let color = color(text) else { return .badArguments }
        paint(index, color)
        return .done
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(GradientFieldFace(model: self)) }
}
