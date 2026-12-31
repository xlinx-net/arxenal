import ArxenalMath
import SwiftUI

extension ArxRGB {
    init(_ color: RGBA) { self.init(color.rgb) }
}

/// Why a text isn't a colour that will do here.
@MainActor private func whyNotColor(_ text: String, alpha: Bool) -> Reason? {
    guard !text.isEmpty else { return Reason("required") }
    guard let (_, form) = RGBA.read(text) else { return Reason("not_a_color") }
    return form.hasAlpha && !alpha ? Reason("no_alpha_here") : nil
}

@MainActor private func color(_ text: String, alpha: Bool) -> RGBA? { whyNotColor(text, alpha: alpha) == nil ? RGBA.read(text)?.color : nil }

/// What a colour can be made of. Its name is the end of an id, so no language changes it.
enum ColorPart: String {
    case red, green, blue, hue, saturation, value, lightness = "light", alpha

    /// By itself.
    var word: String {
        switch self {
        case .red: ArxWords.red
        case .green: ArxWords.green
        case .blue: ArxWords.blue
        case .hue: ArxWords.hue
        case .saturation: ArxWords.saturation
        case .value: ArxWords.colorValue
        case .lightness: ArxWords.lightness
        case .alpha: ArxWords.alpha
        }
    }
    /// After a label.
    var partWord: String {
        switch self {
        case .red: ArxWords.partRed
        case .green: ArxWords.partGreen
        case .blue: ArxWords.partBlue
        case .hue: ArxWords.partHue
        case .saturation: ArxWords.partSaturation
        case .value: ArxWords.partColorValue
        case .lightness: ArxWords.partLightness
        case .alpha: ArxWords.partAlpha
        }
    }
    /// Before its track.
    var letter: String {
        switch self {
        case .red: ArxWords.redLetter
        case .green: ArxWords.greenLetter
        case .blue: ArxWords.blueLetter
        case .hue: ArxWords.hueLetter
        case .saturation: ArxWords.saturationLetter
        case .value: ArxWords.colorValueLetter
        case .lightness: ArxWords.lightnessLetter
        case .alpha: ArxWords.alphaLetter
        }
    }
}

// MARK: - A colour as text

/// The model of a colour as text.
@MainActor @Observable public final class ColorFieldModel: FieldModel<ColorFieldOptions> {
    private(set) var color = RGBA(rgb: 0)

    /// Makes one.
    public init(_ options: ColorFieldOptions = ColorFieldOptions()) {
        super.init(options, what: "color")
        start(options)
    }

    override func given(_ new: ColorFieldOptions, before old: ColorFieldOptions) {
        super.given(new, before: old)
        if !new.alpha { color = RGBA(rgb: color.rgb) }          // One that a person set keeps all but that
    }
    override func shows(_ new: ColorFieldOptions, otherThan old: ColorFieldOptions) -> Bool { new.alpha != old.alpha }
    override func value(in options: ColorFieldOptions) -> String? { options.value }
    override func reset() { color = RGBA(rgb: 0) }
    override func read(_ text: String) -> Bool { Arxenal.color(text, alpha: options.alpha).map { color = $0 } != nil }

    /// A colour once it may have an alpha channel, or not any more. What the app said counts again: it may have been one with a channel all the time, or be none now. What a person made of it keeps all but that.
    static func again(_ now: RGBA, _ value: String, _ alpha: Bool, _ before: String) -> RGBA {
        guard now == Arxenal.color(before, alpha: !alpha) ?? RGBA(rgb: 0) else { return alpha ? now : RGBA(rgb: now.rgb) }
        return Arxenal.color(value, alpha: alpha) ?? RGBA(rgb: 0)
    }

    /// The colour as #rrggbb, or #rrggbbaa with an alpha channel. Always in small letters. An empty text if there is none.
    public var value: String { hasValue ? written : "" }
    /// The colour as 0xRRGGBBAA. While there is none it is 0, which can be seen through all the way.
    public var rgba: UInt32 { hasValue ? color.value : 0 }
    /// Sets it from code. False, and nothing changed, if it isn't a colour or has an alpha channel that isn't wanted. Doesn't call `onChange`.
    @discardableResult public func setValue(_ text: String) -> Bool { put(text) }
    override public func whyNot(_ text: String) -> Reason? { text.isEmpty ? noValue : whyNotColor(text, alpha: options.alpha) }

    override var written: String { options.alpha ? color.rgbaText : color.rgbText }
    override func tell() { calls.onChange?(value, Int(rgba)) }
    override var ends: Bool { true }
    override func tellDone() { calls.onDone?(value, Int(rgba)) }
    override func change(_ part: Int, by steps: Int, place: Int?) { edit { color[part] = ArxenalMath.turned(color[part], by: steps, of: 16) } }
    override func pieces(open: Bool) -> [FieldPiece] {
        let digits = hasValue ? Array(written.dropFirst()) : Array(repeating: "-", count: partCount), on = focusedStop == nil ? nil : dialed
        return [.between("#", before: 0)] + digits.enumerated().map { part, digit in        // Eight are close, so the mark gets room from the others
            FieldPiece(text: String(digit), parts: part..<part + 1, digits: 1, hex: true, room: !options.alpha ? .some : on == nil ? .usual : on == part ? .much : .none)
        }
    }
    override var partCount: Int { options.alpha ? 8 : 6 }
    override func partName(_ part: Int) -> String {         let color = Self.parts[clamp(0, part / 2, 3)].partWord
        return part % 2 == 0 ? ArxWords.firstDigit(color: color) : ArxWords.secondDigit(color: color)
    }
    private static let parts: [ColorPart] = [.red, .green, .blue, .alpha]
    override var note: String {
        if focusedStop != nil, dialed < 6 { return Self.parts[dialed / 2].word }
        return options.alpha && hasValue ? ArxWords.alphaPercent(n: String(color.percent)) : ""
    }
    override var hasNote: Bool { true }

    // MARK: Typing

