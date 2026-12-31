import Arxenal
import XCTest

/// Keys that bend, surfaces, an editor for notes and playing cards under fingers. Nobody has run these yet: see README.md, "Tried in a simulator".
final class SurfaceTests: GalleryCase {
    private func begins(_ words: String, file: StaticString = #filePath, line: UInt = #line) -> XCUIElement {
        let one = app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", words)).firstMatch
        XCTAssert(one.waitForExistence(timeout: 10), "Nothing begins with \(words)", file: file, line: line)
        return one
    }
    /// All that the system would read out here.
    private var everything: String { app.descendants(matching: .any).allElementsBoundByIndex.map { "\($0.label) \($0.value ?? "") \($0.identifier)" }.joined(separator: "\n") }

    /// Each finger is a note of its own that bends by itself, and each ends.
    func testTwoFingersBendTwoNotes() {
        open("mpe_keys")
        begins("Keybed:").pinch(withScale: 2.5, velocity: 1)
        expect(words: "Most at once")
        let said = everything
        XCTAssertNotNil(said.firstMatch(of: #/Most at once\D*([2-9])/#), said)
        XCTAssertNotNil(said.firstMatch(of: #/Sounding\D*0/#), said)
        XCTAssertNil(said.firstMatch(of: #/Bent by\D*0\.0/#), said)
        picture("two bends")
    }

    /// A finger that stays is told of as long as it does. A simulator has no force, so nobody knows it, and that isn't 0.
    func testAPressureThatNobodyKnows() {
        open("mpe_keys")
        let keys = begins("Keybed:"), from = keys.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.8)), said = expectation(description: "while it is down")
        Task { @MainActor in
            try? await Task.sleep(for: .seconds(1))
            XCTAssertFalse(self.everything.contains("Pressure 0%"))
            said.fulfill()
        }
        from.press(forDuration: 0.1, thenDragTo: keys.coordinate(withNormalizedOffset: CGVector(dx: 0.6, dy: 0.8)), withVelocity: .slow, thenHoldForDuration: 2)
        wait(for: [said], timeout: 10)
        picture("nobody knows how hard")
    }

    func testPadsAndFadersOfASurface() {
        open("xyz_surface")
        begins("Pads:").pinch(withScale: 2, velocity: 1)
        XCTAssertNotNil(everything.firstMatch(of: #/Most at once\D*([2-9])/#))
        let hall = thing("Hall"), before = says("Hall")
        XCTAssertEqual(before, "70%")
        hall.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.3)).press(forDuration: 0.05, thenDragTo: hall.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.8)), withVelocity: .slow, thenHoldForDuration: 0.1)
        XCTAssertLessThan(Int(says("Hall").dropLast()) ?? 100, 40)
        XCTAssertEqual(says("Echo"), "25%", "Only the one under the finger")
        picture("a surface")
    }

    func testAPuckAndASpring() {
        open("xy_field")
        let field = begins("Timbre:"), before = field.label
        field.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.3)).press(forDuration: 0.05, thenDragTo: field.coordinate(withNormalizedOffset: CGVector(dx: 0.6, dy: 0.2)), withVelocity: .slow, thenHoldForDuration: 0.1)
        XCTAssertNotEqual(begins("Timbre:").label, before)
        app.swipeUp()
        let bend = begins("Bend:"), rest = bend.label
        bend.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).press(forDuration: 0.05, thenDragTo: bend.coordinate(withNormalizedOffset: CGVector(dx: 0.8, dy: 0.2)))
        XCTAssertEqual(begins("Bend:").label, rest, "It springs back")
        picture("pucks")
    }

    /// Several notes go with the one that is dragged, and keep their distances.
    func testSeveralNotesGoTogether() {
        open("piano_roll")
        app.swipeUp()
        let one = thing("Lead, D#3, beat 2.00, 0.50 long"), from = one.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
        from.press(forDuration: 0.05, thenDragTo: from.withOffset(CGVector(dx: 45, dy: 0)), withVelocity: .slow, thenHoldForDuration: 0.1)
        XCTAssertFalse(app.descendants(matching: .any)["Lead, D#3, beat 2.00, 0.50 long"].exists)
        XCTAssertFalse(app.descendants(matching: .any)["Lead, G3, beat 2.50, 1.00 long"].exists, "It is selected with it")
        XCTAssert(app.descendants(matching: .any)["Lead, C3, beat 1.00, 1.00 long"].exists, "And this one isn't")
        picture("several notes")
    }

    /// A card that is played goes, and a drawn one comes. The ones that lie face down are never named, to nobody.
    func testATableOfCards() {
        open("card_pile")
        let hand = begins("Hand"), card = app.descendants(matching: .any).matching(NSPredicate(format: "label ENDSWITH %@", "face up")).firstMatch
        XCTAssert(card.waitForExistence(timeout: 10))
        let played = card.label
        card.coordinate(withNormalizedOffset: CGVector(dx: 0.1, dy: 0.5)).tap()
        expect(words: "Played: 1 card")
        XCTAssertFalse(hand.descendants(matching: .any)[played].exists)
        begins("Stock: 48 cards").tap()
        expect(words: "Stock: 47 cards, face down")
        picture("a table")
        open("playing_card")
        XCTAssert(begins("Trump").label == "Trump: a card, face down")
        for secret in ["Seven of", "7D"] { XCTAssertFalse(everything.contains(secret), secret) }
    }

    /// Who slides off takes the press back.
    func testAFingerThatSlidesOffPressesNothing() {
        open("card_pile")
        let stock = begins("Stock: 48 cards"), from = stock.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
        from.press(forDuration: 0.1, thenDragTo: from.withOffset(CGVector(dx: 0, dy: 330)))
        XCTAssertEqual(begins("Stock").label, "Stock: 48 cards, face down")
    }
}
