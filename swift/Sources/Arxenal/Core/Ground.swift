import Foundation
import ArxenalMath

/// How one box is drawn.
public struct BoxColors: Hashable, Sendable {
    /// Left out, nothing is filled.
    public var fill: ArxRGB?
    /// Text and icons on it.
    public var ink: ArxRGB
    /// Its border. Left out, it has none.
    public var line: ArxRGB?
    /// Its lower edge, for a skin whose boxes have one.
    public var edge: ArxRGB?

    /// Makes one.
    public init(fill: ArxRGB? = nil, ink: ArxRGB, line: ArxRGB? = nil, edge: ArxRGB? = nil) {
        self.fill = fill
        self.ink = ink
        self.line = line
        self.edge = edge
    }
}

/// The colours of a row in a list that turns behind its window.
public struct RowColors: Hashable, Sendable {
    /// Its label.
    public var text: ArxRGB
    /// The label of an item with the tone danger.
    public var danger: ArxRGB
    /// Its second line.
    public var detail: ArxRGB
    /// The mark of the chosen one.
    public var chosen: ArxRGB
    private var icons: [ArxRGB]

    /// Its icon, by the item's tone.
    public func icon(_ tone: Tone) -> ArxRGB { icons.of(tone) ?? text }

    /// A share of the way to others, for a row that is between two places.
    func toward(_ other: RowColors, _ share: Double) -> RowColors {
        guard share > 0 else { return self }
        var one = self
        one.text = text.toward(other.text, share)
        one.danger = danger.toward(other.danger, share)
        one.detail = detail.toward(other.detail, share)
        one.chosen = chosen.toward(other.chosen, share)
        one.icons = zip(icons, other.icons).map { $0.toward($1, share) }
        return one
    }

    fileprivate init(_ named: Named, _ path: String) {
        text = named[path + "text"]
        danger = named[path + "danger"]
        detail = named[path + "detail"]
        chosen = named[path + "chosen"]
        icons = Tone.allCases.map { named[path + "icon." + $0.rawValue] }
    }
}

/// The colours of an alert.
public struct AlertColors: Hashable, Sendable {
    /// Its box. The ink is that of its icon.
    public var box: BoxColors
    /// Its title.
    public var title: ArxRGB
    /// The text below that.
    public var text: ArxRGB
    /// Its cross.
    public var close: ArxRGB
}

/// The colours of a wheel.
public struct WheelColors: Hashable, Sendable {
    /// Around its middle: filled, or between two lines. The ink is that of the value there.
    public var window: BoxColors
    /// The value one row away, where three show.
    public var next: ArxRGB
    /// One at its edge.
    public var farthest: ArxRGB
    /// Those beside the middle for every tenth of the way to the edge, from where it begins on.
    public var fading: [ArxRGB]

    /// The colour for a place between the middle, which is 0, and the edge, which is 1.
    func ink(at share: Double) -> ArxRGB {
        let way = clamp(0, share, 1) * Double(max(0, fading.count - 1)), at = Int(way)
        guard fading.indices.contains(at) else { return next }
        return fading.indices.contains(at + 1) ? fading[at].toward(fading[at + 1], way - Double(at)) : fading[at]
    }
}

/// The colours of a horizon.
public struct HorizonColors: Hashable, Sendable {
    /// Above it.
    public var sky: ArxRGB
    /// Below it.
    public var ground: ArxRGB
    /// Lines on the sky.
    public var onSky: ArxRGB
    /// Lines on the ground.
    public var onGround: ArxRGB
    /// What stays in the middle, and the mark for how far it leans.
    public var wings: ArxRGB
}

/// The colours of one lit pad.
public struct CellColors: Hashable, Sendable {
    /// What it is filled with: its light, if it is on.
    public var fill: ArxRGB
    /// Its edge.
    public var line: ArxRGB
    /// The bar of its amount.
    public var bar: ArxRGB
    /// The rest of that.
    public var rest: ArxRGB
    /// What is written in it.
    public var ink: ArxRGB
    /// Its edge while a hand has it.
    public var ring: ArxRGB
}

/// The colours of a playing card.
public struct CardColors: Hashable, Sendable {
    /// What its signs are on, and its edge.
    public var face: ArxRGB, line: ArxRGB
    /// The signs of the black suits, and of the red ones.
    public var black: ArxRGB, red: ArxRGB
    /// Its back, and the pattern on that.
    public var back: ArxRGB, backMark: ArxRGB
    /// Around a place for one.
    public var place: ArxRGB
}

