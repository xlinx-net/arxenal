import SwiftUI

// A finger beside a small part (287). What is drawn stays as it is: only what a tap is for is another

/// Something that a finger can tap and that is no whole place of the dial, such as the minus of a number, or whose tap says where it was.
@MainActor final class TapPlace {
    /// On the stage. Nothing while it isn't drawn.
    fileprivate(set) var frame: CGRect?
    /// What a tap does, by where it is in there.
    fileprivate var tap: (CGPoint) -> Void = { _ in }
}

extension Metrics {
    /// How large what takes a finger is at least, both ways: the smallest control, and 44 points where a screen is as large as that of a phone. 0 where no finger is meant to hit anything.
    var finger: Double { tiny || input == .dialOnly ? 0 : side < 300 ? control(.small) : max(control(.small), 44) }
}

extension View {
    /// Hears a tap, by where it is in this, and says where on the stage it is. If it is smaller than a finger it gets what is beside it as well. `key` tells it from others of the same component.
    func onTap(of model: Component, _ key: String, _ tap: @escaping @MainActor (CGPoint) -> Void) -> some View { modifier(TapsHere(model: model, key: key, tap: tap)) }

    /// A tap that nothing on it hears: it is for a part close to it that is smaller than a finger, or else beside all of them.
    func onTapBesideParts(_ stage: Stage?, _ otherwise: @escaping @MainActor () -> Void) -> some View {
        onTapGesture(coordinateSpace: .named(StageSpace.name)) { if stage?.tapPart(near: $0) != true { otherwise() } }
    }
}

private struct TapsHere: ViewModifier {
    @State private var here = TapPlace()
    let model: Component
    let key: String
    let tap: @MainActor (CGPoint) -> Void

    func body(content: Content) -> some View {
        let _ = here.tap = tap              // Whoever is drawn again hands in what is so by now
        content
            .contentShape(Rectangle())
            .onTapGesture(coordinateSpace: .local, perform: tap)
            .onGeometryChange(for: CGRect.self) { $0.frame(in: .named(StageSpace.name)) } action: { [weak model, here] frame in
                here.frame = frame
                model?.tapPlaces[key] = here
            }
            .onDisappear { [weak model, here] in if model?.tapPlaces[key] === here { model?.tapPlaces[key] = nil } }
    }
}

extension Stage {
    /// Every part that is there, with what a tap on it does. A part of a place comes before the place: beside both it is meant.
    private var parts: [(of: Component, frame: CGRect, tap: (CGPoint) -> Void)] {
        let there = (isCovered ? [] : notices) + (scopes.last?.roots ?? [])
        return there.flatMap(Self.tree).filter { $0.isOffered && $0.stops > 0 }.flatMap { one -> [(of: Component, frame: CGRect, tap: (CGPoint) -> Void)] in
            one.tapPlaces.values.compactMap { here in here.frame.map { (one, $0, here.tap) } }
                + (0..<one.stops).compactMap { stop in one.stopFrames[stop].map { (one, $0, { _ in one.tappedBeside(stop) }) } }
        }.filter { $0.frame.width > 0 && $0.frame.height > 0 }
    }
    /// Whatever is drawn there hears of a finger by itself, or doesn't want it.
    func isOnPart(_ place: CGPoint) -> Bool { parts.contains { $0.frame.contains(place) } }

    /// What a finger there is for, though nothing is drawn there: the nearest part that is smaller than a finger, if it is no further from that than a finger needs. What another part has stays with that.
    private func part(near place: CGPoint) -> (() -> Void)? {
        let least = metrics.finger, parts = least > 0 ? parts : []
        guard !parts.contains(where: { $0.frame.contains(place) }) else { return nil }
        var best: (away: Double, tap: () -> Void)?
        for (one, frame, tap) in parts where !one.letsFingersThrough && frame.insetBy(dx: min(0, (frame.width - least) / 2), dy: min(0, (frame.height - least) / 2)).contains(place) {
            let on = CGPoint(x: clamp(frame.minX, place.x, frame.maxX), y: clamp(frame.minY, place.y, frame.maxY)), away = hypot(on.x - place.x, on.y - place.y)
            if away < best?.away ?? .infinity { best = (away, { tap(CGPoint(x: on.x - frame.minX, y: on.y - frame.minY)) }) }
        }
        return best?.tap
    }
    /// Whether a finger there is for something small beside it.
    func hasPart(near place: CGPoint) -> Bool { part(near: place) != nil }
    /// Does what a tap there is for, if that is a small part beside it.
    func tapPart(near place: CGPoint) -> Bool {
        guard let part = part(near: place) else { return false }
        part()
        return true
    }
}
