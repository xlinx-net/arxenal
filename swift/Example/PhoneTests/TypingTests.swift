import Arxenal
import XCTest

/// Letters from the keyboard on the screen, and from the clipboard.
final class TypingTests: GalleryCase {
    private var keyboard: XCUIElement { app.keyboards.firstMatch }

    /// The keyboard is there, and its lesson for who sees it for the first time is over.
    private func waitForKeys(file: StaticString = #filePath, line: UInt = #line) {
        XCTAssert(keyboard.waitForExistence(timeout: 10), "No keyboard", file: file, line: line)
        let lesson = app.buttons["Continue"].firstMatch
        if lesson.exists { lesson.tap() }
        // It slides in
let isThere = NSPredicate { [app] _, _ in MainActor.assumeIsolated { app.keyboards.firstMatch.frame.maxY <= app.frame.maxY } }
        XCTAssertEqual(XCTWaiter().wait(for: [XCTNSPredicateExpectation(predicate: isThere, object: nil)], timeout: 10), .completed, "The keyboard doesn't come", file: file, line: line)
    }

    /// The text field of the system in the field with this label.
    private func text(_ label: String, file: StaticString = #filePath, line: UInt = #line) -> XCUIElement {
        let one = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@ AND (elementType == %d OR elementType == %d OR elementType == %d)", label,
                                                                             XCUIElement.ElementType.textField.rawValue, XCUIElement.ElementType.secureTextField.rawValue, XCUIElement.ElementType.searchField.rawValue)).firstMatch
        XCTAssert(one.waitForExistence(timeout: 10), "No text field \(label)", file: file, line: line)
        return one
    }

    private func clear(_ one: XCUIElement) {
        let many = (one.value as? String ?? "").count
        one.coordinate(withNormalizedOffset: CGVector(dx: 0.97, dy: 0.5)).tap()
        app.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: many))
    }

    /// Pastes with the menu of the field.
    private func paste(into one: XCUIElement) {
        one.press(forDuration: 1.2)
        let item = app.menuItems["Paste"].firstMatch
        if !item.waitForExistence(timeout: 3) { one.tap() }
        XCTAssert(item.waitForExistence(timeout: 10), "The menu has no Paste")
        item.tap()
    }

    func testTextAndMail() {
        open("text_field")
        let mail = text("Mail")
        mail.tap()
        waitForKeys()
        XCTAssert(keyboard.keys["@"].exists, "The keyboard for mail")
        app.typeText("ada@home.example")
        XCTAssertEqual(mail.value as? String, "ada@home.example")
        XCTAssertFalse(mail.frame.intersects(keyboard.frame), "The keyboard doesn't cover it")
        picture("mail")
    }

    func testAPasswordStaysHidden() {
        open("secret_field")
        let one = text("New password")
        one.tap()
        app.typeText("correct horse")
        XCTAssertFalse((one.value as? String ?? "").contains("horse"))
        XCTAssertFalse(app.debugDescription.contains("hunter2"))
        picture("password")
    }

    func testASearchNarrowsTheList() {
        open("search_field")
        let one = text("Find")
        clear(one)
        app.typeText("kit")
        expect("Go to", says: "Kitchen")
        picture("search")
    }

    func testAHost() {
        open("host_field")
        let one = text("Broker")
        clear(one)
        app.typeText("nas.")
        expect(words: "Not a host")
        app.typeText("local")
        XCTAssertEqual(one.value as? String, "nas.local")
    }

    /// The field that hears these keys is hidden from who can't see it, as the boxes say it all. So they are pressed, one by one.
    private func press(_ keys: String) {
        for key in keys {
            let one = keyboard.keys[String(key)].firstMatch
            if !one.exists { keyboard.keys[key.isNumber ? "numbers" : "letters"].firstMatch.tap() }
            XCTAssert(one.waitForExistence(timeout: 10), "No key \(key)")
            one.tap()
        }
    }

    func testACodeAndBytes() {
        open("code_field")
        thing("Key").tap()
        waitForKeys()
        press("ab12")
        XCTAssert(keyboard.waitForNonExistence(timeout: 10), "A whole code puts the keyboard away")
        expect("Key", says: "AB12")
        open("hex_field")
        thing("Address").coordinate(withNormalizedOffset: CGVector(dx: 0.36, dy: 0.7)).tap()        // Its first byte
        waitForKeys()
        press("ff")
        XCTAssert(says("Address").lowercased().hasPrefix("ff"), says("Address"))
        picture("bytes")
    }

    /// Once it was emptied, a tap in a field still has to reach it. It went beside it, and put the keyboard away.
    func testAFieldThatWasEmptiedIsStillThere() {
        open("text_field")
        let one = text("Room")
        clear(one)
        one.press(forDuration: 1.2)
        for x in [0.1, 0.5, 0.9] {
            one.coordinate(withNormalizedOffset: CGVector(dx: x, dy: 0.5)).tap()
            XCTAssertFalse(keyboard.waitForNonExistence(timeout: 1))
        }
    }

    func testArrowsTurnAPartOfAnAddress() {
        open("ipv4_field")
        thing("Address").coordinate(withNormalizedOffset: CGVector(dx: 0.74, dy: 0.7)).tap()
        let before = says("Address")
        app.typeKey(.upArrow, modifierFlags: [])
        app.typeKey(.upArrow, modifierFlags: [])
        XCTAssertNotEqual(says("Address"), before)
    }

    func testTags() {
        open("tag_field")
        app.buttons["Add"].firstMatch.tap()
        waitForKeys()
        app.typeText("Swing,")
        expect(words: "Swing")
        picture("tags")
    }

    /// Nothing that a person types into may be below the keyboard.
    func testTheKeyboardCoversNoFieldAtTheEndOfAForm() {
        open("form")
        let one = text("Broker")
        one.tap()
        waitForKeys()
        XCTAssertLessThan(one.frame.maxY, keyboard.frame.minY - 40, "All of its box is there, also above the bar over the keys")
        picture("form with the keyboard")
        app.typeText("\n")
        XCTAssert(keyboard.waitForNonExistence(timeout: 10))
        thing("Code").tap()
        waitForKeys()
        XCTAssertLessThan(thing("Code").frame.maxY, keyboard.frame.minY - 40)
        picture("code with the keyboard")
    }

    /// Nothing gets smaller because there is less room for a while.
    func testNothingShrinksWhenTheKeyboardComes() {
        XCUIDevice.shared.orientation = .landscapeLeft
        defer { XCUIDevice.shared.orientation = .portrait }
        open("text_field")
        let one = text("Mail"), high = one.frame.height
        one.tap()
        waitForKeys()
        XCTAssertEqual(one.frame.height, high, accuracy: 1)
        XCTAssertLessThan(one.frame.maxY, keyboard.frame.minY)
        picture("landscape")
    }

    func testAPartOfAnAddressIsTurnedByAFinger() {
        open("ipv4_field")
        XCTAssertEqual(says("Address"), "192.168.1.10")
        let one = thing("Address")
        one.coordinate(withNormalizedOffset: CGVector(dx: 0.74, dy: 0.7)).tap()
        picture("held")
        one.coordinate(withNormalizedOffset: CGVector(dx: 0.74, dy: 0.7)).press(forDuration: 0.05, thenDragTo: one.coordinate(withNormalizedOffset: CGVector(dx: 0.74, dy: -0.4)))
        XCTAssertNotEqual(says("Address"), "192.168.1.10")
        XCTAssert(says("Address").hasPrefix("192.168.1."), says("Address"))
    }

    // MARK: The clipboard

    func testPastingIsAllOrNothing() {
        for (text, isHost) in [("printer.local", true), ("not a host", false)] {
            open("host_field", "-clipboard", text)
            let one = self.text("Broker")
            clear(one)
            paste(into: one)
            if isHost { expect("Broker field", one, says: text) } else {
                expect(words: "Not a host")
                XCTAssertNotEqual(one.value as? String, text)
            }
            picture("pasted \(text)")
        }
    }

    /// With the keys of a real keyboard, the parts of an address take a paste, too.
    func testPastingIntoAnAddressWithKeys() {
        for (text, now) in [("10.0.0.7", "10.0.0.7" as String?), ("10.0.0.7/24", nil)] {
            open("ipv4_field", "-clipboard", text)
            thing("Address").coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.7)).tap()
            // The simulator loses the first of these at times, before the app hears of it
            let before = says("Address")
            for _ in 0..<4 where says("Address") == before {
                app.typeKey("v", modifierFlags: .command)
                _ = thing("Address").wait(for: \.label, toEqual: "", timeout: 1)
            }
            if let now { expect("Address", thing("Address"), says: now) } else {
                expect(words: "Not an IPv4 address")
                XCTAssert(says("Address").contains(".168.1.10"), says("Address"))
            }
        }
    }

    private func expect(_ what: String, _ one: XCUIElement, says: String, file: StaticString = #filePath, line: UInt = #line) {
        let so = XCTNSPredicateExpectation(predicate: NSPredicate(format: "value == %@", says), object: one)
        XCTAssertEqual(XCTWaiter().wait(for: [so], timeout: 10), .completed, "\(what) says \(one.value ?? "nothing")", file: file, line: line)
    }
}
