import Foundation
import ArxenalMath
import Testing

/// Where keys lie, MIDI Polyphonic Expression and playing cards, by the catalogue's files.
@Suite struct NinthRoundMathTests {
    private func near(_ ours: Double?, _ theirs: Double) -> Bool { abs((ours ?? .nan) - theirs) <= max(0.001, abs(theirs) / 1000) }

    struct Music: Decodable {
        struct Board: Decodable {
            struct Key: Decodable { let note: Int, middle: Double }
            struct At: Decodable { let x: Double, pitch: Double, low: Int, high: Int }
            let from: Int, to: Int, hasFrom: Int, hasTo: Int, whites: Int, keys: [Key], at: [At]
        }
        struct MPE: Decodable {
            struct Zones: Decodable { struct Step: Decodable { let zone: String, members: Int, bytes: [UInt8], lower: [Int], upper: [Int] }; let published: String, steps: [Step] }
            struct Bend: Decodable { let semitones: Double, range: Int, bend: Int, bytesOnChannel3: [UInt8] }
            struct Channels: Decodable { struct Step: Decodable { let begins: Int?, gets: Int?, ends: Int?, on: Int? }; let members: [Int], steps: [Step] }
            struct Fingers: Decodable {
                struct Bend: Decodable { let note: Int, began: Double, x: Double, bend: Double }
                struct Slide: Decodable { let began: Double, up: Double, absolute: Double, relative: Double }
                let from: Int, to: Int, bends: [Bend], slides: [Slide]
            }
            let bendRange: Int, managerBendRange: Int, slideController: Int, zones: [Zones], bends: [Bend], setBendRange: [UInt8], channels: Channels, fingers: Fingers
        }
        let boards: [Board], mpe: MPE
    }

