import SwiftUI
#if canImport(UIKit)
import UIKit
private typealias SystemFont = UIFont
#else
import AppKit
private typealias SystemFont = NSFont
#endif

// Whether the names of a choice fit a component, asked before there is one. What each has room for is worked out here, for that question and for the views alike

/// How wide a text is, where it is asked before anything is drawn. A test hands in the numbers of the catalogue, whose font is another one.
struct Measuring: Sendable {
    /// Of a line in this size of letters. `digits`: they are all as wide as each other, as in a wheel.
    var width: @Sendable (_ text: String, _ size: Double, _ digits: Bool) -> Double

    /// The font of the system, which everything is drawn with.
    static let system = Measuring { text, size, digits in
        guard !text.isEmpty else { return 0 }
        let font = digits ? SystemFont.monospacedDigitSystemFont(ofSize: size, weight: .regular) : SystemFont.systemFont(ofSize: size)
        return Double(NSAttributedString(string: text, attributes: [.font: font]).size().width)
    }
}

/// Where so many things beside each other begin and end that share a width: each on a whole point, so some have one more than others.
func shared(_ width: Double, _ count: Int, _ index: Int) -> ClosedRange<Double> {
    let count = Double(max(1, count)), left = (width * Double(index) / count).rounded(.down)
    return left...max(left, (width * Double(index + 1) / count).rounded(.down))
}
private func share(_ width: Double, _ count: Int, _ index: Int) -> Double {
    let one = shared(width, count, index)
    return one.upperBound - one.lowerBound
}

extension Theme {
    /// How large letters are where they have no room at their size: those of the largest sizes of the system go down to twice what they usually are, which is better than cut.
    private func least(_ face: Face) -> Double { fontSize(face) * min(1, 2 / max(2, tiny ? 2 : metrics.textScale)) }
    /// Whether a line of this is seen whole with so much room.
    func fits(_ text: String, _ face: Face, in room: Double, digits: Bool = false, _ measuring: Measuring) -> Bool {
        text.isEmpty || measuring.width(text, least(face), digits) <= room + 0.01
    }

    // MARK: Segments

    /// The edge around them.
    var segmentEdge: Double { oneBit || skin.surface == .hairline ? 0 : px(5, tiny: 0) }
    /// Beside the icon.
    var segmentIconGap: Double { px(10, tiny: 3) }
    /// What is left beside the words where they need the room, on both sides together. In one as wide as what is in it there is more.
    var segmentSpare: Double { px(12, tiny: 2) }
    /// What the words of one have, of all the width.
    func segmentRoom(_ width: Double, _ count: Int, _ index: Int, icon: Bool, words: Bool) -> Double {
        share(width - 2 * segmentEdge, count, index) - segmentSpare - (icon ? self.icon(.small) + (words ? segmentIconGap : 0) : 0)
    }

    // MARK: A bar at the bottom

    /// Beside the words of one, on both sides together.
    var barSpare: Double { tiny ? 0 : 4 }
    func barRoom(_ width: Double, _ count: Int, _ index: Int) -> Double { share(width, count, index) - barSpare }
    /// On a tiny one a line has room for one of them.
    func barHasWords(icon: Bool) -> Bool { !tiny || !icon }

    // MARK: Tabs

    /// On each side of what is in one.
    var tabPad: Double { px(16, tiny: 3) }
    var tabIconGap: Double { (wordsGap / 2).rounded(.down) }

    // MARK: Rows with a circle

    /// On each side of a row.
    var radioPad: Double { px(14, tiny: 2) }
    func radioRoom(_ width: Double) -> Double { width - 2 * radioPad - size(Sizes.markSide) - wordsGap }
    /// With what is between them.
    var radioRow: Double { max(control(.medium), fontSize(.text) * 1.2 + px(4, tiny: 0)) }

    // MARK: A wheel

    /// How wide one is that is as wide as what is in it.
    func wheelWidth(_ widest: Double) -> Double { min(widest + px(56, tiny: 8), metrics.column) }
}

/// So many of the items of a wheel are measured. One that is longer has numbers or the like in it.
private let mostMeasured = 256

extension Theme {
    /// Nothing said: as wide as the options say in points, or else as a column.
    private func wide(_ width: Double?, _ said: ArxWidth) -> Double {
        if let width { return width }
        if case .points(let points) = said { return points }
        return metrics.column
    }

    func fits(_ options: SegmentedOptions, _ width: Double?, _ measuring: Measuring = .system) -> Bool {
        let all = options.choices, width = wide(width, options.width)
        return all.enumerated().allSatisfy { fits($1.label, .small, in: segmentRoom(width, all.count, $0, icon: $1.icon != nil, words: !$1.label.isEmpty), measuring) }
    }
    func fits(_ options: BottomBarOptions, _ width: Double?, _ measuring: Measuring = .system) -> Bool {
        let all = options.choices, width = wide(width, options.width)
        return all.enumerated().allSatisfy { !barHasWords(icon: $1.icon != nil) || fits($1.label, .small, in: barRoom(width, all.count, $0), measuring) }
    }
    func fits(_ options: TabsOptions, _ width: Double?, _ measuring: Measuring = .system) -> Bool {
        let each = options.choices.map { one in
            2 * tabPad + (one.icon == nil ? 0 : icon(.small) + (one.label.isEmpty ? 0 : tabIconGap)) + (one.label.isEmpty ? 0 : measuring.width(one.label, fontSize(.text), false).rounded(.up))
        }
        return each.reduce(0, +) <= wide(width, options.width) + 0.01
    }
    func fits(_ options: RadioOptions, _ width: Double?, height: Double?, _ measuring: Measuring = .system) -> Bool {
        let width = wide(width, options.width)
        guard options.choices.allSatisfy({ fits($0.label, .text, in: radioRoom(width), measuring) }) else { return false }
        return height.map { Double(options.choices.count) * radioRow <= $0 + 0.01 } ?? true
    }
    @MainActor func fits(_ options: WheelOptions, _ width: Double?, _ measuring: Measuring = .system) -> Bool {
        let width = wide(width, options.width)
        return options.measured.allSatisfy { fits($0, .title, in: width, digits: true, measuring) }
    }
    /// The widest of a wheel.
    @MainActor func widest(_ all: [String]) -> Double { all.map { Measuring.system.width($0, fontSize(.title), true) }.max() ?? 0 }
}

