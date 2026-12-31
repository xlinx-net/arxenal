import Foundation
import ArxenalMath
import SwiftUI
import Testing
@testable import Arxenal

/// What came in the catalogue's tenth round and isn't told by its cases.
@MainActor @Suite struct TenthRoundTests {
    /// What was called, one after the other.
    @MainActor final class Heard {
        var all: [String] = []
        func callAsFunction(_ what: String) { all.append(what) }
    }

    private let stage = catalogueStage(), heard = Heard()

    private func fader(_ value: Double?, pickup: Double? = nil, _ how: TakesHold = .pickup, id: String = "volume", defaultValue: Double? = nil, sprung: Bool = false) -> FaderModel {
        stage.add(FaderModel(FaderOptions(label: "Volume", id: id, value: value, sprung: sprung, pickup: pickup, takesHold: how, onChange: { [heard] in heard("\($0)") }, onControl: { [heard] in heard("at \($0)") },
                                          defaultValue: defaultValue)))
    }

    // MARK: A control in the hand

    @Test func onlyOneThatHasToReachTheValueShows() {
        let one = fader(70, pickup: 20)
        #expect(one.affordances[0].control == 20 && one.reads == "Volume: 70, its control is at 20, move it up")
        for how in [TakesHold.jump, .scaled] {
            one.setTakesHold(how)
            #expect(one.affordances[0].control == nil && one.reads.isEmpty && one.control == nil)
        }
        one.setTakesHold(.pickup)
        #expect(one.affordances[0].control == 20)
        one.setUnknown()
        #expect(one.affordances[0].control == nil && one.reads == "Volume: not known" && heard.all.isEmpty)
    }

    /// The app answers in the callback with another value, with none, or takes it away.
    @Test func anAppThatAnswersAtOnce() {
        let one = fader(40, pickup: 10, .jump)
        one.onChange { [heard] in
            heard("\($0)")
            one.setValue(min($0, 50))
        }
        for place in [30.0, 70, 71, 80] { one.controlAt(place) }        // At 50 it lost it, and 71 is too near to 70
        #expect(heard.all == ["30.0", "70.0", "80.0"] && one.value == 50)
        one.onChange { [heard] in
            heard("\($0)")
            one.setUnknown()
        }
        one.setUnknown()
        for place in [20, 20.2, 21] { one.controlAt(place) }
        #expect(heard.all.suffix(2) == ["20.0", "21.0"] && !one.isKnown)
        one.onChange { _ in one.remove() }
        one.controlAt(60)
        #expect(one.stage == nil)
    }

    /// Being disabled and enabled again is enough to lose it, also if it wasn't moved meanwhile.
    @Test func whatWasDisabledHasToBeTakenAgain() {
        let card = stage.add(CardModel(CardOptions(title: "Drums"))), one = card.add(FaderModel(FaderOptions(label: "Volume", value: 25, step: 0.5, pickup: 50, takesHold: .scaled)))
        one.controlAt(75)
        #expect(one.value == 62.5)
        card.setEnabled(false)
        card.setEnabled(true)
        one.controlAt(75.5)
        #expect(one.value == 62.5)
        one.controlAt(80)
        #expect(one.value == 70)            // From 75 on, where it lay: 62.5 and a fifth of what is left
        card.setHidden(true)
        one.controlAt(10)
        card.setHidden(false)
        one.controlAt(10.5)
        #expect(one.value == 70)
    }

    /// Disabled from the start: where it lay then is what it is counted from.
    @Test func oneThatWasNeverEnabled() {
        let one = stage.add(FaderModel(FaderOptions(label: "Volume", value: 40, pickup: 75, takesHold: .jump, disabled: true)))
        one.controlAt(80)
        one.setEnabled(true)
        one.controlAt(81)
        #expect(one.value == 40)
        one.controlAt(82)
        #expect(one.value == 82)
    }

    /// A value that lies between two steps stays when the control comes to that step.
    @Test func betweenTwoStepsNothingMoves() {
        let one = stage.add(DialModel(DialOptions(label: "Pitch", value: 440, min: 20, max: 20_000, pickup: 100, onChange: { [heard] in heard("\($0)") }, scale: .log)))
        one.controlAt(440)
        #expect(one.value == 440 && heard.all.isEmpty && one.control == nil)
    }

    // MARK: A value that nobody knows

