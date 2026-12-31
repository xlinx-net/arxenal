import Arxenal
import SwiftUI

/// Every component of the kit, on this device.
///
/// What it begins with can be said when it is launched, in Xcode's scheme or by a test:
/// `-component slider -skin paper -shape round`. `-component a2ui` begins on the page for what agents say, and `-component part` on one that isn't the kit's. `-clipboard 10.0.0.7` is something to paste.
///
/// For what a test can't do by itself: `-stall 1500` keeps the app busy for so many ms as soon as a finger comes down, `-turns 3` turns a dial by so many steps while one is down, and
/// `-activates "Delete the log"` adds a button that activates what is called this, as VoiceOver or Voice Control does.
@main struct GalleryApp: App {
    @State private var stage = Stage()
    @State private var showsAgent = UserDefaults.standard.string(forKey: "component") == "a2ui"
    @State private var showsPart = UserDefaults.standard.string(forKey: "component") == "part"

    init() {
        #if os(iOS)
        if let text = UserDefaults.standard.string(forKey: "clipboard") { UIPasteboard.general.string = text }
        #endif
    }

    var body: some Scene {
        WindowGroup {
            let said = UserDefaults.standard, skin = Skin.all.first { $0.id == said.string(forKey: "skin") } ?? .graphite, component = said.string(forKey: "component")
            if showsAgent {
                AgentPage(skin: skin) { showsAgent = false }
            } else if showsPart {
                PartPage(skin: skin) { showsPart = false }
            } else {
                Gallery(
                    shape: said.string(forKey: "shape") == "round" ? .round : .rectangle, component: component == "a2ui" || component == "part" ? nil : component, skin: skin, stage: stage,
                    more: [Gallery.More(label: "What an agent says", detail: "Messages of A2UI, and the surface that they make") { showsAgent = true },
                           Gallery.More(label: "One control in a page", detail: "The rest of it is the app's own") { showsPart = true }]
                )
                .modifier(Tried(stage: stage, stall: said.integer(forKey: "stall"), turns: said.integer(forKey: "turns")))
                #if os(iOS)
                .overlay(alignment: .bottom) { if let wanted = said.string(forKey: "activates") { Button("Activate") { Activation.of(wanted) } } }
                #endif
            }
        }
    }
}

/// What a test asks for while a finger is down.
private struct Tried: ViewModifier {
    @State private var isDown = false
    let stage: Stage
    let stall: Int
    let turns: Int

    func body(content: Content) -> some View {
        if stall == 0, turns == 0 { content } else {
            content.simultaneousGesture(DragGesture(minimumDistance: 0).onChanged { _ in came() }.onEnded { _ in isDown = false })
        }
    }

    private func came() {
        guard !isDown else { return }
        isDown = true
        if stall > 0 { Thread.sleep(forTimeInterval: Double(stall) / 1000) }
        guard turns != 0 else { return }
        Task {
            try? await Task.sleep(for: .milliseconds(500))
            stage.turn(turns)
        }
    }
}

#if os(iOS)
/// Finds something by its name in what the system reads to people, and activates it there. No finger is in that.
@MainActor private enum Activation {
    @discardableResult static func of(_ label: String) -> Bool {
        let windows = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.flatMap(\.windows)
        return windows.lazy.compactMap { find(label, in: $0) }.first?.accessibilityActivate() ?? false
    }

    private static func find(_ label: String, in one: NSObject) -> NSObject? {
        if one.isAccessibilityElement { return one.accessibilityLabel == label ? one : nil }
        var inside = one.accessibilityElements?.compactMap { $0 as? NSObject } ?? []
        if inside.isEmpty {
            let count = one.accessibilityElementCount()
            if count != NSNotFound { inside = (0..<max(0, count)).compactMap { one.accessibilityElement(at: $0) as? NSObject } }
        }
        if let view = one as? UIView { inside += view.subviews }
        return inside.lazy.compactMap { find(label, in: $0) }.first
    }
}
#endif
