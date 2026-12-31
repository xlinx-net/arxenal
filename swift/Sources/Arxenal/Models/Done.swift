import ArxenalMath

/// What was in something when a person came to it, so that it knows when they leave whether anything is another. What the app says in between is where they begin from, but for what it says back of
/// what it was told. No time is in it.
@MainActor final class Begun {
    private var from = "", now = ""
    private var hands = 0

    /// They begin here.
    func at(_ text: String) { (from, now) = (text, text) }
    /// This is in it now. Unless a person is just changing it, it is what the app said.
    func has(_ text: String) {
        guard !Letters.same(text, now) else { return }
        now = text
        if hands == 0 { from = text }
    }
    /// What changes while this runs is changed by a person here, or by somebody else in their place.
    func byPerson<T>(_ change: () throws -> T) rethrows -> T {
        hands += 1
        defer { hands -= 1 }
        return try change()
    }
    /// Whether a person is just changing it.
    var isByPerson: Bool { hands > 0 }
    var isOther: Bool { !Letters.same(from, now) }
}