extension WheelOptions {
    @MainActor fileprivate var measured: [String] { item.map { item in (0..<min(max(0, count), mostMeasured)).map(item) } ?? Array(items.prefix(mostMeasured)) }
}
extension WheelModel {
    /// Those that say how wide it is.
    var measured: [String] { (0..<min(count, mostMeasured)).map(item) }
}

extension Metrics {
    /// How much larger than usual the person has set the letters of the system, for ``textScale`` where there is no ``StageView`` that knows it: to ask `fits` before anything is shown. On a Mac it is 1.
    public static var textScaleOfTheSystem: Double {
        #if canImport(UIKit)
        clamp(0.8, Double(UIFontMetrics(forTextStyle: .body).scaledValue(for: 100)) / 100, 3.2)
        #else
        1
        #endif
    }
}

// MARK: - For an app

// Each goes by the same lines as the view does, so what it says is what would be drawn. It makes nothing, neither a model nor a view

extension ArxSegmented {
    /// Whether every name is seen whole in one with these options that is so wide, asked before there is one. With false show something else, such as a plain row that opens a list. Never go by the number
    /// of letters: an i is much narrower than a W.
    ///
    ///     let choice = SegmentedOptions(label: "Wave", choices: waves)
    ///     if waves.count <= ArxCatalogue.Most.segmented, ArxSegmented.fits(choice, width: 320, on: stage) { … }
    ///
    /// Ask again when the choices, the width, the skin or the size of the letters are others.
    ///
    /// - Parameters:
    ///   - options: What it would be made with. Only the choices and the size count, and the width if you give none.
    ///   - width: How wide it would be. Left out, it is what the options say in points, or else a column of the screen.
    ///   - skin: The skin of the stage.
    ///   - metrics: The screen of the stage, with the size of the letters that the person has set as its `textScale`.
    nonisolated public static func fits(_ options: SegmentedOptions, width: Double? = nil, skin: Skin, metrics: Metrics) -> Bool { Theme(skin: skin, metrics: metrics).fits(options, width) }
    /// The same with the skin and the screen of a stage, which a ``StageView`` keeps up to date.
    public static func fits(_ options: SegmentedOptions, width: Double? = nil, on stage: Stage) -> Bool { stage.theme.fits(options, width) }
}

extension ArxBottomBar {
    /// Whether every name is seen whole, and at its size, in one that is so wide: as ``ArxSegmented/fits(_:width:skin:metrics:)``. On a tiny screen one with an icon has no words there, and fits.
    nonisolated public static func fits(_ options: BottomBarOptions, width: Double? = nil, skin: Skin, metrics: Metrics) -> Bool { Theme(skin: skin, metrics: metrics).fits(options, width) }
    /// The same with the skin and the screen of a stage.
    public static func fits(_ options: BottomBarOptions, width: Double? = nil, on stage: Stage) -> Bool { stage.theme.fits(options, width) }
}

extension ArxTabs {
    /// Whether all of them are seen beside each other in one that is so wide: as ``ArxSegmented/fits(_:width:skin:metrics:)``. If not they are whole all the same, and move sideways.
    nonisolated public static func fits(_ options: TabsOptions, width: Double? = nil, skin: Skin, metrics: Metrics) -> Bool { Theme(skin: skin, metrics: metrics).fits(options, width) }
    /// The same with the skin and the screen of a stage.
    public static func fits(_ options: TabsOptions, width: Double? = nil, on stage: Stage) -> Bool { stage.theme.fits(options, width) }
}

extension ArxRadio {
    /// Whether every name is seen whole in one that is so wide: as ``ArxSegmented/fits(_:width:skin:metrics:)``. `height` is what there is of that, for one that has to be seen as a whole. Left out, it may be as
    /// high as it likes, as a page scrolls.
    nonisolated public static func fits(_ options: RadioOptions, width: Double? = nil, height: Double? = nil, skin: Skin, metrics: Metrics) -> Bool {
        Theme(skin: skin, metrics: metrics).fits(options, width, height: height)
    }
    /// The same with the skin and the screen of a stage.
    public static func fits(_ options: RadioOptions, width: Double? = nil, height: Double? = nil, on stage: Stage) -> Bool { stage.theme.fits(options, width, height: height) }
}

extension ArxWheel {
    /// Whether every name is seen whole, and at its size, in one that is so wide: as ``ArxSegmented/fits(_:width:skin:metrics:)``. Any number of items fits, and of a long one the first 256 are looked at.
    public static func fits(_ options: WheelOptions, width: Double? = nil, skin: Skin, metrics: Metrics) -> Bool { Theme(skin: skin, metrics: metrics).fits(options, width) }
    /// The same with the skin and the screen of a stage.
    public static func fits(_ options: WheelOptions, width: Double? = nil, on stage: Stage) -> Bool { stage.theme.fits(options, width) }
}