    @Test func whatIsUnknownIsNoNumber() {
        let one = fader(nil, defaultValue: 20)
        #expect(!one.isKnown && one.value == 0 && one.written == "--" && one.spoken == "not known" && one.filled == 0...0 && one.at == nil)
        one.nudge(1)
        one.setValue(.nan)
        #expect(!one.isKnown && stage.registry.answer("volume", .nudge(1)) == Answer(outcome: .noEffect))
        #expect(json(stage.registry.document(.init(app: "a"))["affordances"]?.list?.first?["state"]) == #"{"default":20,"max":100,"min":0,"step":1,"value":null}"#)
        #expect(stage.registry.operate("volume", .set(0)) == .done && one.isKnown && one.written == "0" && heard.all == ["0.0"])
        #expect(!FaderModel(FaderOptions(value: .nan)).isKnown && !SliderModel(SliderOptions(value: .nan)).isKnown)
    }

    /// Letting go of a spring that nobody set doesn't set it.
    @Test func aSpringThatNobodySet() {
        let one = fader(nil, sprung: true)
        stage.focus(one, hold: true)
        stage.turn(3)
        stage.letGo()
        #expect(!one.isKnown && heard.all.isEmpty)
        one.drag(from: 0.5, to: 0.8)
        one.dropped()
        #expect(one.value == 0 && one.isKnown && heard.all == ["80.0", "0.0"])
    }

    /// A finger on one that isn't known drags the value to the end, and not the control that lies elsewhere.
    @Test func aFingerKeepsWhatItTook() {
        let one = fader(nil, pickup: 25)
        for share in [0.6, 0.5, 0.45] { one.drag(from: 0.6, to: share) }
        one.dropped()
        #expect(heard.all == ["60.0", "50.0", "45.0"] && one.value == 45 && one.affordances[0].control == 25)
    }

    /// An endless one turns under a finger and by the dial, and there is nothing to go on from.
    @Test func anEndlessDialWithoutAValue() {
        let one = stage.add(DialModel(DialOptions(label: "Shape", value: nil, endless: true, onChange: { [heard] in heard("\($0)") }, scale: .even, steps: 10)))
        stage.focus(one, hold: true)
        stage.turn(3)
        let turned = one.knob
        one.follow(from: 0, to: 40)
        one.follow(from: 0, to: 80)
        #expect(turned != 0 && one.knob != turned && !one.isKnown && heard.all.isEmpty)
        one.dropped()
        one.go(toStep: 5)
        #expect(one.isKnown && one.value == 50)
    }

    @Test func aStripWhoseLevelNobodyKnows() throws {
        let made = try Factory.add("mixer_strip", ["label": "Drums", "level": .null, "on_level": true], to: stage), strip = try #require(made as? MixerStripModel)
        #expect(!strip.isKnown && strip.level == -60 && strip.reads == "Drums: not known" && stage.registry.list().first?.isKnown == false)
        strip.setLevel(-3)
        #expect(strip.isKnown && strip.reads == "Drums: -3 dB")
        try Factory.change(strip, "tone", to: "danger")         // Something else doesn't touch it
        #expect(strip.level == -3)
        try Factory.change(strip, "level", to: .null)
        #expect(!strip.isKnown)
        let another = try Factory.add("mixer_strip", ["label": "Bass"], to: stage), other = try #require(another as? MixerStripModel)
        #expect(other.isKnown && other.level == 0)              // Left out isn't unknown
    }

    #if os(macOS)
    @Observable final class Sound {
        var level: Double?
        var mix = 40.0
    }

    /// The same as views: bound to a number that may be missing or to one that is always there, given as it is, or left out.
    @Test func viewsOfWhatMayBeUnknown() async throws {
        let sound = Sound()
        let shown = Shown(size: CGSize(width: 500, height: 900)) {
            @Bindable var sound = sound
            ArxPage(title: "Sound") {
                ArxFader(label: "Level", value: $sound.level, length: 60)
                ArxDial(label: "Mix", value: $sound.mix, size: 80)
                ArxFader(label: "Fixed", value: nil, length: 60)
                ArxFader(label: "Own", length: 60)
                ArxMixerStrip(label: "Drums", level: nil, length: 60)
            }
        }
        try await shown.until("they are there") { shown.stage.component("drums") != nil }
        let all = shown.stage.registry
        #expect(all.list().map(\.isKnown) == [false, true, false, true, false])
        #expect(all.operate("level", .set(0)) == .done && sound.level == 0 && all.operate("mix", .nudge(1)) == .done && sound.mix == 41)
        sound.level = nil
        try await shown.until("nobody knows it any more") { all.list().first?.isKnown == false }
        // What the app says is so: this one stays unknown
        #expect(all.operate("fixed", .set(3)) == .done)
        try await shown.until("it is unknown again") { all.list().first { $0.id == "fixed" }?.isKnown == false }
    }

