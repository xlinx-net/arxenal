import SwiftUI

/// A finger that drags something, by what it did until now.
struct Drag {
    /// Where it went down, and where it is.
    var start, now: CGPoint
    var way: CGSize { CGSize(width: now.x - start.x, height: now.y - start.y) }
    var isSideways: Bool { abs(way.width) >= abs(way.height) }
}

extension View {
    /// Follows a finger if `takes` says so once it has moved. It isn't asked again: otherwise the drag is that of the page around it, from its beginning on.
    ///
    /// - Parameters:
    ///   - space: What its places are in. Left out, they are this view's own.
    ///   - moved: Where it is, from the first time on.
    ///   - ended: It left. False if the system took it away.
    func dragged(
        _ least: Double = 6, in space: NamedCoordinateSpace? = nil, takes: @escaping @MainActor (Drag) -> Bool = { $0.isSideways },
        moved: @escaping @MainActor (Drag) -> Void, ended: @escaping @MainActor (Bool) -> Void = { _ in }
    ) -> some View {
        #if os(iOS)
        gesture(Pan(space: space, takes: takes, moved: moved, ended: ended))
        #else
        modifier(Follows(least: least, space: space, takes: takes, moved: moved, ended: ended))
        #endif
    }
}

#if os(iOS)
import UIKit

/// The drag of SwiftUI takes the finger from a page as soon as it moves, also when nothing follows it. This one lets go of it at once.
private struct Pan: UIGestureRecognizerRepresentable {
    let space: NamedCoordinateSpace?
    let takes: @MainActor (Drag) -> Bool
    let moved: @MainActor (Drag) -> Void
    let ended: @MainActor (Bool) -> Void

    @MainActor final class Decides: NSObject, UIGestureRecognizerDelegate {
        let converter: CoordinateSpaceConverter
        var space: NamedCoordinateSpace?
        var takes: @MainActor (Drag) -> Bool = { _ in false }
        var start = CGPoint.zero

        init(converter: CoordinateSpaceConverter) { self.converter = converter }

        private var now: CGPoint { space.map { converter.location(in: $0) } ?? converter.localLocation }
        var drag: Drag { Drag(start: start, now: now) }

        func gestureRecognizerShouldBegin(_ recognizer: UIGestureRecognizer) -> Bool {
            let way = (recognizer as? UIPanGestureRecognizer)?.translation(in: recognizer.view) ?? .zero, now = now
            start = CGPoint(x: now.x - way.x, y: now.y - way.y)
            FingerNews.now {}
            return takes(drag)
        }

        /// A page waits until this said no.
        func gestureRecognizer(_ recognizer: UIGestureRecognizer, shouldBeRequiredToFailBy other: UIGestureRecognizer) -> Bool {
            other is UIPanGestureRecognizer && other.view is UIScrollView
        }
    }

    func makeCoordinator(converter: CoordinateSpaceConverter) -> Decides { Decides(converter: converter) }

    func makeUIGestureRecognizer(context: Context) -> UIPanGestureRecognizer {
        let pan = UIPanGestureRecognizer()
        pan.maximumNumberOfTouches = 1
        pan.delegate = context.coordinator
        update(context)
        return pan
    }

    func updateUIGestureRecognizer(_ pan: UIPanGestureRecognizer, context: Context) { update(context) }

    private func update(_ context: Context) { (context.coordinator.space, context.coordinator.takes) = (space, takes) }

    func handleUIGestureRecognizerAction(_ pan: UIPanGestureRecognizer, context: Context) {
        switch pan.state {
        case .began, .changed: FingerNews.now { moved(context.coordinator.drag) }
        case .ended:
            FingerNews.now {
                moved(context.coordinator.drag)
                ended(true)
            }
        // Also when its view was taken away, in the middle of an update of the layout
        case .cancelled, .failed: FingerNews.lost { [ended] in ended(false) }
        default: break
        }
    }
}
#else
private struct Follows: ViewModifier {
    @State private var follows: Bool?
    /// Goes when the finger does, also if the system took it away.
    @GestureState private var isDown = false
    let least: Double
    let space: NamedCoordinateSpace?
    let takes: @MainActor (Drag) -> Bool
    let moved: @MainActor (Drag) -> Void
    let ended: @MainActor (Bool) -> Void

    func body(content: Content) -> some View {
        content
            .modifier(Listens(gesture: space.map { DragGesture(minimumDistance: least, coordinateSpace: $0) } ?? DragGesture(minimumDistance: least), isDown: $isDown) { drag in
                let drag = Drag(start: drag.startLocation, now: drag.location)
                if follows == nil { follows = takes(drag) }
                if follows == true { moved(drag) }
            } ended: { end(true) })
            .onChange(of: isDown) { if !isDown { end(false) } }
            .onDisappear { if follows != nil { FingerNews.lost { end(false) } } }        // It went from under the finger, and nothing else says so
    }

    private func end(_ byHand: Bool) {
        if follows == true { ended(byHand) }
        follows = nil
    }

    private struct Listens: ViewModifier {
        let gesture: DragGesture
        let isDown: GestureState<Bool>
        let changed: (DragGesture.Value) -> Void
        let ended: () -> Void

        func body(content: Content) -> some View {
            let gesture = gesture.updating(isDown) { _, down, _ in down = true }.onChanged(changed).onEnded { _ in ended() }
            #if os(watchOS)
            content.simultaneousGesture(gesture)        // The page scrolls as well, or nothing would, and goes up and down only
            #else
            content.gesture(gesture)
            #endif
        }
    }
}
#endif
