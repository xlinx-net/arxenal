import SwiftUI

/// What a finger that is down does, and when that was, on the clock of the events of the system.
struct Finger {
    enum Phase { case came, moved, went, lost }
    /// Its own number, as long as it is down.
    var number: Int
    var phase: Phase
    /// Where it is, in the view that hears of it.
    var place: CGPoint
    var at: Duration
    /// How hard it presses, from 0 to 1. Nothing where nothing measures that, which isn't 0: most screens don't, and only on iOS the kit asks one that does.
    var pressure: Double?
    /// It is the pointer of a mouse.
    var isMouse = false

    /// From what the system says. Without a most, or where the hardware doesn't measure it, a force of 0 is only that nobody knows.
    static func pressure(force: Double, most: Double, isMeasured: Bool) -> Double? { isMeasured && most > 0 && force.isFinite ? clamp(0, force / most, 1) : nil }
}

extension View {
    /// Hears of every finger on it by itself, from when it comes down until it goes up. Where the system tells of one only, there is one.
    ///
    /// - Parameters:
    ///   - claims: It keeps them, so that no page around it scrolls. Otherwise that takes them away when it does.
    ///   - told: What each did. `lost` is one that the system took away.
    func fingers(claims: Bool = false, _ told: @escaping @MainActor (Finger) -> Void) -> some View {
        #if os(iOS)
        gesture(Touches(claims: claims, told: told))
        #elseif os(visionOS)
        modifier(ManyFingers(claims: claims, told: told))
        #else
        modifier(OneFinger(claims: claims, told: told))
        #endif
    }

    /// Tells the stage of every finger that comes and goes on it, before what is under it hears anything, and takes none away.
    func tellsOfFingers(_ stage: Stage) -> some View { modifier(Watches(stage: stage)) }
}

extension Stage {
    fileprivate func heard(_ finger: Finger) {
        switch finger.phase {
        case .came: fingerCame(finger.number, on: component(at: finger.place), isMouse: finger.isMouse)
        case .moved: break
        case .went, .lost: fingerWent(finger.number)
        }
    }
}

/// Tells of what fingers do in the order in which they did it, and never in the middle of an update of the layout.
///
/// The system takes a finger away also when the view under it goes, and says so while it makes the new layout. Whoever hears of it changes something, such as a value that waited for the finger or what the
/// app draws, and to do that in there can end the app. So what is lost is told right after that, or before anything else that a finger does, whichever comes first.
@MainActor enum FingerNews {
    private static var waiting: [@MainActor () -> Void] = []

    /// Something was taken away.
    static func lost(_ tell: @escaping @MainActor () -> Void) {
        waiting.append(tell)
        guard waiting.count == 1 else { return }
        Task { @MainActor in tellLost() }
    }
    /// A finger did something: what was lost before that comes first.
    static func now(_ tell: () -> Void) {
        tellLost()
        tell()
    }
    private static func tellLost() {
        let all = waiting
        waiting = []
        for one in all { one() }
    }
}

#if os(visionOS)
/// Each hand, and each finger on a window that is near, with the time that the system gives it.
private struct ManyFingers: ViewModifier {
    @State private var numbers: [SpatialEventCollection.Event.ID: Int] = [:]
    let claims: Bool
    let told: @MainActor (Finger) -> Void
    @MainActor private static var last = 0

    func body(content: Content) -> some View {
        let gesture = SpatialEventGesture().onChanged(hear).onEnded(hear)
        Group {
            if claims { content.highPriorityGesture(gesture) } else { content.simultaneousGesture(gesture) }
        }
        .onDisappear {          // It went from under them, and nothing else says so
            let left = numbers.values.sorted(), at = Duration.seconds(ProcessInfo.processInfo.systemUptime)
            guard !left.isEmpty else { return }
            numbers = [:]
            FingerNews.lost { for number in left { told(Finger(number: number, phase: .lost, place: .zero, at: at)) } }
        }
    }

    private func hear(_ events: SpatialEventCollection) {
        for event in events {
            let at = Duration.seconds(event.timestamp)
            guard event.phase == .active else {
                if let number = numbers.removeValue(forKey: event.id) { told(Finger(number: number, phase: event.phase == .ended ? .went : .lost, place: event.location, at: at)) }
                continue
            }
            if let number = numbers[event.id] {
                told(Finger(number: number, phase: .moved, place: event.location, at: at))
            } else {
                Self.last += 1
                numbers[event.id] = Self.last
                told(Finger(number: Self.last, phase: .came, place: event.location, at: at))
            }
        }
    }
}

