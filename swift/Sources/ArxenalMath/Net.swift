// Addresses and networks as numbers and text: what is valid, and what follows from it. A parser gives nothing for what isn't
// valid. None of them takes spaces.

/// Digits without a zero before them, up to a number. Some programs read 010 as 8, so that is no way to write 10.
public func plainNumber(_ text: some StringProtocol, most: Int) -> Int? {
    let digits = text.utf8
    guard !digits.isEmpty, digits.count <= 5, digits.count == 1 || digits.first != UInt8(ascii: "0") else { return nil }
    var value = 0
    for digit in digits {
        guard (48...57).contains(digit) else { return nil }
        value = value * 10 + Int(digit) - 48
    }
    return value <= most ? value : nil
}

/// A number that goes around: what comes after so many steps, of so many there are.
public func turned(_ value: Int, by steps: Int, of count: Int) -> Int {
    guard count > 0 else { return 0 }
    let to = (value % count + steps % count) % count
    return to < 0 ? to + count : to
}

/// In small letters, at least so many digits.
public func hexText(_ value: UInt32, digits: Int) -> String {
    let text = String(value, radix: 16)
    return String(repeating: "0", count: max(0, digits - text.count)) + text
}

func hexValue(_ letter: UInt8) -> UInt8? {
    switch letter {
    case 48...57: letter - 48
    case 65...70: letter - 55
    case 97...102: letter - 87
    default: nil
    }
}

private func parts(_ text: some StringProtocol, at separator: Character) -> [String] {
    String(text).split(separator: separator, maxSplits: .max, omittingEmptySubsequences: false).map { String($0) }
}

/// An IPv4 address. The first part is the highest byte.
public struct IPv4: Hashable, Sendable, CustomStringConvertible {
    /// All of it.
    public var bits: UInt32

    /// Makes one from its number.
    public init(bits: UInt32 = 0) { self.bits = bits }

    /// Reads four numbers from 0 to 255 with points between them.
    public init?(_ text: some StringProtocol) {
        let all = ArxenalMath.parts(text, at: ".")
        guard all.count == 4 else { return nil }
        bits = 0
        for part in all {
            guard let value = plainNumber(part, most: 255) else { return nil }
            bits = bits << 8 | UInt32(value)
        }
    }

    /// One of its four parts.
    public subscript(part: Int) -> Int {
        get { Int(bits >> shift(part) & 255) }
        set { bits = bits & ~(255 << shift(part)) | UInt32(newValue & 255) << shift(part) }
    }

    private func shift(_ part: Int) -> UInt32 { UInt32(24 - 8 * min(max(0, part), 3)) }

    /// 192.168.1.10
    public var description: String { (0..<4).map { String(self[$0]) }.joined(separator: ".") }

    /// The mask that a prefix stands for: 24 is 255.255.255.0.
    public static func mask(_ prefix: Int) -> IPv4 { IPv4(bits: prefix <= 0 ? 0 : prefix >= 32 ? .max : .max << UInt32(32 - prefix)) }

    /// The prefix that it is the mask of, if it is one: ones, and then zeros.
    public var prefix: Int? { (0...32).first { Self.mask($0) == self } }

    /// 10.x.x.x, 172.16.x.x to 172.31.x.x, or 192.168.x.x.
    public var isPrivate: Bool { bits >> 24 == 10 || bits >> 20 == 172 << 4 | 1 || bits >> 16 == 192 << 8 | 168 }

    /// Whether it is one that a single device can have at all: not 0.x.x.x, nor from 224.0.0.0 on.
    public var isForADevice: Bool { bits >> 24 != 0 && bits >> 24 < 224 }

    /// Why one device can't have it, if it can't. With a prefix up to 30, the first address of its network names that, and the
    /// last one is for all in it.
    public func whyNotForADevice(prefix: Int = -1) -> String? {
        guard isForADevice else { return "not_for_a_device" }
        guard (0...30).contains(prefix) else { return nil }
        let own = bits & ~Self.mask(prefix).bits
        return own == 0 ? "network_itself" : own == ~Self.mask(prefix).bits ? "broadcast" : nil
    }
}