    override func goesTo(_ letter: String, from part: Int) -> Int? { letter == "#" ? 0 : nil }
    override func enter(_ run: String, in part: Int) -> Entered {
        guard let digit = run.last.map(String.init), Octets.isDigit(digit) else { return .refused }
        edit { color[part] = Int(digit, radix: 16) ?? 0 }
        return .full
    }
}

// MARK: - Tracks

/// What a track shows.
enum TrackColors: Equatable {
    /// All hues, from red to red.
    case hues
    /// From clear to this colour, over chequers.
    case alpha(UInt32)
    /// From one to the next, at equal distances.
    case blend([UInt32])
}

/// What draws tracks of colours needs to know of them.
@MainActor protocol TrackDrawing: Component {
    var trackCount: Int { get }
    func value(of track: Int) -> Int
    func most(of track: Int) -> Int
    func unit(of track: Int) -> String
    /// Nothing if it is all there is.
    func letter(of track: Int) -> String?
    /// For who doesn't see it, with the label.
    func called(_ track: Int) -> String
    func colors(of track: Int) -> TrackColors
    /// What the handle is filled with.
    func fill(of track: Int) -> UInt32
    /// Across from the label.
    var words: String { get }
    func put(_ track: Int, _ value: Int)
    /// So many steps of the dial.
    func turn(_ track: Int, by steps: Int)
}

/// Tracks below each other, each a place for the dial.
@MainActor @Observable public class TracksModel<Options: ControlOptions>: OptionsComponent<Options>, TrackDrawing {
    var trackCount: Int { 1 }
    func value(of track: Int) -> Int { 0 }
    func most(of track: Int) -> Int { 100 }
    func unit(of track: Int) -> String { "%" }
    func letter(of track: Int) -> String? { nil }
    func called(_ track: Int) -> String { label }
    func colors(of track: Int) -> TrackColors { .hues }
    func fill(of track: Int) -> UInt32 { 0 }
    var words: String { "" }
    /// From a person: calls back if it is another one.
    func put(_ track: Int, _ value: Int) {}
    /// What a step of the dial adds.
    func notch(of track: Int) -> Int { 2 }
    /// It goes around at its ends.
    func circles(_ track: Int) -> Bool { false }

    private func turned(_ track: Int, by: Int) -> Int {
        let most = most(of: track), by = clamp(-1_000_000, by, 1_000_000)
        return circles(track) ? ArxenalMath.turned(value(of: track), by: by, of: most + 1) : clamp(0, value(of: track) + by, most)
    }

    /// The app's word for a track, where one can be disabled by itself.
    func partName(_ track: Int) -> String { "" }
    override func canUse(_ stop: Int) -> Bool { off(partName(stop)) == nil }
    override func hasUse(ofPart part: Int) -> Bool { canUse(part) }
    override func hasPart(_ part: String) -> Bool { stop(ofPart: part) != nil }
    override func stop(ofPart part: String) -> Int? { (0..<trackCount).first { !part.isEmpty && partName($0) == part } }
    override func partsChanged() { if isHeld, let stage, !canUse(stage.focusedStop) { stage.letGo() } }

    override var stops: Int { trackCount }
    override var holds: Bool { true }
    override var growsUpward: Bool { true }
    override func turned(_ steps: Int) { turn(stage?.focused === self ? stage?.focusedStop ?? 0 : 0, by: steps) }
    func turn(_ track: Int, by steps: Int) { put(track, turned(track, by: clamp(-10_000, steps, 10_000) * notch(of: track))) }

    func operate(_ track: Int, _ operation: ArxOperation) -> Outcome {
        switch operation {
        case .nudge(let delta):
            let to = turned(track, by: delta)
            guard to != value(of: track) else { return .noEffect }
            put(track, to)
        case .set(let value):
            guard value >= 0, value <= Double(most(of: track)) else { return .badArguments }
            put(track, whole(value))
        default: return .unsupported
        }
        return .done
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(TracksFace(model: self, width: width)) }
}

/// The model of how much of a colour there is.
@MainActor @Observable public final class AlphaSliderModel: TracksModel<AlphaSliderOptions> {
    /// In percent.
    public private(set) var value: Int
    /// The colour that the track goes to.
    public private(set) var color: ArxRGB

    /// Makes one.
    public init(_ options: AlphaSliderOptions = AlphaSliderOptions()) {
        value = clamp(0, options.value, 100)
        color = options.color
        super.init(options, id: Arxenal.id(options.id, or: options.label, is: "alpha"), label: options.label, width: options.width)
    }

    override func given(_ new: AlphaSliderOptions, before old: AlphaSliderOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.value != old.value { setValue(new.value) }
        if new.color != old.color { setColor(new.color) }
    }
    override var standing: [Double] { [Double(value)] }
    override func agree(with options: AlphaSliderOptions, on names: Set<String>) { if names.contains("value") { setValue(options.value) } }

    /// Sets it from code, between 0 and 100. Doesn't call `onChange`.
    public func setValue(_ percent: Int) { if !waits(0, { [weak self] in self?.setValue(percent) }) { hold(percent) } }
    private func hold(_ percent: Int) {
        guard clamp(0, percent, 100) != value else { return }
        value = clamp(0, percent, 100)
        changed()
    }
    /// Sets the colour that the track goes to.
    public func setColor(_ color: ArxRGB) { self.color = color }
    /// Why a text isn't a value for it: it takes 40 and 40%.
    public func whyNot(_ text: String) -> Reason? { text.isEmpty ? Reason("required") : read(text) == nil ? Reason("not_a_percentage") : nil }

    private func read(_ text: String) -> Int? {
        let digits = (text.hasSuffix("%") ? text.dropLast() : text[...]).utf8
        guard !digits.isEmpty, digits.allSatisfy({ (48...57).contains($0) }) else { return nil }
        let value = digits.reduce(0) { min(101, $0 * 10 + Int($1) - 48) }
        return value <= 100 ? value : nil
    }

