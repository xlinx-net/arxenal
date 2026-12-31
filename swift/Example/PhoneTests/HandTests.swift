import Arxenal
import XCTest

/// What a finger does, on a phone. Only one that the simulator makes: how it feels, it can't say.
final class HandTests: GalleryCase {
    // MARK: Taps

    func testATapFlipsWhatIsOnAndOff() {
        open("toggle")
        expect("Bluetooth", says: "0")
        thing("Bluetooth").tap()
        expect("Bluetooth", says: "1")
        open("checkbox")
        thing("Two eggs").tap()
        expect("Two eggs", says: "1")
        XCTAssertFalse(thing("Sold out").isEnabled)
    }

    /// What is lower than a finger is wide takes one that comes down a little beside it. The system sees to that.
    func testASmallControlTakesATapBesideIt() {
        open("chip")
        let one = thing("Quick")
        one.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: one.frame.width / 2, dy: -3)).tap()
        expect("Quick", says: "1")
    }

    func testATapPicks() {
        open("segmented")
        app.buttons["Month"].tap()
        XCTAssert(app.buttons["Month"].wait(for: \.isSelected, toEqual: true, timeout: 10))
        XCTAssertFalse(app.buttons["Week"].isSelected)
        open("radio")
        app.buttons["Large"].tap()
        XCTAssert(app.buttons["Large"].wait(for: \.isSelected, toEqual: true, timeout: 10))
    }

    // MARK: Drags

    private func drag(_ one: XCUIElement, from: CGVector, to: CGVector) {
        one.coordinate(withNormalizedOffset: from).press(forDuration: 0.05, thenDragTo: one.coordinate(withNormalizedOffset: to), withVelocity: .slow, thenHoldForDuration: 0.1)
    }

    func testASliderFollowsAFinger() {
        open("slider")
        let one = thing("Volume")
        XCTAssertEqual(says("Volume"), "40%")
        drag(one, from: CGVector(dx: 0.42, dy: 0.75), to: CGVector(dx: 0.8, dy: 0.75))
        let now = Int(says("Volume").dropLast()) ?? 0
        XCTAssert((78...88).contains(now), "\(now)")
        XCTAssertEqual(says("Balance"), "-3", "Only the one under the finger")
    }

    /// Beside its ring a dial that lets through takes no finger: what is behind it does.
    func testATapInTheMiddleOfADial() {
        open("own_scene")
        let mix = thing("Mix")
        XCTAssertEqual(says("Mix"), "20")
        mix.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        expect(words: "Behind it: 1")
        XCTAssertEqual(says("Mix"), "20")
        mix.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.04)).tap()
        expect("Mix", says: "50")
        expect(words: "Behind it: 1")
    }

    func testARangeMovesTheNearerEnd() {
        open("range_slider")
        let one = app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH 'Comfort'"))
        XCTAssert(one.firstMatch.waitForExistence(timeout: 10))
        let before = one.allElementsBoundByIndex.compactMap { $0.value as? String }
        let middle = one.firstMatch.frame.union(one.element(boundBy: one.count - 1).frame)
        let screen = app.coordinate(withNormalizedOffset: .zero)
        let y = middle.maxY - 12, left = middle.minX, wide = middle.width
        screen.withOffset(CGVector(dx: left + wide * 0.64, dy: y)).press(forDuration: 0.05, thenDragTo: screen.withOffset(CGVector(dx: left + wide * 0.9, dy: y)))
        let after = one.allElementsBoundByIndex.compactMap { $0.value as? String }
        XCTAssertEqual(before.first, after.first)
        XCTAssertNotEqual(before.last, after.last)
    }

    /// A page and a slider want the same drag: up is the page's, sideways the slider's.
    func testAPageScrollsUnderASlider() {
        open("form", "-UIPreferredContentSizeCategoryName", "UICTContentSizeCategoryAccessibilityL")
        let one = thing("Level"), y = one.frame.minY
        one.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.7)).press(forDuration: 0.05, thenDragTo: one.coordinate(withNormalizedOffset: CGVector(dx: 0.52, dy: -3)))
        XCTAssertLessThan(one.frame.minY, y - 40, "The page moved")
        XCTAssertEqual(says("Level"), "60%", "The slider didn't")
    }

    func testAListIsThrown() {
        open("list")
        let one = thing("Go to")
        XCTAssertEqual(one.value as? String, "Bathroom")
        one.swipeDown(velocity: .fast)
        expect("Go to", says: "Living room")
        one.swipeUp(velocity: .fast)
        expect("Go to", says: "Forget all")
    }

    func testAPointOnAPadAndAnItemByItsHandle() {
        open("pad")
        let one = thing("Camera")
        drag(one, from: CGVector(dx: 0.6, dy: 0.6), to: CGVector(dx: 0.4, dy: 0.4))
        picture("pad")
        open("reorder_list")
        XCTAssertEqual(says("Radio"), "1 of 4")
        let row = thing("Radio"), down = thing("Turntable")
        row.coordinate(withNormalizedOffset: CGVector(dx: 0.96, dy: 0.5)).press(forDuration: 0.1, thenDragTo: down.coordinate(withNormalizedOffset: CGVector(dx: 0.96, dy: 0.6)))
        expect("Radio", says: "3 of 4")
    }

    // MARK: What can't be undone

    func testHoldingUntilItIsFull() {
        open("hold_to_confirm")
        let one = thing("Delete the log")
        one.press(forDuration: 0.4)
        expect(words: "Hold until it is full")
        one.press(forDuration: 2.5)
        XCTAssert(app.staticTexts["Hold until it is full"].waitForNonExistence(timeout: 10), "It was held to its end")
    }

    func testSlidingToTheEnd() {
        open("slide_to_confirm")
        let one = thing("Power off")
        one.tap()
        XCTAssertEqual(says("Power off"), "0%", "A tap isn't a yes")
        drag(one, from: CGVector(dx: 0.08, dy: 0.5), to: CGVector(dx: 0.5, dy: 0.5))
        picture("slid halfway")
        drag(one, from: CGVector(dx: 0.08, dy: 0.5), to: CGVector(dx: 1.0, dy: 0.5))
        expect("Power off", says: "0%")
        picture("slid to the end")
    }

    // MARK: Over other things

    func testADialogThatCantBeLeft() {
        open("dialog")
        thing("Tide").tap()
        let stay = app.buttons["Stay"]
        XCTAssert(stay.waitForExistence(timeout: 10))
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.12)).tap()
        XCTAssertFalse(stay.waitForNonExistence(timeout: 2), "A tap beside it doesn't close it")
        XCTAssertFalse(app.buttons["Tide"].exists, "What is under it is hidden from VoiceOver")
        stay.tap()
        XCTAssert(stay.waitForNonExistence(timeout: 10))
        thing("Delete").tap()
        XCTAssert(app.buttons["Keep"].waitForExistence(timeout: 10))
        picture("dialog")
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.12)).tap()
        XCTAssert(app.buttons["Keep"].waitForNonExistence(timeout: 10), "This one can be left")
    }

    func testTheDrawer() {
        open("drawer")
        thing("Places").tap()
        let garden = app.buttons["Garden"]
        XCTAssert(garden.waitForExistence(timeout: 10))
        XCTAssert(app.buttons["Kitchen"].isSelected)
        picture("drawer")
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.95, dy: 0.5)).tap()
        XCTAssert(garden.waitForNonExistence(timeout: 10), "A tap beside it closes it")
        thing("Places").tap()
        garden.tap()
        XCTAssert(garden.waitForNonExistence(timeout: 10), "Going somewhere closes it")
    }

    func testWhatElseOpens() {
        for (page, press, there) in [("sheet", "Lamp", "Brightness"), ("popover", "Volume", "Kitchen"), ("chooser", "Go to", "Go to"), ("toast", "Archive", "Undo"), ("select", "Output", "Headphones"), ("menu", "Share", "Copy"), ("color_well", "Accent", "Accent")] {
            open(page)
            let one = page == "sheet" || page == "chooser" ? app.buttons[press].firstMatch : thing(press)
            XCTAssert(one.waitForExistence(timeout: 10))
            one.tap()
            expect(words: there)
            picture("\(page) open")
        }
    }

    // MARK: The pin pad

    func testThePinPadSaysNeitherDigitsNorTheirCount() {
        open("pin_pad")
        let before = said()
        for key in ["1", "2", "3"] { app.buttons[key].tap() }
        XCTAssertEqual(said(), before)
        picture("three digits")
    }

    private func said() -> [String] {
        app.descendants(matching: .any).allElementsBoundByIndex.map { "\($0.label)|\($0.value ?? "")" }.filter { $0 != "|" }
    }
}