/// An IPv6 address, in eight groups.
public struct IPv6: Hashable, Sendable, CustomStringConvertible {
    /// A part of how one is written: the groups that it stands for, or a separator, which stands for none.
    public struct Piece: Hashable, Sendable {
        /// What is written.
        public var text: String
        /// Which groups that is.
        public var groups: Range<Int>
    }

    /// Always eight.
    public private(set) var groups: [UInt16]

    /// ::
    public init() { groups = Array(repeating: 0, count: 8) }

    /// Reads any way of writing one, without a zone or brackets.
    public init?(_ text: some StringProtocol) {
        self.init()
        let text = String(text)
        guard text.utf8.count <= 45 else { return nil }
        guard let gap = text.range(of: "::") else {
            guard let all = Self.read(text, isLast: true), all.count == 8 else { return nil }
            groups = all
            return
        }
        // A second "::" leaves an empty group in what comes after the first
        guard let before = Self.read(text[..<gap.lowerBound], isLast: false), let after = Self.read(text[gap.upperBound...], isLast: true),
              before.count + after.count <= 7 else { return nil }
        groups = before + Array(repeating: 0, count: 8 - before.count - after.count) + after
    }

    /// Groups between colons, the last one perhaps an IPv4 address. Nothing at all is fine: it stands beside "::".
    private static func read(_ text: some StringProtocol, isLast: Bool) -> [UInt16]? {
        guard !text.isEmpty else { return [] }
        let all = ArxenalMath.parts(text, at: ":")
        var out: [UInt16] = []
        for (index, part) in all.enumerated() {
            if isLast, index == all.count - 1, let tail = IPv4(part) {
                out += [UInt16(tail.bits >> 16), UInt16(tail.bits & 0xFFFF)]
                break
            }
            guard (1...4).contains(part.utf8.count) else { return nil }
            var value: UInt16 = 0
            for letter in part.utf8 {
                guard let digit = hexValue(letter) else { return nil }
                value = value << 4 | UInt16(digit)
            }
            out.append(value)
        }
        return out
    }

    /// One of its eight groups.
    public subscript(group: Int) -> UInt16 {
        get { groups.indices.contains(group) ? groups[group] : 0 }
        set { if groups.indices.contains(group) { groups[group] = newValue } }
    }

    /// As RFC 5952 says: the longest run of zeros is "::", the first of equal ones, and one zero alone is written. An IPv4 address
    /// in one is written as such.
    public var pieces: [Piece] {
        let mapped = groups[..<5].allSatisfy { $0 == 0 } && groups[5] == 0xFFFF
        var gap = 0..<0, from = 0
        while from < 8 {
            let run = groups[from...].prefix { $0 == 0 }.count
            if run > max(1, gap.count) { gap = from..<from + run }
            from += run + 1
        }
        var out: [Piece] = [], at = 0
        while at < 8 {
            if gap.contains(at) {
                out.append(Piece(text: "::", groups: gap))
                at = gap.upperBound
                continue
            }
            let group = UInt32(groups[at]), dotted = mapped && at >= 6
            if at > 0, at != gap.upperBound || gap.isEmpty { out.append(Piece(text: dotted && at == 7 ? "." : ":", groups: at..<at)) }
            out.append(Piece(text: dotted ? "\(group >> 8).\(group & 255)" : hexText(group, digits: 1), groups: at..<at + 1))
            at += 1
        }
        return out
    }

    /// 2001:db8::1
    public var description: String { pieces.map(\.text).joined() }
}

/// An address of either family with its prefix. The address may be any in the network.
public struct Network: Hashable, Sendable, CustomStringConvertible {
    /// An address of one of the two families.
    public enum Address: Hashable, Sendable, CustomStringConvertible {
        case v4(IPv4), v6(IPv6)

