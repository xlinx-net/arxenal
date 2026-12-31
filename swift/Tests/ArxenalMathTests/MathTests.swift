import Foundation
import ArxenalMath
import Testing

/// The files of the catalogue that hold all platforms to the same arithmetic, read where they are.
enum Cases {
    static func read<T: Decodable>(_ name: String, as type: T.Type = T.self) throws -> T {
        // ARXENAL_CATALOGUE says another one, such as that of an earlier round
        let catalogue = ProcessInfo.processInfo.environment["ARXENAL_CATALOGUE"].map { URL(filePath: $0) }
            ?? URL(filePath: #filePath).deletingLastPathComponent().appending(path: "../../../catalogue").standardizedFileURL
        let decoder = JSONDecoder()
        decoder.keyDecodingStrategy = .convertFromSnakeCase
        return try decoder.decode(T.self, from: Data(contentsOf: catalogue.appending(path: "cases/\(name).json")))
    }
}

struct Wrong: Decodable { let value: String, why: String }
struct Shown: Decodable { let value: String, shows: String }

@Suite struct ColourTests {
    struct File: Decodable {
        struct Valid: Decodable { let text: String, form: String, rgb: String, alpha: Int, written: [String: String] }
        struct Space: Decodable { let rgb: String, hsv: [Double], hsl: [Double] }
        struct From: Decodable { let parts: [Double], hsv: String, hsl: String }
        struct Over: Decodable { let color: String, ground: String, seen: String }
        struct Ink: Decodable { let rgb: String, ink: String }
        struct Percent: Decodable { let percent: Int, alpha: Int }
        let valid: [Valid], invalid: [Wrong], spaces: [Space], from: [From], over: [Over], inkOn: [Ink], percent: [Percent]
    }