    /// Without a value there is no cap and nothing is lit, and 0 is something else. With `jump` it looks as if there were no control.
    @Test func whatShowsOfAHand() async throws {
        func picture(_ options: FaderOptions, _ dial: DialOptions) async throws -> Data {
            let shown = Shown(size: CGSize(width: 300, height: 260)) { HStack { ArxFader(options); ArxDial(dial) } }
            try await shown.until("they are there") { shown.stage.component("mix")?.frame != nil }
            return try shown.picture()
        }
        func pair(_ value: Double?, _ pickup: Double?, _ how: TakesHold) async throws -> Data {
            try await picture(FaderOptions(label: "Volume", value: value, length: 150, pickup: pickup, takesHold: how), DialOptions(label: "Mix", value: value, size: 150, pickup: pickup, takesHold: how))
        }
        let bare = try await pair(70, nil, .pickup), hollow = try await pair(70, 20, .pickup), jump = try await pair(70, 20, .jump), scaled = try await pair(70, 20, .scaled)
        #expect(bare == jump && bare == scaled && bare != hollow)
        let unknown = try await pair(nil, nil, .pickup), none = try await pair(0, nil, .pickup), unknownWithHand = try await pair(nil, 20, .pickup)
        #expect(unknown != none && unknown == unknownWithHand)
    }

    /// How far rows are from each other, and that nothing else changes with it.
    @Test func rowsOfStepsApart() async throws {
        func pads(_ gap: Int, _ rowGap: Int) async throws -> (across: Double, down: Double, high: Double) {
            let shown = Shown(size: CGSize(width: 400, height: 300)) { ArxStepSequencer(label: "Beat", rows: ["A", "B"], steps: 4, gap: gap, rowGap: rowGap, width: .points(300)) }
            try await shown.until("its pads are there") { shown.stage.component("beat")?.stopFrames.count ?? 0 >= 8 }
            let all = try #require(shown.stage.component("beat")).stopFrames, first = try #require(all[0]), next = try #require(all[1]), below = try #require(all[4])
            return (next.minX - first.maxX, below.minY - first.maxY, first.height)
        }
        let both = try await pads(9, -1), rows = try await pads(9, 20), touching = try await pads(9, 0)
        #expect(abs(both.across - 9) < 0.6 && abs(both.down - 9) < 0.6)
        #expect(abs(rows.across - 9) < 0.6 && abs(rows.down - 20) < 0.6 && abs(rows.high - both.high) < 0.6 && abs(touching.down) < 0.6)
    }
    #endif

    // MARK: Sections

    @Test func theSectionsOfAPage() {
        let far = String(repeating: "x", count: 70)
        for (label, id) in [("Filter, Cutoff", "cutoff"), ("Drive", ""), ("Far", far)] { stage.add(SliderModel(SliderOptions(label: label, id: id))) }
        stage.add(ButtonModel(ButtonOptions(label: "Save")))
        func says(_ groups: [PageSection]) -> ArxValue { stage.registry.document(.init(app: "a", groups: groups)) }
        func one(_ document: ArxValue, _ id: String) -> ArxValue? { document["affordances"]?.list?.first { $0["id"]?.text == id } }
        let plain = stage.registry.document(.init(app: "a")), nobody = PageSection(id: "none", label: "None", has: ["nobody": "Nobody"])
        #expect(says([]) == plain && says([nobody, PageSection(id: "empty", has: [:])]) == plain && plain["groups"] == nil)
        // A bare name that is empty leaves the whole one, and an id that is too long is cut on both sides
        let some = says([PageSection(id: "filter", label: "Filter", has: ["cutoff": "Cutoff", "drive": "", far: "Near"]), nobody])
        #expect(some["groups"] == [["id": "filter", "label": "Filter", "context": "main"]])
        #expect(one(some, "cutoff")?["label"] == "Cutoff" && one(some, "drive")?["label"] == "Drive" && one(some, "drive")?["group"] == "filter" && one(some, Words.fitted(far))?["label"] == "Near")
        #expect(one(some, "save")?["group"] == nil && stage.registry.list().first?.label == "Filter, Cutoff")
        // What two name is in the last, and a section without a label is called by its id
        let two = says([PageSection(id: "a", label: "A", has: ["drive": "D"]), PageSection(id: far, has: ["drive": "E"])])
        #expect(two["groups"] == [["id": .string(Words.fitted(far)), "label": .string(Words.fitted(far)), "context": "main"]] && one(two, "drive")?["label"] == "E")
        stage.dialog(DialogOptions(title: "Wait", buttons: [DialogButton(label: "Ok")]))
        #expect(says([PageSection(id: "filter", label: "Filter", has: ["cutoff": "Cutoff"])])["groups"] == nil)
    }

