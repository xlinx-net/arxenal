import Arxenal
import XCTest

/// The gallery on one of its pages, and what a hand does there.
@MainActor class GalleryCase: XCTestCase {
    let app = XCUIApplication()

    override func setUp() async throws { continueAfterFailure = false }

    /// Begins on this page. `more` are launch arguments, such as a size of the text.
    func open(_ page: String, _ more: String...) {
        app.launchArguments = ["-component", page] + more
        app.launch()
    }

    /// Whatever is called this, of any kind.
    func thing(_ label: String, file: StaticString = #filePath, line: UInt = #line) -> XCUIElement {
        let one = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", label)).firstMatch
        XCTAssert(one.waitForExistence(timeout: 10), "Nothing is called \(label)", file: file, line: line)
        return one
    }

    func says(_ label: String) -> String { thing(label).value as? String ?? "" }

    /// Waits until its value is this. How long that takes is not what is tested.
    func expect(_ label: String, says value: String, file: StaticString = #filePath, line: UInt = #line) {
        let one = thing(label), so = expectation(for: NSPredicate(format: "value == %@", value), evaluatedWith: one)
        if XCTWaiter().wait(for: [so], timeout: 10) != .completed { XCTFail("\(label) says \(one.value ?? "nothing"), not \(value)", file: file, line: line) }
    }

    /// Waits until something begins with this, wherever a page says it.
    func expect(words: String, file: StaticString = #filePath, line: UInt = #line) {
        let one = app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@ OR value CONTAINS %@", words, words)).firstMatch
        XCTAssert(one.waitForExistence(timeout: 10), "Nothing says \(words)", file: file, line: line)
    }

    /// Keeps a picture with the results of the test.
    func picture(_ name: String) {
        let one = XCTAttachment(screenshot: app.screenshot())
        one.name = name
        one.lifetime = .keepAlways
        add(one)
    }
}