    @Test func boards() throws {
        let file = try Cases.read("music", as: Music.self)
        #expect(file.boards.count == 3)
        for one in file.boards {
            let keys = Keybed(from: one.from, to: one.to)
            #expect(keys.from == one.hasFrom && keys.to == one.hasTo && keys.whites == one.whites && keys.count == one.keys.count)
            for key in one.keys { #expect(near(keys.middle(key.note), key.middle) && near(keys.span(key.note).left + keys.span(key.note).width / 2, key.middle), "\(key)") }
            for at in one.at {
                #expect(abs(keys.pitch(at: at.x) - at.pitch) < 0.01, "\(at)")
                #expect(keys.note(at: at.x, 0.2) ?? -1 == at.low && keys.note(at: at.x, 0.8) ?? -1 == at.high, "\(at)")
            }
        }
        // One key alone, both ends of it black, and nonsense
        #expect(Keybed(from: 60, to: 60).whites == 1 && Keybed(from: 200, to: -5).from == 127 && Keybed(from: 60, to: 60).pitch(at: .nan) == 60 && Keybed().note(at: .nan, 0.5) == nil)
    }

    @Test func polyphonicExpression() throws {
        let file = try Cases.read("music", as: Music.self).mpe
        #expect(MPE.bendRange == file.bendRange && MPE.managerBendRange == file.managerBendRange && MPE.slideController == file.slideController)
        #expect(file.zones.count == 6 && file.bends.count == 9)
        for one in file.zones {
            var zones = MPE.Zones(lower: 0, upper: 0)
            for step in one.steps {
                let zone = try #require(MPE.Zone(rawValue: step.zone))
                #expect(MPE.configuration(zone, members: step.members).flatMap(\.self) == step.bytes, "\(one.published)")
                zones = zones.configured(zone, members: step.members)
                #expect(zones.members(.lower) == step.lower && zones.members(.upper) == step.upper, "\(one.published)")
            }
        }
        for one in file.bends {
            #expect(MPE.value(ofBend: one.semitones, range: one.range) == one.bend && MPE.bend(channel: 3, semitones: one.semitones, range: one.range) == one.bytesOnChannel3, "\(one)")
            if one.range > 0, abs(one.semitones) < Double(one.range) { #expect(abs(MPE.semitones(ofBend: one.bend, range: one.range) - one.semitones) < 0.01) }
        }
        #expect(MPE.setBendRange(channel: 3, semitones: 48).flatMap(\.self) == file.setBendRange)
        var channels = MPE.Channels(file.channels.members)
        for step in file.channels.steps {
            if let note = step.begins { #expect(channels.take(note) == step.gets, "\(step)") } else if let note = step.ends, let on = step.on { channels.giveBack(on, note) }
        }
        #expect(MPE.noteOn(channel: 2, note: 60, velocity: 0) == [0x91, 60, 1] && MPE.noteOff(channel: 2, note: 60) == [0x81, 60, 64] && MPE.pressure(channel: 2, 1) == [0xD1, 127] && MPE.slide(channel: 16, 0.5) == [0xBF, 74, 64])
        var none = MPE.Channels([])
        #expect(none.take(60) == 0 && MPE.seven(.nan) == 0)
    }

    @Test func fingers() throws {
        let file = try Cases.read("music", as: Music.self).mpe.fingers, keys = Keybed(from: file.from, to: file.to)
        for one in file.bends { #expect(abs(MPE.bend(on: keys, note: one.note, began: one.began, at: one.x) - one.bend) < 0.01, "\(one)") }
        for one in file.slides { #expect(near(MPE.slide(began: one.began, at: one.up, relative: false), one.absolute) && near(MPE.slide(began: one.began, at: one.up, relative: true), one.relative), "\(one)") }
        // Wherever a finger comes down, it isn't bent there
        for x in stride(from: 0.01, to: 1, by: 0.01) { if let note = keys.note(at: x, 0.8) { #expect(abs(MPE.bend(on: keys, note: note, began: x, at: x)) < 1e-9, "\(x)") } }
    }

    struct Cards: Decodable {
        struct Card: Decodable { let code: String, suit: String?, rank: String?, red: Bool }
        struct Dice: Decodable { struct Below: Decodable { struct Each: Decodable { let count: Int, gives: Int }; let seed: UInt32, each: [Each] }; let seed: UInt32, gives: [UInt32], inPlaceOf0: UInt32, below: Below }
        struct Shuffled: Decodable { let seed: UInt32, count: Int, from: [Int] }
        let cards: [Card], notACard: [String], dice: Dice, shuffled: [Shuffled]
    }

    @Test func cardsAndTheirOrder() throws {
        let file = try Cases.read("cards", as: Cards.self), deck = Decks.deck(jokers: 2)
        #expect(deck.map(\.code) == file.cards.map(\.code) && deck.count == 54 && Decks.deck(copies: 2).count == 104)
        for (card, one) in zip(deck, file.cards) {
            #expect(card.isRed == one.red && card.rankID == one.rank ?? "joker" && PlayingCard(one.code) == card && PlayingCard(one.code.lowercased()) == card, "\(one)")
            if case .of(let suit, _) = card { #expect(suit.rawValue == one.suit) }
        }
        for one in file.notACard { #expect(PlayingCard(one) == nil, "\(one)") }
        var dice = SeededDice(seed: file.dice.seed), zero = SeededDice(seed: 0), some = SeededDice(seed: file.dice.below.seed)
        #expect(file.dice.gives.map { _ in dice.next() } == file.dice.gives && zero.next() == file.dice.gives.first && file.dice.inPlaceOf0 == SeededDice.inPlaceOfZero)
        for one in file.dice.below.each { #expect(some.below(one.count) == one.gives, "\(one)") }
        #expect(file.shuffled.count == 5)
        for one in file.shuffled { #expect(Decks.shuffled(one.count, seed: one.seed) == one.from, "\(one.seed)") }
        #expect(Decks.shuffle(deck, seed: 7).count == 54 && Set(Decks.shuffle(deck, seed: 7)) == Set(deck) && Decks.shuffled(0, seed: 1).isEmpty)
    }

    /// From between two steps the first one goes to the nearest on that side.
    @Test func aTurnFromBetweenTwoSteps() {
        let way = Way(min: -7, max: 7, step: 2)
        #expect(way.moved(0, by: 1) == 1 && way.moved(0, by: 2) == 3 && way.moved(0, by: -1) == -1 && way.moved(0, by: 0) == 1 && way.moved(1, by: 1) == 3 && way.moved(0.9, by: 1) == 1 && way.moved(0.9, by: -1) == -1)
    }
}
