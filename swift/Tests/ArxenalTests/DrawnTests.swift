#if os(macOS)
import ArxenalMath
import SwiftUI
import Testing
@testable import Arxenal

/// What a picture has to show: cases/drawn.json. It is drawn as it is on a screen, and looked at pixel by pixel, as what works it out may be right while the picture isn't.
@MainActor @Suite struct DrawnTests {
    nonisolated private static let file = (try? Catalogue.read("../catalogue/cases/drawn.json")) ?? .null
    private let theme = Theme(skin: .graphite, metrics: Metrics(size: CGSize(width: 466, height: 466), animate: false, scale: 1))
    private var ground: Ground { theme.on(theme.colors.background.color) }

    /// A picture that one can look into, with a pixel for each point.
    struct Picture {
        let image: CGImage
        let bytes: [UInt8]

        @MainActor init(_ view: some View, _ size: CGSize, _ theme: Theme) throws {
            let behind = theme.on(theme.colors.background.color)
            let renderer = ImageRenderer(content: view.environment(\.arxTheme, theme).environment(\.arxBehind, behind).environment(Stage(metrics: theme.metrics)).transaction { $0.disablesAnimations = true }
                .frame(width: size.width, height: size.height).background(behind.color.color))
            renderer.scale = 1
            image = try #require(renderer.cgImage)
            var bytes = [UInt8](repeating: 0, count: image.width * image.height * 4)
            let space = try #require(CGColorSpace(name: CGColorSpace.sRGB)), width = image.width, height = image.height
            let drawn = image
            bytes.withUnsafeMutableBytes { to in
                CGContext(data: to.baseAddress, width: width, height: height, bitsPerComponent: 8, bytesPerRow: width * 4, space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)?
                    .draw(drawn, in: CGRect(x: 0, y: 0, width: width, height: height))
            }
            self.bytes = bytes
        }

        /// How far a pixel is from a colour. 0 is the same.
        func far(_ x: Int, _ y: Int, from color: ArxRGB) -> Int {
            guard x >= 0, y >= 0, x < image.width, y < image.height else { return 1000 }
            let at = (y * image.width + x) * 4, value = color.value
            return abs(Int(bytes[at]) - Int(value >> 16 & 255)) + abs(Int(bytes[at + 1]) - Int(value >> 8 & 255)) + abs(Int(bytes[at + 2]) - Int(value & 255))
        }
        /// Which of two colours most of what is around a point has. A line may go through it.
        func isRather(_ one: ArxRGB, than other: ArxRGB, around x: Double, _ y: Double, _ reach: Int = 7) -> Bool {
            var count = 0
            for dx in -reach...reach { for dy in -reach...reach {
                let a = far(Int(x) + dx, Int(y) + dy, from: one), b = far(Int(x) + dx, Int(y) + dy, from: other)
                if min(a, b) < 12 { count += a < b ? 1 : -1 }
            } }
            return count > 0
        }
        /// The first and the last pixel of a row that has a colour.
        func lit(_ color: ArxRGB, row y: Int) -> (from: Int, to: Int)? {
            let all = (0..<image.width).filter { far($0, y, from: color) < 40 }
            return all.first.flatMap { first in all.last.map { (first, $0 + 1) } }
        }
    }

    @Test func allOfItIsLookedAt() {
        #expect(Set(Self.file.keys).subtracting(["about"]) == ["horizon", "cell_bar", "envelope", "meter", "keys", "lanes"])
        #expect(Self.file["horizon"]?.list?.count == 13 && Self.file["cell_bar"]?.list?.count == 7 && Self.file["envelope"]?.list?.count == 3 && Self.file["meter"]?.list?.count == 6 && Self.file["keys"]?["each"]?.list?.count == 12 && Self.file["lanes"]?.list?.count == 3)
    }