/// The colours of the keys of a piano.
public struct KeyColors: Hashable, Sendable {
    /// A white key, a black one, and the line between them.
    public var white: ArxRGB, black: ArxRGB, line: ArxRGB
    /// One that is down.
    public var down: ArxRGB
    /// The dot of a note that belongs to the scale.
    public var markWhite: ArxRGB, markBlack: ArxRGB
    /// The name on a white key, and on one that is down.
    public var inkWhite: ArxRGB, inkDown: ArxRGB
    /// One beyond the notes that there are.
    public var goneWhite: ArxRGB, goneBlack: ArxRGB
}

/// Colours by their names in the catalogue.
/// Which colours were looked for that aren't there.
final class Lacks {
    var names: [String] = []
}

private struct Named {
    let all: [String: ArxRGB]
    /// For what isn't there.
    var or: ArxRGB = 0xFFFFFF
    /// Hears of what isn't there and has to be.
    var lacks: Lacks?

    subscript(path: String) -> ArxRGB {
        if all[path] == nil { lacks?.names.append(path) }
        return all[path] ?? or
    }
    func box(_ path: String, ink: String = "ink") -> BoxColors { BoxColors(fill: all[path + ".fill"], ink: self[path + "." + ink], line: all[path + ".line"], edge: all[path + ".edge"]) }
    func tones(_ path: String) -> [ArxRGB] { Tone.allCases.map { self[path + "." + $0.rawValue] } }
}

extension CaseIterable where Self: Equatable {
    fileprivate var place: Int { Self.allCases.enumerated().first { $0.element == self }?.offset ?? 0 }
}

extension Array {
    /// One of a few that are in the order of the tones.
    fileprivate func of(_ tone: Tone) -> Element? { indices.contains(tone.place) ? self[tone.place] : nil }
}

/// All colours of a skin on one ground, worked out by the catalogue so that everything can be read.
public struct Ground: Hashable, Sendable {
    /// What is behind.
    public private(set) var color: ArxRGB = 0
    /// Text on it.
    public private(set) var text: ArxRGB = 0xFFFFFF
    /// Text of less importance.
    public private(set) var muted: ArxRGB = 0xFFFFFF
    private var texts: [ArxRGB] = []
    private var marks: [ArxRGB] = []
    /// A line that has to be seen, such as around an empty checkbox.
    public private(set) var outline: ArxRGB = 0xFFFFFF
    /// A line that only helps: empty stars, dots of other pages, the scale of a gauge, the frame of a swatch.
    public private(set) var outlineFaint: ArxRGB = 0xFFFFFF
    /// The line between the dots of a timeline, and between steps that are still to come.
    public private(set) var outlineFaintest: ArxRGB = 0xFFFFFF
    /// Between rows, under tabs and an accordion.
    public private(set) var dividingLine: ArxRGB = 0xFFFFFF
    /// Around the colour in the middle of a colour picker's ring.
    public private(set) var pickerLine: ArxRGB = 0xFFFFFF
    /// The mark of the dial.
    public private(set) var focus: ArxRGB = 0xFFFFFF
    /// Behind what the dial holds, somewhat larger than it, if the skin does that.
    public private(set) var held: ArxRGB?
    /// A row under a finger.
    public private(set) var rowPressed: ArxRGB = 0
    /// One of several under a finger, and the heading of an accordion.
    public private(set) var lightlyPressed: ArxRGB = 0
    /// A card on it.
    public private(set) var card = BoxColors(ink: 0xFFFFFF)
    /// What a card is filled with under a finger.
    public private(set) var cardPressed: ArxRGB = 0
    /// The window of a list that turns behind it.
    public private(set) var window = BoxColors(ink: 0xFFFFFF)
    /// The row in the window.
    public private(set) var inWindow = RowColors(Named(all: [:]), "")
    /// The rows next to it.
    public private(set) var besideWindow = RowColors(Named(all: [:]), "")
    /// The same at the edge of the screen.
    public private(set) var farFromWindow = RowColors(Named(all: [:]), "")
    /// A wheel.
    public private(set) var wheel = WheelColors(window: BoxColors(ink: 0xFFFFFF), next: 0xFFFFFF, farthest: 0xFFFFFF, fading: [])
    private var alerts: [AlertColors] = []
    private var avatars: [BoxColors] = []
    /// In place of a cover that isn't there.
    public private(set) var art = BoxColors(ink: 0xFFFFFF)
    private var pastBars: [ArxRGB] = []
    private var areas: [ArxRGB] = []
    /// The minus and the plus of a number that is at its end.
    public private(set) var noFurther: ArxRGB = 0xFFFFFF
    private var controls: [BoxColors] = []
    private var levels: [ArxRGB] = []
    /// A horizon.
    public private(set) var horizon = HorizonColors(sky: 0, ground: 0, onSky: 0xFFFFFF, onGround: 0xFFFFFF, wings: 0xFFFFFF)
    /// What of a distance is near.
    public private(set) var nearArea: ArxRGB = 0
    /// Somebody who is there.
    public private(set) var presenceIcon: ArxRGB = 0xFFFFFF
    /// The parts of a whole, from the first on. After the last it begins again.
    public private(set) var shares: [ArxRGB] = []
    /// The knob of an endless dial. The ink is that of its notch.
    public private(set) var knob = BoxColors(ink: 0xFFFFFF)
    /// A lit pad that is off.
    public private(set) var cellOff = CellColors(fill: 0, line: 0, bar: 0, rest: 0, ink: 0xFFFFFF, ring: 0xFFFFFF)
    private var cellsOn: [[CellColors]] = []
    /// The keys of a piano.
    public private(set) var keys = KeyColors(white: 0xFFFFFF, black: 0, line: 0, down: 0, markWhite: 0, markBlack: 0, inkWhite: 0, inkDown: 0, goneWhite: 0, goneBlack: 0)
    /// Playing cards.
    public private(set) var cards = CardColors(face: 0xFFFFFF, line: 0, black: 0, red: 0, back: 0, backMark: 0xFFFFFF, place: 0xFFFFFF)
    private var faderCaps: [BoxColors] = []
    /// The cap of a fader. The ink is that of its line, and the line that of its edge.
    public func faderCap(_ tone: Tone) -> BoxColors { faderCaps.of(tone) ?? BoxColors(fill: 0xFFFFFF, ink: 0) }
    /// The frame around what waits to be given a control.
    public private(set) var learning: ArxRGB = 0xFFFFFF

