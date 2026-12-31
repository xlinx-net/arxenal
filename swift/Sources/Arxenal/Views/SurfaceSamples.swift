import ArxenalMath
import SwiftUI

/// What the gallery shows of what several fingers play, and of cards.
struct SurfaceSample: View {
    @Environment(\.arxTheme) private var theme
    let name: String
    /// On a tiny screen each has the size that the kit gives it.
    private var size: Int { theme.tiny ? 0 : 90 }

    var body: some View {
        switch name {
        case "note_lanes": PieceSample()
        case "mpe_keys": KeybedSample()
        case "xy_field":
            ArxXyField(XyFieldOptions(label: "Timbre", targets: [
                XyTarget(label: "Cutoff", value: 1200, min: 20, max: 20_000, unit: "Hz", marks: [RangeMark(value: 1000, word: "1k")], scale: .log, defaultValue: 1000), XyTarget(label: "Resonance", value: 30, unit: "%"),
                XyTarget(label: "Pan", min: -50, max: 50, marks: [RangeMark(value: 0, word: "Middle")])
            ]))
            ArxXyField(XyFieldOptions(label: "Bend", targets: [XyTarget(id: "pitch", min: -100), XyTarget(id: "wheel")], canChoose: false, sprung: true, size: theme.tiny ? 0 : 170, tone: .success))
        case "xyz_surface": PadsSample()
        case "playing_card":
            ArxFlow(gap: 12) { ForEach(["QH", "10S", "AD", "6C", "JOKER-RED"], id: \.self) { ArxPlayingCard(card: $0, size: size) } }
            ArxFlow(gap: 12) {
                ArxPlayingCard(card: "7D", label: "Trump", faceUp: false, size: size, onPress: {})
                ArxPlayingCard(size: size)
            }
        default: TableSample(name: name)
        }
    }
}

/// Notes that fall on the keys below, both with the same range.
private struct PieceSample: View {
    @State private var time = 1.0
    private let from = 48, to = 72

    var body: some View {
        ArxNoteLanes(label: "Aurora", notes: [
            LaneNote(note: 48, at: 1, length: 1, hand: .left, state: .due), LaneNote(note: 55, at: 1, length: 1, hand: .left, state: .hit), LaneNote(note: 52, at: 0.5, length: 1, hand: .left, state: .missed),
            LaneNote(note: 64, at: 1.5, length: 0.5, hand: .right), LaneNote(note: 67, at: 2, length: 0.5, hand: .right), LaneNote(note: 66, at: 2.5, length: 0.5, hand: .right), LaneNote(note: 72, at: 3, length: 1.5, hand: .right, color: 0xFFC93C)
        ], from: from, to: to, time: time)
        ArxKeys(from: from, to: to, leastOctave: 0, mostOctave: 0, held: [48, 55])
        ArxSlider(label: "Now", value: $time, max: 5, step: 0.25)
    }
}

/// What each finger plays, and how many did at once.
private struct KeybedSample: View {
    @State private var sounding: [Int: MPENote] = [:]
    @State private var most = 0
    @State private var bent = 0.0

    var body: some View {
        ArxMpeKeys(MpeKeysOptions(label: "Keybed", highlight: ScaleMode.major.notes(from: 0), onStart: heard, onMove: heard, onEnd: { sounding[$0.finger] = nil }))
        ArxKeyValues(rows: [
            KeyValue(label: "Sounding", value: String(sounding.count)), KeyValue(label: "Most at once", value: String(most)), KeyValue(label: "Bent by", value: bent.formatted(.number.precision(.fractionLength(1)))),
            KeyValue(label: "Pressure", value: sounding.values.first.map { $0.pressure.map { "\(Int($0 * 100))%" } ?? "not known" } ?? "")
        ])
    }

    private func heard(_ note: MPENote) {
        sounding[note.finger] = note
        most = max(most, sounding.count)
        bent = note.bend
    }
}

/// A pad lights as long as a finger is on it, because the app says so.
private struct PadsSample: View {
    @Environment(\.arxTheme) private var theme
    @State private var on: Set<String> = []
    @State private var most = 0

    var body: some View {
        ArxXyzSurface(XyzSurfaceOptions(label: "Pads", modes: [.pads, .faders, .free], pads: (0..<8).map { SurfacePad(id: "p\($0)", lit: on.contains("p\($0)"), note: 48 + $0) }, columns: 4, rows: 2, height: theme.tiny ? 0 : 170, onStart: { one in
            on.insert(one.on)
            most = max(most, on.count)
        }, onEnd: { on.remove($0.on) }))
        ArxKeyValues(rows: [KeyValue(label: "Most at once", value: String(most))])
        ArxXyzSurface(XyzSurfaceOptions(label: "Sends", mode: .faders, faders: [SurfaceFader(label: "Hall", value: 0.7), SurfaceFader(label: "Echo", value: 0.25, color: 0xFFC93C), SurfaceFader(label: "Plate", value: 0.5)], height: theme.tiny ? 0 : 130))
        ArxXyzSurface(XyzSurfaceOptions(label: "Kit", mode: .drums, pads: [SurfacePad(id: "snare", label: "Rim", lit: true)], tone: .warning, height: theme.tiny ? 0 : 190))
    }
}

/// A game that anybody knows: draw one, play one. The rules are the app's.
private struct TableSample: View {
    @Environment(\.arxTheme) private var theme
    private var size: Int { theme.tiny ? 0 : 90 }
    let name: String
    @State private var stock: [HandCard]
    @State private var hand: [HandCard]
    @State private var played = ""
    @State private var picked: [String] = []

    init(name: String) {
        self.name = name
        // Ids that don't say which card it is
        let all = Decks.shuffle(Decks.deck(jokers: 2), seed: 7).enumerated().map { HandCard(id: "c\($0)", card: $1.code) }
        _hand = State(initialValue: Array(all.prefix(6)))
        _stock = State(initialValue: Array(all.dropFirst(6)))
    }

    var body: some View {
        if name == "card_pile" {
            ArxFlow(gap: 16) {
                ArxCardPile(label: "Stock", count: stock.count, size: size, onPress: { if let next = stock.popLast() { hand.append(next) } })
                ArxCardPile(label: "Played", count: played.isEmpty ? 0 : 53 - stock.count - hand.count + 1, top: played, faceUp: true, size: size)
                ArxCardPile(label: "Won", size: size)
            }
        }
        ArxCardHand(CardHandOptions(label: "Hand", cards: hand, size: size, onPlay: { id in
            guard let at = hand.firstIndex(where: { $0.id == id }) else { return }
            played = hand.remove(at: at).card
        }))
        if name == "card_hand" { ArxCardHand(label: "Give away", cards: ["2H", "9D", "KC", "4S"].map { HandCard(id: $0.lowercased(), card: $0) }, fan: false, picks: true, picked: $picked, most: 2, size: theme.tiny ? 0 : 80) }
    }
}
