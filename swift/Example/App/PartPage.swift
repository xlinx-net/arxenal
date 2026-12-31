import Arxenal
import SwiftUI

/// A page that the app draws itself, in the looks of the system, with one control of the kit in it. That is low, and no small screen. Nothing is turned here, so no mark shows after a finger.
struct PartPage: View {
    @State private var level = 40.0
    @State private var isShown = true
    let skin: Skin
    let leave: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Button("Back", systemImage: "chevron.left", action: leave).labelStyle(.iconOnly)
            Text("Level").font(.headline)
            if isShown {
                StageView(skin: skin, partOfPage: true, dial: .noDial) { ArxSlider(id: "level", value: $level, unit: "%") }
                    .frame(height: 80)
                    .accessibilityIdentifier("part")
            }
            Text("\(Int(level)) of 100").monospacedDigit().accessibilityIdentifier("level says")
            Toggle("It goes at 90", isOn: .constant(true)).disabled(true)
            Spacer()
        }
        .padding()
        // It goes from under the finger that drags it, and comes back by itself with another value
        .onChange(of: level) { if level >= 90 { isShown = false } }
        .onChange(of: isShown) { if !isShown { (level, isShown) = (10, true) } }
    }
}