    // MARK: What was left open

    @Test func whatIsSentToBackIsAnsweredAsForAnyButton() {
        stage.dialog(DialogOptions(title: "Low battery", buttons: [DialogButton(label: "Ok")]))
        let key = stage.registry.key
        for operation in [ArxOperation.choose(""), .choose("x"), .set(.nan), .set(1), .flip(on: true), .nudge(1), .move(1), .confirm, .go(to: 1)] {
            #expect(stage.registry.operate("back", operation) == stage.registry.operate("ok", operation), "\(operation)")
        }
        #expect(stage.registry.operate("back", .confirm, in: key) == .unsupported && stage.registry.operate("ok", .confirm, in: key) == .unsupported)
        #expect(stage.registry.operate("back", .choose("")) == .badArguments && stage.registry.operate("back", .choose("x")) == .unsupported)
        #expect(stage.registry.operate("back", .invoke()) == .done)
    }

    @Test func cardsThatEverybodySeesKeepTheirIds() {
        func down(_ card: String) -> HandCard { HandCard(card: card, faceUp: false) }
        let hand = stage.add(CardHandModel(CardHandOptions(cards: ["QH", "9S", "6D"].map { HandCard(card: $0) }, picks: true)))
        hand.pick(["card-1"])
        hand.setCards([down("QH"), down("9S"), down("6D")])
        #expect(hand.cards.map(\.id) == ["card-1", "card-2", "card-3"] && hand.picked == ["card-1"])
        hand.setCards([down("6D"), down("QH"), down("9S")])
        #expect(hand.cards.map(\.id) == ["card-4", "card-5", "card-6"] && hand.picked.isEmpty)
        hand.setCards([down("6D"), down("9S")])
        #expect(hand.cards.map(\.id) == ["card-4", "card-6"])
        hand.setCards([HandCard(card: "9S"), down("6D")])
        #expect(hand.cards.map(\.id) == ["card-7", "card-8"])
        hand.setCards([HandCard(card: "QH"), HandCard(card: "9S"), down("6D"), down("KD")])
        #expect(hand.cards.map(\.id) == ["card-9", "card-7", "card-8", "card-10"])
        hand.setCards([down("6D"), HandCard(card: "9S"), down("KD"), HandCard(card: "QH")])
        #expect(hand.cards.map(\.id) == ["card-8", "card-7", "card-10", "card-9"])
    }

