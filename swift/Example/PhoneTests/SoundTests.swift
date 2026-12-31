import Arxenal
import XCTest

/// Faders, keys, handles and pads under fingers, and what can't be undone while the app is busy or for who has no finger.
final class SoundTests: GalleryCase {
    /// What begins with this: a label that says more than a name.
    private func begins(_ words: String, file: StaticString = #filePath, line: UInt = #line) -> XCUIElement {
        let one = app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", words)).firstMatch
        XCTAssert(one.waitForExistence(timeout: 10), "Nothing begins with \(words)", file: file, line: line)
        return one
    }
    private func number(_ label: String) -> Double { Double(says(label).split(separator: " ").first ?? "") ?? .nan }

    func testAFaderFollowsAFingerAndASpringGoesBack() {
        open("fader")
        XCTAssertEqual(says("Main"), "-6 dB")
        let main = thing("Main")
        main.coordinate(withNormalizedOffset: CGVector(dx: 0.35, dy: 0.45)).press(forDuration: 0.05, thenDragTo: main.coordinate(withNormalizedOffset: CGVector(dx: 0.35, dy: 0.75)), withVelocity: .slow, thenHoldForDuration: 0.1)
        XCTAssertLessThan(number("Main"), -10)
        let bend = thing("Bend")
        bend.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).press(forDuration: 0.05, thenDragTo: bend.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.2)))
        expect("Bend", says: "0.00 st")
        picture("faders")
    }

    /// Each finger has a note of its own, and each note that began ends.
    func testTwoFingersPlayTwoKeys() {
        open("keys")
        begins("Keys:").pinch(withScale: 2, velocity: 1)
        expect(words: "Most at once")
        let said = app.descendants(matching: .any).allElementsBoundByIndex.map { "\($0.label) \($0.value ?? "")" }.joined(separator: "\n")
        XCTAssertNotNil(said.firstMatch(of: #/Most at once\D*([2-9])/#), said)
        XCTAssertNotNil(said.firstMatch(of: #/Sounding\D*0/#), said)
        picture("two keys")
    }

    func testAHandleOfAnEnvelope() {
        open("envelope")
        let handle = thing("Loudness, Decay")
        XCTAssertEqual(says("Loudness, Decay"), "200 ms")
        let from = handle.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
        from.press(forDuration: 0.05, thenDragTo: from.withOffset(CGVector(dx: -30, dy: 0)), withVelocity: .slow, thenHoldForDuration: 0.1)
        XCTAssertLessThan(number("Loudness, Decay"), 150)
        XCTAssertEqual(says("Loudness, Attack"), "10 ms", "Only the one under the finger")
        picture("an envelope")
    }

    /// Two hands: one holds the pad, the other turns. Then it was no tap.
    func testAPadThatIsHeldWhileTheDialTurns() {
        open("cell", "-turns", "3")
        let before = says("Snare")
        thing("Snare").press(forDuration: 1.5)
        let after = says("Snare")
        XCTAssert(before.contains("40%") && after.contains("55%"), "\(before), then \(after)")
        XCTAssertFalse(thing("Snare").isSelected, "It wasn't switched on")
        picture("a pad and a dial")
    }

    /// What counts is how long the finger was down, and not how long it took until the app had time for it.
    func testAShortTapOnABusyAppConfirmsNothing() {
        open("hold_to_confirm", "-stall", "4000")
        thing("Delete the log").press(forDuration: 0.1)
        expect(words: "Hold until it is full")
        picture("a tap while it was busy")
    }

    /// Who can only activate things is asked once more, by a button that says what it will do.
    func testAnActivationTakesTwoSteps() {
        open("hold_to_confirm", "-activates", "Delete the log")
        _ = thing("Delete the log")
        let again = app.buttons["Confirm: Delete the log"]
        XCTAssertFalse(again.exists)
        app.buttons["Activate"].tap()
        XCTAssert(again.waitForExistence(timeout: 10))
        picture("asked once more")
        XCTAssert(again.exists, "No time ends it")
        again.tap()
        XCTAssert(again.waitForNonExistence(timeout: 10))
    }
}
