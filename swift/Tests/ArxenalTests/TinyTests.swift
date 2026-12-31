import SwiftUI
import Testing
@testable import Arxenal

/// A stage of less than 128 points on its short side has a layout of its own.
@MainActor @Suite struct TinyTests {
    @Test func tinyScreensHaveTheirOwnSizes() {
        let small = Metrics(size: CGSize(width: 128, height: 64)), round = Metrics(size: CGSize(width: 100, height: 100), shape: .round)
        #expect(small.tiny && round.tiny && !Metrics(size: CGSize(width: 128, height: 200)).tiny)
        #expect(small.control(.small) == 14 && small.control(.medium) == 16 && small.control(.large) == 22 && small.gap == 3 && small.pad == 4)
        #expect(small.column == 120 && round.column == 76 && Metrics(size: CGSize(width: 500, height: 20)).control(.medium) == 12)
        for skin in Skin.all {
            let theme = Theme(skin: skin, metrics: small)
            #expect(theme.stroke == 1 && theme.edge == 0 && theme.cardRadius <= 2 && theme.fontSize(.display) < 16)
        }
    }

    #if os(macOS)
    private func shown(_ size: CGSize = CGSize(width: 128, height: 64), _ shape: ScreenShape = .rectangle, @ViewBuilder _ content: @escaping () -> some View) async throws -> Shown {
        let shown = Shown(size: size, shape: shape, skin: .ink, content: content)
        try await shown.until("it is there") { !shown.stage.all.isEmpty }
        try await shown.settle()
        return shown
    }

    /// Whether all of these places of a component are on the screen.
    private func fits(_ shown: Shown, _ one: Component) -> Bool {
        let screen = CGRect(origin: .zero, size: shown.stage.metrics.size).insetBy(dx: -0.5, dy: -0.5)
        if shown.stage.metrics.round, one is KeypadModel {         // Not even a corner is cut
            let middle = CGPoint(x: screen.midX, y: screen.midY)
            for place in one.stopFrames.values where hypot(place.midX - middle.x, place.midY - middle.y) > 46 { return false }
        }
        return !one.stopFrames.isEmpty && one.stopFrames.values.allSatisfy(screen.contains)
    }

    @Test func whatIsAWholeScreenFits() async throws {
        for (size, shape) in [(CGSize(width: 128, height: 64), .rectangle), (CGSize(width: 120, height: 120), .rectangle), (CGSize(width: 100, height: 100), .round)] as [(CGSize, ScreenShape)] {
            let keys = try await shown(size, shape) { ArxPage(centered: true) { ArxKeypad(label: "Code") } }
            #expect(fits(keys, try #require(keys.stage.component("code"))), "\(size)")
            let time = try await shown(size, shape) { ArxPage(centered: true) { ArxTimePicker(hour: 6, minute: 45) } }
            #expect(fits(time, try #require(time.stage.component("time"))), "\(size)")
            let days = try await shown(size, shape) { ArxPage(centered: true) { ArxCalendar() } }
            #expect(fits(days, try #require(days.stage.component("calendar"))), "\(size)")
            let song = try await shown(size, shape) {
                ArxNowPlaying(title: "Night Drive", artist: "Lanterns", seconds: 230, at: 84, onSeek: { _ in }, transport: TransportOptions(onPrevious: {}, onNext: {}))
            }
            let playing = try #require(song.stage.component("player-position") as? NowPlayingModel)
            #expect(fits(song, playing) && fits(song, playing.transport), "\(size)")
            let asked = try await shown(size, shape) { ArxPage { ArxButton(label: "Ask") } }
            let dialog = asked.stage.dialog(DialogOptions(title: "Delete it?", icon: .trash, buttons: [DialogButton(label: "No"), DialogButton(label: "Yes")]))
            try await asked.until("it is drawn") { dialog.children.allSatisfy { !$0.stopFrames.isEmpty } }
            #expect(dialog.children.allSatisfy { fits(asked, $0) }, "\(size)")
        }
    }

    @Test func everythingCanBeUsedOnIt() async throws {
        let screen = try await shown {
            ArxPage {
                ArxToggle(label: "Fan", width: .fill)
                ArxSlider(SliderOptions(label: "Level", value: 40, unit: "%"))
                ArxSelect(label: "Mode", choices: ["Day", "Night"])
            }
        }
        let stage = screen.stage
        #expect((stage.component("fan")?.frame?.height ?? 99) <= 16)
        for _ in 0..<2 { stage.press() }
        #expect((stage.component("fan") as? ToggleModel)?.isOn == true)
        stage.turn(1)
        stage.press()
        stage.turn(5)
        stage.press()
        #expect((stage.component("level") as? SliderModel)?.value == 45)
        stage.turn(1)
        stage.press()
        stage.turn(1)
        stage.press()
        #expect((stage.component("mode") as? SelectModel)?.chosen == 1 && !stage.isCovered)
        try await screen.until("the dial brought it into view") { fits(screen, stage.component("mode") ?? PageModel()) }
    }
    #endif
}
