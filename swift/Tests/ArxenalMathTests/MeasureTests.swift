import Foundation
import ArxenalMath
import Testing

/// What sensors measure, how something lies, the air, places and times of the day, against the files that hold all platforms to the same arithmetic. As those have numbers of
/// seven digits, a thousandth of the value counts as the same, or 0.001 if that is more.
@Suite struct MeasureTests {
    private func near(_ ours: Double?, _ theirs: Double?, within: Double? = nil) -> Bool {
        guard let ours, let theirs else { return (ours == nil) == (theirs == nil) }
        return abs(ours - theirs) <= within ?? max(0.001, abs(theirs) / 1000)
    }

    struct File: Decodable {
        struct Unit: Decodable { let id: String, label: String, factor: Double, offset: Double, step: Double }
        struct Shown: Decodable { let quantity: String, value: Double, unit: String, shows: String }
        struct Rounded: Decodable { let value: Double, step: Double, gives: Double }
        struct Span: Decodable { let from: Double, to: Double }
        struct Among: Decodable { let value: Double, gives: Int }
        struct Sample: Decodable { let at: Int, value: Double }
        struct Change: Decodable { let samples: [Sample], seconds: Int, gives: Double? }
        let quantities: [String: [Unit]], shown: [Shown], rounded: [Rounded], spans: [Span], among: [Among], changes: [Change]
    }

