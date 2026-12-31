import SwiftUI
import Testing
@testable import Arxenal

/// What only showed in the simulator of an iPhone, as far as a model can say it. The rest is in `Example/PhoneTests`.
@MainActor @Suite struct WhatThePhoneSaidTests {
    @Test func anArrowIsNoLetter() {
        let stage = Stage(), field = stage.add(Ipv4FieldModel(Ipv4FieldOptions(label: "Router", value: "192.168.1.10")))
        stage.focus(field, stop: 3, hold: true)
        for key in ["\u{F700}", "\u{F703}", "\r", "\u{1B}"] as [Character] { #expect(!stage.typed(key)) }
        #expect(field.refused == nil && field.value == "192.168.1.10")
        #expect(stage.typed("7") && field.value == "192.168.1.7")
    }

    @Test func bytesShowWhileTheyAreTyped() {
        let stage = Stage(), field = stage.add(HexFieldModel(HexFieldOptions(label: "Address", value: "3f42a10c", separator: ":")))
        field.openKeys(at: 0)
        field.keys.hasSystem = true
        var caret = 0
        field.takeKey("f", caret: &caret)
        field.takeKey("e", caret: &caret)
        field.takeKey("0", caret: &caret)
        field.reached(caret: caret)
        #expect(field.pieces(open: true).filter { !$0.parts.isEmpty }.map(\.text) == ["fe", "02", "a1", "0c"])
        #expect(stage.focusedStop == 1)
        #expect(field.value == "3f:42:a1:0c")       // Nothing counts before it is done
        field.keys.hasSystem = false
        #expect(field.pieces(open: true).first?.text == "3f")
    }

    @Test func theMarkGoesAlongTheBoxesOfACode() {
        let stage = Stage(), field = stage.add(CodeFieldModel(CodeFieldOptions(label: "Key", digits: 4)))
        field.openKeys(at: 0)
        field.keys.hasSystem = true
        field.reached(caret: 2)
        #expect(stage.focusedStop == 2)
        field.reached(caret: 4)
        #expect(stage.focusedStop == 3)
    }

    @Test func aKeyboardMakesNothingSmaller() {
        let whole = CGSize(width: 874, height: 381)
        var metrics = Metrics(size: whole)
        let before = (metrics.scale, metrics.side, metrics.tiny, metrics.control(.medium))
        (metrics.beforeKeys, metrics.size) = (whole, CGSize(width: 874, height: 110))
        #expect((metrics.scale, metrics.side, metrics.tiny, metrics.control(.medium)) == before)
    }

    @Test func aPageShowsAllOfWhatIsTypedInto() {
        let stage = Stage(), page = stage.add(PageModel()), field = page.add(TextFieldModel(TextFieldOptions(label: "Mail")))
        page.frame = CGRect(x: 0, y: 0, width: 390, height: 300)
        page.end = 500
        field.frame = CGRect(x: 0, y: 200, width: 390, height: 60)
        page.show(all: field, stop: 0)
        #expect(page.request == nil)        // All of it is there
        field.frame = CGRect(x: 0, y: 270, width: 390, height: 60)
        page.show(all: field, stop: 0)
        #expect(abs((page.request?.y ?? 0) - 30 - stage.metrics.gap) < 0.001, "\(String(describing: page.request))")
    }

    #if os(macOS)
    @Test func numbersGoTheSameWayInEveryLanguage() async throws {
        let shown = Shown(size: CGSize(width: 390, height: 700)) {
            ArxPage {
                ArxIpv4Field(Ipv4FieldOptions(label: "Router", value: "192.168.1.10"))
                ArxDateField(DateFieldOptions(label: "Day", value: "2026-12-28"))
                ArxCodeField(CodeFieldOptions(label: "Code", value: "4829", digits: 4))
                ArxPinPad(label: "Door")
                ArxTransport(TransportOptions(playing: true, onPrevious: {}, onNext: {}))
                ArxSegmented(label: "View", choices: ["Day", "Week"])
            }
            .environment(\.layoutDirection, .rightToLeft)
        }
        let stage = shown.stage
        try await shown.until("it is there") { stage.component("player")?.stopFrames.count == 3 && stage.component("view")?.stopFrames.count == 2 }
        func isInOrder(_ id: String, _ stops: Range<Int>) -> Bool {
            let places = stops.compactMap { stage.component(id)?.stopFrames[$0]?.midX }
            return places.count == stops.count && zip(places, places.dropFirst()).allSatisfy { $0 < $1 }
        }
        for (id, stops) in [("router", 0..<4), ("day", 0..<3), ("code", 0..<4), ("door", 0..<3), ("player", 0..<3)] { #expect(isInOrder(id, stops), "\(id)") }
        #expect(!isInOrder("view", 0..<2), "What isn't a number is mirrored")
    }
    #endif
}