    /// What a level is filled with, by whether it lies level.
    public func levelFill(isLevel: Bool) -> ArxRGB { levels.indices.contains(isLevel ? 1 : 0) ? levels[isLevel ? 1 : 0] : color }

    /// A lit pad that is on, by how much of it there is, from 0 to 1.
    public func cell(_ tone: Tone, amount: Double) -> CellColors {
        let tenth = Int((clamp(0, amount.isFinite ? abs(amount) : 0, 1) * 10).rounded())
        guard let all = cellsOn.of(tone), all.indices.contains(tenth) else { return cellOff }
        return all[tenth]
    }

    /// Black, with white on it.
    init() {}

    /// For who asked the system for more contrast: every line is the strongest one of the skin, what is written faintly is as strong as the rest, and what was only filled has a
    /// line around it.
    var stronger: Ground {
        var one = self
        one.isStronger = true
        one.muted = text
        one.noFurther = muted
        for path in [\Ground.outlineFaint, \.outlineFaintest, \.dividingLine, \.pickerLine, \.cellOff.line, \.keys.line] { one[keyPath: path] = outline }
        for path in [\Ground.card.line, \.window.line, \.art.line, \.knob.line, \.wheel.window.line] { one[keyPath: path] = outline }
        return one
    }
    private var isStronger = false

    /// Text in the colour of a tone.
    public func text(_ tone: Tone) -> ArxRGB { texts.of(tone) ?? text }
    /// An icon, a dot or a line in the colour of a tone.
    public func mark(_ tone: Tone) -> ArxRGB { marks.of(tone) ?? text }
    /// An alert.
    public func alert(_ tone: Tone) -> AlertColors { alerts.of(tone) ?? AlertColors(box: BoxColors(ink: text), title: text, text: muted, close: muted) }
    /// An avatar without a picture.
    public func avatar(_ tone: Tone) -> BoxColors { avatars.of(tone) ?? BoxColors(ink: text) }
    /// The bars of a sparkline, all but the last.
    public func pastBar(_ tone: Tone) -> ArxRGB { pastBars.of(tone) ?? outline }

    /// Below the line of a chart. A skin with one bit draws none.
    public func area(_ tone: Tone) -> ArxRGB { areas.of(tone) ?? color }