    @Test func measuresJSON() throws {
        let file = try Cases.read("measures", as: File.self)
        #expect(Set(Quantity.allCases.map(\.rawValue)) == Set(file.quantities.keys) && file.shown.count == 120 && file.rounded.count >= 7 && file.among.count >= 9 && file.changes.count >= 7)
        for (name, units) in file.quantities {
            let ours = try #require(Quantity(rawValue: name)).units
            #expect(ours == units.map { MeasureUnit(id: $0.id, label: $0.label, factor: $0.factor, offset: $0.offset, step: $0.step) } && ours[0].conversion == Conversion(), "\(name)")
        }
        for one in file.shown {
            let shows = try #require(Quantity(rawValue: one.quantity)).unit(one.unit).text(one.value)
            #expect(shows == one.shows, "\(one) but \(shows)")
        }
        for one in file.rounded { #expect(near(Measures.rounded(one.value, to: one.step), one.gives), "\(one)") }
        let spans = file.spans.map { Measures.Span(from: $0.from, to: $0.to) }
        for one in file.among { #expect(Measures.among(spans, one.value) ?? -1 == one.gives, "\(one)") }
        for one in file.changes { #expect(near(Measures.change(one.samples.map { Measures.Sample(at: $0.at, value: $0.value) }, in: one.seconds), one.gives), "\(one)") }
        #expect(Measures.among([], 1) == nil && Measures.among(spans, .nan) == nil && Measures.rounded(.nan, to: 1).isNaN && Measures.rounded(1.26, to: 0) == 1.26)
        #expect(Quantity.mass.unit("stone").id == "g" && Quantity.mass.unit("kg").text(482, step: 0.005) == "0.480 kg")
        #expect(Measures.change([.init(at: 0, value: 1), .init(at: 0, value: 2)], in: 1) == nil && Measures.change([.init(at: 0, value: .nan), .init(at: 9, value: 2)], in: 1) == nil)
    }

    struct Motion: Decodable {
        struct Tilt: Decodable { let gravity: [Double], pitch: Double?, roll: Double?, offLevel: Double? }
        struct Heading: Decodable { let gravity: [Double], field: [Double], gives: Double? }
        struct Point: Decodable { let degrees: Double, of4: Int, of8: Int, of16: Int }
        struct Turn: Decodable { let from: Double, to: Double, gives: Double }
        struct Gone: Decodable { let words: Int, gap: Int, each: Int, after: Int, gives: Int }
        let tilt: [Tilt], heading: [Heading], points: [Point], turn: [Turn], goneBy: [Gone]
        enum CodingKeys: String, CodingKey { case tilt, heading, points, turn, goneBy }
    }

    /// Where words that go by are, worked out from the time and never waited for.
    @Test func howFarWordsHaveGone() throws {
        let all = try Cases.read("motion", as: Motion.self).goneBy
        #expect(all.count >= 33)
        for one in all { #expect(GoingBy.gone(after: one.after, words: one.words, gap: one.gap, each: one.each) == one.gives, "\(one)") }
        // Numbers that nobody means don't stop the program
        #expect(GoingBy.gone(after: .max, words: .max, gap: .max, each: .max) >= 0 && GoingBy.gone(after: 3000, words: .min, gap: .min, each: .min) == 0 && GoingBy.gone(after: 9, words: 0, gap: 0, each: 60) == 0)
        print("Tried \(all.count) places of words that go by")
    }

    @Test func motionJSON() throws {
        let file = try Cases.read("motion", as: Motion.self)
        #expect(file.tilt.count >= 9 && file.heading.count >= 8 && file.points.count >= 16 && file.turn.count >= 7)
        func vector(_ all: [Double]) -> Vector { Vector(all[0], all[1], all[2]) }
        for one in file.tilt {
            let ours = Orientation.tilt(gravity: vector(one.gravity))
            #expect(near(ours?.pitch, one.pitch, within: 0.01) && near(ours?.roll, one.roll, within: 0.01) && near(ours?.offLevel, one.offLevel, within: 0.05), "\(one) but \(String(describing: ours))")
        }
        for one in file.heading {
            let ours = Orientation.heading(gravity: vector(one.gravity), field: vector(one.field))
            #expect((ours == nil) == (one.gives == nil) && abs(Orientation.turn(from: ours ?? 0, to: one.gives ?? 0)) < 0.5, "\(one) but \(String(describing: ours))")
        }
        for one in file.points { #expect([4, 8, 16].map { Orientation.point(of: one.degrees, among: $0) } == [one.of4, one.of8, one.of16], "\(one)") }
        for one in file.turn { #expect(near(Orientation.turn(from: one.from, to: one.to), one.gives), "\(one)") }
        #expect(Orientation.around(-0.0).sign == .plus && Orientation.around(360) == 0 && Orientation.around(.nan) == 0 && Orientation.point(of: -1, among: 7) == 0)
        #expect(Orientation.tilt(gravity: Vector(.nan, 0, 1)) == nil && Orientation.heading(gravity: Vector(0, 0, 1), field: Vector(0, 0, 0)) == nil)
    }

    struct Weather: Decodable {
        struct Altitude: Decodable { let pressure: Double, reference: Double, gives: Double? }
        struct Sea: Decodable { let pressure: Double, altitude: Double, gives: Double? }
        struct Damp: Decodable { let temperature: Double, humidity: Double, gives: Double? }
        struct Cold: Decodable { let temperature: Double, wind: Double, gives: Double? }
        let altitude: [Altitude], atSeaLevel: [Sea], dewPoint: [Damp], heatIndex: [Damp], windChill: [Cold]
    }

    @Test func airJSON() throws {
        let file = try Cases.read("air", as: Weather.self)
        #expect(file.altitude.count >= 12 && file.atSeaLevel.count >= 5 && file.dewPoint.count >= 15 && file.heatIndex.count >= 11 && file.windChill.count >= 6)
        // What the file has is rounded to a tenth, or to two digits
        for one in file.altitude { #expect(near(Air.altitude(pressure: one.pressure, reference: one.reference), one.gives, within: 0.06), "\(one)") }
        for one in file.atSeaLevel { #expect(near(Air.atSeaLevel(pressure: one.pressure, altitude: one.altitude), one.gives, within: 0.006), "\(one)") }
        for one in file.dewPoint { #expect(near(Air.dewPoint(temperature: one.temperature, humidity: one.humidity), one.gives, within: 0.006), "\(one)") }
        for one in file.heatIndex { #expect(near(Air.heatIndex(temperature: one.temperature, humidity: one.humidity), one.gives, within: 0.006), "\(one)") }
        for one in file.windChill { #expect(near(Air.windChill(temperature: one.temperature, wind: one.wind), one.gives, within: 0.006), "\(one)") }
        #expect(near(Air.pressure(at: 1000), 898.746) && Air.pressure(at: 12000) == nil && Air.altitude(pressure: 0) == nil && Air.altitude(pressure: .infinity) == nil && Air.dewPoint(temperature: 20, humidity: 0) == nil)
        #expect(Air.atSeaLevel(pressure: .nan, altitude: 0) == nil && Air.heatIndex(temperature: 9, humidity: 90) == nil && Air.heatIndex(temperature: .nan, humidity: 90) == nil && Air.windChill(temperature: 12, wind: 9) == nil)
    }

    struct Places: Decodable {
        struct Written: Decodable { let degrees: Double, decimal: String, minutes: String, seconds: String, negative: Bool }
        let written: [Written]
    }

    @Test func placesJSON() throws {
        let file = try Cases.read("places", as: Places.self)
        #expect(file.written.count >= 10)
        for one in file.written {
            let ours = PlaceForm.allCases.compactMap { PlaceText(one.degrees, $0) }
            #expect(ours.map(\.text) == [one.decimal, one.minutes, one.seconds], "\(one) but \(ours.map(\.text))")
            #expect(ours[0].isNegative == one.negative, "\(one)")
        }
        #expect(PlaceText(.nan, .decimal) == nil && PlaceText(361, .minutes) == nil && PlaceText(-0.000001, .decimal)?.isNegative == false)
        #expect(PlaceText.isPlace(latitude: -90, longitude: 180) && !PlaceText.isPlace(latitude: 91, longitude: 0) && !PlaceText.isPlace(latitude: 0, longitude: .nan))
    }

    struct Clocks: Decodable {
        struct Hands: Decodable { let time: String, hour: Double, minute: Double, second: Double?, ofTwelve: Int }
        let hands: [Hands], invalid: [String]
    }

    @Test func clocksJSON() throws {
        let file = try Cases.read("clocks", as: Clocks.self)
        #expect(file.hands.count >= 7 && file.invalid.count >= 13)
        for one in file.hands {
            let time = try #require(TimeOfDay(one.time), "\(one)")
            #expect(near(time.hands.hour, one.hour) && near(time.hands.minute, one.minute) && near(time.hands.second, one.second) && time.hourOfTwelve == one.ofTwelve, "\(one) but \(time.hands)")
        }
        for text in file.invalid { #expect(TimeOfDay(text) == nil, "\(text)") }
        #expect(TimeOfDay("9:05")?.description == "09:05" && TimeOfDay("00:05:09")?.ofTwelve == "12:05:09" && TimeOfDay("12:00")?.isMorning == false)
    }

    /// The day that was wanted isn't forgotten because the last date is before it.
    @Test func aDateStaysWithinItsLimits() throws {
        let first = try #require(ArxDate("2026-01-15")), last = try #require(ArxDate("2026-04-20"))
        var one = DateSetting()
        one.set(try #require(ArxDate("2026-03-31")))
        one.turn(.month, by: 1)
        one.keep(from: first, to: last, turning: .month)
        #expect(one.date == last)
        one.turn(.month, by: -1)
        one.keep(from: first, to: last, turning: .month)
        #expect(one.date.description == "2026-03-31")
        one.turn(.day, by: 10)          // Past the end it starts over
        #expect(one.date.description == "2026-03-10")
    }
}
