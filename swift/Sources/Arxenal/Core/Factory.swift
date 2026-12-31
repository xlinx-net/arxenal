import Foundation
import ArxenalMath

/// Something a component that was made from data did, for whoever made it.
public struct ArxEvent: Hashable, Sendable {
    /// The component's id on the stage.
    public var id: String
    /// Its name in the catalogue.
    public var component: String
    /// The name of the callback in the catalogue, such as "on_change". For one in a record, its place comes first: "items.0.on_press".
    public var event: String
    /// What the callback was called with.
    public var arguments: [ArxValue]
}

/// What is wrong with a component's data.
public enum FactoryError: Error, Equatable, CustomStringConvertible {
    /// The catalogue has no such component.
    case unknownComponent(String)
    /// The component has no such option.
    case unknownOption(String)
    /// An option that can't be left out was.
    case missing(String)
    /// An option isn't what it should be.
    case wrong(String, expected: String)
    /// It has to be on a stage.
    case needsStage(String)
    /// A skin in a file won't do, with its id, or its number if it has none, and what is wrong with it.
    indirect case skin(String, FactoryError)

    private var isMissing: Bool { if case .missing = self { true } else { false } }

    /// What to tell whoever wrote the data.
    public var description: String {
        switch self {
        case .unknownComponent(let name): "There is no component \"\(name)\"."
        case .unknownOption(let name): "There is no option \"\(name)\"."
        case .missing(let name): "\"\(name)\" can't be left out."
        case .wrong(let name, let expected): "\"\(name)\" has to be \(expected)."
        case .needsStage(let name): "\"\(name)\" can only be opened on a stage."
        case .skin(let id, let what): "The skin \"\(id)\" can't be used: \(what.description)" + (what.isMissing ? " It was made for an earlier round of the kit: make its file again with arxenal-skin." : "")
        }
    }
}

/// Whether two numbers are the same value, for the words that name one of them: within a millionth of it, or a millionth if it is below 1. It is asked of the value that is held, before anything is
/// rounded.
func isSame(_ one: Double, _ value: Double) -> Bool { abs(one - value) <= 1e-6 * max(1, abs(value)) }

/// Reads the options of a component from data, as the catalogue writes them.
@MainActor public struct OptionReader {
    /// Remembers which component it was, once it is made.
    final class Owner {
        weak var component: Component?
        let name: String
        init(name: String) { self.name = name }
    }

    let values: [String: ArxValue]
    let path: String
    let owner: Owner
    weak var stage: Stage?
    let told: (@MainActor (ArxEvent) -> Void)?
    /// What data can't have.
    var aid = Factory.Aid()

    private func name(_ key: String) -> String { path + key }

    private func value(_ key: String) -> ArxValue? {
        if let value = values[key], value != .null { value } else { nil }
    }

    private func read<T>(_ key: String, _ or: T?, _ expected: String, _ make: (ArxValue) -> T?) throws -> T {
        guard let value = value(key) else {
            guard let or else { throw FactoryError.missing(name(key)) }
            return or
        }
        guard let made = make(value) else { throw FactoryError.wrong(name(key), expected: expected) }
        return made
    }

    func expect(_ keys: [String]) throws {
        if let other = values.keys.sorted().first(where: { !keys.contains($0) }) { throw FactoryError.unknownOption(name(other)) }
    }