    @Test(arguments: file["horizon"]?.list ?? []) func horizon(_ one: ArxValue) throws {
        let pitch = try #require(one["pitch"]?.number), roll = try #require(one["roll"]?.number), side = 402.0, radius = side / 2 - 1, theme = theme, behind = ground, colors = behind.horizon
        let picture = try Picture(Canvas { context, size in AttitudeFace.draw(context, size, (pitch, roll), theme, behind) }, CGSize(width: side, height: side), theme)
        func isSky(_ x: Double, _ y: Double) -> Bool { picture.isRather(colors.sky, than: colors.ground, around: side / 2 + x * radius, side / 2 + y * radius) }
        for place in one["places"]?.list ?? [] {
            // Not in the very middle, where the point is that says what it is on
            let x = place["x"]?.number ?? 0, y = place["y"]?.number ?? 0, isMiddle = x == 0 && y == 0
            #expect(isMiddle ? (isSky(0, 0.09) && isSky(0, -0.09)) == (place["is"] == "sky") || abs(pitch) < 4 : isSky(x, y) == (place["is"] == "sky"), "\(pitch) \(roll): \(json(place))")
        }
        /// How far down sky and ground meet at a share of the width. Nothing if they don't there.
        func edge(_ x: Double) -> Double? {
            let column = side / 2 + x * radius
            let rows = stride(from: -0.7, through: 0.7, by: 0.01).filter { picture.far(Int(column), Int(side / 2 + $0 * radius), from: colors.sky) < 12 || picture.far(Int(column), Int(side / 2 + $0 * radius), from: colors.ground) < 12 }
            let skies = rows.map { picture.far(Int(column), Int(side / 2 + $0 * radius), from: colors.sky) < 12 }
            guard let change = zip(skies, skies.dropFirst()).enumerated().first(where: { $0.element.0 != $0.element.1 })?.offset else { return nil }
            return (rows[change] + rows[change + 1]) / 2
        }
        if let left = edge(-0.62), let right = edge(0.62) {
            #expect((abs(left - right) < 0.03 ? "neither" : left > right ? "right" : "left") == one["higher_end"]?.text, "\(pitch) \(roll): \(left) \(right)")
            if let crosses = one["crosses"]?.number { #expect(abs((left + right) / 2 - crosses) < 0.03, "\(pitch) \(roll)") }
        }
    }

    @Test(arguments: file["cell_bar"]?.list ?? []) func bar(_ one: ArxValue) throws {
        let amount = try #require(one["amount"]?.number), isTwoSided = one["two_sided"] == true, from = try #require(one["from"]?.number), to = try #require(one["to"]?.number), colors = ground.cell(.primary, amount: 1)
        let picture = try Picture(AmountBar(amount: amount, isTwoSided: isTwoSided, colors: colors), CGSize(width: 200, height: 14), theme)
        let lit = picture.lit(colors.bar, row: 7)
        if to > from {
            let lit = try #require(lit)
            #expect(abs(Double(lit.from) / 200 - from) < 0.02 && abs(Double(lit.to) / 200 - to) < 0.02, "\(amount) \(isTwoSided): \(lit)")
        } else {
            #expect(lit.map { $0.to - $0.from <= 3 } ?? true, "\(amount): \(String(describing: lit))")       // Only the line in the middle
        }
    }

    @Test(arguments: file["envelope"]?.list ?? []) func envelope(_ one: ArxValue) throws {
        let stage = Stage(metrics: theme.metrics)
        let model = try #require(try Factory.add("envelope", ["stages": need(one["stages"])], to: stage) as? EnvelopeModel), size = CGSize(width: 600, height: 300)
        let picture = try Picture(EnvelopePicture(stages: model.stages.shapes, spans: model.spans, tone: .primary), size, theme)
        for place in one["places"]?.list ?? [] {
            let x = try #require(place["x"]?.number), y = try #require(place["y"]?.number)
            #expect(picture.isRather(ground.area(.primary), than: ground.color, around: x * size.width, (1 - y) * size.height, 2) == (place["is"] == "below"), "\(json(place))")
        }
    }

    @Test(arguments: file["meter"]?.list ?? [], [false, true]) func meter(_ one: ArxValue, _ isUpright: Bool) throws {
        let hangs = one["hangs"] == true, from = try #require(one["from"]?.number), to = try #require(one["to"]?.number)
        let model = StereoMeterModel(StereoMeterOptions(left: one["value"]?.number, min: one["min"]?.number ?? 0, max: one["max"]?.number ?? 0, scale: .even, bands: [Band(to: 1000, tone: .success)], hangs: hangs, tone: .success, upright: isUpright, ruler: false, length: 300))
        let size = isUpright ? CGSize(width: 14, height: 300) : CGSize(width: 300, height: 14), color = ground.mark(.success)
        let picture = try Picture(StereoMeterFace(model: model), size, theme)
        let lit = (0..<300).filter { picture.far(isUpright ? 7 : $0, isUpright ? 299 - $0 : 7, from: color) < 40 }
        guard to > from else { return #expect(lit.isEmpty, "\(json(one)): \(lit.count)") }
        let first = try #require(lit.first), last = try #require(lit.last)
        #expect(abs(Double(first) / 300 - from) < 0.03 && abs(Double(last + 1) / 300 - to) < 0.03, "\(json(one)) \(isUpright): \(first) to \(last)")
    }

    /// Each note over its key, and as long as it is.
    @Test(arguments: file["lanes"]?.list ?? []) func lanes(_ one: ArxValue) throws {
        let notes = try #require(one["notes"]?.list), size = CGSize(width: 700, height: 400), from = whole(one["from"]?.number ?? 0), to = whole(one["to"]?.number ?? 0)
        let model = NoteLanesModel(NoteLanesOptions(notes: notes.map { LaneNote(note: whole($0["note"]?.number ?? 0), at: $0["at"]?.number ?? 0, length: $0["length"]?.number ?? 0) }, from: from, to: to, time: one["time"]?.number ?? 0, shows: one["shows"]?.number ?? 0,
                                                    height: 400))
        let picture = try Picture(NoteLanesFace(model: model), size, theme), keys = KeysModel(KeysOptions(from: from, to: to))
        for (note, wanted) in zip(model.notes, notes) {
            guard let middle = wanted["middle"]?.number, let low = wanted["from"]?.number, let high = wanted["to"]?.number else {
                #expect(model.span(of: note) == nil, "\(json(wanted))")
                continue
            }
            let span = try #require(model.span(of: note)), color = Notes.isBlack(note.note) ? ground.mark(.primary).mixed(0, 18) : ground.mark(.primary)
            #expect(abs(span.left + span.width / 2 - middle) < 0.001 && abs(span.from - low) < 0.001 && abs(span.to - high) < 0.001, "\(json(wanted))")
            #expect(keys.key(at: middle, Notes.isBlack(note.note) ? 0.3 : 0.8).map { keys.note(of: $0.key) } == note.note)       // The keys below lie there, too
            let x = Int(middle * size.width), lit = (0..<400).filter { picture.far(x, $0, from: color) < 30 }, first = try #require(lit.first), last = try #require(lit.last)
            #expect(abs(1 - Double(last) / 400 - low) < 0.02 && abs(1 - Double(first) / 400 - high) < 0.02, "\(json(wanted)): \(first) to \(last)")
        }
    }

    /// The signs of a card lie where they do on every deck, and those of the lower half stand on their heads: a spade is wide below its middle, and turned around above it.
    @Test func signsOfCards() throws {
        let file = try Catalogue.read("../catalogue/cases/cards.json")["signs"], ranks = try #require(file?["each"]?.list), wide = 500.0, high = 700.0, colors = ground.cards
        #expect([CardPlaces.left, CardPlaces.right, CardPlaces.top, CardPlaces.low, CardPlaces.indexX, CardPlaces.indexY, CardPlaces.indexSuit] == ["left", "right", "top", "low", "index_x", "index_y", "index_suit"].map { file?[$0]?.number ?? 0 })
        #expect(ranks.count == 10)
        for one in ranks {
            let name = one["rank"]?.text ?? "", rank = Int(name) ?? 1, card = PlayingCard.of(.spades, rank: rank), signs = try #require(one["signs"]?.list), picture = try Picture(CardPicture(card: .face(card), wide: wide), CGSize(width: wide, height: high), theme)
            func isInk(_ x: Double, _ y: Double) -> Bool { picture.far(Int(x), Int(y), from: colors.black) < 60 }
            #expect(card.rankID == name && CardPlaces.signs(rank).count == signs.count)
            for (ours, sign) in zip(CardPlaces.signs(rank), signs) {
                let x = (0.34 + (sign["x"]?.number ?? 0) * 0.32) * wide, y = (0.17 + (sign["y"]?.number ?? 0) * 0.66) * high, size = ours.size * wide, isTurned = sign["turned"] == true
                #expect(abs(ours.x * wide - x) < 1 && abs(ours.y * high - y) < 1 && ours.isTurned == isTurned, "\(name)")
                // Its point is above, and turned around below
                #expect(isInk(x, y) && isInk(x, y + (isTurned ? 0.4 : -0.4) * size) && !isInk(x + 0.3 * size, y + (isTurned ? 0.4 : -0.4) * size), "\(name) at \(x) \(y)")
            }
            // Between them there is nothing: as many as there should be. The corners are the same, turned around
            if rank != 9 && rank != 5 && rank != 3 && rank != 1 { #expect(!isInk(wide / 2, high / 2), "\(name)") }
        }
    }

    /// 6 and 9 are told apart by which way up they are, so both corners have to be right.
    @Test func aSixIsNoNine() throws {
        let six = try Picture(CardPicture(card: .face(.of(.hearts, rank: 6)), wide: 500), CGSize(width: 500, height: 700), theme), nine = try Picture(CardPicture(card: .face(.of(.hearts, rank: 9)), wide: 500), CGSize(width: 500, height: 700), theme)
        var ink = 0
        for x in 25..<115 { for y in 45..<125 {
            let here = six.far(x, y, from: ground.cards.red) < 60
            ink += here ? 1 : 0
            // The same upside down at the other corner, but for a pixel at its edge
            #expect(!here || (-1...1).contains { dx in (-1...1).contains { dy in six.far(499 - x + dx, 699 - y + dy, from: ground.cards.red) < 60 } }, "\(x) \(y)")
        } }
        #expect(ink > 200 && (25..<115).contains { x in (45..<125).contains { y in (six.far(x, y, from: ground.cards.red) < 60) != (nine.far(x, y, from: ground.cards.red) < 60) } })
    }

    @Test func keys() throws {
        let keys = try #require(Self.file["keys"]), size = CGSize(width: 700, height: 200)
        let model = KeysModel(KeysOptions(from: whole(keys["from"]?.number ?? 0), to: whole(keys["to"]?.number ?? 0), leastOctave: 0, mostOctave: 0, names: .none, height: 200))
        let picture = try Picture(KeysFace(model: model), size, theme), colors = ground.keys
        for one in keys["each"]?.list ?? [] {
            let note = whole(one["note"]?.number ?? 0), isBlack = one["black"] == true, x = try #require(one["middle"]?.number), y = isBlack ? 0.3 : 0.8
            #expect(picture.isRather(isBlack ? colors.black : colors.white, than: isBlack ? colors.white : colors.black, around: x * size.width, y * size.height, 4), "\(note)")
            #expect(model.key(at: x, y).map { model.note(of: $0.key) } == note)          // And that is what a finger there plays
        }
    }
}
#endif
