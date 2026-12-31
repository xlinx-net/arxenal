import XCTest

/// On the chip of a Mac: for comparing one version with another, not for what a phone would take.
final class LaunchTests: GalleryCase {
    func testLaunch() {
        let options = XCTMeasureOptions()
        options.iterationCount = 5
        for page in ["button", "color_picker", "form"] {
            app.launchArguments = ["-component", page]
            let begun = Date()
            app.launch()
            print("LAUNCH \(page) \(Date().timeIntervalSince(begun))")
        }
        app.launchArguments = []
        measure(metrics: [XCTApplicationLaunchMetric()], options: options) { app.launch() }
    }

    func testScrollingTheListOfAll() {
        app.launch()
        measure(metrics: [XCTOSSignpostMetric.scrollingAndDecelerationMetric]) {
            app.swipeUp(velocity: .fast)
            app.swipeDown(velocity: .fast)
        }
    }
}
