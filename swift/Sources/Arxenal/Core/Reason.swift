import Foundation

/// Why something isn't a value for a field.
public struct Reason: Hashable, Sendable {
    /// What it is, for tests and translations: one of those in ``Reason/all``, or the app's own.
    public var id: String
    /// The same in words for a person.
    public var words: String

    /// Makes one of the app's own.
    public init(id: String, words: String) {
        self.id = id
        self.words = words
    }

    /// One of the kit's, with its words as the app has them, or those of the kit.
    ///
    /// The words are looked for in this order: ``Reason/translate``, the app's table `ArxReasons` with the ids as its keys (a String Catalog
    /// of that name in the app does it), and the English ones of the kit.
    @MainActor init(_ id: String) {
        self.init(id: id, words: Self.words(id))
    }

    /// Gives the words for an id, if the app wants to say them in its own way. Nothing for what it leaves to the kit.
    @MainActor public static var translate: ((_ id: String) -> String?)?

    /// The words for an id, now.
    @MainActor static func words(_ id: String) -> String {
        if let own = translate?(id), !own.isEmpty { return own }
        if let own = ArxWords.inCatalog(id, table: "ArxReasons") { return own }
        return all.first { $0.id == id }?.words ?? all.first { $0.id == "not_valid" }?.words ?? ""
    }

    /// All that the kit has, with its English words, from the catalogue.
    public static let all: [Reason] = {
        guard let url = Bundle.module.url(forResource: "reasons", withExtension: "json"), let data = try? Data(contentsOf: url),
              let file = try? ArxValue(json: data) else { return [] }
        return file["reasons"]?.list?.compactMap { one in
            one["id"]?.text.flatMap { id in one["words"]?.text.map { Reason(id: id, words: $0) } }
        } ?? []
    }()

    /// Whether it says that something is only missing, or that nobody knows it. That isn't wrong yet, so it is said quietly.
    var isQuiet: Bool { ["required", "incomplete", "not_known"].contains(id) }
}
