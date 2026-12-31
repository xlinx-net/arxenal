#if os(macOS)
import ArxenalMath
import SwiftUI
import Testing
@testable import Arxenal

/// What reviewers found in the web's kit in a real page, looked for here on a stage that is drawn: the focus, the keys, input methods, contrast and large text.
@MainActor @Suite struct SeenTests {
    private let heard = Heard()

    /// Web B1: every place that the dial can be on says where it is, so its mark is drawn there and the page scrolls to it.
    @Test func everyPlaceOfTheDialIsMarked() async throws {
        // Of these only some rows are there, and the mark is around all of it or on the one in the middle
        let some: Set<String> = ["list", "wheel", "chooser"]
        for name in Specimen.groups.flatMap(\.components) where !some.contains(name) {
            let shown = Shown(size: CGSize(width: 466, height: 900)) { Specimen(name) }
            for _ in 0..<40 where shown.stage.all.isEmpty { try await shown.settle() }
            try await shown.settle()
            for one in shown.stage.all where one.stops > 0 && one.isOffered && !one.parts.contains(where: { $0.stops > 0 }) {
                for stop in 0..<one.stops {
                    // What an address leaves out has a place as soon as the dial is there
                    if one.stopFrames[stop] == nil {
                        shown.stage.turn(to: one, stop: stop)
                        try await shown.settle()
                    }
                    #expect(one.stopFrames[stop].map { $0.width > 0 && $0.height > 0 } == true, "\(name): \(one.id)/\(stop) of \(one.stops)")
                }
            }
        }
    }

