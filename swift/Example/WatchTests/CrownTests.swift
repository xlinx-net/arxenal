import Arxenal
import XCTest

/// The crown only turns: a tap beside all controls presses, and what slides confirms at its end. The simulator turns it; how a real one feels, it can't say.
final class CrownTests: GalleryCase {
    /// About ten steps of the dial for a whole turn.
    private func turn(_ by: Double) { XCUIDevice.shared.rotateDigitalCrown(delta: by) }

    /// The mark is on the first control of the page: beyond that it doesn't go. The last one is the way back of the gallery.
    private func markTheFirst() {
        turn(0.5)
        turn(-1.5)
    }

    /// Where no control is.
    private func tapBeside() { app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.95)).tap() }

    private func percent(_ label: String) -> Int { Int(says(label).dropLast()) ?? -1 }

    /// The mark itself isn't said to anybody, so what a tap does shows where it is.
    func testTurningOnlyMovesAndATapBesideTakesAndLetsGo() {
        open("range_slider")
        markTheFirst()
        XCTAssertEqual(says("Comfort from"), "19\u{B0}", "Turning only moves the mark")
        picture("the mark")
        tapBeside()
        turn(-0.4)
        XCTAssertNotEqual(says("Comfort from"), "19\u{B0}", "Held, turning changes it")
        XCTAssertEqual(says("Comfort to"), "23\u{B0}")
        picture("held")
        let from = says("Comfort from")
        tapBeside()         // Goes on to the upper end, as a press would
        turn(0.4)
        XCTAssertEqual(says("Comfort from"), from)
        XCTAssertNotEqual(says("Comfort to"), "23\u{B0}")
        picture("the upper end")
        tapBeside()         // Lets go
        let now = [says("Comfort from"), says("Comfort to")]
        turn(-0.25)
        XCTAssertEqual([says("Comfort from"), says("Comfort to")], now)
    }

    /// Such a crown can't hold a pad down. A tap beside takes it, turning changes how much of it there is, and another tap lets go.
    func testTheCrownChangesALitPad() {
        open("cell")
        markTheFirst()
        let before = says("Kick")
        XCTAssert(before.contains("80%"), before)
        tapBeside()
        turn(-0.4)
        let after = says("Kick")
        XCTAssertNotEqual(after, before)
        picture("a pad in the hand")
        tapBeside()
        turn(0.3)
        XCTAssertEqual(says("Kick"), after, "It was let go of, and still on")
    }

    /// An envelope by the crown: to the stage, taken, and changed.
    func testTheCrownChangesAnEnvelope() {
        open("envelope")
        markTheFirst()
        XCTAssertEqual(says("Loudness, Attack"), "10 ms")
        tapBeside()
        turn(0.5)
        XCTAssertNotEqual(says("Loudness, Attack"), "10 ms")
        XCTAssertEqual(says("Loudness, Decay"), "200 ms")
        picture("a stage in the hand")
    }

    func testASlideIsConfirmedByTheCrownAtItsEnd() {
        open("slide_to_confirm")
        markTheFirst()
        tapBeside()
        XCTAssertEqual(says("Power off"), "0%", "A press is no yes")
        turn(0.4)
        let halfway = percent("Power off")
        XCTAssert((10...90).contains(halfway), "\(halfway)")
        picture("on its way")
        tapBeside()         // Lets go before the end
        expect("Power off", says: "0%")
        tapBeside()
        turn(2)
        expect("Power off", says: "0%")
        turn(0.3)
        XCTAssertEqual(says("Power off"), "0%", "It was confirmed, and what goes on of the turning begins nothing new")
        picture("at its end")
    }

    /// Something has to be held, and the crown can't be pressed. A finger can hold it.
    /// It can't hold anything for long, so a tap beside asks, and another one on that is the yes. Nobody has run this one yet.
    func testACrownIsAskedInPlaceOfHolding() {
        open("hold_to_confirm")
        markTheFirst()
        tapBeside()
        let again = app.buttons["Confirm: Delete the log"]
        XCTAssert(again.waitForExistence(timeout: 10))
        picture("asked")
        tapBeside()
        XCTAssert(again.waitForNonExistence(timeout: 10))
    }

    func testAFingerHolds() {
        open("hold_to_confirm")
        let one = thing("Delete the log")
        one.press(forDuration: 0.4)
        expect(words: "Hold until it is full")
        one.press(forDuration: 2.5)
        XCTAssert(app.staticTexts["Hold until it is full"].waitForNonExistence(timeout: 10))
    }

    /// A page that scrolls doesn't keep the crown, also not after a finger scrolled it.
    func testTheCrownIsStillTheDialAfterATouch() {
        open("page")
        thing("Brightness").coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.2)).press(forDuration: 0.05, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.05)))
        markTheFirst()
        picture("the mark after a touch")
        thing("Lamp").tap()         // A title is beside all controls
        expect("On", says: "0")
    }

    /// It is alone there, so turning is for it at once.
    func testAListFollowsTheCrown() {
        open("chooser")
        app.buttons["Go to"].tap()
        expect("Go to", says: "Living room")
        turn(1.5)
        expect("Go to", says: "Forget all")
        picture("list")
        turn(-1.5)
        expect("Go to", says: "Living room")
    }

    /// A watch has its own way to enter text, and a tap opens it: for words, for a password and for boxes.
    func testATapOpensTheInputOfTheSystem() {
        for (page, name) in [("text_field", "Room"), ("secret_field", "Password"), ("code_field", "Pairing code"), ("hex_field", "Address")] {
            open(page)
            picture("\(page) at rest")
            let field = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@ AND (elementType == %d OR elementType == %d)", name, XCUIElement.ElementType.textField.rawValue, XCUIElement.ElementType.secureTextField.rawValue)).firstMatch
            if field.exists { field.tap() } else { thing(name).coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.75)).tap() }
            XCTAssert(app.buttons["Done"].waitForExistence(timeout: 10), "\(page) opens nothing")
            picture("\(page) typing")
        }
    }

    /// Whatever scrolls takes the crown of a watch. Nothing may, as far as the dial goes: to the end of a long page and back, over a text field with its letters, too.
    func testTheDialGoesAllTheWayThroughALongPage() {
        open("form")
        turn(6)
        XCTAssert(app.buttons["Save"].wait(for: \.isHittable, toEqual: true, timeout: 10), "At the end of the page")
        picture("the end of a page")
        turn(-8)
        XCTAssert(thing("Pump").wait(for: \.isHittable, toEqual: true, timeout: 10), "And back at its beginning")
        picture("its beginning")
    }

    func testAFingerScrollsAndThrowsAPage() {
        open("form")
        app.swipeUp(velocity: .fast)
        app.swipeUp(velocity: .fast)
        XCTAssert(app.buttons["Save"].wait(for: \.isHittable, toEqual: true, timeout: 10))
        app.swipeDown(velocity: .fast)
        app.swipeDown(velocity: .fast)
        XCTAssert(thing("Pump").wait(for: \.isHittable, toEqual: true, timeout: 10))
        app.buttons["All components"].tap()
        XCTAssert(app.staticTexts["Layout"].waitForExistence(timeout: 10))
    }

    func testAPageScrollsUnderASlider() {
        open("form")
        let one = thing("Level"), y = one.frame.minY
        one.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.7)).press(forDuration: 0.05, thenDragTo: one.coordinate(withNormalizedOffset: CGVector(dx: 0.52, dy: -1.5)))
        XCTAssertLessThan(one.frame.minY, y - 20, "The page moved")
        XCTAssertEqual(says("Level"), "60%", "The slider didn't")
        one.coordinate(withNormalizedOffset: CGVector(dx: 0.6, dy: 0.75)).press(forDuration: 0.05, thenDragTo: one.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.75)))
        XCTAssertGreaterThan(percent("Level"), 70)
    }
}