    private static let states = ["normal", "pressed", "disabled"]

    /// A button, a chip or the like.
    public func control(_ variant: Variant, _ tone: Tone, pressed: Bool = false, disabled: Bool = false) -> BoxColors {
        let at = (variant.place * Tone.allCases.count + tone.place) * Self.states.count + (disabled ? 2 : pressed ? 1 : 0)
        var box = controls.indices.contains(at) ? controls[at] : BoxColors(ink: text)
        if isStronger, box.fill != nil, variant != .solid || tone == .neutral { box.line = outline }
        return box
    }

    /// From the colours of one ground, by their names in the catalogue.
    init(_ all: [String: ArxRGB], lacks: Lacks? = nil) {
        let named = Named(all: all, or: all["text"] ?? 0xFFFFFF, lacks: lacks)
        color = all["ground"] ?? 0
        text = named["text"]
        muted = named["muted"]
        texts = named.tones("tone_text")
        marks = named.tones("tone_mark")
        outline = named["outline"]
        outlineFaint = named["outline_faint"]
        outlineFaintest = named["outline_faintest"]
        dividingLine = named["dividing_line"]
        pickerLine = named["picker_line"]
        focus = named["focus"]
        held = all["held_fill"]
        rowPressed = all["row_pressed"] ?? color
        lightlyPressed = all["lightly_pressed"] ?? color
        card = named.box("card")
        cardPressed = all["card_pressed"] ?? color
        window = named.box("list.window", ink: "text")
        inWindow = RowColors(named, "list.window.")
        besideWindow = RowColors(named, "list.beside.")
        farFromWindow = RowColors(named, "list.beside.farthest.")
        alerts = Tone.allCases.map { tone in
            let path = "alert." + tone.rawValue
            return AlertColors(box: named.box(path, ink: "icon"), title: named[path + ".title"], text: named[path + ".text"], close: named[path + ".close"])
        }
        avatars = Tone.allCases.map { named.box("avatar." + $0.rawValue) }
        art = named.box("art")
        wheel = WheelColors(window: named.box("wheel"), next: named["wheel.next"], farthest: named["wheel.farthest"], fading: (0...10).map { named["wheel.fading.\($0)"] })
        pastBars = named.tones("past_bar")
        areas = named.tones("area")
        noFurther = named["no_further"]
        levels = ["primary", "success"].map { all["level_fill.\($0)"] ?? color }
        horizon = HorizonColors(sky: named["horizon.sky"], ground: named["horizon.ground"], onSky: named["horizon.on_sky"], onGround: named["horizon.on_ground"], wings: named["horizon.wings"])
        nearArea = all["near_area"] ?? color
        presenceIcon = named["presence_icon"]
        shares = (0..<10).compactMap { all["shares.\($0)"] }
        knob = named.box("knob", ink: "notch")
        cellOff = CellColors(fill: all["cell.off.fill"] ?? color, line: named["cell.off.line"], bar: named["cell.off.bar"], rest: named["cell.off.rest"], ink: named["cell.off.ink"], ring: named["cell.off.ring"])
        cellsOn = Tone.allCases.map { tone in
            let path = "cell.on.\(tone.rawValue)."
            return (0...10).map {
                CellColors(fill: named[path + "fill.\($0)"], line: named[path + "line"], bar: named[path + "ink.\($0)"], rest: named[path + "rest.\($0)"], ink: named[path + "ink.\($0)"], ring: named[path + "ring.\($0)"])
            }
        }
        keys = KeyColors(white: named["keys.white"], black: named["keys.black"], line: named["keys.line"], down: named["keys.down"], markWhite: named["keys.mark_white"], markBlack: named["keys.mark_black"],
                         inkWhite: named["keys.ink_white"], inkDown: named["keys.ink_down"], goneWhite: named["keys.gone_white"], goneBlack: named["keys.gone_black"])
        cards = CardColors(face: named["cards.face"], line: named["cards.line"], black: named["cards.black"], red: named["cards.red"], back: named["cards.back"], backMark: named["cards.back_mark"], place: named["cards.place"])
        faderCaps = Tone.allCases.map { BoxColors(fill: named["fader_cap.\($0.rawValue).fill"], ink: named["fader_cap.\($0.rawValue).line"], line: named["fader_cap.\($0.rawValue).edge"]) }
        learning = named["learning"]
        controls = Variant.allCases.flatMap { variant in
            Tone.allCases.flatMap { tone in Self.states.map { named.box("controls.\(variant.rawValue).\(tone.rawValue).\($0)") } }
        }
    }
}