    func string(_ key: String, or: String? = nil) throws -> String { try read(key, or, "a text") { $0.text } }
    func number(_ key: String, or: Double? = nil) throws -> Double { try read(key, or, "a number") { $0.number } }
    func int(_ key: String, or: Int? = nil) throws -> Int {
        try read(key, or, "a whole number") { $0.number.flatMap { Int(exactly: $0) } }
    }
    func bool(_ key: String, or: Bool? = nil) throws -> Bool {
        try read(key, or, "true or false") { if case .bool(let value) = $0 { value } else { nil } }
    }
    /// A number that can also be none, which is the empty text. Null: nobody knows it.
    func numberOrNone(_ key: String) throws -> FieldNumber? {
        guard given(key) else { return nil }
        return try read(key, nil, "a whole number, or an empty text for none") { $0 == "" ? .empty : $0.number.flatMap { Int(exactly: $0) }.map { .number($0) } }
    }
    /// A day that can also be none, which is the empty text. Null: nobody knows it.
    func dayOrNone(_ key: String) throws -> FieldDate? {
        guard given(key) else { return nil }
        return try read(key, nil, "a day such as 2026-12-22, or an empty text for none") { $0 == "" ? .empty : $0.text.flatMap { ArxDate($0) }.map { .day($0) } }
    }
    func date(_ key: String, or: ArxDate? = nil) throws -> ArxDate { try read(key, or, "a day such as 2026-12-22") { $0.text.flatMap { ArxDate($0) } } }
    func width(_ key: String, or: ArxWidth? = nil) throws -> ArxWidth {
        try read(key, or, "\"natural\", \"fill\" or a number") {
            $0.text == "natural" ? .natural : $0.text == "fill" ? .fill : $0.number.flatMap { $0 > 0 ? .points($0) : nil }
        }
    }
    func icon(_ key: String) throws -> ArxIcon? {
        try value(key).map { _ in try read(key, nil, "the name of an icon") { $0.text.flatMap { ArxIcon(named: $0) } } }
    }
    /// A picture is the platform's own, so data can't have one, but for who knows what to make of an address.
    func picture(_ key: String) throws -> ArxPicture? {
        if let picture = aid.picture, let address = value(key)?.text { return picture(address) }
        guard value(key) == nil else { throw FactoryError.wrong(name(key), expected: "left out: a picture can't come from data") }
        return nil
    }
    /// Whether there is one.
    func given(_ key: String) -> Bool { value(key) != nil }
    /// Nobody said anything about it, not even that it is null.
    func isLeftOut(_ key: String) -> Bool { values[key] == nil }
    func color(_ key: String, or: ArxRGB? = nil) throws -> ArxRGB {
        try read(key, or, "a colour such as #3D9BFF") { $0.text.flatMap { ArxRGB($0) } }
    }
    /// How many there are, where data can also just have them.
    func count(_ key: String, of items: String) throws -> Int {
        if let all = value(items)?.list { return all.count }
        return try int(key, or: 0)
    }
    func component(_ key: String) throws -> Component {
        try read(key, nil, "the id of a component on the stage") { $0.text.flatMap { stage?.component($0) } }
    }
    func strings(_ key: String, or: [String]? = nil) throws -> [String] {
        try read(key, or, "a list of texts") { all(of: $0) { $0.text } }
    }
    func numbers(_ key: String, or: [Double]? = nil) throws -> [Double] {
        try read(key, or, "a list of numbers") { all(of: $0) { $0.number } }
    }
    /// Numbers of which nobody may know some: a hole is null.
    func holed(_ key: String, or: [Double?]? = nil) throws -> [Double?] {
        try read(key, or, "a list of numbers, each of which can be null") { all(of: $0) { $0 == .null ? .some(nil) : $0.number.map { .some($0) } } }
    }
    func rows(_ key: String, or: [[String]]? = nil) throws -> [[String]] {
        try read(key, or, "a list of rows of texts") { all(of: $0) { all(of: $0) { $0.text } } }
    }
    private func all<T>(of value: ArxValue, _ make: (ArxValue) -> T?) -> [T]? {
        guard let list = value.list else { return nil }
        let made = list.compactMap(make)
        return made.count == list.count ? made : nil
    }

    func choice<T: RawRepresentable & CaseIterable>(_ key: String, or: T? = nil) throws -> T where T.RawValue == String {
        try read(key, or, "one of " + T.allCases.map(\.rawValue).joined(separator: ", ")) { $0.text.flatMap { T(rawValue: $0) } }
    }
    func choices<T: RawRepresentable & CaseIterable>(_ key: String) throws -> [T] where T.RawValue == String {
        try read(key, [], "some of " + T.allCases.map(\.rawValue).joined(separator: ", ")) { all(of: $0) { $0.text.flatMap { T(rawValue: $0) } } }
    }

    private func inner(_ value: ArxValue, _ place: String) throws -> OptionReader {
        guard case .object(let values) = value else { throw FactoryError.wrong(place, expected: "an object") }
        return OptionReader(values: values, path: place + ".", owner: owner, stage: stage, told: told, aid: aid)
    }
    func records<T>(_ key: String, or: [T] = [], _ make: (OptionReader) throws -> T) throws -> [T] {
        guard let value = value(key) else { return or }
        guard let list = value.list else { throw FactoryError.wrong(name(key), expected: "a list") }
        return try list.enumerated().map { try make(inner($1, "\(name(key)).\($0)")) }
    }
    func options(_ key: String) throws -> OptionReader { try inner(value(key) ?? .object([:]), name(key)) }

