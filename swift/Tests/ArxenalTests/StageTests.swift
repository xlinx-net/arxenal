import CoreGraphics
import Testing
@testable import Arxenal

/// What was called, in order.
@MainActor final class Heard {
    var all: [String] = []
    func callAsFunction(_ what: Any) { all.append("\(what)") }
}

/// Lets time pass when a test says so.
final class Clock: @unchecked Sendable {
    @MainActor private var waiting: [(Duration, CheckedContinuation<Void, Never>)] = []
    @MainActor var count: Int { waiting.count }
    @MainActor func wait(_ time: Duration) async { await withCheckedContinuation { waiting.append((time, $0)) } }
    @MainActor func ring() { waiting.forEach { $0.1.resume() }; waiting = [] }
}

/// Lets what was put off to later happen, until something is so.
@MainActor func soon(_ so: () -> Bool) async -> Bool {
    for _ in 0..<1000 {
        if so() { return true }
        await Task.yield()
    }
    return so()
}

@MainActor @Suite struct StageTests {
    let stage = Stage()
    let heard = Heard()

    private func lamp() -> (on: ToggleModel, level: SliderModel, save: ButtonModel) {
        let page = stage.add(PageModel(PageOptions(title: "Lamp")))
        return (page.add(ToggleModel(ToggleOptions(label: "On", onChange: { [heard] in heard("on \($0)") }))),
                page.add(SliderModel(SliderOptions(label: "Level", value: 60, onChange: { [heard] in heard("level \($0)") }))),
                page.add(ButtonModel(ButtonOptions(label: "Save", onPress: { [heard] in heard("save") }))))
    }

    @Test func turningMovesTheFocusWhichShowsOnlyOnceTheDialWasUsed() {
        let lamp = lamp()
        #expect(!stage.showsFocus && stage.focused == nil)
        stage.turn(1)
        #expect(stage.showsFocus && stage.focused === lamp.on)
        stage.turn(1)
        #expect(stage.focused === lamp.level && !stage.isHeld)
        stage.turn(10)
        #expect(stage.focused === lamp.save)
        stage.turn(-10)
        #expect(stage.focused === lamp.on)
        #expect(heard.all.isEmpty)
    }

    @Test func aPressUsesOrHolds() {
        let lamp = lamp()
        stage.press()                   // Shows where the dial is, and does nothing else
        #expect(stage.focused === lamp.on && heard.all.isEmpty)
        stage.press()
        #expect(lamp.on.isOn && heard.all == ["on true"])
        stage.turn(1)
        stage.press()
        #expect(stage.isHeld)
        stage.turn(3)
        #expect(lamp.level.value == 63 && stage.focused === lamp.level)
        stage.press()
        #expect(!stage.isHeld)
        stage.turn(1)
        #expect(stage.focused === lamp.save && lamp.level.value == 63)
    }

    @Test func aTapBesideOrBackLetsGo() {
        let lamp = lamp()
        stage.tap(lamp.level)
        #expect(stage.isHeld && stage.showsFocus)
        stage.tapBeside()
        #expect(!stage.isHeld)
        stage.tapBeside()
        #expect(!stage.isHeld)
        stage.dialTurnsOnly = true       // Then it is a press, while the mark shows
        stage.tapBeside()
        #expect(stage.isHeld)
        #expect(stage.back())
        #expect(!stage.isHeld)
        #expect(!stage.back())
    }

    @Test func aTapBesideDoesNothingWhileTheFocusDoesNotShow() {
        let lamp = lamp()
        stage.dialTurnsOnly = true
        stage.tap(lamp.on)
        #expect(!stage.showsFocus && stage.focused === lamp.on && heard.all == ["on true"])
        stage.tapBeside()
        #expect(heard.all == ["on true"])
    }

    @Test func theOnlyControlIsAlwaysHeldOnceTheDialTurned() {
        let dial = stage.add(DialModel(DialOptions(label: "Heat", value: 20)))
        stage.turn(2)
        #expect(dial.value == 22 && stage.isHeld)
        #expect(!stage.back() && stage.isHeld)
        stage.tapBeside()
        #expect(stage.isHeld)
        stage.press()                   // A press lets go all the same, until the next turn
        #expect(!stage.isHeld)
        stage.turn(1)
        #expect(dial.value == 23 && stage.isHeld)
    }

    @Test func theDialPassesByWhatCannotBeUsed() {
        let lamp = lamp()
        lamp.on.setEnabled(false)
        lamp.level.setHidden(true)
        stage.turn(1)
        #expect(stage.focused === lamp.save)
        lamp.save.setLoading(true)
        stage.press()
        #expect(heard.all.isEmpty)
        stage.tap(lamp.on)
        #expect(!lamp.on.isOn)
    }

