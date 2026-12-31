import Arxenal

typealias Callback = @MainActor ([Json]) -> Void

/// One thing on an agent's surface: a component of the kit with its options, as the files in the catalogue's `pages` have it. Two of them are no components: `in_a_row` and `in_a_column`.
@MainActor public struct A2UIEntry {
    /// A page of a carousel.
    @MainActor public struct Page {
        /// Its name.
        public internal(set) var label: String
        /// What is on it.
        public internal(set) var children: [A2UIEntry]
    }

    /// Its name in the catalogue, such as "slider".
    public let component: String
    /// What is in it, for one that holds others.
    public internal(set) var children: [A2UIEntry]?
    /// The pages of a carousel.
    public internal(set) var pages: [Page]?
    /// Its options by their names in the catalogue. A callback is true.
    var options = Fields()
    /// The callbacks by where they are: `on_press`, `items/0/on_press`.
    var calls: [String: Callback] = [:]
    /// Whether a text will do, for a field with checks.
    var check: (@MainActor (String) -> Verdict)?
    /// Tells it from all others on its surface: its id in A2UI, a slash and the ending of a thing of a list, and a slash and the part that it is of something that becomes several.
    let key: String
    /// Rises with everything that the agent says, so one that it said anew is another number.
    let edition: Int
    /// The options that name another component, and the key of that.
    var points: [String: String] = [:]
    /// It has to have another component that isn't there yet.
    var waits = false

    init(_ component: String, key: String, edition: Int) { (self.component, self.key, self.edition) = (component, key, edition) }

    /// All of it as data. `validate` is what it says of the text that is there.
    public var data: ArxValue {
        guard case .object(var all) = Json.object(options).value else { return .null }
        all["component"] = .string(component)
        if let children { all["children"] = .array(children.map(\.data)) }
        if let pages { all["pages"] = .array(pages.map { ["label": .string($0.label), "children": .array($0.children.map(\.data))] }) }
        if let check {
            let found = check(options["value"]?.text ?? "")
            all["validate"] = found.valid ? ["valid": true] : ["valid": false, "why": .string(found.why)]
        }
        return .object(all)
    }
}

extension A2UIEntry: @MainActor CustomStringConvertible, @MainActor CustomDebugStringConvertible {
    /// Without its options, as one of them can be a password.
    public var description: String { "\(component) \(key)" }
    /// The same.
    public var debugDescription: String { description }
}