    /// A callback is true if the app gives one.
    func isGiven(_ key: String) throws -> Bool { try bool(key, or: false) }
    func send(_ key: String, _ arguments: [ArxValue]) {
        told?(ArxEvent(id: owner.component?.id ?? "", component: owner.name, event: name(key), arguments: arguments))
    }
    /// A callback that is asked for items. In data it is the items themselves.
    func item(_ key: String, _ make: (OptionReader) throws -> ListItem) throws -> (@MainActor (Int) -> ListItem)? {
        guard value(key) != nil else { return nil }
        let all = try records(key, make)
        return { all.indices.contains($0) ? all[$0] : ListItem() }
    }
    func ints(_ key: String, or: [Int]? = nil) throws -> [Int] {
        try read(key, or, "a list of whole numbers") { all(of: $0) { $0.number.flatMap { Int(exactly: $0) } } }
    }
    func scale(_ key: String) throws -> RangeScale {
        try read(key, nil, "even, log or a list of points") { value in
            switch value {
            case "even": .even
            case "log": .log
            default: all(of: value) { one in one["at"]?.number.flatMap { at in one["value"]?.number.map { ScalePoint(at: at, value: $0) } } }.map { .points($0) }
            }
        }
    }
    /// A callback that is asked what to write for a value. In data it is what some values say. An empty list isn't nothing: it says that there are words, and none yet.
    func says(_ key: String) throws -> (@MainActor (Double) -> String)? {
        guard value(key) != nil else { return nil }
        let all = try records(key) { (try $0.number("value"), try $0.string("text")) }
        return { value in all.first { isSame(SaidWords.kept($0.0), value) }?.1 ?? "" }
    }
    /// A clock that is asked what it says. In data it is that number.
    func clock(_ key: String) throws -> (@MainActor () -> Int)? {
        guard value(key) != nil else { return nil }
        let now = try int(key)
        return { now }
    }
    /// A callback that is asked about days. In data it is the days themselves.
    func days(_ key: String) throws -> (@MainActor (ArxDate) -> Bool)? {
        guard value(key) != nil else { return nil }
        let all = Set(try strings(key))
        return { all.contains($0.description) }
    }
}

/// The app's own words for a value, as data. A value beyond an end is that end, and so is that of a text: who says 120 with "far", where 100 is the end, has said one pair, and gets both. Only who asks knows
/// the ends, which can be others by now.
@MainActor enum SaidWords {
    private static var ends: ClosedRange<Double>?

    static func asked<T>(within ends: ClosedRange<Double>?, _ ask: () -> T) -> T {
        let before = self.ends
        if let ends { self.ends = ends }
        defer { self.ends = before }
        return ask()
    }
    static func kept(_ value: Double) -> Double { ends.map { value.isFinite ? clamp($0.lowerBound, value, $0.upperBound) : value } ?? value }
}

extension Way {
    /// From the lowest to the highest value.
    var ends: ClosedRange<Double> { min...Swift.max(min, max) }
}

/// What isn't a field and has a value that is a text all the same: a well, channels, a day on wheels, a calendar and colours to choose from.
@MainActor private protocol OfItsOwnKind: Component {
    /// Nothing: nobody knows it.
    var text: String? { get }
    /// False if it can't show that.
    func show(_ text: String?) -> Bool
}
extension PickedModel {
    fileprivate var known: String? { isKnown ? valueText : nil }
    fileprivate func isUnknown() -> Bool {
        setUnknown()
        return true
    }
}
extension ColorWellModel: OfItsOwnKind {
    fileprivate var text: String? { known }
    fileprivate func show(_ text: String?) -> Bool { text.map(setValue) ?? isUnknown() }
}
extension DatePickerModel: OfItsOwnKind {
    fileprivate var text: String? { known }
    fileprivate func show(_ text: String?) -> Bool { text.map(setValue) ?? isUnknown() }
}
extension CalendarModel: OfItsOwnKind {
    fileprivate var text: String? { known }
    fileprivate func show(_ text: String?) -> Bool { text.map { $0.isEmpty ? set(.empty) : ArxDate($0).map { set($0) } ?? false } ?? isUnknown() }
}
extension ChannelsModel: OfItsOwnKind {
    fileprivate var text: String? { value }
    fileprivate func show(_ text: String?) -> Bool { setValue(text ?? "") }
}
extension SwatchesModel: OfItsOwnKind {
    fileprivate var text: String? { value }
    fileprivate func show(_ text: String?) -> Bool { choose(text ?? "") }
}