    @Test func whatHadTheFocusCanGoAway() {
        let lamp = lamp()
        stage.focus(lamp.level, hold: true)
        lamp.level.remove()
        #expect(stage.focused == nil && !stage.isHeld && lamp.level.stage == nil)
        stage.turn(1)
        #expect(stage.focused === lamp.on)
    }

    @Test func idsComeFromLabelsAndGetANumberWhenTaken() {
        let first = stage.add(ButtonModel(ButtonOptions(label: "Living room!"))), second = stage.add(ButtonModel(ButtonOptions(label: "Living room")))
        let third = stage.add(ButtonModel(ButtonOptions(icon: .heart))), fourth = stage.add(ButtonModel(ButtonOptions(label: "Größe", id: "size")))
        #expect([first.id, second.id, third.id, fourth.id] == ["living-room", "living-room-2", "control", "size"])
        first.setLabel("Kitchen")
        #expect(first.id == "living-room")
        #expect(Words.id("Größe & Mehr") == "gr-e-mehr" && Words.id(String(repeating: "a", count: 90)).count == 48)
    }

    @Test func theRegistryTellsOnceForManyChanges() async {
        let lamp = lamp()
        stage.registry.onChange { [heard] in heard("changed") }
        #expect(await soon { !heard.all.isEmpty })
        heard.all = []
        let seq = stage.registry.seq
        lamp.level.setValue(10)
        lamp.on.setOn(true)
        #expect(stage.registry.seq == seq + 2 && heard.all.isEmpty)
        #expect(await soon { !heard.all.isEmpty })
        await Task.yield()
        #expect(heard.all == ["changed"])
    }

    @Test func theRegistryRefusesAsXlinxNamesIt() {
        let lamp = lamp(), all = stage.registry
        #expect(all.operate("nothing", .invoke()).errorKey == "op.unknown_affordance")
        #expect(all.operate("save", .flip(on: true)).errorKey == "op.unsupported")
        #expect(all.operate("level", .set(.nan)).errorKey == "op.bad_args")
        lamp.save.setEnabled(false)
        #expect(all.operate("save", .invoke()).errorKey == "op.no_effect")
        #expect(all.operate("back", .invoke()) == .unknown)
        #expect(heard.all.isEmpty)
    }

    @Test func anAppCanOfferItsOwn() {
        final class Own: AffordanceSource {
            var affordances: [Affordance] { [Affordance(id: "own", label: "Own", kind: .action)] }
            func operate(_ id: String, _ operation: ArxOperation) -> Outcome { .done }
        }
        let own = Own()
        stage.registry.add(own)
        #expect(stage.registry.operate("own", .invoke()) == .done)
        stage.dialog(DialogOptions(title: "Sure?", buttons: [DialogButton(label: "Yes")]))
        #expect(stage.registry.operate("own", .invoke()) == .unknown)
    }

    @Test func whoeverChoosesGetsTheOptions() throws {
        stage.add(SelectModel(SelectOptions(label: "Scene", choices: ["Reading", "Film"])))
        func options() -> ArxValue? { stage.registry.document(.init(app: "a"))["affordances"]?.list?.last?["state"]?["items"] }
        #expect(options() == [])
        #expect(stage.registry.operate("scene", .focus()) == .done && stage.registry.entered == "scene")
        #expect(options()?.list?.count == 2)
        #expect(stage.registry.document(.init(app: "a"))["contexts"]?.list?.first?["focused"] == "scene")
        #expect(stage.registry.operate("scene", .invoke(option: "film")) == .done && stage.registry.entered.isEmpty)
    }

    @Test func theColoursCanBeRead() {
        for skin in Skin.all {
            let theme = Theme(skin: skin, metrics: stage.metrics)
            for variant in Variant.allCases {
                for tone in Tone.allCases {
                    for ground in skin.grounds {
                        let look = theme.controlLook(variant, tone, behind: ground)
                        #expect(look.ink.contrast(with: look.filled ? look.fill : ground.color) >= 4.4, "\(skin.id) \(variant) \(tone)")
                    }
                }
            }
        }
        #expect(ArxRGB("#3D9BFF")?.value == 0x3D9BFF && ArxRGB(0x0A0B0C).description == "#0A0B0C" && ArxRGB("blue") == nil)
    }

    @Test func screensKnowHowWideTheyAre() {
        let round = Metrics(size: CGSize(width: 466, height: 466), shape: .round, scale: 1)
        #expect(round.freeWidth(233, 233) == 466 && round.freeWidth(0, 10) == 0 && round.column == 354)
        let phone = Metrics(size: CGSize(width: 390, height: 800))
        #expect(phone.freeWidth(0, 10) == 390 && phone.control(.medium) >= 44)
    }
}