    override func value(of track: Int) -> Int { value }
    override func colors(of track: Int) -> TrackColors { .alpha(color.value) }
    override func fill(of track: Int) -> UInt32 { RGBA(rgb: color.value, alpha: RGBA.alpha(percent: value)).over(Chequers.light) }
    override var words: String { "\(value)%" }
    override func called(_ track: Int) -> String { label.isEmpty ? ArxWords.alpha : label }
    override func put(_ track: Int, _ value: Int) {
        guard value != self.value else { return }
        hold(value)
        outdated()
        calls.onChange?(self.value)
    }

    /// A range in percent.
    override public var affordances: [Affordance] {
        var one = about(.range)
        if one.label.isEmpty { one.label = ArxWords.alpha }
        (one.value, one.unit) = (Double(value), "%")
        return [one]
    }
    /// Sets or nudges it.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard case .write(let text) = operation else { return operate(0, operation) }
        guard let value = read(text) else { return .badArguments }
        put(0, value)
        return .done
    }
}

/// The model of a colour by its parts. It keeps them as fine as the colour had them, not only as whole numbers: changing one and back gives the same
/// colour. A colour that has no hue, such as black, keeps the one it had when a person got there.
@MainActor @Observable public final class ChannelsModel: TracksModel<ChannelsOptions> {
    private var color: RGBA
    /// Red, green and blue to 255. Or a hue in degrees and two in percent.
    private var exact: [Double]

    /// Makes one.
    public init(_ options: ChannelsOptions = ChannelsOptions()) {
        let color = Arxenal.color(options.value, alpha: options.alpha) ?? RGBA(rgb: 0)
        self.color = color
        exact = Self.split(color, options.space)
        super.init(options, id: Arxenal.id(options.id, or: options.label, is: "color"), label: options.label, width: options.width)
    }

    private static func split(_ color: RGBA, _ space: ColorSpace) -> [Double] {
        let all = space.parts(of: color.rgb)
        return space == .rgb ? all : [all[0], 100 * all[1], 100 * all[2]]
    }
    private func joined(_ parts: [Double]) -> UInt32 { options.space.color(options.space == .rgb ? parts : [parts[0], parts[1] / 100, parts[2] / 100]) }

    override func given(_ new: ChannelsOptions, before old: ChannelsOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        let before = color
        if new.alpha != old.alpha { color = ColorFieldModel.again(color, new.value, new.alpha, old.value) }
        if new.space != old.space || color != before { exact = Self.split(color, new.space) }
        if new.value != old.value { setValue(new.value) }
    }
    override var standing: [Double] { [Double(color.value)] }
    override func agree(with options: ChannelsOptions, on names: Set<String>) { if names.contains("value") { setValue(options.value) } }

    /// The colour as #rrggbb, or #rrggbbaa with an alpha channel. Always in small letters.
    public var value: String { options.alpha ? color.rgbaText : color.rgbText }
    /// The colour as 0xRRGGBBAA.
    public var rgba: UInt32 { color.value }
    /// The number of a track, from 0 on.
    public func channel(_ index: Int) -> Int { value(of: index) }
    /// Sets it from code. False, and nothing changed, if it isn't a colour or has an alpha channel that isn't wanted. Doesn't call `onChange`.
    @discardableResult public func setValue(_ text: String) -> Bool {
        guard let one = Arxenal.color(text, alpha: options.alpha) else { return false }
        if one != color {           // The same one may be written by other parts, such as a hue that black doesn't have
            say(one)
        } else {
            for track in 0..<4 { outdated(track) }          // It is what the finger says
        }
        return true
    }

    /// What the app says it is. A track that a finger has goes by that, and what this says of it waits.
    private func say(_ one: RGBA) {
        var now = Self.split(one, options.space), alpha = one.alpha
        if let track = (0..<4).first(where: { hasHand($0) }), waits(track, { [weak self] in if let self, one != color { say(one) } }) {
            if isOnlyOther(one, by: track) { return }
            if track == 3 { alpha = color.alpha } else { now[track] = exact[track] }
            color = RGBA(rgb: track == 3 ? one.rgb : joined(now), alpha: alpha)
        } else {
            color = one
        }
        exact = now
        changed()
    }
    /// One colour is the value of all of them. If it is as now but for this track it says nothing new of the others: it may be what the app was told a moment ago, and read from a colour these would come
    /// out a little different.
    private func isOnlyOther(_ one: RGBA, by track: Int) -> Bool {
        guard track < 3 else { return one.rgb == color.rgb }
        return one.alpha == color.alpha && (0...most(of: track)).contains { value in
            var all = exact
            all[track] = Double(value)
            return joined(all) == one.rgb
        }
    }
    /// Why a text isn't a value for it.
    public func whyNot(_ text: String) -> Reason? { whyNotColor(text, alpha: options.alpha) }

    override var trackCount: Int { options.alpha ? 4 : 3 }
    override func most(of track: Int) -> Int { track == 3 ? 100 : options.space == .rgb ? 255 : track == 0 ? 359 : 100 }
    override func circles(_ track: Int) -> Bool { track == 0 && options.space != .rgb }
    override func value(of track: Int) -> Int {
        guard track < 3 else { return color.percent }
        let value = whole(exact[max(0, track)])
        return circles(track) && value > most(of: track) ? 0 : value
    }
    override func notch(of track: Int) -> Int { options.step > 0 ? options.step : track == 3 ? 2 : options.space == .rgb ? 5 : track == 0 ? 4 : 2 }
    override func unit(of track: Int) -> String { track == 3 || track > 0 && options.space != .rgb ? "%" : circles(track) ? "\u{B0}" : "" }
    private func part(_ track: Int) -> ColorPart {
        let parts: [ColorPart] = switch options.space {
        case .rgb: [.red, .green, .blue, .alpha]
        case .hsv: [.hue, .saturation, .value, .alpha]
        case .hsl: [.hue, .saturation, .lightness, .alpha]
        }
        return parts[clamp(0, track, 3)]
    }
    override func called(_ track: Int) -> String { ArxWords.labelAndPart(label: label.isEmpty ? ArxWords.color : label, part: heardName(partName(track), or: part(track).partWord)) }
    override func letter(of track: Int) -> String? { letter(of: partName(track), or: part(track).letter) }
    override var words: String { value }