        /// As its family writes it.
        public var description: String {
            switch self {
            case .v4(let one): one.description
            case .v6(let one): one.description
            }
        }
    }

    /// Any address in it.
    public var address: Address
    /// How many bits name the network.
    public var prefix: Int

    /// Makes one.
    public init(_ address: Address, prefix: Int) {
        self.address = address
        self.prefix = min(max(0, prefix), Self(address).most)
    }

    private init(_ address: Address) {
        self.address = address
        prefix = 0
    }

    /// Reads "192.168.1.0/24" or "2001:db8::/32".
    public init?(_ text: some StringProtocol) {
        guard let slash = text.firstIndex(of: "/") else { return nil }
        let before = text[..<slash]
        if let v6 = IPv6(before) { self.init(.v6(v6)) } else if let v4 = IPv4(before) { self.init(.v4(v4)) } else { return nil }
        guard let prefix = plainNumber(text[text.index(after: slash)...], most: most) else { return nil }
        self.prefix = prefix
    }

    /// Whether it is IPv6.
    public var isV6: Bool { if case .v6 = address { true } else { false } }
    /// The longest prefix that its family has.
    public var most: Int { isV6 ? 128 : 32 }

    /// With its prefix. The address is as it was set.
    public var description: String { "\(address)/\(prefix)" }

    /// The first or the last address of the network.
    private func end(last: Bool) -> Address {
        switch address {
        case .v4(let one):
            let mask = IPv4.mask(prefix).bits
            return .v4(IPv4(bits: one.bits & mask | (last ? ~mask : 0)))
        case .v6(var one):
            for group in 0..<8 {
                let own = min(max(0, prefix - group * 16), 16), rest = own == 16 ? 0 : UInt16.max >> UInt16(own)
                one[group] = one[group] & ~rest | (last ? rest : 0)
            }
            return .v6(one)
        }
    }

    /// The first address, without the prefix.
    public var network: String { end(last: false).description }

    /// The first one for a device. In IPv4 the first address names the network, unless there are only one or two. In IPv6 it is
    /// for the routers there (RFC 4291).
    public var firstHost: String {
        switch end(last: false) {
        case .v4(let one): return IPv4(bits: one.bits | (prefix < 31 ? 1 : 0)).description
        case .v6(var one):
            if prefix < 127 { one[7] |= 1 }
            return one.description
        }
    }

    /// The last one for a device. In IPv4 the last address is for all in it, unless there are only one or two.
    public var lastHost: String {
        if case .v4(let one) = end(last: true), prefix < 31 { return IPv4(bits: one.bits - 1).description }
        return end(last: true).description
    }

    /// The address that is for all in it. Empty where there is none: IPv6, /31 and /32.
    public var broadcast: String { isV6 || prefix > 30 ? "" : end(last: true).description }

    /// How many devices fit: "254", and for IPv6 all addresses as a power of two, "2^64".
    public var hosts: String {
        guard !isV6 else { return "2^\(128 - prefix)" }
        let others = Int(~IPv4.mask(prefix).bits)       // One less than there are addresses
        return String(prefix > 30 ? others + 1 : others - 1)
    }
}

/// A MAC address: six bytes.
public struct MAC: Hashable, Sendable {
    /// Always six.
    public private(set) var bytes: [UInt8]

    /// 00:00:00:00:00:00
    public init() { bytes = Array(repeating: 0, count: 6) }

    /// Reads six pairs of hex digits with a colon or a hyphen between all of them, or nothing between any.
    public init?(_ text: some StringProtocol) {
        let all = Array(text.utf8), bare = all.count == 12
        guard bare || all.count == 17 && (all[2] == UInt8(ascii: ":") || all[2] == UInt8(ascii: "-")) else { return nil }
        self.init()
        for index in 0..<6 {
            let at = index * (bare ? 2 : 3)
            guard let high = hexValue(all[at]), let low = hexValue(all[at + 1]), bare || index == 5 || all[at + 2] == all[2] else { return nil }
            bytes[index] = high << 4 | low
        }
    }

