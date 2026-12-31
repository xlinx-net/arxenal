import Foundation
import ArxenalMath
import Testing

/// Days, lengths of time, series, units, gradients and QR codes, against the files that hold all platforms to the same arithmetic.
@Suite struct DaysTests {
    struct File: Decodable {
        struct Day: Decodable { let date: String, weekday: Int, dayOfYear: Int, leapYear: Bool, week: [Int], weekFromSunday: [Int] }
        struct Between: Decodable { let from: String, to: String, days: Int }
        struct Months: Decodable { let from: String, months: Int, gives: String }
        struct Shown: Decodable { let ms: Int, left: String, gone: String, goneWithTenths: String }
        let days: [Day], between: [Between], monthsAfter: [Months], shown: [Shown]
    }

    @Test func datesJSON() throws {
        let file = try Cases.read("dates", as: File.self)
        #expect(file.days.count >= 14 && file.between.count >= 5 && file.monthsAfter.count >= 5 && file.shown.count >= 10)
        for one in file.days {
            let date = try #require(ArxDate(one.date)), week = date.week(), sunday = date.week(from: 0)
            #expect(date.description == one.date && date.weekday == one.weekday && date.dayOfYear == one.dayOfYear && ArxDate.isLeap(date.year) == one.leapYear, "\(one)")
            #expect([week.year, week.week] == one.week && [sunday.year, sunday.week] == one.weekFromSunday, "\(one) but \(week) and \(sunday)")
        }
        for one in file.between {
            let from = try #require(ArxDate(one.from)), to = try #require(ArxDate(one.to))
            #expect(from.days(until: to) == one.days && from.adding(days: one.days) == to, "\(one)")
        }
        for one in file.monthsAfter { #expect(try #require(ArxDate(one.from)).adding(months: one.months).description == one.gives, "\(one)") }
        for one in file.shown {
            #expect(clockText(ms: one.ms, up: true) == one.left && clockText(ms: one.ms) == one.gone && clockText(ms: one.ms, tenths: true) == one.goneWithTenths, "\(one)")
        }
    }

    @Test func daysThatAreNone() {
        for text in ["", "/", "1/", "1/2", "2026-02-30", "2026-1-2-3", "x-1-1", "2026-12-28 ", "+2026-1-1"] { #expect(ArxDate(text, order: .dayMonthYear) == nil, "\(text)") }
        #expect(ArxDate("28 12 2026", order: .dayMonthYear)?.description == "2026-12-28" && ArxDate(year: 0, month: 0, day: 0).kept.description == "0001-01-01")
        #expect(LengthForm().longest == 359999 && LengthForm(hasDays: true, hasSeconds: false).longest == 99 * 86400 + 23 * 3600 + 59 * 60)
    }
}

@Suite struct SeriesTests {
    struct File: Decodable {
        struct Scale: Decodable { let values: [Double?], fromZero: Bool, most: Int, low: Double, high: Double, step: Double }
        struct Summary: Decodable { let values: [Double?], count: Int, low: Double?, high: Double?, last: Double?, holes: Int, endsInAHole: Bool }
        struct Nearest: Decodable { let share: Double, count: Int, gives: Int }
        struct Span: Decodable { let values: [Double?], leastStep: Double?, low: Double?, high: Double?, shares: [Double?] }
        struct Piece: Decodable { let from: Int, to: Int }
        struct Pieces: Decodable { let values: [Double?], pieces: [Piece] }
        struct Newest: Decodable { let count: Int, room: Int, each: Int, first: Int }
        struct Stroke: Decodable { let lengths: [Double], tiny: [Double], dot: String }
        let scales: [Scale], summaries: [Summary], nearest: [Nearest], spans: [Span], pieces: [Pieces], newest: [Newest], strokes: [Stroke]
    }

    @Test func seriesJSON() throws {
        let file = try Cases.read("series", as: File.self)
        #expect(file.scales.count >= 17 && file.summaries.count >= 7 && file.nearest.count >= 9)
        for one in file.scales { #expect(Series.scale(one.values, fromZero: one.fromZero, most: one.most) == Series.Scale(low: one.low, high: one.high, step: one.step), "\(one)") }
        for one in file.summaries {
            let all = Series.summary(one.values)
            #expect(all?.count ?? 0 == one.count && all?.low == one.low && all?.high == one.high && all?.last == one.last, "\(one)")
            #expect(all.map { $0.holes == one.holes && $0.endsInAHole == one.endsInAHole } ?? (one.holes == one.values.count && one.endsInAHole == !one.values.isEmpty), "\(one)")
        }
        for one in file.nearest { #expect(Series.nearest(one.share, of: one.count) == one.gives, "\(one)") }
        #expect(Series.summary([.nan, 3, .infinity]) == Series.Summary(count: 1, low: 3, high: 3, last: 3, holes: 2, endsInAHole: true) && Series.share(of: .nan, 0, 1) == 0)
        #expect(Series.scale([1e300, -1e300], fromZero: false).step > 0 && Series.scale([.leastNonzeroMagnitude, 0], fromZero: false).high.isFinite)
    }

    /// What a line is drawn through and how far it spans, which of its values have room, and how several are told apart.
    @Test func linesJSON() throws {
        let file = try Cases.read("series", as: File.self)
        #expect(file.spans.count >= 7 && file.pieces.count >= 5 && file.newest.count >= 8 && file.strokes.count == 4)
        for one in file.spans {
            let span = Series.span(one.values, leastStep: one.leastStep)
            #expect(span?.low == one.low && span?.high == one.high, "\(one) but \(String(describing: span))")
            let shares = one.values.map { value in value.flatMap { value in span.map { Series.share(of: value, $0.low, $0.high) } } }
            #expect(zip(shares, one.shares).allSatisfy { ours, theirs in ours.map { abs($0 - (theirs ?? -1)) < 1e-5 } ?? (theirs == nil) }, "\(one) but \(shares)")
        }
        for one in file.pieces { #expect(Series.pieces(one.values) == one.pieces.map { $0.from...$0.to }, "\(one)") }
        for one in file.newest { #expect(Series.newest(one.count, room: one.room, each: one.each) == one.first, "\(one)") }
        #expect(LineStroke.all == file.strokes.compactMap { one in LineStroke.Dot(rawValue: one.dot).map { LineStroke(lengths: one.lengths, tiny: one.tiny, dot: $0) } })
        #expect(LineStroke.of(4) == LineStroke.of(0) && LineStroke.of(7) == LineStroke.of(3))
        #expect(Series.span([1, 2], leastStep: .nan)! == (1, 2) && Series.span([1, 2], leastStep: -1)! == (1, 2) && Series.pieces([.nan, 1, .infinity]) == [1...1])
        print("Tried \(file.spans.count + file.pieces.count + file.newest.count + file.strokes.count) lines")
    }

    struct Units: Decodable {
        struct Converted: Decodable { let value: Double, factor: Double, offset: Double, shows: String, back: String }
        struct Stepped: Decodable { let value: Double, step: Double, steps: Int, gives: Double }
        struct Written: Decodable { let value: Double, step: Double, unit: String, shows: String }
        struct Told: Decodable { let shown: Double, factor: Double, offset: Double, step: Double, value: Double, shows: String, again: Double }
        let converted: [Converted], stepped: [Stepped], written: [Written], told: [Told]
    }

    @Test func unitsJSON() throws {
        let file = try Cases.read("units", as: Units.self)
        #expect(file.converted.count >= 6 && file.stepped.count >= 9)
        for one in file.converted {
            let unit = Conversion(factor: one.factor, offset: one.offset), there = unit.fromBase(one.value)
            #expect(String(format: "%.1f", there) == one.shows, "\(one) but \(there)")
            let back = unit.toBase(there)
            #expect(abs(back - one.value) < 1e-4 && String(format: "%.3f", abs(back) < 0.0005 ? 0 : back) == one.back, "\(one) but \(back)")
        }
        for one in file.stepped { #expect(Conversion.stepped(one.value, step: one.step, by: one.steps) == one.gives, "\(one)") }
        for one in file.written { #expect(Way(min: -1000, max: 1000, step: one.step).text(one.value, unit: one.unit) == one.shows, "\(one)") }
        // What an app was told has to come back as what was set
        for one in file.told {
            let unit = Conversion(factor: one.factor, offset: one.offset), told = unit.toBase(one.shown), again = unit.fromBase(told)
            #expect(abs(told - one.value) < 1e-3 && again == one.again && unit.fromBase(one.value) == one.again && Way(min: 0, max: 100, step: one.step).text(again) == one.shows, "\(one) but \(told)")
        }
        #expect(Conversion(factor: 0, offset: .nan) == Conversion())
    }
}

@Suite struct GradientTests {
    struct File: Decodable {
        struct At: Decodable { let gradient: String, place: Float, color: String }
        let at: [At], between: [At]
    }

    @Test func gradientsJSON() throws {
        let file = try Cases.read("gradients", as: File.self)
        #expect(file.at.count >= 25 && file.between.count >= 5)
        for one in file.at { #expect(try #require(ColorGradient(one.gradient)).color(at: one.place).rgbaText == one.color, "\(one)") }
        for one in file.between {
            let stop = try #require(ColorGradient(one.gradient)).between
            #expect(stop.at == one.place && stop.color.rgbaText == one.color, "\(one) but \(stop)")
        }
        for text in ["#fff 0%, #000 .5%", "#fff 0%, #000 1.2.3%", "#fff 0%, #000 %", "#fff 0%, #000 1e1%", ",", " "] { #expect(ColorGradient(text) == nil, "\(text)") }
        #expect(ColorGradient("#fff 0%, #000 5.%")?.text(alpha: false) == "#ffffff 0%, #000000 5%")
    }
}

@Suite struct QRTests {
    struct File: Decodable {
        struct Bits: Decodable { let version: Int, bits: Int }
        struct Correction: Decodable { let data: [UInt8], count: Int, gives: [UInt8] }
        struct Code: Decodable { let text: String, level: String, askVersion: Int?, askMask: Int?, version: Int?, mask: Int?, rows: [String]?, why: String? }
        let mostBytes: [String: [Int]], formatBits: [String: [Int]], versionBits: [Bits], correction: [Correction], codes: [Code]
    }

    private func level(_ name: String) throws -> QRLevel { try #require(QRLevel(rawValue: name)) }

    @Test func thePartsOfQrJSON() throws {
        let file = try Cases.read("qr", as: File.self)
        #expect(file.mostBytes.count == 4 && file.formatBits.count == 4 && file.correction.count >= 3)
        for (name, all) in file.mostBytes { #expect(try all == (1...QRCode.largest).map { QRCode.mostBytes($0, try level(name)) }, "\(name)") }
        for (name, all) in file.formatBits { #expect(try all == (0..<8).map { QRCode.formatBits(try level(name), mask: $0) }, "\(name)") }
        for one in file.versionBits { #expect(QRCode.versionBits(one.version) == one.bits) }
        for one in file.correction { #expect(QRCode.correction(one.data, count: one.count) == one.gives) }
    }

    /// Dot by dot, and with the mask that the others choose.
    @Test func theCodesOfQrJSON() throws {
        let file = try Cases.read("qr", as: File.self)
        #expect(file.codes.count >= 11)
        for one in file.codes {
            let made = QRCode(one.text, level: try level(one.level), version: one.askVersion, mask: one.askMask), here = "\(one.level) \(one.text.prefix(20))"
            guard let rows = one.rows else {
                #expect(made == nil && one.why == "too_long", "\(here)")
                continue
            }
            let code = try #require(made, "\(here)")
            #expect(code.version == one.version && code.mask == one.mask, "\(here): \(code.version), \(code.mask)")
            #expect((0..<code.size).map { y in (0..<code.size).map { code[$0, y] ? "#" : "." }.joined() } == rows, "\(here)")
        }
        print("QR codes: \(file.codes.count) of \(file.codes.count)")
        #expect(QRCode("a", mask: 8) == nil && QRCode("a", version: 11) == nil && QRCode(String(repeating: "a", count: 300), level: .low) == nil)
    }
}
