import Foundation
import ArxenalMath
import Testing

/// Scales, ranges, notes, tempo, MIDI's values and shapes, by the files that hold all platforms to the same arithmetic. No component, and no screen.
@Suite struct SoundTests {
    /// A thousandth of the value, or 0.001 if that is more.
    private func near(_ ours: Double?, _ theirs: Double) -> Bool { abs((ours ?? .nan) - theirs) <= max(0.001, abs(theirs) / 1000) }

    struct Scale: Decodable {
        struct Point: Decodable { let at: Double, value: Double }
        let scale: RangeScale
        init(from decoder: any Decoder) throws {
            let one = try decoder.singleValueContainer()
            if let name = try? one.decode(String.self) {
                scale = name == "log" ? .log : .even
            } else {
                scale = .points(try one.decode([Point].self).map { ScalePoint(at: $0.at, value: $0.value) })
            }
        }
    }

    struct Scales: Decodable {
        struct One: Decodable {
            struct Ways: Decodable { let steps: Int, valueAt: [Double], written: [String] }
            struct AtOf: Decodable { struct Each: Decodable { let value: Double, at: Int, tie: Bool? }; let steps: Int, values: [Each] }
            struct Nudged: Decodable { struct Each: Decodable { let at: Int, by: Int, gives: Int }; let steps: Int, from: [Each] }
            let why: String, scale: Scale, min: Double, max: Double, unit: String, ways: [Ways], atOf: AtOf, nudged: Nudged
        }
        struct Wrong: Decodable { let why: String, scale: Scale, min: Double, max: Double }
        let tolerance: Double, stepsIfNobodySays: Int, tie: String, scales: [One], notAScale: [Wrong]
    }

