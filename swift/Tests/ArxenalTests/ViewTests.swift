#if os(macOS)
import SwiftUI
import Testing
@testable import Arxenal

/// The views, drawn in a window that nobody sees: what they tell the stage, and what comes back to the app.
@MainActor @Suite struct ViewTests {
    @MainActor @Observable final class State {
        var level = 40.0
        var on = false
        var shown = true
        var label = "Level"
        var dialog = false
        var sheet = false
        var tip = false
        var page = 0
        var opened = [true, false]
    }

    struct Lamp: View {
        @Bindable var state: State
        let heard: Heard

        var body: some View {
            ArxPage(title: "Lamp") {
                ArxToggle(label: "On", on: $state.on, onChange: { heard("on \($0)") })
                if state.shown { ArxCard(title: "Inside") { ArxSlider(label: state.label, id: "level", value: $state.level) } }
                ArxButton(label: "Off").arxDisabled(state.on)
                ArxChip(label: "Quiet").arxHidden(!state.shown)
                ArxButton(label: "Sure")
                    .arxDialog(isPresented: $state.dialog, DialogOptions(buttons: [DialogButton(label: "Yes")]))
                    .arxSheet(isPresented: $state.sheet) { ArxNumber(label: "Count") }
                    .arxPopover(isPresented: $state.tip) { ArxRating() }
            }
        }
    }

    private let state = State()
    private let heard = Heard()

    private func lamp() async throws -> Shown {
        let shown = Shown(size: CGSize(width: 390, height: 600)) { Lamp(state: state, heard: heard) }
        try await shown.until("it is there") { shown.stage.component("sure") != nil }
        return shown
    }

    private func ids(_ shown: Shown) -> [String] { shown.stage.registry.list().map(\.id) }

    @Test func bindingsGoBothWays() async throws {
        let shown = try await lamp(), all = shown.stage.registry
        #expect(ids(shown) == ["on", "level", "off", "quiet", "sure"])
        #expect(all.operate("level", .set(55)) == .done && state.level == 55)
        #expect(all.operate("on", .flip(on: true)) == .done && state.on && heard.all == ["on true"])
        try await shown.until("the button is disabled") { all.list().first { $0.id == "off" }?.enabled == false }
        state.level = 10
        try await shown.until("the slider follows") { all.list().first { $0.id == "level" }?.value == 10 }
        state.on = false
        try await shown.until("the switch follows") { all.list().first { $0.id == "on" }?.on == false }
        #expect(heard.all == ["on true"])
        state.label = "Volume"
        try await shown.until("the label follows") { all.list().first { $0.id == "level" }?.label == "Volume" }
    }