    private func rgb(_ text: String) throws -> UInt32 { try #require(RGBA.read(text)).color.rgb }
    private func text(_ rgb: UInt32) -> String { RGBA(rgb: rgb).rgbText }

    @Test func colourJSON() throws {
        let file = try Cases.read("colour", as: File.self)
        for one in file.valid {
            let (color, form) = try #require(RGBA.read(one.text), "\(one.text)")
            #expect(form.rawValue == one.form && color.rgbText == one.rgb && color.alpha == one.alpha)
            for (name, written) in one.written { #expect(color.text(try #require(RGBA.Form(rawValue: name))) == written, "\(one.text) as \(name)") }
        }
        for one in file.invalid { #expect(RGBA.read(one.value) == nil && one.why == (one.value.isEmpty ? "required" : "not_a_color"), "\(one.value)") }
        for one in file.spaces {
            for (space, wanted) in [(ColorSpace.hsv, one.hsv), (.hsl, one.hsl)] {
                let parts = space.parts(of: try rgb(one.rgb))
                #expect(zip(parts, wanted).allSatisfy { abs($0 - $1) <= 0.00051 }, "\(one.rgb) \(parts) \(wanted)")
                #expect(text(space.color(parts)) == one.rgb)
            }
        }
        for one in file.from {
            #expect(text(ColorSpace.hsv.color(one.parts)) == one.hsv && text(ColorSpace.hsl.color(one.parts)) == one.hsl, "\(one.parts)")
        }
        for one in file.over { #expect(text(try #require(RGBA.read(one.color)).color.over(try rgb(one.ground))) == one.seen, "\(one.color)") }
        for one in file.inkOn { #expect(text(Reading.ink(on: try rgb(one.rgb))) == one.ink, "\(one.rgb)") }
        for one in file.percent { #expect(RGBA.alpha(percent: one.percent) == one.alpha && RGBA(rgb: 0, alpha: one.alpha).percent == one.percent) }
    }

    @Test func everyColourComesBackFromItsParts() {
        for rgb in stride(from: UInt32(0), to: 0x1000000, by: 4099) {
            #expect(ColorSpace.hsv.color(ColorSpace.hsv.parts(of: rgb)) == rgb && ColorSpace.hsl.color(ColorSpace.hsl.parts(of: rgb)) == rgb)
        }
        #expect(ColorSpace.hsv.color([.nan, 1, 1]) == 0xFF0000 && ColorSpace.hsl.color([0, .infinity, 0.5]) == 0xFF0000)
    }
}

@Suite struct LettersTests {
    struct File: Decodable {
        struct Says: Decodable { let text: String, count: Int, letters: [String], withoutLast: String }
        struct Turned: Decodable { let text: String, place: Int, steps: Int, most: Int, gives: String }
        struct Found: Decodable { let text: String, wanted: String, found: Bool }
        let says: [Says], wheel: String, turned: [Turned], found: [Found]
    }

    @Test func lettersJSON() throws {
        let file = try Cases.read("letters", as: File.self)
        for one in file.says {
            #expect(Letters.count(one.text) == one.count && zip(Letters.all(one.text), one.letters).allSatisfy(Letters.same), "\(one.text)")
            #expect(Letters.same(Letters.removing(at: one.count - 1, from: one.text), one.withoutLast), "\(one.text)")
        }
        for one in file.turned {
            #expect(Letters.same(Letters.turned(one.text, at: one.place, by: one.steps, wheel: file.wheel, most: one.most), one.gives), "\(one)")
        }
        for one in file.found { #expect(Letters.found(one.wanted, in: one.text) == one.found, "\(one)") }
    }

    struct Keyboard: Decodable {
        struct Layout: Decodable {
            let layout: String, wide: [String: [[String]]], round: [String: [[String]]], tiny: [String: [[String]]], wheel: String
        }
        let layouts: [Layout]
    }

    @Test func theKeysOfKeyboardJSON() throws {
        for one in try Cases.read("keyboard", as: Keyboard.self).layouts {
            let layout = try #require(KeyLayout(rawValue: one.layout))
            #expect(layout.wheel == one.wheel && layout.hasPages == (one.wide.count == 3))
            for (shape, pages) in [(KeyShape.wide, one.wide), (.round, one.round), (.tiny, one.tiny)] {
                for (page, rows) in pages {
                    let made = Key.rows(layout, try #require(KeyPage(rawValue: page)), shape)
                    #expect(made.map { $0.map(\.id) } == rows, "\(one.layout) \(shape) \(page)")
                    #expect(made.allSatisfy { $0.map(\.width).reduce(0, +) <= Double(Key.across(layout, shape)) + 0.001 })
                }
            }
        }
        #expect(KeyLayout.text.has("Q") && !KeyLayout.hex.has("g") && !KeyLayout.text.has("ab"))
    }
}

/// The cases of the fields that are only about what is valid, how it is written and what follows from it. How the dial turns them is in
/// the tests of the components.
@Suite struct NetTests {
    struct File: Decodable {
        struct With: Decodable {
            struct Options: Decodable { let kind: String?, prefix: Int?, family: String?, separator: String?, allowZero: Bool?, bytes: Int?, group: Int? }
            let options: Options, valid: [String], invalid: [Wrong], shown: [Shown]
        }
        struct Says: Decodable {
            let value: String, network: String?, firstHost: String?, lastHost: String?, broadcast: String?, hosts: String?, prefix: Int?
            let mask: String?, name: String?, isLocal: Bool?, isMulticast: Bool?, kind: String?
        }
        let valid: [String], invalid: [Wrong], shown: [Shown], says: [Says]?, with: [With]?
    }

    private func file(_ name: String) throws -> File { try Cases.read(name) }

    /// Reads and writes with the options given. The reasons `required` are for the fields.
    private func check(_ name: String, _ write: @escaping (String, File.With.Options?) -> String?) throws {
        let file = try file(name)
        struct One { let options: File.With.Options?, valid: [String], invalid: [Wrong], shown: [Shown] }
        let sets = [One(options: nil, valid: file.valid, invalid: file.invalid, shown: file.shown)]
            + (file.with ?? []).map { One(options: $0.options, valid: $0.valid, invalid: $0.invalid, shown: $0.shown) }
        for one in sets {
            for value in one.valid where !value.isEmpty { #expect(write(value, one.options) != nil, "\(name): \(value)") }
            for wrong in one.invalid where wrong.why.hasPrefix("not_a") || wrong.why.hasPrefix("not_ip") { #expect(write(wrong.value, one.options) == nil, "\(name): \(wrong.value)") }
            for shown in one.shown where !shown.value.isEmpty { #expect(write(shown.value, one.options) == shown.shows, "\(name): \(shown.value)") }
        }
    }

    @Test func addresses() throws {
        try check("ipv4_field") { text, _ in IPv4(text)?.description }
        try check("ipv6_field") { text, _ in IPv6(text)?.description }
        try check("cidr_field") { text, _ in Network(text)?.description }
        try check("mask_field") { text, _ in IPv4(text).flatMap { mask in mask.prefix.map { _ in mask.description } } }
        try check("mac_field") { text, options in MAC(text)?.text(separator: options?.separator ?? ":") }
        try check("port_field") { text, options in Ports.number(text, allowZero: options?.allowZero ?? false).map(String.init) }
        try check("prefix_field") { text, options in
            plainNumber(text.hasPrefix("/") ? text.dropFirst() : text[...], most: options?.family == "v6" ? 128 : 32).map { "/\($0)" }
        }
        try check("host_field") { text, _ in HostKind(of: text) == .none ? nil : Letters.lower(text) }
        for with in try file("ipv4_field").with ?? [] where with.options.kind != nil {
            let isHost = with.options.kind == "host"
            for value in with.valid {
                let address = try #require(IPv4(value))
                #expect(isHost ? address.whyNotForADevice(prefix: with.options.prefix ?? -1) == nil : address.isPrivate, "\(value)")
            }
            for wrong in with.invalid where !wrong.value.isEmpty {
                let address = try #require(IPv4(wrong.value))
                #expect(isHost ? address.whyNotForADevice(prefix: with.options.prefix ?? -1) == wrong.why : !address.isPrivate, "\(wrong.value)")
            }
        }
    }

    @Test func whatFollowsFromThem() throws {
        for one in try #require(file("cidr_field").says) {
            let network = try #require(Network(one.value))
            #expect(network.network == one.network && network.firstHost == one.firstHost && network.lastHost == one.lastHost, "\(one.value)")
            #expect(network.broadcast == one.broadcast && network.hosts == one.hosts && network.prefix == one.prefix, "\(one.value)")
        }
        for one in try #require(file("prefix_field").says) { #expect(IPv4.mask(try #require(Int(one.value))).description == one.mask) }
        for one in try #require(file("port_field").says) { #expect(Ports.name(try #require(Int(one.value))) == one.name) }
        for one in try #require(file("host_field").says) { #expect(HostKind(of: one.value).rawValue == one.kind, "\(one.value)") }
        for one in try #require(file("mac_field").says) {
            let mac = try #require(MAC(one.value))
            #expect(mac.isLocal == one.isLocal && mac.isMulticast == one.isMulticast)
        }
        #expect(Ports.name(2) == nil)
    }

    @Test func strength() throws {
        struct File: Decodable {
            struct Says: Decodable { let dbm: Int?, share: Double?, bars: Int }
            let says: [Says]
        }
        for one in try Cases.read("signal", as: File.self).says {
            #expect(Strength.bars(one.dbm.map(Strength.share) ?? one.share ?? 0) == one.bars, "\(one)")
        }
    }

    @Test func bytes() throws {
        struct File: Decodable {
            struct With: Decodable {
                struct Options: Decodable { let bytes: Int?, separator: String?, group: Int? }
                let options: Options, valid: [String], invalid: [Wrong], shown: [Shown]
            }
            let valid: [String], invalid: [Wrong], shown: [Shown], with: [With]
        }
        let file = try Cases.read("hex_field", as: File.self)
        struct One { var count = 4, separator = "", group = 1; let valid: [String], invalid: [Wrong], shown: [Shown] }
        let sets = [One(valid: file.valid, invalid: file.invalid, shown: file.shown)] + file.with.map {
            One(count: $0.options.bytes ?? 4, separator: $0.options.separator ?? "", group: $0.options.group ?? 1, valid: $0.valid, invalid: $0.invalid, shown: $0.shown)
        }
        for one in sets {
            for value in one.valid { #expect(Octets.whyNot(value, count: one.count) == nil, "\(value)") }
            for wrong in one.invalid where !wrong.value.isEmpty { #expect(Octets.whyNot(wrong.value, count: one.count) == wrong.why, "\(wrong.value)") }
            for shown in one.shown {
                #expect(Octets.text(try #require(Octets.read(shown.value, count: one.count)), separator: one.separator, group: one.group) == shown.shows)
            }
        }
    }

    @Test func nothingIsTooLargeToTurnBy() {
        for steps in [Int.min, Int.max, -1, 0, 1] { #expect((0..<7).contains(turned(3, by: steps, of: 7))) }
        #expect(turned(3, by: 1, of: 0) == 0 && Ports.turned(80, digit: 9, by: 1, allowZero: false) == 80)
    }
}