    /// The colours that turning it would give, as the others are now.
    override func colors(of track: Int) -> TrackColors {
        if track == 3 { return .alpha(color.rgb) }
        if circles(track) { return .hues }
        return .blend([0, 0.5, 1].map { share in
            var all = exact
            all[track] = Double(most(of: track)) * share
            return joined(all)
        })
    }
    override func fill(of track: Int) -> UInt32 {
        track == 3 ? color.over(Chequers.light) : circles(track) ? ColorSpace.hsv.color([exact[0], 1, 1]) : color.rgb
    }

    override func put(_ track: Int, _ value: Int) {
        guard value != self.value(of: track), canUse(track) else { return }
        outdated(track)
        if track == 3 {
            color = RGBA(rgb: color.rgb, alpha: RGBA.alpha(percent: value))
        } else {
            exact[track] = Double(value)
            color = RGBA(rgb: joined(exact), alpha: color.alpha)
        }
        changed()
        calls.onChange?(self.value, Int(rgba))
    }

    override func partName(_ track: Int) -> String { track >= 0 && track < trackCount ? part(track).rawValue : "" }
    private func ending(_ track: Int) -> String { "-" + part(track).rawValue }
    override var endings: [String] { ["", "-red", "-green", "-blue", "-hue", "-saturation", "-value", "-light", "-alpha"] }

    /// A range for each track.
    override public var affordances: [Affordance] {
        (0..<trackCount).map { track in
            var one = about(.range)
            one.id += ending(track)
            one.label = called(track)
            (one.value, one.max, one.unit) = (Double(value(of: track)), Double(most(of: track)), unit(of: track))
            say(partName(track), of: &one)
            return one
        }
    }
    /// Sets or nudges one of them. A colour as text, with a #, sets all.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard let track = (0..<trackCount).first(where: { self.id + ending($0) == id }) else { return .unknown }
        guard case .write(let text) = operation else { return operate(track, operation) }
        guard text.hasPrefix("#"), let new = Arxenal.color(text, alpha: options.alpha) else { return .badArguments }
        // Half of a colour is another colour, so one that would change a track that is dim is refused as a whole
        let parts = Self.split(new, options.space)
        for track in 0..<trackCount where !canUse(track) && value(of: track) != (track == 3 ? new.percent : whole(parts[track])) { return .noEffect }
        guard new != color else { return .done }
        for track in 0..<4 { outdated(track) }
        (color, exact) = (new, parts)
        changed()
        calls.onChange?(value, Int(rgba))
        return .done
    }
}

// MARK: - A few colours

/// The model of a few colours to choose from, and the last ones that were used.
@MainActor @Observable public final class SwatchesModel: OptionsComponent<SwatchesOptions> {
    struct One: Equatable {
        var color: RGBA
        var name: String
        var id: String { String(color.text.dropFirst()) }
    }

    /// Those of the app, and then the last ones, the newest first.
    private(set) var all: [One] = []
    /// How many of them are the app's.
    private(set) var fixed = 0
    /// Which one is chosen. -1 is none.
    public private(set) var chosen = -1

    /// Makes swatches.
    public init(_ options: SwatchesOptions = SwatchesOptions()) {
        super.init(options, id: Arxenal.id(options.id, or: options.label, is: "swatches"), label: options.label, width: options.width)
        all = Self.read(options.colors)
        fixed = all.count
        choose(options.value)
    }

    /// What isn't a colour, or is there already, is left out.
    private static func read(_ colors: [Swatch]) -> [One] {
        colors.reduce(into: []) { all, one in
            if let color = RGBA.read(one.color)?.color, !all.contains(where: { $0.color == color }) { all.append(One(color: color, name: one.name)) }
        }
    }

    override func given(_ new: SwatchesOptions, before old: SwatchesOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.colors != old.colors { setColors(new.colors) }
        if new.value != old.value, !choose(new.value) { choose("") }         // One that isn't among them is none, where it is said anew
    }
    override var standing: [Double] { [Double(all.indices.contains(chosen) ? all[chosen].color.value : 0), chosen < 0 ? 0 : 1] }
    override func agree(with options: SwatchesOptions, on names: Set<String>) { if names.contains("value"), find(options.value) != chosen { choose(options.value) } }

    /// Other colours in place of those it was made with. What is chosen and where the dial is stay, by the colour, and so do the last ones that were used. One
    /// that was chosen and is gone isn't chosen any more. If the dial was on it, it stays at the number, and what was meant for the one before is
    /// refused. Doesn't call `onChange`.
    public func setColors(_ colors: [Swatch]) {
        let own = Self.read(colors), last = all.dropFirst(fixed).filter { one in !own.contains { $0.color == one.color } }
        let isFirst = all.isEmpty
        rearrange(own + last, fixed: own.count)
        if isFirst, chosen < 0 { choose(options.value) }        // It was said before there were any
        changed()
    }

    /// The dial and what is chosen stay with their colours.
    private func rearrange(_ new: [One], fixed: Int) {
        let before = all
        func now(_ index: Int) -> Int? { before.indices.contains(index) ? new.firstIndex { $0.color == before[index].color } : nil }
        chosen = now(chosen) ?? -1
        all = new
        self.fixed = fixed
        stage?.stops(of: self, moved: now)
    }

    private func find(_ text: String) -> Int { RGBA.read(text).flatMap { read in all.firstIndex { $0.color == read.color } } ?? -1 }