    /// One of its six bytes.
    public subscript(byte: Int) -> UInt8 {
        get { bytes.indices.contains(byte) ? bytes[byte] : 0 }
        set { if bytes.indices.contains(byte) { bytes[byte] = newValue } }
    }

    /// In small letters, with something between the bytes or nothing.
    public func text(separator: String = ":") -> String { bytes.map { hexText(UInt32($0), digits: 2) }.joined(separator: separator) }

    /// Made up by a program, not given by a manufacturer.
    public var isLocal: Bool { bytes[0] & 2 != 0 }
    /// For several devices.
    public var isMulticast: Bool { bytes[0] & 1 != 0 }
}

/// What the text of a host is.
public enum HostKind: String, CaseIterable, Hashable, Sendable {
    /// Neither a name nor an address.
    case none
    /// A name.
    case name
    /// An IPv4 address.
    case v4
    /// An IPv6 address.
    case v6

    /// A name has labels of 1 to 63 letters, digits and hyphens, no hyphen at their ends, and at most 253 characters. If its last
    /// label is a number it can only be an address: 10.0.0.256 is neither.
    public init(of text: String) {
        if IPv4(text) != nil {
            self = .v4
        } else if IPv6(text) != nil {
            self = .v6
        } else {
            let labels = ArxenalMath.parts(text, at: "."), last = labels.last ?? ""
            let fine = labels.allSatisfy { label in
                (1...63).contains(label.utf8.count) && !label.hasPrefix("-") && !label.hasSuffix("-")
                    && label.utf8.allSatisfy { (48...57).contains($0) || (97...122).contains($0 | 32) || $0 == UInt8(ascii: "-") }
            }
            self = fine && text.utf8.count <= 253 && !last.utf8.allSatisfy { (48...57).contains($0) } ? .name : .none
        }
    }
}

/// Ports, by their numbers.
public enum Ports {
    /// The number that a text is, if it is one of a port.
    public static func number(_ text: String, allowZero: Bool) -> Int? {
        plainNumber(text, most: 65535).flatMap { $0 > 0 || allowZero ? $0 : nil }
    }

    /// Which service a well-known one is for.
    public static func name(_ port: Int) -> String? { known[port] }

    private static let known = [
        21: "FTP", 22: "SSH", 23: "Telnet", 25: "SMTP", 53: "DNS", 67: "DHCP", 69: "TFTP", 80: "HTTP", 123: "NTP", 161: "SNMP", 443: "HTTPS",
        445: "SMB", 514: "Syslog", 554: "RTSP", 631: "IPP", 853: "DNS over TLS", 1883: "MQTT", 1900: "SSDP", 3389: "RDP", 5353: "mDNS",
        5683: "CoAP", 5900: "VNC", 8123: "Home Assistant", 8883: "MQTT over TLS", 9100: "Printer"
    ]

    /// Another digit at one of five places. It goes through those that give a port, and leaves the others alone.
    public static func turned(_ port: Int, digit: Int, by steps: Int, allowZero: Bool) -> Int {
        let units = [10000, 1000, 100, 10, 1]
        guard units.indices.contains(digit) else { return port }
        let unit = units[digit], now = port / unit % 10, rest = port - now * unit
        let fine = (0...9).filter { rest + $0 * unit >= (allowZero ? 0 : 1) && rest + $0 * unit <= 65535 }
        guard let at = fine.firstIndex(of: now) else { return port }
        return rest + fine[ArxenalMath.turned(at, by: steps, of: fine.count)] * unit
    }
}

/// The strength of a connection.
public enum Strength {
    /// From 0 to 1. -90 and below is 0, -30 and above is 1.
    public static func share(dbm: Int) -> Double { min(max(0, Double(dbm + 90) / 60), 1) }
    /// How many of four bars. 0 only for nothing at all.
    public static func bars(_ share: Double) -> Int { share > 0 ? min(4, 1 + Int(share * 4)) : 0 }
}