/// Makes components from data: what a file, another program or an agent describes with the names of the catalogue.
@MainActor public enum Factory {
    /// What a component was made from.
    struct Source {
        var options: [String: ArxValue]
        var told: (@MainActor (ArxEvent) -> Void)?
        var aid = Aid()
    }

    /// What data can't have, and who makes a component from data may add.
    package struct Aid {
        /// Whether a text will do: `validate`.
        package var check: (@MainActor (String) -> Verdict)?
        /// The picture at an address, if it is there.
        package var picture: (@MainActor (String) -> ArxPicture?)?

        package init(check: (@MainActor (String) -> Verdict)? = nil, picture: (@MainActor (String) -> ArxPicture?)? = nil) { (self.check, self.picture) = (check, picture) }
    }

    /// Makes one component, which isn't on a stage yet.
    ///
    /// - Parameters:
    ///   - name: Its name in the catalogue, such as "slider".
    ///   - options: Its options by their names in the catalogue. What is left out has its default, and a callback is `true`.
    ///   - told: Called for every callback that is `true`.
    public static func make(_ name: String, _ options: [String: ArxValue] = [:], told: (@MainActor (ArxEvent) -> Void)? = nil) throws -> Component {
        try make(name, options, on: nil, told: told).component
    }

    /// The same with what data can't have. What covers the screen is opened, and all else isn't on the stage yet.
    package static func make(
        _ name: String, _ options: [String: ArxValue], aid: Aid, over stage: Stage, told: @escaping @MainActor (ArxEvent) -> Void
    ) throws -> Component {
        if overlays.contains(name) { try put(name, options, to: stage, in: nil, aid: aid, told: told) } else { try make(name, options, on: stage, aid: aid, told: told).component }
    }

    /// Gives a component that was made from data all of its options anew. `names` are those that are others now, or that count again if a person had changed them.
    package static func say(_ component: Component, _ options: [String: ArxValue], saying names: Set<String>, aid: Aid) throws {
        let told = component.data?.told, owner = OptionReader.Owner(name: component.catalogueName)
        owner.component = component
        // A number that says which one of a list is one of the list that there is now. What a person chose is in the options by then, but for the point of a chart that nobody asked for
        let said = names.isDisjoint(with: lists) ? names : names.union(["chosen"] + (options["point"] == nil ? [] : ["point"]))
        try component.take(from: OptionReader(values: options, path: "", owner: owner, stage: component.stage, told: told, aid: aid), saying: said)
        component.data = Source(options: options, told: told, aid: aid)
        // A text that a field can't show at all leaves what was in it. Who says all of it anew, as an agent does, means what one shows that is made with that
        if names.contains("value"), let field = component as? any FieldDrawing, !(component is SecretFieldModel || component is UnseenFieldModel), let fresh = try? make(component.catalogueName, options, on: component.stage, aid: aid, told: nil).component as? any FieldDrawing,
           fresh.inside != field.inside { field.hold(fresh.inside) }
        if let name = ["value", "date"].first(where: names.contains), let one = component as? any OfItsOwnKind, let text = options[name]?.text, !one.show(text), let fresh = try? make(component.catalogueName, options, on: component.stage, aid: aid, told: nil).component as? any OfItsOwnKind, fresh.text != one.text {
            _ = one.show(fresh.text)
        }
    }

    private static let lists: Set<String> = ["choices", "items", "points", "series", "path", "nodes", "cards"]

    /// What the things of a list are known by: their own ids, or else what their labels make, and no two the same.
    package static func ids(of all: [(id: String, label: String)], called what: String) -> [String] {
        Words.unique(all.enumerated().map { Words.item(id: $1.id, label: $1.label, $0, what) })
    }

    private static let overlays: Set<String> = ["dialog", "sheet", "popover", "chooser", "drawer", "toast", "hint"]