/// What is around a box in a skin that has shadows, or that glows.
public struct Shade: Hashable, Sendable {
    /// Left out, it is what the box is filled with.
    public var color: ArxRGB?
    /// How strong it is.
    public var percent: Int
    /// How far it goes, on a screen of 466 pixels.
    public var width: Int
    /// How far it is below the box, on such a screen.
    public var down: Int
}

/// What the mark of the focus throws around itself, in a skin that glows.
public struct FocusGlow: Hashable, Sendable {
    /// Its colour.
    public var color: ArxRGB
    /// How strong it is.
    public var percent: Int
    /// How far it goes, on a screen of 466 pixels.
    public var width: Int
    /// How thick the mark itself is, on such a screen.
    public var line: Int
    /// The same three while something is held.
    public var percentHeld: Int
    /// How far it goes then.
    public var widthHeld: Int
    /// How thick the mark is then.
    public var lineHeld: Int
}

/// Under what is dragged on a track.
public struct ThumbShade: Hashable, Sendable {
    /// Its colour.
    public var color: ArxRGB
    /// How strong it is.
    public var percent: Int
    /// How far it is below, on a screen of 466 pixels.
    public var down: Int
}

/// Over the line under the chosen tab, in its colour.
public struct TabShine: Hashable, Sendable {
    /// How strong it is.
    public var percent: Int
    /// How high it is, on a screen of 466 pixels.
    public var height: Int
}

/// The colours of a skin that are the same on every ground.
public struct Anywhere: Hashable, Sendable {
    /// What darkens the screen under something open, and how much of it there is.
    public var scrim: ArxRGB
    /// Percent.
    public var scrimPercent: Int
    /// The box of a toast.
    public var toast: BoxColors
    /// What can be pressed on it.
    public var toastAction: ArxRGB
    private var toastIcons: [ArxRGB]
    /// The box of a hint.
    public var hint: BoxColors
    /// A switch that is on. The ink is that of its knob.
    public var switchOn: BoxColors
    /// A switch that is off.
    public var switchOff: BoxColors
    /// The handle of the position of what is playing.
    public var positionHandle: ArxRGB
    /// What a skeleton goes from.
    public var skeletonFrom: ArxRGB
    /// What a skeleton goes to.
    public var skeletonTo: ArxRGB
    /// Around boxes that stand out, if the skin does that.
    public var shade: Shade?
    /// Around the mark of the focus, if it glows.
    public var focusGlow: FocusGlow?
    /// Under the handle of a slider, if it has one.
    public var thumbShade: ThumbShade?
    /// Over the line under the chosen tab, if it shines.
    public var tabShine: TabShine?

    /// The icon of a toast.
    public func toastIcon(_ tone: Tone) -> ArxRGB { toastIcons.of(tone) ?? toast.ink }

    /// From the colours by their names in the catalogue.
    init(_ all: [String: ArxRGB], lacks: Lacks? = nil, scrimPercent: Int, shade: Shade?, focusGlow: FocusGlow? = nil, thumbShade: ThumbShade? = nil, tabShine: TabShine? = nil) {
        let named = Named(all: all, lacks: lacks)
        scrim = all["scrim.color"] ?? 0
        self.scrimPercent = scrimPercent
        toast = named.box("toast")
        toastAction = named["toast.action"]
        toastIcons = named.tones("toast.icon")
        hint = named.box("hint")
        switchOn = named.box("switch.on", ink: "knob")
        switchOff = named.box("switch.off", ink: "knob")
        positionHandle = named["position_handle"]
        skeletonFrom = named["skeleton.from"]
        skeletonTo = named["skeleton.to"]
        self.shade = shade
        self.focusGlow = focusGlow
        self.thumbShade = thumbShade
        self.tabShine = tabShine
    }
}

extension Skin {
    /// Stands for no colour in a list of them.
    static let none: UInt32 = 0xFFFFFFFF

    /// Colours one after the other, as Scripts/generate.py writes them: those with these names for each of several.
    static func read(_ colors: [UInt32], _ names: [String]) -> [[String: ArxRGB]] {
        stride(from: 0, to: colors.count - colors.count % max(1, names.count), by: max(1, names.count)).map { from in
            Dictionary(uniqueKeysWithValues: names.enumerated().compactMap { at, name in colors[from + at] == none ? nil : (name, ArxRGB(colors[from + at])) })
        }
    }
}