    /// The chosen colour as #rrggbb, or #rrggbbaa if it isn't opaque. Empty if none is.
    public var value: String { all.indices.contains(chosen) ? all[chosen].color.text : "" }
    /// Chooses one from code, or none for an empty text. False, and nothing changed, if it isn't there. Doesn't call `onChange`.
    @discardableResult public func choose(_ text: String) -> Bool {
        let index = find(text)
        guard index >= 0 || text.isEmpty else { return false }
        if index != chosen {
            chosen = index
            changed()
        }
        return true
    }
    /// A colour from somewhere else, such as a picker. It is chosen, and if it isn't there it comes first among the last ones, of which the oldest
    /// goes. False if it isn't a colour. Doesn't call `onChange`.
    @discardableResult public func use(_ text: String) -> Bool {
        guard let color = RGBA.read(text)?.color else { return false }
        if find(text) < 0 {
            guard options.remember > 0 else { return choose("") }       // Nothing here is that colour
            rearrange(Array((all.prefix(fixed) + [One(color: color, name: "")] + all.dropFirst(fixed)).prefix(fixed + options.remember)), fixed: fixed)
            changed()
        }
        return choose(text)
    }
    /// The last colours, the newest first.
    public var remembered: [String] { all.dropFirst(fixed).map(\.color.text) }
    /// Why a text isn't a value for it.
    public func whyNot(_ text: String) -> Reason? {
        text.isEmpty ? nil : RGBA.read(text) == nil ? Reason("not_a_color") : find(text) < 0 ? Reason("not_there") : nil
    }

    override var stops: Int { all.count }
    override func activate(_ stop: Int) {
        guard all.indices.contains(stop), stop != chosen else { return }
        chosen = stop
        changed()
        calls.onChange?(value, Int(all[stop].color.value))
    }

    /// The one that its list says is focused.
    private var pointed: Int? { [focusedStop ?? chosen].first { all.indices.contains($0) } }
    /// A list of them.
    override public var affordances: [Affordance] {
        var one = about(.list)
        if one.label.isEmpty { one.label = ArxWords.colors }
        one.items = all.enumerated().map { AffordanceItem(id: $1.id, label: $1.name.isEmpty ? $1.color.text : $1.name, chosen: $0 == chosen) }
        one.total = all.count
        one.focused = pointed
        return [one]
    }
    /// Goes to one, or chooses it by any way to write it.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard case .select(let option) = operation else {
            guard case .move(let delta) = operation else { return operateStops(operation, focused: pointed) { self.all[$0].id } }
            guard !all.isEmpty else { return .noEffect }
            return operateStops(.focus(clamp(0, (pointed ?? -1) + clamp(-stops, delta, stops), stops - 1)), focused: pointed) { self.all[$0].id }
        }
        guard !all.isEmpty else { return .noEffect }
        let at = (option ?? "").isEmpty ? pointed ?? -1 : find(option ?? "")
        guard at >= 0 else { return .unknownOption }
        activate(at)
        return .done
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(SwatchesFace(model: self)) }
}

/// The model of a row with a colour at its end, which opens a picker in a sheet. What is set there counts at once.
@MainActor @Observable public final class ColorWellModel: PickedModel<ColorWellOptions> {
    /// Black is what a hand begins with.
    private(set) var color = RGBA(rgb: 0)
    @ObservationIgnored private weak var picker: ColorPickerModel?

    /// Makes one.
    public init(_ options: ColorWellOptions = ColorWellOptions()) {
        super.init(options, id: Arxenal.id(options.id, or: options.label, is: "color"), label: options.label, width: options.width)
        begin(Made(options))
    }

    /// What one has that is made with these options.
    private struct Made: Equatable {
        var there: IsThere, color: RGBA

        @MainActor init(_ options: ColorWellOptions) {
            there = options.value == nil ? .unknown : options.value == "" && options.allowEmpty ? .none : .one
            color = options.value.flatMap { Arxenal.color($0, alpha: options.alpha) } ?? RGBA(rgb: 0)
        }
    }
    private func begin(_ made: Made) { (there, color) = (made.there, made.color) }
    override func make(_ options: ColorWellOptions) {
        begin(Made(options))
        super.make(options)
    }

    override func given(_ new: ColorWellOptions, before old: ColorWellOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        let was = Made(old)
        // What the app said counts again: it may have been one with a channel all the time, or be none now. What a person made of it keeps all but that
        if there == was.there, color == was.color {
            if new.alpha != old.alpha || new.allowEmpty != old.allowEmpty { make(new) }
        } else {
            if !new.alpha { color = RGBA(rgb: color.rgb) }
            setAllowEmpty(new.allowEmpty)
        }
        if new.value != old.value { say(new.value) }
    }
    override func begin(with options: ColorWellOptions, without gone: Set<String>) { if gone.contains("value") { make(options) } }
    override var standing: [Double] { [Double(color.value)] + standsThere }
    override func agree(with options: ColorWellOptions, on names: Set<String>) { if names.contains("value") { say(options.value) } }
    private func say(_ text: String?) { if let text { setValue(text) } else { setUnknown() } }

    /// The colour as #rrggbb, or #rrggbbaa with an alpha channel. Always in small letters. Empty while there is none, or nobody knows it.
    public var value: String { valueText }
    /// The colour as 0xRRGGBBAA. While there is none it is 0, which can be seen through all the way.
    public var rgba: UInt32 { there.hasOne ? color.value : 0 }
    /// Sets it from code. The empty text is none, where there may be none. False, and nothing changed, if it isn't a colour or has an alpha channel that isn't wanted. Doesn't call `onChange`.
    @discardableResult public func setValue(_ text: String) -> Bool {
        if text.isEmpty, allowsEmpty {
            clear()
            return true
        }
        guard let one = Arxenal.color(text, alpha: options.alpha) else { return false }
        if one != color || !there.hasOne {
            (color, there) = (one, .one)
            show()
        } else {
            showInPicker()          // It may be what the app was told a moment ago, and a finger may be further by now
        }
        return true
    }
    /// Why a text isn't a value for it.
    public func whyNot(_ text: String) -> Reason? { text.isEmpty && allowsEmpty ? nil : whyNotColor(text, alpha: options.alpha) }

    override var written: String { options.alpha ? color.rgbaText : color.rgbText }
    override func beginAgain() { color = RGBA(rgb: 0) }
    override var heardName: String { label.isEmpty ? ArxWords.color : label }
    override func tell() { calls.onChange?(value, Int(rgba)) }
    override func tellDone() { calls.onDone?(value, Int(rgba)) }
    private func showInPicker() { if picker?.stage != nil { picker?.setRGBA(color.value) } }
    override func show() {
        showInPicker()
        super.show()
    }

