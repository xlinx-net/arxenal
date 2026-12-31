import SwiftUI

// What is another way on a watch. Its crown is the dial, and whatever can scroll takes it: from the start, with each touch, and as soon as it was scrolled by code, whoever has
// the focus. So nothing scrolls by itself there. The dial moves a page along, and a finger does here.

extension View {
    /// A tap where no control is. On a watch it is heard from behind: around a text field of the system it would come first, and that would never open.
    /// - Parameter isHere: No: such a tap is for what is behind all of this.
    func onTapBeside(_ stage: Stage?, _ isHere: Bool = true, _ tapped: @escaping @MainActor () -> Void) -> some View {
        #if os(watchOS)
        background { Color.clear.contentShape(Rectangle()).onTapBesideParts(stage, tapped).allowsHitTesting(isHere) }
        #else
        // Behind all of it and part of what hears the tap: so what is on it takes one as ever, also when this doesn't
        background { Color.clear.contentShape(Rectangle()).allowsHitTesting(isHere) }.onTapBesideParts(stage, tapped)
        #endif
    }

    /// Lets a tap through to what is behind it, on a watch.
    func isBeside(_ isSo: Bool = true) -> some View {
        #if os(watchOS)
        allowsHitTesting(!isSo)
        #else
        self
        #endif
    }

    /// A scroll view that leaves a watch its crown, and that a finger still moves: from `offset`, and to where `go` is told.
    func leavesTheCrown(_ stage: Stage?, offset: @escaping @MainActor () -> Double, go: @escaping @MainActor (_ y: Double, _ animated: Bool) -> Void) -> some View {
        #if os(watchOS)
        modifier(ByFinger(stage: stage, offset: offset, go: go))
        #else
        self
        #endif
    }

    /// The same for one that nobody else asks where it is.
    func leavesTheCrown(_ stage: Stage?) -> some View {
        #if os(watchOS)
        modifier(ByFingerAlone(stage: stage))
        #else
        self
        #endif
    }

    /// The same for a row, which the dial goes along.
    func rowLeavesTheCrown() -> some View {
        #if os(watchOS)
        scrollDisabled(true)
        #else
        self
        #endif
    }
}

#if os(watchOS)
private struct ByFinger: ViewModifier {
    @Environment(\.arxTheme) private var theme
    /// Where it was when the finger came. Nothing is a finger that isn't for this.
    @State private var from: Double?
    @State private var isOver = true
    let stage: Stage?
    let offset: @MainActor () -> Double
    let go: @MainActor (Double, Bool) -> Void

    func body(content: Content) -> some View {
        content
            .scrollDisabled(true)
            // Whatever follows a finger up and down in it begins sooner, and says so
            .simultaneousGesture(DragGesture(minimumDistance: 10).onChanged { drag in
                if isOver {
                    isOver = false
                    let isMine = stage?.fingerIsTaken != true && abs(drag.translation.height) > abs(drag.translation.width)
                    from = isMine ? offset() : nil
                    if isMine { stage?.fingerIsTaken = true }
                }
                if let from { go(from - drag.translation.height, false) }
            }.onEnded { drag in
                if let from { go(from - drag.predictedEndTranslation.height, theme.moves) }
                (from, isOver) = (nil, true)
                stage?.fingerIsTaken = false
            })
    }
}

private struct ByFingerAlone: ViewModifier {
    @State private var position = ScrollPosition(edge: .top)
    @State private var offset = 0.0
    @State private var end = 0.0
    @Environment(\.arxTheme) private var theme
    let stage: Stage?

    func body(content: Content) -> some View {
        content
            .scrollPosition($position)
            .onScrollGeometryChange(for: [Double].self) { space in
                [space.contentOffset.y + space.contentInsets.top, max(0, space.contentSize.height + space.contentInsets.top + space.contentInsets.bottom - space.containerSize.height)]
            } action: { (offset, end) = ($1[0], $1[1]) }
            .modifier(ByFinger(stage: stage, offset: { offset }, go: { y, animated in
                withAnimation(animated ? theme.motion(.slow) : nil) { position.scrollTo(y: clamp(0, y, end)) }
            }))
    }
}
#endif