private struct Watches: ViewModifier {
    let stage: Stage
    func body(content: Content) -> some View { content.modifier(ManyFingers(claims: false) { [weak stage] in stage?.heard($0) }) }
}
#elseif os(iOS)
import UIKit
import UIKit.UIGestureRecognizerSubclass

/// Sees each touch, with the time that the system gives it.
private struct Touches: UIGestureRecognizerRepresentable {
    let claims: Bool
    var watches = false
    let told: @MainActor (Finger) -> Void

    @MainActor final class Place: NSObject, UIGestureRecognizerDelegate {
        let converter: CoordinateSpaceConverter
        init(_ converter: CoordinateSpaceConverter) { self.converter = converter }
        func gestureRecognizer(_ one: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool { (one as? Sees)?.claims == false }
    }

    func makeCoordinator(converter: CoordinateSpaceConverter) -> Place { Place(converter) }

    func makeUIGestureRecognizer(context: Context) -> Sees {
        let one = Sees(claims: claims, watches: watches)
        one.delegate = context.coordinator
        one.cancelsTouchesInView = false
        one.delaysTouchesEnded = false
        update(one, context)
        return one
    }

    func updateUIGestureRecognizer(_ one: Sees, context: Context) { update(one, context) }
    private func update(_ one: Sees, _ context: Context) {
        let converter = context.coordinator.converter
        one.told = told
        one.place = { converter.convert(globalPoint: $0) }
    }
    func handleUIGestureRecognizerAction(_ one: Sees, context: Context) {}

    final class Sees: UIGestureRecognizer {
        let claims: Bool
        let watches: Bool
        var told: @MainActor (Finger) -> Void = { _ in }
        var place: @MainActor (CGPoint) -> CGPoint = { $0 }
        private struct Known {
            var number: Int
            var place: CGPoint
            var pressure: Double?
        }
        private var numbers: [ObjectIdentifier: Known] = [:]
        /// Touches of a pencil whose force the system only guessed until now, by the number that it gives the guess.
        private var guessed: [NSNumber: ObjectIdentifier] = [:]
        private static var last = 0

        init(claims: Bool, watches: Bool) {
            self.claims = claims
            self.watches = watches
            super.init(target: nil, action: nil)
        }

        private func tell(_ touches: Set<UITouch>, _ phase: Finger.Phase) {
            for touch in touches.sorted(by: { $0.timestamp < $1.timestamp }) {
                let id = ObjectIdentifier(touch)
                // A finger is lost also when its view is taken away, in the middle of an update of the layout. Asking where it is then
                // reads the layout that is being made and ends the app, so a lost finger is where it was last
                let here = phase == .lost ? numbers[id]?.place ?? .zero : place(touch.location(in: nil))
                if phase == .came {
                    Self.last += 1
                    numbers[id] = Known(number: Self.last, place: here)
                }
                guard var known = numbers[id] else { continue }
                known.place = here
                // A guess isn't a measure: until that comes it is what it was last
                if touch.estimatedPropertiesExpectingUpdates.contains(.force) {
                    if let index = touch.estimationUpdateIndex { guessed[index] = id }
                } else {
                    known.pressure = pressure(of: touch)
                }
                numbers[id] = phase == .went || phase == .lost ? nil : known
                let finger = Finger(number: known.number, phase: phase, place: here, at: .seconds(touch.timestamp), pressure: known.pressure, isMouse: touch.type == .indirectPointer), told = told
                if phase == .lost { FingerNews.lost { told(finger) } } else { FingerNews.now { told(finger) } }
            }
        }

        /// A screen that knows the force of a finger says so, and a pencil always does. All others report 0 and a most of 0.
        private func pressure(of touch: UITouch) -> Double? {
            Finger.pressure(force: touch.force, most: touch.maximumPossibleForce, isMeasured: touch.type == .pencil || view?.traitCollection.forceTouchCapability == .available)
        }
        override func touchesEstimatedPropertiesUpdated(_ touches: Set<UITouch>) {
            for touch in touches {
                guard let index = touch.estimationUpdateIndex, let id = guessed.removeValue(forKey: index), let known = numbers[id], let pressure = pressure(of: touch) else { continue }
                numbers[id]?.pressure = pressure
                told(Finger(number: known.number, phase: .moved, place: known.place, at: .seconds(touch.timestamp), pressure: pressure))
            }
        }

