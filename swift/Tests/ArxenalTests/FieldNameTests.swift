#if os(macOS)
import AppKit
import SwiftUI
import Testing
@testable import Arxenal

/// Only one window has the keys and the clicks, and tests run beside each other: who needs them waits until nobody else has.
@MainActor enum TheKeys {
    private static var isTaken = false
    private static var waiting: [CheckedContinuation<Void, Never>] = []
    static func take() async {
        guard isTaken else { return isTaken = true }
        await withCheckedContinuation { waiting.append($0) }
    }
    static func give() { if waiting.isEmpty { isTaken = false } else { waiting.removeFirst().resume() } }
}

/// What VoiceOver is given for a field (284): a name that is its label, or else the word for its kind, and never what it holds or what it shows while there is nothing in it. Also when the text field of the
/// system in it has the focus.
@MainActor @Suite(.serialized) struct FieldNameTests {
    /// One thing in the tree that a screen reader gets.
    struct Heard: CustomStringConvertible {
        var role = "", label = "", title = "", value = "", placeholder = "", help = ""
        var isFocused = false
        /// What is said first: a label counts before a title.
        var name: String { label.isEmpty ? title : label }
        var description: String { "\(role) label \"\(label)\" title \"\(title)\" value \"\(value)\" placeholder \"\(placeholder)\" help \"\(help)\"\(isFocused ? " FOCUSED" : "")" }

        @MainActor init(_ one: NSObject) {
            func text(_ name: String) -> String {
                guard one.responds(to: Selector(name)), let found = one.perform(Selector(name))?.takeUnretainedValue() else { return "" }
                return found as? String ?? (found as? NSAttributedString)?.string ?? ""
            }
            (role, label, title, value) = (text("accessibilityRole"), text("accessibilityLabel"), text("accessibilityTitle"), text("accessibilityValue"))
            (placeholder, help) = (text("accessibilityPlaceholderValue"), text("accessibilityHelp"))
            isFocused = (one as? any NSAccessibilityProtocol)?.isAccessibilityFocused() ?? false
        }
    }
    static func all(_ one: Any?, depth: Int = 0) -> [Heard] {
        guard depth < 40, let one = one as? NSObject else { return [] }
        let children = one.responds(to: Selector(("accessibilityChildren"))) ? one.perform(Selector(("accessibilityChildren")))?.takeUnretainedValue() as? [Any] ?? [] : []
        return [Heard(one)] + children.flatMap { all($0, depth: depth + 1) }
    }

    private struct Kind {
        let name: String, word: String
        /// With this label, and with something in it or nothing. One for letters shows a prompt meanwhile.
        let make: @MainActor (_ label: String, _ isFilled: Bool) -> Component
    }
    private static let prompt = "Where is it?"
    /// What each has in it when it is filled, as far as somebody could take it for its name.
    private static let texts = ["Attic", "horse", "attic", "10.0.0.1", "2026-12-24", "Entered", "mark-1", "06:45"]
    private static let kinds: [Kind] = [
        Kind(name: "text", word: "Text") { TextFieldModel(TextFieldOptions(label: $0, id: "f", value: $1 ? "Attic" : "", placeholder: prompt)) },
        Kind(name: "secret", word: "Password") { SecretFieldModel(SecretFieldOptions(label: $0, id: "f", value: $1 ? "horse" : "", placeholder: prompt)) },
        Kind(name: "search", word: "Search") { SearchFieldModel(SearchFieldOptions(label: $0, id: "f", value: $1 ? "Attic" : "", placeholder: prompt)) },
        Kind(name: "host", word: "Host") { HostFieldModel(HostFieldOptions(label: $0, id: "f", value: $1 ? "attic" : "")) },
        Kind(name: "tags", word: "Tags") { TagFieldModel(TagFieldOptions(label: $0, id: "f", tags: $1 ? ["Attic"] : [])) },
        Kind(name: "bytes", word: "Bytes") { HexFieldModel(HexFieldOptions(label: $0, id: "f", value: $1 ? "01020304" : "")) },
        Kind(name: "code", word: "Code") { CodeFieldModel(CodeFieldOptions(label: $0, id: "f", value: $1 ? "471123" : "")) },
        Kind(name: "ipv4", word: "Address") { Ipv4FieldModel(Ipv4FieldOptions(label: $0, id: "f", value: $1 ? "10.0.0.1" : "", allowEmpty: true)) },
        Kind(name: "ipv6", word: "Address") { Ipv6FieldModel(Ipv6FieldOptions(label: $0, id: "f", value: $1 ? "fe80::1" : "")) },
        Kind(name: "prefix", word: "Prefix") { label, _ in PrefixFieldModel(PrefixFieldOptions(label: label, id: "f", value: 24)) },
        Kind(name: "mask", word: "Mask") { label, _ in MaskFieldModel(MaskFieldOptions(label: label, id: "f", value: "255.255.255.0")) },
        Kind(name: "cidr", word: "Network") { CidrFieldModel(CidrFieldOptions(label: $0, id: "f", value: $1 ? "10.0.0.0/8" : "")) },
        Kind(name: "port", word: "Port") { label, _ in PortFieldModel(PortFieldOptions(label: label, id: "f", value: 8080)) },
        Kind(name: "mac", word: "MAC address") { MacFieldModel(MacFieldOptions(label: $0, id: "f", value: $1 ? "02:00:00:00:00:07" : "")) },
        Kind(name: "color", word: "Color") { ColorFieldModel(ColorFieldOptions(label: $0, id: "f", value: $1 ? "#336699" : "")) },
        Kind(name: "gradient", word: "Gradient") { GradientFieldModel(GradientFieldOptions(label: $0, id: "f", value: $1 ? "#336699, #ffffff" : "")) },
        Kind(name: "note", word: "Note") { label, _ in NoteFieldModel(NoteFieldOptions(label: label, id: "f", value: 61)) },
        Kind(name: "date", word: "Date") { DateFieldModel(DateFieldOptions(label: $0, id: "f", value: $1 ? "2026-12-24" : "", allowEmpty: true)) },
        Kind(name: "dates", word: "Dates") { DateRangeModel(DateRangeOptions(label: $0, id: "f", value: $1 ? "2026-12-24/2026-12-26" : "", allowEmpty: true)) },
        Kind(name: "duration", word: "Duration") { DurationFieldModel(DurationFieldOptions(label: $0, id: "f", value: $1 ? 5400 : 0)) },
        Kind(name: "time", word: "Time") { TimeFieldModel(TimeFieldOptions(label: $0, id: "f", value: $1 ? "06:45" : "", allowEmpty: true)) },
        Kind(name: "unseen", word: "Text") { UnseenFieldModel(UnseenFieldOptions(label: $0, id: "f", entered: $1, mark: "mark-1", allowEmpty: true, placeholder: prompt)) }
    ]

