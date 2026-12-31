#if os(macOS)
import AppKit
import SwiftUI

/// The only window that a test may make. Somebody may be working at this Mac, so it is far beyond every screen, nothing brings it to the front, it never takes the keys from another program, and the program
/// of the tests can't be made the active one. What is in it is drawn, and its accessibility tree can be read, without any of that.
@MainActor final class UnseenWindow: NSWindow {
    /// What is in it takes it for the one with the keys, so that its text fields can be typed into. The system isn't asked for them.
    var hasKeys = false { didSet { if hasKeys != oldValue { NotificationCenter.default.post(name: hasKeys ? NSWindow.didBecomeKeyNotification : NSWindow.didResignKeyNotification, object: self) } } }
    /// Only for what the system does for no window that isn't there at all, such as a click. It stays beyond every screen, and behind all others.
    var mayBeThere = false

    init(_ view: NSView) {
        NSApplication.shared.setActivationPolicy(.prohibited)
        super.init(contentRect: CGRect(origin: CGPoint(x: -20_000, y: -20_000), size: view.frame.size), styleMask: .borderless, backing: .buffered, defer: false)
        isReleasedWhenClosed = false
        isExcludedFromWindowsMenu = true
        animationBehavior = .none
        contentView = view
    }

    override var isKeyWindow: Bool { hasKeys }
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
    override func makeKey() {}
    override func makeKeyAndOrderFront(_ sender: Any?) {}
    override func orderFront(_ sender: Any?) {}
    override func orderFrontRegardless() {}
    override func order(_ place: NSWindow.OrderingMode, relativeTo other: Int) { if place == .out || mayBeThere { super.order(place == .out ? .out : .below, relativeTo: 0) } }
    override func constrainFrameRect(_ frame: NSRect, to screen: NSScreen?) -> NSRect { frame }

    /// At the end of a test.
    func end() {
        hasKeys = false
        makeFirstResponder(nil)
        orderOut(nil)
        close()
    }
}
#endif