    /// Somebody set it in the picker, which begins with black where there is none. That can be black, too.
    private func picked(_ rgba: UInt32) {
        guard rgba != color.value || !there.hasOne else { return }
        byPerson {
            (color, there) = (RGBA(rgba), .one)
            changed()
        }
        tell()
    }
    /// Its picker closed, whoever did that: what a person set there is what they want by then. Not if the well was taken away under it. Going elsewhere on the page says nothing.
    private func closed() { if !isGone { doneIfOther() } }
    override func cameTo() {}
    override func goneFrom() {}

    /// Opens the picker. It is held at once, at its hue: that is what it was opened for.
    public func open() {
        guard let stage, stage.reaches(self), picker?.stage == nil else { return }
        let sliders = options.layout == .sliders, tiny = stage.metrics.tiny
        let sheet = stage.sheet(SheetOptions(title: sliders || tiny ? "" : label, id: id + "-sheet"), for: self)
        let picker = sheet.content.add(ColorPickerModel(ColorPickerOptions(
            label: sliders ? label : "", id: id + "-picker", size: sliders || tiny ? 0 : Int(stage.metrics.px(300)), saturation: 100,
            alpha: options.alpha ? 100 : -1, layout: options.layout, onRgba: { [weak self] in self?.picked(UInt32(truncatingIfNeeded: $0)) }
        )))
        picker.setRGBA(color.value)
        self.picker = picker
        begins()
        sheet.onClosed { [weak self] in self?.closed() }
        sheet.content.add(ButtonModel(ButtonOptions(label: ArxWords.done, id: id + "-done", size: .small, onPress: { [weak sheet] in sheet?.close() })))
        stage.focus(picker, hold: true)
    }

    override var stops: Int { hasNonePlace ? 2 : 1 }
    override func activate(_ stop: Int) { if stop == 0 { open() } else { noneByHand() } }

    /// An action that has the colour in its label.
    override public var affordances: [Affordance] {
        var one = about(.action)
        one.label = labelAndValue
        return [one]
    }
    /// Opens the picker, or sets a colour, or none where there may be none, without that.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        switch operation {
        case .write(let text), .invoke(.some(let text)): return takeWholly { setValue(text) }
        case .invoke:
            guard stage?.reaches(self) == true else { return .noEffect }
            open()
            return .done
        case .set: return .badArguments
        default: return .unsupported
        }
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(ColorWellFace(model: self)) }
}

// MARK: - The picker

/// The model of a colour picker: a hue and how light it is, and if wanted its saturation and alpha.
@MainActor @Observable public final class ColorPickerModel: OptionsComponent<ColorPickerOptions> {
    /// The third is how light it is, or the value of HSV.
    enum Part: Int { case hue, saturation, third, alpha }

    // Degrees and percent, as fine as the colour that was set. The square is of HSV, all else of HSL
    private(set) var exactHue = 0.0
    private(set) var exactSaturation = 100.0
    private(set) var exactThird = 50.0
    /// From 0 to 255.
    private var opacity = 255
    /// Which of its parts the dial sets.
    private(set) var on = 0

    /// Makes a colour picker.
    public init(_ options: ColorPickerOptions = ColorPickerOptions()) {
        super.init(options, id: Arxenal.id(options.id, or: options.label, is: "color"), label: options.label)
        begin()
    }

    private func begin() {
        put(hue: options.hue, saturation: options.saturation < 0 ? 100 : options.saturation, light: options.light)
        opacity = options.alpha < 0 ? 255 : RGBA.alpha(percent: options.alpha)
    }

    /// Only a hue and how light it is: what sets a lamp.
    var isLamp: Bool { options.layout == .ring && options.saturation < 0 && options.alpha < 0 }
    var isSquare: Bool { options.layout == .square }
    private var asksSaturation: Bool { options.layout != .ring || options.saturation >= 0 }
    var asked: [Part] { [.hue] + (asksSaturation ? [.saturation] : []) + [.third] + (options.alpha >= 0 ? [.alpha] : []) }
    /// What the dial sets.
    var part: Part { asked[clamp(0, on, asked.count - 1)] }

    override func given(_ new: ColorPickerOptions, before old: ColorPickerOptions) {
        relabel(new.label, before: old.label)
        if (new.layout == .square) != (old.layout == .square) {
            let light = light(square: old.layout == .square), saturation = saturation(square: old.layout == .square)
            put(hue: hue, saturation: saturation, light: light)
        }
        var says: Set<String> = []
        if new.hue != old.hue { says.insert("hue") }
        if new.light != old.light { says.insert("light") }
        if new.saturation != old.saturation { says.insert("saturation") }
        if new.alpha != old.alpha { says.insert("alpha") }
        if !says.isEmpty { agree(with: new, on: says) }
    }

    override var standing: [Double] { [Double(hue), Double(light), Double(saturation), Double(alpha)] }
    override func agree(with options: ColorPickerOptions, on names: Set<String>) {
        // What a finger has goes by that, and what this says of it waits
        let said = names.filter { name in !([("hue", Part.hue), ("saturation", .saturation), ("light", .third), ("alpha", .alpha)].first { $0.0 == name }
            .map { part in waits(part.1.rawValue) { [weak self] in self?.agree(with: options, on: [name]) } } ?? false) }
        func says(_ name: String, _ given: Int, _ now: Int) -> Int { said.contains(name) ? given : now }
        let hue = around(says("hue", options.hue, self.hue), 360), light = clamp(0, says("light", options.light, self.light), 100)
        let saturation = options.saturation < 0 && options.layout == .ring ? 100 : clamp(0, says("saturation", options.saturation < 0 ? 100 : options.saturation, self.saturation), 100)
        if hue != self.hue || light != self.light || saturation != self.saturation {
            put(hue: hue, saturation: saturation, light: light)
            changed()
        }
        let opacity = options.alpha < 0 ? 255 : said.contains("alpha") && options.alpha != alpha ? RGBA.alpha(percent: options.alpha) : self.opacity
        if opacity != self.opacity {
            self.opacity = opacity
            changed()
        }
    }