extension ArxValue {
    /// Every colour in it, by where it is.
    fileprivate func colors(_ path: String = "") -> [String: ArxRGB] {
        switch self {
        case .object(let all): all.reduce(into: [:]) { $0.merge($1.value.colors(path.isEmpty ? $1.key : path + "." + $1.key)) { $1 } }
        case .array(let all): ArxValue.object(Dictionary(uniqueKeysWithValues: all.enumerated().map { (String($0), $1) })).colors(path)
        case .string(let text): ArxRGB(text).map { [path: $0] } ?? [:]
        default: [:]
        }
    }
}

extension Skin {
    /// Reads a skin that was made elsewhere, from the text of its file: what `arxenal-skin make` writes from a seed, or one of `catalogue/skins.json`. All
    /// its colours on every ground are in there, so it can go to a ``Stage`` as it is.
    ///
    /// - Parameters:
    ///   - json: A file with `skins`, or one skin by itself.
    ///   - id: Which one, if there are several, such as one for dark and one for light.
    public init(json: String, id: String? = nil) throws {
        let all = try Self.all(json: json), found = id.map { id in all.filter { $0.id == id } } ?? all
        guard let one = found.first, found.count == 1 else { throw FactoryError.wrong("skins", expected: "one of: " + all.map(\.id).joined(separator: ", ")) }
        self = one
    }

    /// Every skin of such a file. If one of them won't do, such as one that an earlier `arxenal-skin` made, the error says which, and what it lacks: ``FactoryError/skin(_:_:)``.
    public static func all(json: String) throws -> [Skin] {
        let file = try ArxValue(json: Data(json.utf8)), skins = file["skins"]?.list ?? [file]
        guard !skins.isEmpty else { throw FactoryError.wrong("skins", expected: "a list with a skin in it") }
        return try skins.enumerated().map { try Skin(from: $1, number: $0 + 1) }
    }

    /// Reads a skin that the catalogue's exporter wrote: one of the `skins` in a file such as `catalogue/skins.json`. ``init(json:id:)`` takes the file.
    /// All that is drawn with is looked for here, and not when it is drawn. What is wrong names the skin: ``FactoryError/skin(_:_:)``.
    public init(from data: ArxValue) throws { try self.init(from: data, number: 1) }

    private init(from data: ArxValue, number: Int) throws {
        do { try self.init(reading: data) } catch let error as FactoryError {
            throw FactoryError.skin(data["id"]?.text.flatMap { $0.isEmpty ? nil : $0 } ?? "\(number)", error)
        }
    }

