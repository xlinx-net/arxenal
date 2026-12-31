import Arxenal
import Foundation
import SwiftUI
import ImageIO

/// A surface of an agent on a stage of its own: so nothing of it covers, presses or is taken for what is beside it. ``A2UISurfaceView`` shows it.
@MainActor @Observable public final class A2UISurface: Identifiable {
    /// Its id in A2UI.
    public nonisolated let surfaceID: String
    /// Another one for each that was made, also with the same id.
    public nonisolated let id: Int
    /// What it is on. Its dial and its registry are the app's to use.
    @ObservationIgnored public let stage: Stage
    /// The page, or nothing yet.
    private(set) var roots: [Component] = []

    /// What was made for an entry.
    private final class Drawn {
        let model: Component
        var entry: A2UIEntry
        /// What it was made of, or given last.
        var options: [String: ArxValue]
        /// What the checks said of the text that is there.
        var verdict: Verdict?
        var pages: [CarouselPageModel] = []
        /// A person changed these since, so what the agent says counts again.
        var changed: Set<String> = []

        init(_ model: Component, _ entry: A2UIEntry, _ options: [String: ArxValue]) { (self.model, self.entry, self.options) = (model, entry, options) }
    }
    @ObservationIgnored private var drawn: [String: Drawn] = [:]
    @ObservationIgnored private let picture: @MainActor (String) -> ArxPicture?

    init(_ surfaceID: String, made: Int, stage: Stage, picture: @escaping @MainActor (String) -> ArxPicture?) {
        (self.surfaceID, id, self.stage, self.picture) = (surfaceID, made, stage, picture)
        stage.isOnePage = true
        stage.registry.boot = stage.registry.boot.isEmpty ? String(made) : "\(stage.registry.boot).\(made)"         // What was meant for the one before isn't done on this one
    }

    /// Puts on the stage what the surface shows now. What is the same component as before stays, with its focus, its caret and how far it was scrolled.
    func show(_ entries: [A2UIEntry], byPerson: Bool, anew: Bool = false) {
        stage.isAsked = byPerson
        defer { stage.isAsked = true }
        func isOver(_ entry: A2UIEntry) -> Bool { Tables.shared.components[entry.component]?.isOver == true }
        let page = entries.filter { !isOver($0) }, over = entries.filter(isOver)
        // What isn't there any more, or is something else by now. Whatever it still tells is for nobody, as the renderer knows it is gone
        var here: [String: String] = [:]
        func note(_ entry: A2UIEntry) {
            here[entry.key] = entry.component
            entry.children?.forEach(note)
            entry.pages?.forEach { $0.children.forEach(note) }
        }
        entries.forEach(note)
        let gone = drawn.filter { here[$0.key] != $0.value.model.a2uiName }
        for key in gone.keys { drawn[key] = nil }
        for one in gone.values where Tables.shared.components[one.entry.component]?.isOver == true && !one.model.wasTakenOff { one.model.remove() }

        let nodes = page.compactMap { node($0, anew) }
        stage.declare(nodes, byCode: true)
        if !nodes.elementsEqual(roots, by: { $0.component === $1 }) { roots = nodes.map(\.component) }
        page.forEach(point)
        for entry in over {
            // One that closed by itself, such as a hint, comes again only if the agent says it anew
            if let one = drawn[entry.key], one.model.wasTakenOff, one.entry.edition == entry.edition { continue }
            if drawn[entry.key]?.model.wasTakenOff == true { drawn[entry.key] = nil }
            guard let node = node(entry, anew) else { continue }
            if let children = node.children { stage.declare(children, in: node.component.holder) }
            entry.children?.forEach(point)
        }
    }

    /// The component for an entry, the same one as before if there is one, with what is in it.
    private func node(_ entry: A2UIEntry, _ anew: Bool) -> Node? {
        guard let one = drawn[entry.key].map({ update($0, entry, anew) }) ?? make(entry) else { return nil }
        drawn[entry.key] = one
        if let pages = entry.pages {
            one.pages.removeLast(max(0, one.pages.count - pages.count))
            for (index, page) in pages.enumerated() {
                if index < one.pages.count { one.pages[index].setLabel(page.label) } else { one.pages.append(CarouselPageModel(page.label)) }
            }
            return Node(component: one.model, children: zip(one.pages, pages).map { Node(component: $0, children: $1.children.compactMap { node($0, anew) }) })
        }
        return Node(component: one.model, children: entry.children.map { $0.compactMap { node($0, anew) } })
    }