        override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
            tell(touches, .came)
            if claims { state = state == .possible ? .began : .changed }
        }
        override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent) {
            tell(touches, .moved)
            if claims { state = .changed }
        }
        override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent) {
            tell(touches, .went)
            finish()
        }
        override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent) {
            tell(touches, .lost)
            finish()
        }
        private func finish() {
            if numbers.isEmpty { state = claims ? .ended : .failed }
        }
        /// A page that scrolls took them.
        override func reset() {
            super.reset()
            let left = numbers.values, now = Duration.seconds(ProcessInfo.processInfo.systemUptime)
            (numbers, guessed) = ([:], [:])
            let told = told
            for one in left { FingerNews.lost { told(Finger(number: one.number, phase: .lost, place: one.place, at: now)) } }
        }
        override func canPrevent(_ other: UIGestureRecognizer) -> Bool { claims }
        override func canBePrevented(by other: UIGestureRecognizer) -> Bool { !watches }
    }
}

private struct Watches: ViewModifier {
    let stage: Stage
    func body(content: Content) -> some View {
        content.simultaneousGesture(Touches(claims: false, watches: true) { [weak stage] in stage?.heard($0) })
    }
}

extension View {
    fileprivate func simultaneousGesture(_ touches: Touches) -> some View { gesture(touches) }
}
#else
/// The pointer, or the one finger of a watch.
private struct OneFinger: ViewModifier {
    @State private var number: Int?
    @State private var place = CGPoint.zero
    /// Goes when the finger does, also if the system took it away.
    @GestureState private var isDown = false
    let claims: Bool
    let told: @MainActor (Finger) -> Void
    @MainActor private static var last = 0

    func body(content: Content) -> some View {
        let gesture = DragGesture(minimumDistance: 0).updating($isDown) { _, down, _ in down = true }.onChanged { drag in
            place = drag.location
            guard let number else {
                Self.last += 1
                number = Self.last
                told(Finger(number: Self.last, phase: .came, place: drag.location, at: Self.when(drag)))
                return
            }
            told(Finger(number: number, phase: .moved, place: drag.location, at: Self.when(drag)))
        }.onEnded { end(.went, $0.location, Self.when($0)) }
        Group {
            if claims { content.highPriorityGesture(gesture) } else { content.simultaneousGesture(gesture) }
        }
        .onChange(of: isDown) { if !isDown { end(.lost, place, .seconds(ProcessInfo.processInfo.systemUptime)) } }
        .onDisappear { if number != nil { FingerNews.lost { end(.lost, place, .seconds(ProcessInfo.processInfo.systemUptime)) } } }        // It went from under the finger, and nothing else says so
    }

    private func end(_ phase: Finger.Phase, _ place: CGPoint, _ at: Duration) {
        guard let number else { return }
        self.number = nil
        told(Finger(number: number, phase: phase, place: place, at: at))
    }

    /// When the event was that this came of, however late it is heard of.
    private static func when(_ drag: DragGesture.Value) -> Duration {
        .seconds(ProcessInfo.processInfo.systemUptime - max(0, Date.now.timeIntervalSince(drag.time)))
    }
}

#if os(macOS)
import AppKit

private struct Watches: ViewModifier {
    let stage: Stage
    func body(content: Content) -> some View { content.background { Monitor(stage: stage) } }

    /// Hears of the pointer before anything in the window does.
    private struct Monitor: NSViewRepresentable {
        let stage: Stage

        final class Place: NSView {
            weak var stage: Stage?
            private var monitor: Any?
            override var isFlipped: Bool { true }
            override func hitTest(_ point: NSPoint) -> NSView? { nil }
            override func viewDidMoveToWindow() {
                super.viewDidMoveToWindow()
                stop()
                guard window != nil else { return }
                monitor = NSEvent.addLocalMonitorForEvents(matching: [.leftMouseDown, .leftMouseUp]) { [weak self] event in
                    MainActor.assumeIsolated { self?.hear(event) }
                    return event
                }
            }
            private func hear(_ event: NSEvent) {
                guard event.window === window, window != nil else { return }
                let place = convert(event.locationInWindow, from: nil)
                if event.type == .leftMouseUp {
                    stage?.heard(Finger(number: 0, phase: .went, place: place, at: .seconds(event.timestamp)))
                } else if bounds.contains(place) {
                    stage?.heard(Finger(number: 0, phase: .came, place: place, at: .seconds(event.timestamp), isMouse: true))
                }
            }
            func stop() {
                if let monitor { NSEvent.removeMonitor(monitor) }
                monitor = nil
            }
        }

        func makeNSView(context: Context) -> Place {
            let one = Place()
            one.stage = stage
            return one
        }
        func updateNSView(_ one: Place, context: Context) { one.stage = stage }
        static func dismantleNSView(_ one: Place, coordinator: ()) { one.stop() }
    }
}
#else
/// On a watch nothing around a text field of the system may listen, or that never opens. What is pressed there says so itself.
private struct Watches: ViewModifier {
    let stage: Stage
    func body(content: Content) -> some View { content }
}
#endif
#endif