    @Test func scalesJSON() throws {
        let file = try Cases.read("scales", as: Scales.self)
        var count = 0
        for one in file.scales {
            let kind = one.scale.scale, scale = FittedScale(kind, min: one.min, max: one.max)
            #expect(kind.fits(min: one.min, max: one.max) && scale.scale == kind)
            for ways in one.ways {
                let way = Way(min: one.min, max: one.max, scale: kind, steps: ways.steps)
                #expect(ways.valueAt.count == ways.steps + 1)
                for (at, value) in ways.valueAt.enumerated() {
                    #expect(abs(scale.value(at: at, of: ways.steps) - value) <= file.tolerance * max(abs(one.min), abs(one.max)), "\(one.why) \(at)")
                    #expect(scale.step(of: value, in: ways.steps) == at, "\(one.why) \(at)")
                    #expect(way.text(value, unit: one.unit) == ways.written[at], "\(one.why) \(at)")
                    count += 3
                }
            }
            for each in one.atOf.values { #expect(scale.step(of: each.value, in: one.atOf.steps) == each.at, "\(one.why) \(each)") }
            for each in one.nudged.from { #expect(FittedScale.nudged(each.at, by: each.by, of: one.nudged.steps) == each.gives, "\(one.why) \(each)") }
            count += one.atOf.values.count + one.nudged.from.count
        }
        for one in file.notAScale {
            #expect(!one.scale.scale.fits(min: one.min, max: one.max), "\(one.why)")
            let taken = FittedScale(one.scale.scale, min: one.min, max: one.max)
            #expect(taken.scale == .even && taken.min == one.min && taken.max == one.max, "\(one.why)")
        }
        #expect(FittedScale.steps == file.stepsIfNobodySays && file.tie == "lower" && FittedScale.step(atShare: 0.5, of: 1) == 0)
        print("Tried \(count + file.notAScale.count) scales cases")
    }

    struct Ranges: Decodable {
        struct Place: Decodable { let value: Double, at: Int?, word: String? }
        struct Options: Decodable {
            struct Mark: Decodable { let value: Double?, at: Int?, word: String? }
            let min: Double, max: Double, step: Double, scale: Scale?, steps: Int?, marks: [Mark]?
        }
        struct Turned: Decodable { let from: Place, turns: [Int], gives: [Place] }
        struct Under: Decodable { let share: Double, gives: Place }
        struct Lit: Decodable { let value: Double, fill: String, fillFrom: Double?, from: Double, to: Double }
        struct Ruled: Decodable { let most: Int, gives: [Double] }
        struct One: Decodable { let why: String, options: Options, marks: [Place], turned: [Turned], under: [Under], lit: [Lit], ruled: Ruled }
        /// A control in the hand, and what becomes of the value. `value` that is there and null: nobody knows it any more.
        struct Told: Decodable {
            enum Keys: String, CodingKey { case at, value, takesHold, onlyMovedTo, `is`, sets, has, shows }
            let at: Double?, onlyMovedTo: Double?, takesHold: String?, saysValue: Bool, value: Double?, isNow: Double?, sets: Bool, has: Bool, shows: String?
            init(from decoder: any Decoder) throws {
                let all = try decoder.container(keyedBy: Keys.self)
                (at, onlyMovedTo) = (try all.decodeIfPresent(Double.self, forKey: .at), try all.decodeIfPresent(Double.self, forKey: .onlyMovedTo))
                (takesHold, shows) = (try all.decodeIfPresent(String.self, forKey: .takesHold), try all.decodeIfPresent(String.self, forKey: .shows))
                (saysValue, value) = (all.contains(.value), try all.decodeIfPresent(Double.self, forKey: .value))
                (isNow, sets, has) = (try all.decodeIfPresent(Double.self, forKey: .is), try all.decode(Bool.self, forKey: .sets), try all.decode(Bool.self, forKey: .has))
            }
        }
        struct Hand: Decodable { let why: String, options: Options, value: Double?, takesHold: String, told: [Told] }
        let ways: [One], touch: Double, hands: [Hand]
    }

    /// The rule by itself: no component, no screen and no clock.
    @Test func howAControlInTheHandTakesHold() throws {
        let file = try Cases.read("ranges", as: Ranges.self)
        #expect(file.hands.count >= 16 && Pickup.touch == file.touch)
        var count = 0
        for one in file.hands {
            let way = Way(min: one.options.min, max: one.options.max, step: one.options.step, scale: one.options.scale?.scale, steps: one.options.steps ?? 0)
            var hand = Pickup(), value = one.value, how = try #require(TakesHold(rawValue: one.takesHold))
            for (index, told) in one.told.enumerated() {
                let here = "\(one.why), \(index)", before = value
                if let other = told.takesHold { how = try #require(TakesHold(rawValue: other)) }
                if told.saysValue {
                    value = told.value
                    hand.valueIs(value, on: way)
                }
                if let at = told.onlyMovedTo { hand.lies(at: at, on: way, value: value) }
                var sets = false
                if let at = told.at, hand.moved(to: at, on: way, value: value, takesHold: how) {
                    (sets, value) = (true, hand.target(on: way))
                }
                #expect(value.map { near(told.isNow, $0) } ?? (told.isNow == nil), "\(here): \(String(describing: value))")
                #expect(sets == told.sets && (!sets || before != value) && hand.has == told.has, "\(here): \(hand)")
                #expect([1: "up", -1: "down"][hand.way(on: way, to: value, takesHold: how)] == told.shows, "\(here)")
                count += 1
            }
        }
        print("Tried \(count) places of a control in the hand")
    }

    @Test func rangesJSON() throws {
        let file = try Cases.read("ranges", as: Ranges.self)
        #expect(file.ways.count >= 5)
        var count = 0
        for one in file.ways {
            let options = one.options
            let way = Way(min: options.min, max: options.max, step: options.step, scale: options.scale?.scale, steps: options.steps ?? 0,
                          marks: (options.marks ?? []).map { .init(value: $0.value, at: $0.at, word: $0.word ?? "") })
            func same(_ value: Double, _ wanted: Ranges.Place) -> Bool { near(value, wanted.value) && (way.isScaled ? way.at(value) : nil) == wanted.at }
            #expect(way.marks.count == one.marks.count && zip(way.marks, one.marks).allSatisfy { same($0.value, $1) && $0.word == $1.word ?? "" }, "\(one.why): \(way.marks)")
            for each in one.turned {
                var now = (value: each.from.value, leaving: 0)
                for (by, wanted) in zip(each.turns, each.gives) {
                    now = way.turned(now.value, by: by, leaving: now.leaving)
                    #expect(same(now.value, wanted), "\(one.why): \(each) but \(now)")
                }
            }
            for each in one.under { #expect(same(way.under(share: each.share), each.gives), "\(one.why): \(each)") }
            for each in one.lit {
                let lit = way.lit(each.value, fill: FillFrom(rawValue: each.fill) ?? .none, from: each.fillFrom)
                #expect(near(lit.lowerBound, each.from) && near(lit.upperBound, each.to), "\(one.why): \(each) but \(lit)")
            }
            #expect(way.ruled(most: one.ruled.most) == one.ruled.gives, "\(one.why): \(way.ruled(most: one.ruled.most))")
            count += one.marks.count + one.turned.count + one.under.count + one.lit.count + 1
        }
        print("Tried \(count) ranges cases")
    }

    /// The number that somebody would write for it: finding 14 of the review of the original.
    @Test func aStepIsExact() {
        let bend = Way(min: -2, max: 2, step: 0.1)
        #expect(bend.moved(-2, by: 20) == 0 && bend.fit(0.0000001) == 0 && bend.moved(0, by: 3) == 0.3 && bend.moved(-2, by: 20).sign == .plus)
        var now = -2.0
        for _ in 0..<20 { now = bend.moved(now, by: 1) }
        #expect(now == 0)
        #expect(Way(min: 0, max: 1e9).fit(12345678) == 12345678 && tidyText(12345678) == "12345678")
        for value in [Double.nan, .infinity, -.infinity] { #expect(bend.taken(value, or: 1) == 1 && bend.kept(value, or: 1) == 1) }
        #expect(Way(min: .nan, max: .infinity).max == 0 && Way(min: 0, max: 10, step: .nan).step == 1 && Way(min: 0, max: 10, steps: .max).steps == 1_000_000)
        #expect(bend.moved(0, by: .max) == 2 && Way(min: 1, max: 10, scale: .log).moved(1, by: .max) == 10 && Way(min: 1, max: 10, scale: .log).moved(10, by: .min) == 1)
    }

    private func tidyText(_ value: Double) -> String { Way(min: 0, max: 1e9).text(value) }

    @Test func aControlInTheHand() {
        let way = Way(min: 0, max: 100)
        var hand = Pickup()
        #expect(!hand.moved(to: 20, on: way, value: 70) && hand.way(on: way, to: 70) == 1)
        #expect(hand.moved(to: 90, on: way, value: 70) && hand.way(on: way, to: 70) == 0)      // Past it in one go
        hand.valueIs(10, on: way)
        #expect(hand.way(on: way, to: 10) == -1 && !hand.moved(to: .nan, on: way, value: 10))
    }

    struct Music: Decodable {
        struct Note: Decodable { let note: Int, hz: Double, at442: Double, c3: String, c4: String, flat: String, black: Bool }
        struct Parsed: Decodable { let text: String, c3: Int?, c4: Int? }
        struct Nearest: Decodable { let hz: Double, note: Int?, cents: Double? }
        struct Cents: Decodable { let from: Double, to: Double, cents: Double }
        struct Mode: Decodable { let id: String, notes: [Int], onD: [Int] }
        struct Level: Decodable { let db: Double, gain: Double, published: Double? }
        struct Length: Decodable { let part: Int, dots: Int, triplet: Bool, quarters: Double, tempo: Double, ms: Double }
        struct Place: Decodable { let ticks: Int, beats: Int, unit: Int, resolution: Int, bar: Int, beat: Int, tick: Int, text: String, msAt120: Double }
        struct Taps: Decodable { struct Each: Decodable { let at: [Double], gives: [Double?] }; let most: Int, pause: Double, each: [Each] }
        struct Scaled: Decodable { let value: UInt64, fromBits: Int, toBits: Int, gives: UInt64 }
        let notes: [Note], parsed: [Parsed], notANote: [String], nearest: [Nearest], cents: [Cents], modes: [Mode], levels: [Level], lengths: [Length], places: [Place], taps: Taps, scaled: [Scaled]
    }

    @Test func musicJSON() throws {
        let file = try Cases.read("music", as: Music.self)
        for one in file.notes {
            #expect(near(Notes.frequency(Double(one.note)), one.hz) && near(Notes.frequency(Double(one.note), reference: 442), one.at442) && near(Notes.note(ofFrequency: one.hz), Double(one.note)))
            #expect(Notes.name(one.note) == one.c3 && Notes.name(one.note, middle: .c4) == one.c4 && Notes.name(one.note, flats: true) == one.flat && Notes.isBlack(one.note) == one.black, "\(one)")
        }
        for one in file.parsed { #expect(Notes.parse(one.text) == one.c3 && Notes.parse(one.text, middle: .c4) == one.c4, "\(one)") }
        for one in file.notANote { #expect(Notes.parse(one) == nil, "\(one)") }
        for one in file.nearest {
            let found = Notes.nearest(toFrequency: one.hz)
            #expect(found?.note == one.note && one.cents.map { abs((found?.cents ?? .nan) - $0) < 0.05 } ?? true, "\(one)")
        }
        for one in file.cents { #expect(near(Notes.cents(from: one.from, to: one.to), one.cents)) }
        #expect(file.modes.map(\.id) == ScaleMode.allCases.map(\.rawValue))
        for one in file.modes { #expect(ScaleMode(rawValue: one.id)?.notes == one.notes && ScaleMode(rawValue: one.id)?.notes(from: 2) == one.onD, "\(one.id)") }
        for one in file.levels { #expect(near(Loudness.gain(ofDecibels: one.db), one.gain) && near(Loudness.decibels(ofGain: one.gain), one.db) && near(one.gain, one.published ?? one.gain)) }
        for one in file.lengths {
            #expect(near(NoteLength(part: one.part, dots: one.dots, isTriplet: one.triplet).quarters, one.quarters), "\(one)")
            #expect(near(MusicTime.milliseconds(ofQuarters: one.quarters, tempo: one.tempo), one.ms) && near(MusicTime.quarters(ofMilliseconds: one.ms, tempo: one.tempo), one.quarters))
        }
        for one in file.places {
            let meter = Meter(beats: one.beats, unit: one.unit), place = MusicPlace(ticks: one.ticks, in: meter, resolution: one.resolution)
            #expect(place == MusicPlace(bar: one.bar, beat: one.beat, tick: one.tick) && place.ticks(in: meter, resolution: one.resolution) == one.ticks && place.text() == one.text, "\(one) but \(place)")
            #expect(near(MusicTime.milliseconds(ofTicks: one.ticks, tempo: 120, resolution: one.resolution), one.msAt120))
        }
        #expect(TempoTaps.most == file.taps.most && TempoTaps.pause == file.taps.pause)
        for one in file.taps.each {
            var taps = TempoTaps()
            for (at, wanted) in zip(one.at, one.gives) {
                let tempo = taps.tap(at: at)
                #expect((tempo == nil) == (wanted == nil) && near(tempo ?? 0, wanted ?? 0), "\(one)")
            }
        }
        for one in file.scaled { #expect(MIDIValue.scaled(one.value, from: one.fromBits, to: one.toBits) == one.gives, "\(one)") }
        #expect(Loudness.decibels(ofGain: 0) == -.infinity && Notes.parse("") == nil && Notes.parse("C") == nil && Notes.nearest(toFrequency: .nan) == nil)
        print("Tried \(file.notes.count + file.parsed.count + file.notANote.count + file.nearest.count + file.cents.count + file.modes.count + file.levels.count + file.lengths.count + file.places.count + file.taps.each.count + file.scaled.count) music cases")
    }

    struct Shapes: Decodable {
        struct Stage: Decodable { let time: Double?, level: Double?, curve: Double?, place: Double? }
        struct Span: Decodable { let fromX: Double, fromY: Double, toX: Double, toY: Double }
        struct Envelope: Decodable { let why: String, stages: [Stage], spans: [Span], shortest: Double?, longest: Double? }
        struct Bend: Decodable { let curve: Double, atQuarters: [Double] }
        struct Time: Decodable { let ms: Double, shows: String }
        struct Wave: Decodable { let shape: String, atEighths: [Double] }
        struct Column: Decodable { let low: Double, high: Double }
        struct Columns: Decodable { let why: String, samples: [Double], from: Double, to: Double, gives: [Column] }
        struct Spectrum: Decodable { let levels: [Double], even: Bool, low: Double, high: Double, hz: [Double], gives: [Column] }
        let least: Double, held: Double, envelopes: [Envelope], bends: [Bend], times: [Time], waves: [Wave], columns: [Columns], spectra: [Spectrum]
    }

    @Test func shapesJSON() throws {
        let file = try Cases.read("shapes", as: Shapes.self)
        #expect(EnvelopeShape.least == file.least && EnvelopeShape.held == file.held)
        for one in file.envelopes {
            let times = Way(min: one.shortest ?? 1, max: one.longest ?? 10000, scale: .log)
            let spans = EnvelopeShape.spans(one.stages.map { StageShape(time: $0.place ?? $0.time, level: $0.level, curve: $0.curve ?? 0) }) { length, stage in one.stages[stage].place ?? times.share(of: times.fit(length)) }
            #expect(spans.count == one.spans.count && zip(spans, one.spans).allSatisfy { near($0.fromX, $1.fromX) && near($0.fromY, $1.fromY) && near($0.toX, $1.toX) && near($0.toY, $1.toY) }, "\(one.why)")
        }
        for one in file.bends { for (quarter, wanted) in one.atQuarters.enumerated() { #expect(near(EnvelopeShape.bend(Double(quarter) / 4, curve: one.curve), wanted), "\(one)") } }
        for one in file.times { #expect(ShortText.time(one.ms) == one.shows) }
        for one in file.waves {
            let shape = try #require(WaveShape(rawValue: one.shape))
            for (eighth, wanted) in one.atEighths.enumerated() { #expect(near(shape.value(at: Double(eighth) / 8), wanted) && near(shape.value(at: Double(eighth) / 8 - 2), wanted), "\(one)") }
        }
        func same(_ ours: [Samples.Column], _ theirs: [Shapes.Column]) -> Bool { ours.count == theirs.count && zip(ours, theirs).allSatisfy { near($0.low, $1.low) && near($0.high, $1.high) } }
        for one in file.columns { #expect(same(Samples.columns(one.samples, from: one.from, to: one.to, count: one.gives.count), one.gives), "\(one.why)") }
        for one in file.spectra {
            for (level, hz) in one.hz.enumerated() { #expect(near(SpectrumShape.frequency(of: level, count: one.levels.count, even: one.even, low: one.low, high: one.high), hz)) }
            #expect(same(SpectrumShape.columns(one.levels, even: one.even, low: one.low, high: one.high, count: one.gives.count), one.gives), "\(one.even)")
        }
        print("Tried \(file.envelopes.count + file.bends.count + file.times.count + file.waves.count + file.columns.count + file.spectra.count) shapes cases")
    }
}