    /// Of HSL, as everything that an app says.
    private func put(hue: Int, saturation: Int, light: Int) {
        exactHue = Double(around(hue, 360))
        exactSaturation = Double(clamp(0, saturation, 100))
        exactThird = Double(clamp(0, light, 100))
        guard isSquare else { return }
        let half = exactThird / 100, reach = exactSaturation / 100 * min(half, 1 - half), value = half + reach
        exactSaturation = value > 0 ? 200 * reach / value : 0
        exactThird = 100 * value
    }

    // MARK: What it is

    /// The hue, from 0 to 359.
    public var hue: Int { around(whole(exactHue), 360) }
    /// Its saturation in percent, of HSL in every layout.
    public var saturation: Int { saturation(square: isSquare) }
    private func saturation(square: Bool) -> Int {
        guard square else { return whole(exactSaturation) }
        let value = exactThird / 100, light = value * (1 - exactSaturation / 200), room = min(light, 1 - light)
        return room > 0 ? whole(100 * (value - light) / room) : 0
    }
    /// How light it is: 0 is black, 50 the pure colour, 100 white.
    public var light: Int { light(square: isSquare) }
    private func light(square: Bool) -> Int { whole(square ? exactThird * (1 - exactSaturation / 200) : exactThird) }
    /// Its alpha channel in percent.
    public var alpha: Int { RGBA(rgb: 0, alpha: opacity).percent }

    /// The colour of a hue that is so light.
    public static func color(hue: Int, light: Int) -> ArxRGB { ArxRGB(ColorSpace.hsl.color([Double(around(hue, 360)), 1, Double(clamp(0, light, 100)) / 100])) }
    /// The chosen colour.
    public var color: ArxRGB { color(with: .alpha, 0) }
    /// The colour if one of its parts were another.
    func color(with part: Part, _ value: Double) -> ArxRGB {
        let all = [part == .hue ? value : exactHue, (part == .saturation ? value : exactSaturation) / 100, (part == .third ? value : exactThird) / 100]
        return ArxRGB((isSquare ? ColorSpace.hsv : .hsl).color(all))
    }
    /// The chosen colour with its alpha channel, 0xRRGGBBAA.
    public var rgba: UInt32 { RGBA(rgb: color.value, alpha: opacity).value }

    /// Sets both from code. Doesn't call `onChange`.
    public func set(hue: Int, light: Int) {
        let saturation = isSquare ? saturation : whole(exactSaturation)
        guard around(hue, 360) != self.hue || clamp(0, light, 100) != self.light else { return }
        let was = fine
        put(hue: hue, saturation: saturation, light: light)
        let now = fine
        fine = was
        be(now) { [weak self] in self?.set(hue: hue, light: light) }
    }

    /// Sets it from code. It gives back exactly this colour until a person changes it. A ring without a saturation takes only its hue and how
    /// light it is. Doesn't call back.
    public func setRGBA(_ rgba: UInt32) {
        guard rgba != self.rgba else {              // It may be written with a hue that a grey doesn't have
            for part in 0..<4 { outdated(part) }    // It is what a finger says
            return
        }
        var now = read(rgba)
        // One colour is the value of all parts. If it is as now but for what a finger has, it says nothing new of the others: it may be what the app was told a moment ago, and read from a colour these
        // would come out a little different
        if isOnlyOther(rgba, now) { now = fine }
        be(now) { [weak self] in self?.setRGBA(rgba) }
    }

    /// All of it, as fine as it is kept.
    private typealias Fine = (hue: Double, saturation: Double, third: Double, opacity: Int)
    private var fine: Fine {
        get { (exactHue, exactSaturation, exactThird, opacity) }
        set { (exactHue, exactSaturation, exactThird, opacity) = newValue }
    }
    private func read(_ rgba: UInt32) -> Fine {
        let all = (isSquare ? ColorSpace.hsv : .hsl).parts(of: rgba >> 8), opacity = options.alpha < 0 ? 255 : RGBA(rgba).alpha
        return asksSaturation ? (all[0], 100 * all[1], 100 * all[2], opacity) : (Double(around(whole(all[0]), 360)), 100, (100 * all[2]).rounded(), opacity)
    }
    /// What the app says it is. What a finger has goes by that, and `again` waits.
    private func be(_ now: Fine, _ again: @escaping @MainActor () -> Void) {
        let has = [Part.hue, .saturation, .third, .alpha].map { waits($0.rawValue, again) }
        fine = (has[0] ? exactHue : now.hue, has[1] ? exactSaturation : now.saturation, has[2] ? exactThird : now.third, has[3] ? opacity : now.opacity)
        changed()
    }
    /// Whether that colour is what this has now, but for the parts that a finger has.
    private func isOnlyOther(_ rgba: UInt32, _ read: Fine) -> Bool {
        let rgb = rgba >> 8
        if hasHand(Part.alpha.rawValue) { return rgb == color.value }
        if options.alpha >= 0, read.opacity != opacity { return false }
        if hasHand(Part.saturation.rawValue), hasHand(Part.third.rawValue) {            // Both ways on the square: whether it is of this hue
            let same = ColorSpace.hsv.color([exactHue, read.saturation / 100, read.third / 100])
            return [16, 8, 0].allSatisfy { abs(Int(same >> $0 & 255) - Int(rgb >> $0 & 255)) <= 2 }
        }
        guard let part = [Part.hue, .saturation, .third].first(where: { hasHand($0.rawValue) }) else { return false }
        return (0...most(of: part)).contains { color(with: part, Double($0)).value == rgb }
    }

