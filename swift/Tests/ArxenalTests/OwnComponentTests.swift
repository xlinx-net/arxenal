import Arxenal
import SwiftUI
import Testing

/// Steps of a pattern, as an app would draw them that wants others than the kit's. Nothing in here but what the kit makes public: that is why it isn't imported as testable.
@Observable final class Pattern: OwnComponent {
    private(set) var on: Set<Int> = []
    /// How loud all of it is, from 0 to 10, on a place of its own.
    private(set) var level = 5
    @ObservationIgnored var told: (Int, Bool) -> Void = { _, _ in }
    @ObservationIgnored private(set) var takes: [Bool] = []
    let count: Int

    init(label: String, count: Int) {
        self.count = count
        super.init(label: label)
    }

    override var places: Int { count + 1 }
    override func holdsValue(at place: Int) -> Bool { place == count }
    override var suffixes: [String] { (1...count).map { "-\($0)" } + ["-level"] }
    override func press(_ place: Int) { flip(place) }
    override func turn(_ place: Int, value: Int, by steps: Int) { set(level + steps) }
    override func isTaken(_ taken: Bool) { takes.append(taken) }

    private func flip(_ step: Int) {
        guard (0..<count).contains(step) else { return }
        let isOn = !on.contains(step)
        if isOn { on.insert(step) } else { on.remove(step) }
        said()
        told(step + 1, isOn)        // Last, as it may take this away
    }
    private func set(_ wanted: Int) {
        let next = min(max(0, wanted), 10)
        guard next != level else { return }
        level = next
        said()
    }

    override var offers: [Affordance] {
        (0..<count).map { step in offer(.toggle, "-\(step + 1)", "\(label), step \(step + 1)") { $0.on = on.contains(step) } }
            + [offer(.range, "-level", "\(label), level") { ($0.value, $0.min, $0.max) = (Double(level), 0, 10) }]
    }
    override func use(_ ending: String, _ operation: ArxOperation) -> Outcome {
        if ending == "-level" {
            switch operation {
            case .nudge(let steps): set(level + steps)
            case .set(let value): set(Int(value.rounded()))
            default: return .unsupported
            }
            return .done
        }
        guard let step = Int(ending.dropFirst()), (1...count).contains(step) else { return .unknown }
        switch operation {
        case .invoke(.none): flip(step - 1)
        case .flip(let wanted): if wanted == nil || wanted != on.contains(step - 1) { flip(step - 1) }
        default: return .unsupported
        }
        return .done
    }

    override func draw(_ look: OwnLook) -> AnyView {
        AnyView(HStack(spacing: look.px(6)) {
            ForEach(0..<count, id: \.self) { step in
                let box = look.control(self.on.contains(step) ? .solid : .soft, self.on.contains(step) ? .primary : .neutral), side = look.px(48)
                RoundedRectangle(cornerRadius: look.corners(side)).fill((box.fill ?? look.ground.color).color).frame(width: side, height: side)
                    .onTapGesture { self.tap(step) }
                    .place(step, of: self, rounded: look.corners(side))
                    .accessibilityLabel(Text(verbatim: "\(step + 1)"))
            }
            Text(verbatim: "\(level)").font(look.font()).foregroundStyle(look.ground.text.color).onTapGesture { self.tap(self.count) }.place(count, of: self)
        })
    }
}

/// What an app draws itself is one of the kit's to the stage: catalogue/README.md, "A component of an app's own".
@MainActor @Suite struct OwnComponentTests {
    private let stage = Stage()

    @Test func theDialReachesIt() {
        let before = stage.add(ButtonModel(ButtonOptions(label: "Before"))), pattern = stage.add(Pattern(label: "Beat", count: 3))
        #expect(pattern.id == "beat" && !pattern.isInHand)
        stage.turn(1)
        #expect(before.stage === stage)
        stage.turn(2)
        #expect(pattern.placeInView == 1)
        stage.press()
        #expect(pattern.on == [1] && !pattern.isInHand)
        stage.turn(2)
        stage.press()
        #expect(pattern.placeInView == 3 && pattern.isInHand)
        stage.turn(3)
        #expect(pattern.level == 8)
        pattern.setEnabled(false, why: "The band is on a break")        // What is held lets go when the stage says so
        #expect(!pattern.isInHand && pattern.takes == [true, false] && !pattern.canGoOn)
        stage.turn(1)
        #expect(pattern.level == 8)
    }

    @Test func othersCanUseIt() {
        let pattern = stage.add(Pattern(label: "Beat", count: 2))
        let all = stage.registry.list()
        #expect(all.map(\.id) == ["beat-1", "beat-2", "beat-level"] && all.allSatisfy { $0.together == "beat" } && all[2].value == 5)
        #expect(stage.registry.operate("beat-2", .flip(on: true)) == .done && pattern.on == [1])
        #expect(stage.registry.operate("beat-2", .flip(on: true)) == .done && pattern.on == [1])
        #expect(stage.registry.operate("beat-level", .set(.nan)) == .badArguments && pattern.level == 5)
        #expect(stage.registry.operate("beat-level", .set(99)) == .done && pattern.level == 10)
        #expect(stage.registry.operate("beat-1", .set(1)) == .unsupported && stage.registry.operate("beat-9", .invoke()) == .unknown)
        pattern.setEnabled(false)
        #expect(stage.registry.operate("beat-1", .invoke()) == .noEffect)
        pattern.setHidden(true)
        #expect(stage.registry.list().isEmpty)
        #expect(stage.add(Pattern(label: "Beat", count: 1)).id != "beat")       // The stage keeps its ids apart
    }

    /// A callback that takes it away while it runs.
    @Test func whatTheAppDoesMayTakeItAway() {
        let pattern = stage.add(Pattern(label: "Beat", count: 2))
        pattern.told = { [weak pattern] _, _ in pattern?.remove() }
        stage.turn(1)
        stage.press()
        #expect(pattern.on == [0] && !pattern.canGoOn && stage.registry.list().isEmpty)
        stage.press()
        stage.turn(1)
        #expect(pattern.on == [0])
    }

    #if os(macOS)
    @Test func itIsDrawnOnAPageOfViews() async throws {
        let pattern = Pattern(label: "Beat", count: 3)
        let stage = Stage()
        let host = NSHostingView(rootView: StageView(stage) { ArxPage { ComponentView(pattern) } }.frame(width: 300, height: 200))
        host.frame = CGRect(x: 0, y: 0, width: 300, height: 200)
        for _ in 0..<100 where pattern.stage == nil {
            host.layoutSubtreeIfNeeded()
            try await Task.sleep(for: .milliseconds(5))
        }
        #expect(pattern.stage === stage && stage.registry.list().map(\.id) == ["beat-1", "beat-2", "beat-3", "beat-level"])
        pattern.tap(0)
        #expect(pattern.on == [0])
    }
    #endif
}