    @Test func anAppCanRefuseAChange() async throws {
        let shown = Shown(size: CGSize(width: 390, height: 300)) {
            ArxPage {
                ArxSlider(label: "Fixed", value: .constant(20))
                ArxToggle(label: "Never", on: .constant(false))
                ArxSlider(label: "Told", value: 20)
                ArxSlider(SliderOptions(label: "Free", value: 20))
                ArxSlider(label: "Empty")
            }
        }
        let all = shown.stage.registry
        try await shown.until("it is there") { ids(shown).count == 5 }
        for id in ["fixed", "told", "free", "empty"] { #expect(all.operate(id, .set(50)) == .done) }
        #expect(all.operate("never", .flip(on: true)) == .done)
        try await shown.until("what is bound goes back") { all.list().map(\.value) == [20, 0, 20, 50, 50] && !all.list()[1].on }
    }

    @Test func whatGoesAwayIsNotOfferedAndComesBackInItsPlace() async throws {
        let shown = try await lamp(), quiet = shown.stage.component("quiet")
        state.shown = false
        try await shown.until("it is gone") { ids(shown) == ["on", "off", "sure"] }
        #expect(shown.stage.component("quiet") === quiet)       // Hidden, not gone
        state.shown = true
        try await shown.until("it is back") { ids(shown) == ["on", "level", "off", "quiet", "sure"] }
    }

    @Test func overlaysFollowTheirBinding() async throws {
        let shown = try await lamp()
        state.dialog = true
        try await shown.until("the dialog is open") { ids(shown) == ["yes", "back"] }
        #expect(shown.stage.registry.operate("yes", .invoke()) == .done)
        #expect(!state.dialog && !shown.stage.isCovered)
        state.sheet = true
        try await shown.until("the sheet has its number") { ids(shown) == ["count", "back"] }
        state.sheet = false
        try await shown.until("the sheet is closed") { !shown.stage.isCovered }
        state.tip = true
        try await shown.until("the popover is open") { ids(shown) == ["rating", "back"] }
        #expect(shown.stage.registry.contexts.last?.id == "sure-more")
        shown.stage.back()
        #expect(!state.tip)
    }

    @Test func theDialScrollsToWhatItReaches() async throws {
        let shown = Shown(size: CGSize(width: 300, height: 200)) {
            ArxPage { ForEach(0..<30, id: \.self) { ArxButton(label: "B\($0)") } }
        }
        let stage = shown.stage
        try await shown.until("the page can be scrolled") { (stage.all.first as? PageModel)?.end ?? 0 > 500 }
        stage.turn(1)
        stage.turn(20)
        #expect(stage.focused?.id == "b20")
        try await shown.until("it is on the screen") { stage.focused?.place(of: 0).map { $0.minY >= 0 && $0.maxY <= 200 } ?? false }
        // From nothing, the first one that is still on the screen
        stage.scopes[0].focus = nil
        stage.turn(1)
        #expect(stage.focused?.place(of: 0).map { $0.midY > 0 && $0.midY < 200 } == true)
    }

    struct Rooms: View {
        @Bindable var state: State
        var body: some View {
            ArxPage {
                ArxCarousel(label: "Rooms", chosen: $state.page) {
                    ArxCarouselPage("Kitchen") { ArxToggle(label: "Light") }
                    ArxCarouselPage("Attic") { ArxToggle(label: "Fan") }
                }
                ArxAccordion(label: "First", open: $state.opened[0]) { ArxSlider(label: "One") }
                ArxAccordion(label: "Second", open: $state.opened[1]) { ArxSlider(label: "Two") }
            }
        }
    }

    @Test func carouselAndAccordionHoldOthers() async throws {
        let shown = Shown(size: CGSize(width: 390, height: 600)) { Rooms(state: state) }, stage = shown.stage
        try await shown.until("it is there") { ids(shown) == ["rooms", "light", "fan", "first", "one", "second"] }
        #expect(stage.registry.operate("rooms", .move(1)) == .done && state.page == 1)
        state.page = 0
        try await shown.until("the carousel follows") { (stage.component("rooms") as? CarouselModel)?.now == 0 }
        if let second = stage.component("second") { stage.tap(second) }
        #expect(state.opened == [false, true])      // Also the one that was closed by it
        #expect(ids(shown) == ["rooms", "light", "fan", "first", "second", "two"])
    }

    @Test func aPageFromDataIsDrawn() async throws {
        let page = try #require(try Catalogue.pages().first { $0["name"] == "lamp" })
        let stage = Stage(), options = try #require(page["options"]?.list)
        let made = try #require(try Factory.page(options, on: stage))
        let host = NSHostingView(rootView: StageView(stage) { ComponentView(made) }.frame(width: 390, height: 600))
        host.frame = CGRect(x: 0, y: 0, width: 390, height: 600)
        let window = UnseenWindow(host)
        for _ in 0..<200 where stage.component("save")?.frame == nil {
            host.layoutSubtreeIfNeeded()
            try await Task.sleep(for: .milliseconds(5))
        }
        #expect((stage.component("save")?.frame?.width ?? 0) > 40)
        #expect(stage.registry.list().map(\.id) == ["on", "brightness", "scene", "scene-options", "save"] && stage.scopes[0].declared.isEmpty)
    }

    @Test func aStageChangesItsSkinAndKeepsItsState() async throws {
        let shown = try await lamp()
        #expect(shown.stage.registry.operate("level", .set(70)) == .done)
        shown.stage.skin = .paper
        try await shown.settle()
        #expect(state.level == 70 && ids(shown).count == 5 && shown.stage.metrics.size == CGSize(width: 390, height: 600))
    }
}
#endif