    nonisolated private static let names = ["text", "secret", "search", "host", "tags", "bytes", "code", "ipv4", "ipv6", "prefix", "mask", "cidr", "port", "mac", "color", "gradient", "note", "date", "dates", "duration", "time", "unseen"]
    @Test func theyAreAll() { #expect(Self.kinds.map(\.name) == Self.names) }

    /// `isRound`: letters come from the kit's own keyboard there, and else from that of the system, whose field has the focus then.
    @Test(arguments: names, [false, true]) func aNameAndNoValue(_ name: String, _ isRound: Bool) async throws {
        let kind = try #require(Self.kinds.first { $0.name == name })
        await TheKeys.take()
        defer { TheKeys.give() }
        NinthRoundSeenTests.reads(true)
        defer { NinthRoundSeenTests.reads(false) }
        for (label, isFilled) in [("", false), ("", true), ("Room", false), ("Room", true)] {
            let one = kind.make(label, isFilled), typing = one as? any Typing, wanted = label.isEmpty ? try #require(one as? any FieldDrawing).what : label
            #expect(wanted == label || wanted == kind.word, "\(wanted)")
            if isRound, typing == nil { continue }              // It has no letters, so it is the same there
            let shown = Shown(size: CGSize(width: 390, height: 390), shape: isRound ? .round : .rectangle) { ComponentView(one) }
            defer { shown.window.end() }
            try await shown.until("it is there") { one.frame != nil }
            // The system opens its menu for passwords over whatever somebody is doing as soon as a field for one has the focus, so that is never given to it here
            for isTyped in name == "secret" && !isRound ? [false] : [false, true] {
                if isTyped {
                    shown.stage.focus(one, hold: typing == nil)
                    typing?.startTyping(caret: 0)
                }
                try await shown.settle()
                // Other tests have windows, too, and only one of them has the keys
                if isTyped, !isRound, let typing {
                    for _ in 0..<40 where !typing.keys.hasSystem {
                        shown.window.hasKeys = true
                        typing.startTyping(caret: 0)
                        try await shown.settle()
                    }
                    try #require(typing.keys.hasSystem)
                }
                let all = Self.all(shown.window.contentView), here = "\(name), called \"\(label)\", \(isFilled ? "filled" : "empty")\(isTyped ? ", typed into" : ""): \(all.filter { !$0.name.isEmpty })"
                if !(isTyped && isRound && typing != nil) { #expect(all.first { !$0.name.isEmpty }?.name == wanted, "\(here)") }
                // Neither what is in it nor the prompt is what anything is called, but for a tag that a press takes away
                for heard in all { #expect(!heard.name.contains(Self.prompt) && (name == "tags" && heard.name == "Attic, remove" || !Self.texts.contains(where: heard.name.contains)), "\(here)") }
                // Nor is there a second text with the name, or one that is only a line for an empty place
                #expect(!all.contains { $0.role == "AXStaticText" && ($0.value == wanted && label.isEmpty || $0.value == Self.prompt) || $0.name == "_" }, "\(here)")
                guard isTyped, let typing else { continue }
                let field = try #require(isRound ? all.first { $0.role == "AXUnknown" && $0.name == typing.heardName } : (shown.window.accessibilityFocusedUIElement as? NSObject).map(Heard.init), "\(here)")
                #expect(field.name == typing.heardName && field.name.hasPrefix(wanted), "\(field) of \(here)")
            }
        }
    }
}
#endif