    func value(of part: Part) -> Int {
        switch part {
        case .hue: hue
        case .saturation: whole(exactSaturation)
        case .third: whole(exactThird)
        case .alpha: alpha
        }
    }
    func most(of part: Part) -> Int { part == .hue ? 359 : 100 }
    func kind(of part: Part) -> ColorPart { part == .hue ? .hue : part == .saturation ? .saturation : part == .alpha ? .alpha : isSquare ? .value : .lightness }
    func unit(of part: Part) -> String { part == .hue ? "\u{B0}" : "%" }

    // MARK: What a person does

    func take(_ part: Part) {
        if let index = asked.firstIndex(of: part), index != on { on = index }
    }

    /// From a person. Two at once on the square.
    func put(_ new: [(part: Part, value: Int)]) {
        var isOther = false
        for (part, value) in new {
            let value = part == .hue ? around(value, 360) : clamp(0, value, 100)
            guard can(part), value != self.value(of: part) else { continue }
            isOther = true
            outdated(part.rawValue)
            switch part {
            case .hue: exactHue = Double(value)
            case .saturation: exactSaturation = Double(value)
            case .third: exactThird = Double(value)
            case .alpha: opacity = RGBA.alpha(percent: value)
            }
        }
        guard isOther else { return }
        changed()
        tell()
    }
    func put(_ part: Part, _ value: Int) { put([(part, value)]) }

    private func tell() {
        let rgba = Int(rgba)            // Both have what the hand chose, whatever the app makes of it in the first
        calls.onChange?(color, hue, saturation, light, alpha)
        if !isGone { calls.onRgba?(rgba) }
    }

    /// So many steps of the dial.
    func turn(_ part: Part, by steps: Int) { put(part, value(of: part) + clamp(-1000, steps, 1000) * (part == .hue ? 4 : 2)) }

    /// Whether one of its parts can be changed now.
    func can(_ part: Part) -> Bool { off(kind(of: part).rawValue) == nil }
    override func hasUse(ofPart part: Int) -> Bool { Part(rawValue: part).map(can) ?? true }
    override func canUse(_ stop: Int) -> Bool { asked.contains(where: can) }
    override func partsChanged() {
        guard isHeld, !can(part) else { return }
        // On the square a finger is for two, and goes on with the other one
        if let other = asked.first(where: { hasHand($0.rawValue) && can($0) }) { take(other) } else { stage?.letGo() }
    }
    override func hasPart(_ part: String) -> Bool { asked.contains { kind(of: $0).rawValue == part } }
    /// The part to write the number of, where that is all there is of it: the one with the mark.
    var partShown: Part { partMarked.flatMap { mark in asked.first { kind(of: $0).rawValue == mark.part } } ?? part }
    /// A finger is there on the square, in shares to the right and up. Of the two ways one may be dim, and then it has the other one.
    func reached(_ right: Double, _ up: Double) {
        guard let first = [Part.saturation, .third].first(where: can) else { return }
        byHand {
            take(first)
            for part in [Part.saturation, .third] where can(part) { fingerHas(part.rawValue) }
            put([(.saturation, whole(clamp(0, right, 1) * 100)), (.third, whole(clamp(0, up, 1) * 100))])
        }
    }
    private func usable(from index: Int) -> Int? { asked.indices.first { $0 >= index && can(asked[$0]) } }

    override var stops: Int { 1 }
    override var holds: Bool { canUse(0) }
    override var growsUpward: Bool { true }
    override func turned(_ steps: Int) { turn(part, by: steps) }
    override func taken() { if let first = usable(from: 0), on != first { on = first } }
    override var hasSeveralParts: Bool { asked.count > 1 }
    override func nextPart() -> Bool {
        guard let next = usable(from: on + 1) else { return false }
        on = next
        return true
    }

    private func ending(_ part: Part) -> String { "-" + kind(of: part).rawValue }
    /// To others, with its label if it has one.
    func called(_ part: Part) -> String {
        let kind = kind(of: part)
        return label.isEmpty ? heardName(kind.rawValue, or: kind.word) : ArxWords.labelAndPart(label: label, part: heardName(kind.rawValue, or: kind.partWord))
    }
    func letter(of part: Part) -> String { letter(of: kind(of: part).rawValue, or: kind(of: part).letter) }
    /// In the middle while it is held. Nothing if the app writes it.
    func written(_ part: Part) -> String { writtenName(kind(of: part).rawValue, or: kind(of: part).word) }
    override var endings: [String] { ["", "-hue", "-saturation", "-light", "-value", "-alpha"] }

    /// A range for each of its parts.
    override public var affordances: [Affordance] {
        asked.map { part in
            var one = about(.range)
            one.id += ending(part)
            one.label = called(part)
            (one.value, one.max, one.unit) = (Double(value(of: part)), Double(most(of: part)), unit(of: part))
            say(kind(of: part).rawValue, of: &one)
            return one
        }
    }

    /// Sets or nudges one of them. A colour as text, with a #, sets all, but for a lamp.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard let part = asked.first(where: { self.id + ending($0) == id }) else { return .unknown }
        let most = Double(most(of: part))
        switch operation {
        case .write(let text):
            guard !isLamp, text.hasPrefix("#"), let new = Arxenal.color(text, alpha: options.alpha >= 0) else { return .badArguments }
            let before = rgba
            guard new.value != before else { break }
            // Half of a colour is another colour, so one that would change a part that is dim is refused as a whole
            let was = fine, values = asked.map(value)
            fine = read(new.value)
            guard zip(asked, values).allSatisfy({ can($0) || value(of: $0) == $1 }) else {
                fine = was
                return .noEffect
            }
            for part in 0..<4 { outdated(part) }
            changed()
            if rgba != before { tell() }
        case .set(let value):
            guard value.isFinite, isLamp || value >= 0 && value <= most else { return .badArguments }
            put(part, whole(clamp(0, value, most)))
        case .nudge(let delta):
            let before = value(of: part), to = before + clamp(-1_000_000, delta, 1_000_000)
            guard (part == .hue ? around(to, 360) : clamp(0, to, 100)) != before else { return .noEffect }
            put(part, to)
        default: return .unsupported
        }
        return .done
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(ColorPickerFace(model: self)) }
}
