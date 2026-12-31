import Arxenal
import XCTest

/// Every page of the gallery, looked at as VoiceOver would: that has a tree of its own, and this isn't VoiceOver itself.
///
/// `TEST_RUNNER_PAGES=slider,dial` for some of them. What an audit says is printed, page by page.
final class PageTests: GalleryCase {
    var pages: [String] { ProcessInfo.processInfo.environment["PAGES"]?.split(separator: ",").map(String.init) ?? Gallery.pages }

    override func setUp() async throws {
        try await super.setUp()
        continueAfterFailure = true
        executionTimeAllowance = 3600
    }

    private func every(_ one: any XCUIElementSnapshot) -> [any XCUIElementSnapshot] { [one] + one.children.flatMap(every) }

    /// Everything that can be used is called something, and nothing says a password or a code.
    func testEverythingHasAName() throws {
        for page in pages {
            open(page)
            XCTAssert(app.wait(for: .runningForeground, timeout: 30))
            var lines: [String] = []
            for one in every(try app.snapshot()) {
                let kind = one.elementType, value = one.value.map { "\($0)" } ?? ""
                if [.button, .switch, .slider, .textField, .secureTextField, .searchField, .toggle].contains(kind) {
                    XCTAssertFalse(one.label.isEmpty, "\(page): a \(kind.rawValue) at \(one.frame) without a name")
                    // Only tabs scroll sideways
                    if page != "tabs" { XCTAssert(one.frame.minX >= -1 && one.frame.maxX <= app.frame.maxX + 1, "\(page): \(one.label) is at \(one.frame)") }
                }
                // What somebody can change without a button has a value, and only then a kind of its own
                if kind == .other, !value.isEmpty { XCTAssertFalse(one.label.isEmpty, "\(page): \(value) at \(one.frame) has no name") }
                XCTAssertFalse((one.label + value).contains("hunter2"), "\(page) says the password")
                if !one.label.isEmpty || !value.isEmpty { lines.append("  \(kind.rawValue) '\(one.label)' = '\(value)' \(Int(one.frame.width))x\(Int(one.frame.height)) at \(Int(one.frame.minX)),\(Int(one.frame.minY))") }
            }
            print("=== \(page)\n" + lines.joined(separator: "\n"))
        }
    }

    /// The audit that the system offers.
    func testTheAuditOfTheSystem() throws {
        for page in pages {
            open(page)
            XCTAssert(app.wait(for: .runningForeground, timeout: 30))
            try app.performAccessibilityAudit { issue in
                let one = issue.element
                print("AUDIT \(page) | \(issue.compactDescription) | \(one?.label ?? "-") | \(one.map { "\(Int($0.frame.width))x\(Int($0.frame.height)) at \(Int($0.frame.minX)),\(Int($0.frame.minY))" } ?? "-")")
                return true
            }
        }
    }
}