    /// Its options as the kit takes them. What is about another component has the id that this has on the stage, and is left out while that isn't there.
    private func options(of entry: A2UIEntry) -> [String: ArxValue] {
        var all = entry.options.reduce(into: [String: ArxValue]()) { $0[$1.name] = $1.value.value }
        for (option, key) in entry.points { all[option] = drawn[key].flatMap { $0.model.stage === stage ? .string($0.model.id) : nil } }
        all["called"] = nil
        return all
    }
    private func aid(_ entry: A2UIEntry) -> Factory.Aid { Factory.Aid(check: entry.check, picture: picture) }

    private func make(_ entry: A2UIEntry) -> Drawn? {
        if entry.component == "in_a_row" || entry.component == "in_a_column" { return Drawn(ArrangedModel(isAcross: entry.component == "in_a_row"), entry, [:]) }
        var options = options(of: entry)
        let hold = Told(), aid = aid(entry), component = entry.component
        guard let model = repeated(&options, { try Factory.make(component, $0, aid: aid, over: stage) { hold.hear($0) } }) else { return nil }
        let one = Drawn(model, entry, options)
        hold.one = { [weak self] event in self?.hear(event, of: one) }
        one.verdict = entry.check?(entry.options["value"]?.text ?? "")
        if entry.options.has("called") { call(model, entry) }
        return one
    }

    /// What the kit can't take, such as a day that there isn't, is left out, and the rest is as the agent said it.
    private func repeated<T>(_ options: inout [String: ArxValue], _ doing: ([String: ArxValue]) throws -> T) -> T? {
        for _ in 0...options.count {
            do { return try doing(options) } catch let error as FactoryError {
                switch error {
                case .wrong(let name, _), .unknownOption(let name): guard options.removeValue(forKey: String(name.prefix { $0 != "." })) != nil else { return nil }
                default: return nil
                }
            } catch { return nil }
        }
        return nil
    }

    private func update(_ one: Drawn, _ entry: A2UIEntry, _ anew: Bool) -> Drawn {
        let before = one.entry
        one.entry = entry
        guard !(one.model is ArrangedModel) else { return one }
        var options = options(of: entry)
        for option in entry.points.keys where options[option] == nil { options[option] = one.options[option] }        // It may only come after this one
        let names = Set(options.keys).union(one.options.keys).filter { options[$0] != one.options[$0] }.union(one.changed)
        one.changed = []
        let verdict = entry.check?(entry.options["value"]?.text ?? "")
        defer { one.verdict = verdict }
        if !names.isEmpty || verdict != one.verdict || anew && options["picture"] != nil {
            let aid = aid(entry), model = one.model
            _ = repeated(&options) { try Factory.say(model, $0, saying: names, aid: aid) }
            one.options = options
        }
        if entry.options.has("called") || before.options.has("called") { call(one.model, entry) }
        return one
    }

    /// What an agent calls it for who doesn't see it.
    private func call(_ model: Component, _ entry: A2UIEntry) {
        model.call(entry.options["called"]?.text ?? "", drawsLabel: ["label", "title", "name"].contains { entry.options[$0]?.text?.isEmpty == false })
    }

    /// Those that name another one, once all are there.
    private func point(_ entry: A2UIEntry) {
        if !entry.points.isEmpty, let one = drawn[entry.key] { _ = update(one, entry, false) }
        entry.children?.forEach(point)
        entry.pages?.forEach { $0.children.forEach(point) }
    }

    // MARK: What it tells

    /// A component may tell something while it is made.
    @MainActor private final class Told {
        var one: ((ArxEvent) -> Void)?
        func hear(_ event: ArxEvent) { one?(event) }
    }

    private func hear(_ event: ArxEvent, of one: Drawn) {
        let path = event.event.replacing(".", with: "/"), parts = path.split(separator: "/").map(String.init)
        for write in Tables.shared.writes[one.entry.component] ?? [] where write.on == path {
            one.changed.formUnion(write.options)
            if !write.optionNamedBy.isEmpty, let option = event.arguments.first?.text { one.changed.insert(option) }
        }
        if parts.count > 1, one.options[parts[0]] != nil, case .object = one.options[parts[0]] { one.changed.insert(parts[0]) }
        one.entry.calls[path]?(event.arguments.map(Json.init))
    }
}

extension Component {
    /// What an entry calls it.
    fileprivate var a2uiName: String { (self as? ArrangedModel).map { $0.isAcross ? "in_a_row" : "in_a_column" } ?? catalogueName }
}

/// A stage for each surface of an agent, for as long as the surface is there.
///
///     @State private var stages = A2UIStages(renderer)
///     …
///     A2UISurfaceView(stages, "main")
@MainActor @Observable public final class A2UIStages {
    /// What takes the messages.
    @ObservationIgnored public let renderer: A2UIRenderer
    /// All that there are, in the order in which they were made.
    public private(set) var surfaces: [A2UISurface] = []
    @ObservationIgnored private let makeStage: @MainActor (String) -> Stage
    @ObservationIgnored private let picture: @MainActor (String) -> ArxPicture?