    private init(reading data: ArxValue) throws {
        func value(_ path: String) throws -> ArxValue {
            var now = data
            for name in path.split(separator: ".") {
                guard let next = now[String(name)] else { throw FactoryError.missing(path) }
                now = next
            }
            return now
        }
        func color(_ path: String) throws -> ArxRGB {
            guard let color = try value(path).text.flatMap({ ArxRGB($0) }) else { throw FactoryError.wrong(path, expected: "a colour such as #3D9BFF") }
            return color
        }
        func role(_ name: String) throws -> Role { Role(color: try color("colors.\(name).color"), on: try color("colors.\(name).on")) }
        func number(_ path: String, most: Int = 255) throws -> Int {
            guard let number = try value(path).number.flatMap({ Int(exactly: $0) }), 0...most ~= number else { throw FactoryError.wrong(path, expected: "a whole number from 0 to \(most)") }
            return number
        }
        func percent(_ path: String) throws -> Int { try number(path, most: 100) }
        func flag(_ path: String) throws -> Bool {
            guard case .bool(let `is`) = try value(path) else { throw FactoryError.wrong(path, expected: "true or false") }
            return `is`
        }
        func text(_ path: String) throws -> String {
            guard let text = try value(path).text else { throw FactoryError.wrong(path, expected: "a text") }
            return text
        }
        func choice<T: RawRepresentable>(_ path: String) throws -> T where T.RawValue == String {
            guard let one = try value(path).text.flatMap({ T(rawValue: $0) }) else { throw FactoryError.wrong(path, expected: "a name that the kit knows") }
            return one
        }
        /// Also what can be left out has to be a colour if it is there. In what is derived all but a null is one.
        func colored(_ value: ArxValue, _ path: String) throws {
            switch value {
            case .object(let all): for (name, one) in all.sorted(by: { $0.key < $1.key }) { try colored(one, path + "." + name) }
            case .array(let all): for (place, one) in all.enumerated() { try colored(one, "\(path).\(place)") }
            case .null: break
            default: if value.text.flatMap({ ArxRGB($0) }) == nil { throw FactoryError.wrong(path, expected: "a colour such as #3D9BFF") }
            }
        }
        id = try text("id")
        name = try text("name")
        colors = Colors(
            background: try role("background"), surface: try role("surface"), raised: try role("raised"), primary: try role("primary"), success: try role("success"),
            warning: try role("warning"), danger: try role("danger"), muted: try color("colors.muted"), outline: try color("colors.outline"), focus: try color("colors.focus"),
            trackEmpty: try color("track_empty")
        )
        /// Without these something would be white, and nobody would see why. What is said is the first part of the way there that is missing.
        func check(_ lacks: Lacks, in place: String) throws {
            guard let first = lacks.names.first else { return }
            var path = place
            for name in first.split(separator: ".") {
                path += "." + name
                _ = try value(path)
            }
            throw FactoryError.wrong(path, expected: "a colour such as #3D9BFF")
        }
        grounds = try ["background", "surface", "raised"].map { name in
            for part in ["ground", "row_pressed", "lightly_pressed", "card_pressed", "level_fill.primary", "level_fill.success", "shares", "held_fill", "near_area", "cell.off.fill"] { _ = try value("derived.\(name).\(part)") }      // Those that have something in their place
            guard let shares = try value("derived.\(name).shares").list, shares.count >= 10 else { throw FactoryError.wrong("derived.\(name).shares", expected: "ten colours") }
            try colored(try value("derived." + name), "derived." + name)
            let lacks = Lacks(), ground = Ground(try value("derived." + name).colors(), lacks: lacks)
            try check(lacks, in: "derived." + name)
            return ground
        }
        let others = Lacks()
        let shade = try value("anywhere.shade"), glow = try value("anywhere.focus_glow"), under = try value("anywhere.thumb_shade"), shine = try value("anywhere.tab_shine")
        _ = try color("anywhere.scrim.color")
        for part in ["toast", "hint", "switch"] { try colored(try value("anywhere." + part), "anywhere." + part) }
        if shade != .null, shade["color"]?.text != "fill" { _ = try color("anywhere.shade.color") }
        anywhere = Anywhere(try value("anywhere").colors(), lacks: others, scrimPercent: try percent("anywhere.scrim.percent"), shade: shade == .null ? nil : Shade(
            color: shade["color"]?.text.flatMap { ArxRGB($0) }, percent: try percent("anywhere.shade.percent"), width: try number("anywhere.shade.width"), down: try number("anywhere.shade.down")
        ), focusGlow: glow == .null ? nil : FocusGlow(
            color: try color("anywhere.focus_glow.color"), percent: try percent("anywhere.focus_glow.percent"), width: try number("anywhere.focus_glow.width"),
            line: try number("anywhere.focus_glow.line"), percentHeld: try percent("anywhere.focus_glow.percent_held"), widthHeld: try number("anywhere.focus_glow.width_held"),
            lineHeld: try number("anywhere.focus_glow.line_held")
        ), thumbShade: under == .null ? nil : ThumbShade(
            color: try color("anywhere.thumb_shade.color"), percent: try percent("anywhere.thumb_shade.percent"), down: try number("anywhere.thumb_shade.down")
        ), tabShine: shine == .null ? nil : TabShine(percent: try percent("anywhere.tab_shine.percent"), height: try number("anywhere.tab_shine.height")))
        try check(others, in: "anywhere")
        surface = try choice("surface")
        track = try choice("track")
        thumb = try choice("thumb")
        states = States(focus: try choice("states.focus"), heldFills: try flag("states.held_fills"), pressedMix: try percent("states.pressed_mix"), disabledOpa: try percent("states.disabled_opa"))
        controlRound = try percent("control_round")
        cardRadius = try number("card_radius")
        stroke = try number("stroke")
        trackWidth = try number("track_width")
        density = try number("density")
        capitals = try flag("capitals")
        motion = Motion(quick: try number("motion.quick", most: 65535), normal: try number("motion.normal", most: 65535), slow: try number("motion.slow", most: 65535), springy: try flag("motion.springy"))
    }
}