    /// And one sees it, in every skin, held or not.
    @Test func theFocusCanBeSeen() async throws {
        for skin in Skin.all {
            let shown = Shown(size: CGSize(width: 300, height: 160), skin: skin) { ArxPage { ArxSlider(SliderOptions(label: "Level", value: 30)); ArxButton(label: "Save") } }
            try await shown.until("it is there") { shown.stage.component("save")?.frame != nil }
            try await shown.settle()
            let without = try shown.picture(), stage = shown.stage
            stage.turn(1)
            stage.turn(9)
            try await shown.settle()
            let on = try shown.picture()
            stage.focus(try #require(stage.component("level")), hold: true)
            try await shown.settle()
            let held = try shown.picture()
            #expect(without != on && on != held, "\(skin.id)")
        }
    }

    /// Web A4: Return in something of the app's own isn't a press on what the dial is on.
    @Test func whatIsTheAppsKeepsItsKeys() async throws {
        struct Page: View {
            @FocusState var has: Bool
            let heard: Heard
            let asks: Asks
            var body: some View {
                ArxPage {
                    ArxButton(label: "Erase", onPress: { heard("erased") })
                    Color.red.frame(width: 80, height: 40).focusable().focused($has).onKeyPress(.space) { heard("own"); return .handled }
                }
                .onChange(of: asks.count) { has = true }
                .onChange(of: has) { if has { asks.has = true } }
            }
        }
        let asks = Asks(), shown = Shown(size: CGSize(width: 300, height: 300)) { Page(heard: heard, asks: asks) }
        try await shown.until("it is there") { shown.stage.component("erase")?.frame != nil }
        try await shown.settle()
        shown.stage.turn(1)
        shown.type("\r")
        #expect(heard.all == ["erased"])
        asks.count += 1
        try await shown.until("it has the keys") { asks.has }
        try await shown.settle()
        shown.type("\r")
        shown.type(" ")
        try await shown.until("its own key arrived") { heard.all.contains("own") }
        #expect(heard.all == ["erased", "own"])
    }
    @MainActor @Observable final class Once {
        var isThere = true
        var isOff = false
    }
    @MainActor @Observable final class Asks {
        var count = 0
        var has = false
    }

    /// Web B2: what had the dial goes, or can't be used any more, and the keys still work.
    @Test(arguments: ["disabled", "removed"]) func theKeysStay(_ how: String) async throws {
        struct Page: View {
            let state: Once
            let how: String
            let heard: Heard
            var body: some View {
                ArxPage {
                    if state.isThere { ArxButton(label: "Once", onPress: { heard("once"); if how == "removed" { state.isThere = false } else { state.isOff = true } }).arxDisabled(state.isOff) }
                    ArxButton(label: "Next", onPress: { heard("next") })
                }
            }
        }
        let shown = Shown(size: CGSize(width: 300, height: 300)) { Page(state: Once(), how: how, heard: heard) }
        try await shown.until("it is there") { shown.stage.component("next")?.frame != nil }
        try await shown.settle()
        shown.stage.turn(1)
        shown.type("\r")
        try await shown.until("the app did it") { shown.stage.component("once")?.canBeUsed != true }
        try await shown.settle()
        shown.type("\r")
        if heard.all == ["once"] { shown.type("\r") }       // The first shows where the dial is now
        #expect(heard.all == ["once", "next"])
    }

    /// Web A5 and A6: each letter that an input method makes goes in once, and only when it is done.
    @Test func anInputMethodIsHeardOnce() throws {
        let one = Composition()
        #expect(one.heard("n", before: "", isOpen: true) == nil && one.text == "n")
        #expect(one.heard("ni", before: "", isOpen: true) == nil && one.heard("に", before: "", isOpen: true) == nil)
        let done = try #require(one.heard("に", before: "", isOpen: false))
        #expect(one.text == nil && done.added == "に" && done.removed == 0)
        #expect(one.heard("に", before: "に", isOpen: false) == nil)
        #expect(one.heard("n", before: "", isOpen: true) == nil && one.heard("", before: "", isOpen: false) == nil && one.text == nil)     // It was given up
    }

    /// Who asked for more contrast sees every line, on each ground of each skin.
    @Test func moreContrastIsMore() {
        for skin in Skin.all {
            var metrics = Metrics(size: CGSize(width: 390, height: 700))
            let plain = Theme(skin: skin, metrics: metrics)
            metrics.moreContrast = true
            let strong = Theme(skin: skin, metrics: metrics)
            for color in [skin.colors.background.color, skin.colors.surface.color] {
                let before = plain.on(color), after = strong.on(color)
                for line in [\Ground.dividingLine, \.pickerLine, \.outlineFaint, \.outlineFaintest, \.muted, \.cellOff.line] {
                    #expect(after[keyPath: line].contrast(with: color) >= before[keyPath: line].contrast(with: color), "\(skin.id)")
                }
                #expect(after.dividingLine.contrast(with: color) >= 3 && after.muted.contrast(with: color) >= 4.5, "\(skin.id): \(after.dividingLine.contrast(with: color))")
                let box = after.control(.soft, .neutral)
                #expect(box.fill == nil || box.line == after.outline)
            }
        }
    }

    /// Text grows as far as the system lets it.
    @Test func textGrows() {
        var metrics = Metrics(size: CGSize(width: 390, height: 700))
        let plain = metrics.font(.text)
        metrics.textScale = 3.1
        #expect(abs(metrics.font(.text) - 3.1 * plain) < 1e-9 && metrics.font(.small) > 2 * Metrics(size: metrics.size).font(.small))
    }

    /// Short lines around what waits to be given a control, and what it was given is there to be heard.
    @Test func whatIsLearningIsMarked() async throws {
        let shown = Shown(size: CGSize(width: 300, height: 160)) { ArxPage { ArxSlider(SliderOptions(label: "Cutoff", value: 30)) } }
        try await shown.until("it is there") { shown.stage.component("cutoff")?.frame != nil }
        try await shown.settle()
        let before = try shown.picture(), one = try #require(shown.stage.component("cutoff"))
        one.setLearning(true)
        try await shown.settle()
        let now = try shown.picture()
        #expect(now != before && one.moreToHear == ArxWords.learning)
        one.assign(to: "CC 74")
        try await shown.settle()
        let then = try shown.picture()
        #expect(then == before && one.moreToHear.contains("CC 74") && !one.isLearning)
    }

    /// Web B9, on the screen: the second button is there only after somebody activated the first, and says what it will do.
    @Test(arguments: ["hold", "slide"]) func theSecondStepIsDrawn(_ how: String) async throws {
        let shown = Shown(size: CGSize(width: 390, height: 300)) {
            ArxPage {
                if how == "hold" { ArxHoldToConfirm(label: "Erase", onConfirm: { [heard] in heard("done") }) } else { ArxSlideToConfirm(label: "Erase", onConfirm: { [heard] in heard("done") }) }
            }
        }
        try await shown.until("it is there") { shown.stage.component("erase")?.frame != nil }
        try await shown.settle()
        let before = try shown.picture(), one = try #require(shown.stage.component("erase") as? any Asking)
        one.askAgain()
        try await shown.settle()
        let now = try shown.picture()
        #expect(now != before && one.isAsking && heard.all.isEmpty)
        #expect(ArxWords.confirmIt(label: "Erase") == "Confirm: Erase")
        one.sayYes()
        #expect(heard.all == ["done"])
    }
}

@MainActor private protocol Asking: Component {
    var isAsking: Bool { get }
    func askAgain()
    func sayYes()
}
extension HoldToConfirmModel: Asking {}
extension SlideToConfirmModel: Asking {}
#endif