    @Test func notesThatAreShorterThanTheGrid() throws {
        let some = [RollNote(id: "a", note: 60, at: 0, length: 0.25), RollNote(id: "b", note: 62, at: 1.25, length: 0.5), RollNote(id: "c", note: 64, at: 3.75, length: 0.25)]
        let roll = stage.add(PianoRollModel(PianoRollOptions(label: "Lead", notes: some, length: 4, snap: 0.25)))
        roll.setSnap(1)
        roll.setNotes(some)
        stage.focus(roll, hold: true)
        stage.letGo()
        #expect(roll.notes == some && PianoRollModel(PianoRollOptions(notes: some, length: 4, snap: 1)).notes == some)
        // What it is to others is within its own ends
        for one in stage.registry.list() where one.kind == .range { #expect((one.min...one.max).contains(one.value), "\(one.id)") }
        // A finger moves one by the grid, and doesn't make it longer
        #expect(roll.grab(.body, "b"))
        roll.drag(quarters: 1, notes: 1)
        roll.dropped(meant: true)
        #expect(roll.notes[1] == RollNote(id: "b", note: 63, at: 2.25, length: 0.5))
        roll.setNotes([RollNote(id: "x", note: 60, at: 0, length: 0)])
        #expect(roll.notes[0].length == 1)
    }

    @Test func choicesOfMany() throws {
        func wheel(_ id: String, _ count: Int) -> WheelModel { stage.add(WheelModel(WheelOptions(id: id, items: (0..<count).map(String.init), chosen: count / 2))) }
        let most = wheel("most", 256), more = wheel("more", 257), all = stage.registry.list()
        #expect(all[0].kind == .choice && all[0].items.count == 256 && all[0].itemsStart == 0 && all[0].items[128].chosen)
        #expect(all[1].kind == .list && all[1].items.count == 101 && all[1].itemsStart == 78)
        #expect(stage.registry.operate("most", .choose("255")) == .done && most.chosen == 255 && stage.registry.operate("more", .choose("255")) == .unsupported && more.chosen == 128)
    }

    /// A picture alone doesn't say it, and on a tiny screen less than elsewhere.
    @Test func theToolsOfARollSayWhatTheyAre() {
        let roll = stage.add(PianoRollModel(PianoRollOptions(label: "Lead", notes: [RollNote(id: "a", note: 60, at: 0)], tools: true)))
        let said = PianoRollModel.Tool.allCases.map { tool in
            stage.turn(to: roll, stop: roll.stop(of: tool))
            return roll.aside
        }
        #expect(said == ["select several", "split", "remove", "zoom", "zoom of notes"] && roll.name(of: .several) == "Lead, select several")
        stage.turn(to: roll, stop: roll.addStop)
        #expect(roll.aside.isEmpty)
    }

    // MARK: Skins

    /// A file that an older `arxenal-skin` made says what is wrong with it, and which skin it is, as soon as it is loaded.
    @Test func anOldSkinSaysWhatItLacks() throws {
        let text = try #require(try String(data: Catalogue.data("../catalogue/seeds/examples/harbour.skin.json"), encoding: .utf8)), file = try ArxValue(json: Data(text.utf8))
        /// The file without what is at that place of its second skin, which is the light one.
        func without(_ path: [String], _ instead: ArxValue? = nil) -> String {
            func take(_ value: ArxValue, _ path: ArraySlice<String>) -> ArxValue {
                guard case .object(var all) = value, let name = path.first else { return value }
                all[name] = path.count == 1 ? instead : all[name].map { take($0, path.dropFirst()) }
                return .object(all)
            }
            var skins = file["skins"]?.list ?? []
            skins[1] = take(skins[1], path[...])
            return json(["skins": .array(skins)])
        }
        func error(_ text: String) -> FactoryError? { #expect(throws: FactoryError.self) { try Skin.all(json: text) } }
        #expect(throws: Never.self) { try Skin.all(json: json(file)) }
        let cards = error(without(["derived", "surface", "cards"]))
        #expect(cards == .skin("harbour_light", .missing("derived.surface.cards")))
        #expect(cards?.description == "The skin \"harbour_light\" can't be used: \"derived.surface.cards\" can't be left out. It was made for an earlier round of the kit: make its file again with arxenal-skin.")
        // Anything that something is drawn with, however deep it is
        #expect(error(without(["derived", "raised", "keys", "gone_black"])) == .skin("harbour_light", .missing("derived.raised.keys.gone_black")))
        #expect(error(without(["derived", "background", "controls", "soft", "danger", "disabled", "ink"])) == .skin("harbour_light", .missing("derived.background.controls.soft.danger.disabled.ink")))
        #expect(error(without(["derived", "background", "muted"], "blue")) == .skin("harbour_light", .wrong("derived.background.muted", expected: "a colour such as #3D9BFF")))
        #expect(error(without(["anywhere", "hint"])) == .skin("harbour_light", .missing("anywhere.hint")))
        #expect(error(without(["stroke"])) == .skin("harbour_light", .missing("stroke")))
        #expect(error(without(["id"])) == .skin("2", .missing("id")))
        #expect(throws: FactoryError.skin("harbour_light", .missing("derived.surface.cards"))) { try Skin(json: without(["derived", "surface", "cards"]), id: "harbour_light") }
    }
}