extension ArxRGB {
    /// WCAG's measure, from 1 to 21. Text needs 4.5.
    public func contrast(with other: ArxRGB) -> Double { Reading.contrast(value, other.value) }
    /// Black or white, whichever reads better on it.
    var inkOn: ArxRGB { ArxRGB(Reading.ink(on: value)) }
    /// A share of the way to another one, for what moves between two places.
    func toward(_ other: ArxRGB, _ share: Double) -> ArxRGB {
        let share = clamp(0, share, 1)
        func part(_ shift: UInt32) -> UInt32 {
            let from = Double(value >> shift & 0xFF), to = Double(other.value >> shift & 0xFF)
            return UInt32((from + (to - from) * share).rounded()) << shift
        }
        return ArxRGB(part(16) | part(8) | part(0))
    }
}

extension Ground {
    /// How a lit pad looks. On, it is lit, and more so with more. Off, it is only an edge, and what it keeps is a grey bar. A `color` of the app's own takes the place of the tone:
    /// only that is worked out here, as the catalogue does it for the tones.
    func cell(_ tone: Tone, own: ArxRGB?, on: Bool, amount: Double, skin: Skin) -> CellColors {
        guard on else { return cellOff }
        guard let own, !skin.oneBit else { return cell(tone, amount: amount) }
        let fill = cellOff.fill.mixed(own, 40 + Int((clamp(0, abs(amount), 1) * 60).rounded())), ink = skin.colors.background.on.readable(on: fill, 4.5)
        return CellColors(fill: fill, line: own.readable(on: color, 3), bar: ink, rest: fill.mixed(ink, 30), ink: ink, ring: skin.colors.focus.readable(on: fill, 3))
    }
}

extension ArxRGB {
    /// So many percent of the way to another one, in whole numbers, as the catalogue mixes.
    func mixed(_ other: ArxRGB, _ percent: Int) -> ArxRGB {
        func part(_ shift: UInt32) -> UInt32 {
            let from = Int(value >> shift & 0xFF), to = Int(other.value >> shift & 0xFF)
            return UInt32(clamp(0, from + (to - from) * percent / 100, 255)) << shift
        }
        return ArxRGB(part(16) | part(8) | part(0))
    }

    /// The colour, or as much nearer to black or white as it takes to be read on that.
    func readable(on behind: ArxRGB, _ least: Double) -> ArxRGB {
        let end: ArxRGB = ArxRGB(0xFFFFFF).contrast(with: behind) >= ArxRGB(0).contrast(with: behind) ? 0xFFFFFF : 0
        return stride(from: 0, to: 100, by: 10).lazy.map { mixed(end, $0) }.first { $0.contrast(with: behind) >= least } ?? end
    }
}

// MARK: - Looks

/// How one box looks, after the skin, the variant, the tone and the state were taken into account.
struct Look {
    var fill: ArxRGB = 0
    /// Text and icons on it.
    var ink: ArxRGB = 0
    var line: ArxRGB = 0
    /// Its lower edge, where the skin has one.
    var edge: ArxRGB?
    var filled = false, pushed = false, shines = false
    /// Has the skin's edge or shadow.
    var deep = false
    var border = 0.0
}

extension Theme {
    private func look(_ colors: BoxColors) -> Look {
        Look(fill: colors.fill ?? 0, ink: colors.ink, line: colors.line ?? 0, edge: colors.edge, filled: colors.fill != nil, border: colors.line == nil ? 0 : stroke)
    }

    func controlLook(_ variant: Variant, _ tone: Tone, pressed: Bool = false, disabled: Bool = false, behind: Ground) -> Look {
        var look = look(behind.control(variant, tone, pressed: pressed, disabled: disabled))
        look.pushed = pressed
        look.deep = look.filled && (variant == .solid || variant == .soft) && !oneBit
        look.shines = variant == .solid && tone != .neutral && !disabled
        return look
    }

    func cardLook(on behind: Ground) -> Look {
        var look = look(behind.card)
        look.deep = true
        return look
    }

    /// A box that is drawn as the catalogue has it, without anything around it.
    func flat(_ colors: BoxColors) -> Look { look(colors) }

    /// The colours on what a look fills. What isn't one of the grounds of the skin has those of the control itself.
    func on(_ color: ArxRGB) -> Ground {
        let ground = skin.ground(color)
        return metrics.moreContrast ? ground.stronger : ground
    }
}