    private static func make(
        _ name: String, _ options: [String: ArxValue], on stage: Stage?, aid: Aid = Aid(), told: (@MainActor (ArxEvent) -> Void)?
    ) throws -> (component: Component, reader: OptionReader) {
        guard names.contains(name) else { throw FactoryError.unknownComponent(name) }
        guard stage != nil || !overlays.contains(name) else { throw FactoryError.needsStage(name) }
        let reader = OptionReader(values: options, path: "", owner: .init(name: name), stage: stage, told: told, aid: aid)
        guard let made = try model(name, reader) else { throw FactoryError.unknownComponent(name) }
        reader.owner.component = made
        made.data = Source(options: options, told: told, aid: aid)
        return (made, reader)
    }

    /// Gives a component that was made from data another value for one of its options, or none. It is so then, also if a person had changed it.
    public static func change(_ component: Component, _ option: String, to value: ArxValue) throws { try change(component, [option: value]) }

    /// The same for several at once: what they mean together is what counts, such as a value and where the control in the hand is.
    public static func change(_ component: Component, _ options: [String: ArxValue]) throws {
        guard var data = component.data else { throw FactoryError.missing("the data of \"\(component.id)\"") }
        data.options.merge(options) { $1 }
        let owner = OptionReader.Owner(name: component.catalogueName)
        owner.component = component
        try component.take(from: OptionReader(values: data.options, path: "", owner: owner, stage: component.stage, told: data.told, aid: data.aid), saying: Set(options.keys))
        component.data = data
    }

    /// Makes a component with what is in it, and puts it on a stage, or into another component there. What covers the screen is opened.
    ///
    /// What is in it are its `children`: a list of objects with the name of a `component` and its options. A carousel has `pages`, each with a
    /// `label` and its `children`.
    @discardableResult public static func add(
        _ name: String, _ options: [String: ArxValue] = [:], to stage: Stage, in parent: Component? = nil,
        told: (@MainActor (ArxEvent) -> Void)? = nil
    ) throws -> Component {
        var options = options
        let children = options.removeValue(forKey: "children")?.list ?? [], pages = options.removeValue(forKey: "pages")?.list ?? []
        guard children.isEmpty || holders.contains(name) else { throw FactoryError.unknownOption("children") }
        let made = try put(name, options, to: stage, in: parent, told: told)
        for page in pages {
            guard let carousel = made as? CarouselModel else { throw FactoryError.unknownOption("pages") }
            let one = carousel.addPage(page["label"]?.text ?? "")
            for child in page["children"]?.list ?? [] { try add(child, to: stage, in: one, told: told) }
        }
        for child in children { try add(child, to: stage, in: made, told: told) }
        return made
    }

    @discardableResult private static func add(
        _ entry: ArxValue, to stage: Stage, in parent: Component?, told: (@MainActor (ArxEvent) -> Void)?
    ) throws -> Component {
        guard case .object(var options) = entry, let name = options.removeValue(forKey: "component")?.text else {
            throw FactoryError.wrong("children", expected: "objects with the name of a component")
        }
        return try add(name, options, to: stage, in: parent, told: told)
    }

    private static func put(
        _ name: String, _ options: [String: ArxValue], to stage: Stage, in parent: Component?, aid: Aid = Aid(), told: (@MainActor (ArxEvent) -> Void)?
    ) throws -> Component {
        guard overlays.contains(name) else {
            let made = try make(name, options, on: stage, told: told).component
            if let parent { parent.add(made) } else { stage.add(made) }
            return made
        }
        let reader = OptionReader(values: options, path: "", owner: .init(name: name), stage: stage, told: told, aid: aid)
        let made: Component = switch name {
        case "dialog": stage.dialog(try DialogOptions(from: reader))
        case "sheet": stage.sheet(try SheetOptions(from: reader))
        case "popover": stage.popover(try PopoverOptions(from: reader))
        case "chooser": stage.chooser(try ChooserOptions(from: reader))
        case "drawer": stage.drawer(try DrawerOptions(from: reader))
        case "toast": stage.toast(try ToastOptions(from: reader))
        default: stage.hint(try HintOptions(from: reader))
        }
        reader.owner.component = made
        made.data = Source(options: options, told: told, aid: aid)
        return made
    }

    /// Puts several things on a stage, in the order they are made: a page with its `children` and then what is open over it, as the files in the
    /// catalogue's `pages` have it. Returns the first.
    @discardableResult public static func page(
        _ components: [ArxValue], on stage: Stage, told: (@MainActor (ArxEvent) -> Void)? = nil
    ) throws -> Component? {
        var first: Component?
        for one in components {
            let made = try add(one, to: stage, in: nil, told: told)
            if first == nil { first = made }
        }
        return first
    }
}