    /// Makes one.
    ///
    /// - Parameters:
    ///   - renderer: What takes the messages.
    ///   - isAlone: A surface is all that there is on the screen, as on a watch. Then it takes the keys of a keyboard and the crown as soon as it is there. Otherwise it takes them from nobody.
    ///   - stage: Makes the stage of the surface with this id, for one with a skin, a clock or a dial of its own.
    ///   - picture: The picture at an address that the renderer allows, if the app has it by now. Nothing here loads one: when it came, call ``picturesCame()``. Those that are in a message itself are
    ///     read without asking.
    public init(_ renderer: A2UIRenderer, isAlone: Bool = false, stage: @escaping @MainActor (_ surfaceID: String) -> Stage = { _ in Stage() }, picture: @escaping @MainActor (_ address: String) -> ArxPicture? = { _ in nil }) {
        self.renderer = renderer
        makeStage = { id in
            let one = stage(id)
            one.takesKeys = isAlone
            return one
        }
        self.picture = { address in address.utf8.starts(with: "data:".utf8) ? Self.read(address) : picture(address) }
        renderer.listen { [weak self] byPerson in self?.show(byPerson) }
        show(false)
    }

    /// The surface with this id, if there is one.
    public func surface(_ id: String) -> A2UISurface? { surfaces.first { $0.surfaceID == id } }

    /// Asks for the pictures again.
    public func picturesCame() { for one in surfaces { one.show(renderer.entries(of: one.surfaceID) ?? [], byPerson: false, anew: true) } }

    private func show(_ byPerson: Bool) {
        let now = renderer.surfaceIDs.compactMap { renderer.surfaces[$0] }
        var all = surfaces.filter { one in now.contains { $0.made == one.id } }
        for one in now where !all.contains(where: { $0.id == one.made }) { all.append(A2UISurface(one.id, made: one.made, stage: makeStage(one.id), picture: picture)) }
        // On one that is gone nothing goes on, such as a note
        for old in surfaces where !all.contains(where: { $0 === old }) { old.show([], byPerson: false) }
        if !all.elementsEqual(surfaces, by: { $0 === $1 }) { surfaces = all }
        for one in all { one.show(renderer.entries(of: one.surfaceID) ?? [], byPerson: byPerson) }
    }

    /// One that is in the address itself.
    private static func read(_ address: String) -> ArxPicture? {
        guard let comma = address.firstIndex(of: ","), let data = Data(base64Encoded: String(address[address.index(after: comma)...])),
              let source = CGImageSourceCreateWithData(data as CFData, nil),
              // One that says little and is huge would take all there is
              let about = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any], let width = about[kCGImagePropertyPixelWidth] as? Int, let height = about[kCGImagePropertyPixelHeight] as? Int,
              width > 0, height > 0, width <= 8192, height <= 8192,
              // Never larger than any place that the kit has for one, whatever it says of itself
              let image = CGImageSourceCreateThumbnailAtIndex(source, 0, [kCGImageSourceCreateThumbnailFromImageAlways: true, kCGImageSourceCreateThumbnailWithTransform: true,
                                                                          kCGImageSourceThumbnailMaxPixelSize: 1024] as CFDictionary) else { return nil }
        return ArxPicture(Image(decorative: image, scale: 1))
    }
}

/// One surface of an agent. How large it is and its shape are the app's to say, as for every ``StageView``. Say as well whose it is, outside of it: an agent can write what it wants in there.
public struct A2UISurfaceView: View {
    private let stages: A2UIStages
    private let surfaceID: String
    private let shape: ScreenShape
    private let input: ArxInput
    private let scale: Double?

    /// Shows the surface with this id, and nothing while there is none.
    ///
    /// - Parameters:
    ///   - stages: The stages of the agent's surfaces.
    ///   - surfaceID: Its id.
    ///   - shape: Round for a screen that is a circle.
    ///   - input: Whether there is touch.
    ///   - scale: How large things are, where a screen of 466 pixels is 1. Left out, it is what suits the screen.
    public init(_ stages: A2UIStages, _ surfaceID: String, shape: ScreenShape = .rectangle, input: ArxInput = .touchAndDial, scale: Double? = nil) {
        (self.stages, self.surfaceID, self.shape, self.input, self.scale) = (stages, surfaceID, shape, input, scale)
    }

    public var body: some View {
        if let surface = stages.surface(surfaceID) {
            StageView(surface.stage, shape: shape, input: input, scale: scale) {
                ForEach(surface.roots, id: \.a2uiIdentity) { ComponentView($0) }
            }
            .id(surface.id)         // Another surface with the same id is another one
        }
    }
}

extension Component {
    fileprivate var a2uiIdentity: ObjectIdentifier { ObjectIdentifier(self) }
}
