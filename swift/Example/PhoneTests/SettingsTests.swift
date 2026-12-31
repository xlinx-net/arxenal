import Arxenal
import XCTest

/// What somebody set for their eyes, their language or their hands.
final class SettingsTests: GalleryCase {
    private static let largest = ["-UIPreferredContentSizeCategoryName", "UICTContentSizeCategoryAccessibilityXXXL"]
    /// Every text the other way around, as the pseudo-language of Xcode does.
    private static let rightToLeft = ["-NSForceRightToLeftWritingDirection", "YES", "-AppleTextDirection", "YES"]

    private func begin(_ page: String, _ more: [String]) {
        app.launchArguments = ["-component", page] + more
        app.launch()
    }

    func testRightToLeft() {
        for page in ["slider", "slide_to_confirm", "row", "range_slider", "progress", "tree", "ipv4_field", "bar_chart", "drawer", "level_meter", "range_bar", "gradient_field", "channels", "thermometer", "calendar", "pager", "carousel", "breadcrumb"] {
            begin(page, Self.rightToLeft)
            _ = app.wait(for: .runningForeground, timeout: 30)
            if page == "drawer" { app.buttons["Places"].tap() }
            picture("rtl \(page)")
        }
    }

    /// The handle is under the finger, whichever way the language goes.
    func testAFingerInALanguageFromTheRight() {
        begin("slider", Self.rightToLeft)
        let one = thing("Volume")
        for x in [0.75, 0.25] {
            one.coordinate(withNormalizedOffset: CGVector(dx: x, dy: 0.75)).tap()
            let now = Double(says("Volume").dropLast()) ?? 0
            XCTAssertEqual(now, x * 100, accuracy: 6)
        }
        picture("a quarter")
        begin("slide_to_confirm", Self.rightToLeft)
        let slide = thing("Power off")
        slide.coordinate(withNormalizedOffset: CGVector(dx: 0.08, dy: 0.5)).press(forDuration: 0.05, thenDragTo: slide.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)))
        expect(words: "Slide it all the way")
    }

    func testTheLargestText() {
        for page in ["button", "slider", "form", "dialog"] {
            begin(page, Self.largest)
            _ = app.wait(for: .runningForeground, timeout: 30)
            if page == "dialog" {
                app.buttons["Delete"].tap()
                XCTAssert(app.buttons["Keep"].waitForExistence(timeout: 10))
                XCTAssert(app.windows.firstMatch.frame.contains(app.buttons["Keep"].frame))
            }
            picture("largest \(page)")
        }
    }
}
