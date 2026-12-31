import Foundation
import Synchronization

/// Something that the kit says itself, on the screen or to others.
public struct ArxWord: Hashable, Sendable {
    /// Stays the same in every language.
    public var id: String
    /// In English, with a name in braces where a value goes: "Group {n} of {all}".
    public var words: String
    /// The same where `{n}` is 1, if that is something else.
    public var one: String?
    /// Where it is said, for whoever translates it.
    public var used: String
    /// Only somebody hears it who doesn't see the screen.
    public var isOnlyReadOut = false
}

/// All words of the kit, but for those of a ``Reason``. What an app gives a component is the app's own.
///
/// To say them in another language, or in another way, add a String Catalog called `ArxWords` to the app, with the ids as its keys: copy
/// `Translations/ArxWords.xcstrings` and translate that. Or set ``translate``. No id of a component is ever made from any of them.
public enum ArxWords {
    /// Gives the words for an id. `count` is what `{n}` is in those that say how many, for languages with other words for 2 or 5. It is always a number: for
    /// one such as 2^64 it is 100, which is said as any large one. They keep their
    /// braces: what goes there is put in afterwards. Nothing for what it leaves to the app's String Catalog and the kit.
    public static var translate: (@Sendable (_ id: String, _ count: String?) -> String?)? {
        get { own.withLock { $0 } }
        set { own.withLock { $0 = newValue } }
    }

    private static let own = Mutex<(@Sendable (String, String?) -> String?)?>(nil)
    private static let byID = Dictionary(uniqueKeysWithValues: all.map { ($0.id, $0) })

    /// The words for an id, now, with these values in them.
    static func words(_ id: String, _ values: [String: String] = [:]) -> String {
        guard let word = byID[id] else { return "" }
        // What isn't a number is said as a large one
        let count = word.one == nil ? nil : values["n"].map { Int($0) == nil ? String(forMany) : $0 }
        return filled(raw(word, count), values)
    }

    private static func raw(_ word: ArxWord, _ count: String?) -> String {
        if let own = translate?(word.id, count), !own.isEmpty { return own }
        if let own = inCatalog(word.id, table: "ArxWords", count: count) { return own }
        return count == "1" ? word.one ?? word.words : word.words
    }

    /// What a table of the app has. Which form goes with a number is for the system to say.
    static func inCatalog(_ id: String, table: String, count: String? = nil, of bundle: Bundle = .main) -> String? {
        let found = bundle.localizedString(forKey: id, value: "\u{0}", table: table)
        guard found != "\u{0}" else { return nil }
        guard let count else { return found }
        return String(format: found, locale: .current, Int(count) ?? forMany)
    }

    /// Parts of one thing that are read out after each other, from the first on. What is empty is left out.
    static func joined(_ parts: [String]) -> String {
        parts.filter { !$0.isEmpty }.reduce("") { $0.isEmpty ? $1 : joined(before: $0, after: $1) }
    }

    /// The same for what are sentences of their own.
    static func sentences(_ parts: [String]) -> String {
        parts.filter { !$0.isEmpty }.reduce("") { all, next in
            guard let last = all.last else { return next }
            return ".!?:".contains(last) ? sentencesAfterAMark(before: all, after: next) : sentences(before: all, after: next)
        }
    }

    /// Each name in braces with its value. What is in a value stays as it is.
    static func filled(_ words: String, _ values: [String: String]) -> String {
        guard !values.isEmpty else { return words }
        var out = "", rest = words[...]
        while let open = rest.firstIndex(of: "{"), let close = rest[open...].firstIndex(of: "}") {
            let name = String(rest[rest.index(after: open)..<close])
            out += rest[..<open] + (values[name] ?? "{\(name)}")
            rest = rest[rest.index(after: close)...]
        }
        return out + rest
    }
}
