import SwiftUI

/// Options of what covers the screen.
public protocol OverlayOptions: ArxOptions {
    /// Called once it was closed, however that happened.
    var onClosed: (@MainActor () -> Void)? { get set }
}
extension DialogOptions: OverlayOptions {}
extension SheetOptions: OverlayOptions {}
extension PopoverOptions: OverlayOptions {}
extension ChooserOptions: OverlayOptions {}

/// What covers the screen while it is open. What is under it can't be used, and isn't offered to others.
@MainActor @Observable public class OverlayModel<Options: OverlayOptions>: OptionsComponent<Options>, Overlaid {

    /// For a view that shows it while a binding is true.
    @ObservationIgnored var dismissed: (@MainActor () -> Void)?

    /// Whether a tap beside it or back closes it.
    var canLeave: Bool { true }

    /// Closes it.
    public func close() {
        guard let stage else { return }
        stage.close(self)
        dismissed?()
        calls.onClosed?()
    }

    /// Sets what is called once it was closed, however that happened.
    public func onClosed(_ told: (@MainActor () -> Void)?) { calls.onClosed = told }

    /// Closes it as a person does: by a tap beside it.
    func leave() {
        if canLeave { close() }
    }
}

/// The model of a dialog. ``Stage/dialog(_:)`` opens one.
@MainActor @Observable public final class DialogModel: OverlayModel<DialogOptions> {
    init(_ options: DialogOptions) {
        super.init(options, id: options.id, label: options.title)
        ask(options.buttons)
    }

    private func ask(_ answers: [DialogButton]) {
        for (index, answer) in answers.enumerated() {
            let last = index == answers.count - 1
            add(ButtonModel(ButtonOptions(
                label: answer.label, id: answer.id, variant: last ? .solid : .soft,
                tone: answer.tone == .primary && !last ? .neutral : answer.tone, width: .fill,
                primary: last && answer.tone != .danger,
                onPress: { [weak self] in
                    guard let self else { return }
                    let told = calls.buttons.indices.contains(index) ? calls.buttons[index].onPress : nil
                    close()
                    told?()
                }
            )))
        }
    }

    override func given(_ new: DialogOptions, before old: DialogOptions) {
        relabel(new.title, before: old.title)
        guard new.buttons != old.buttons else { return }
        for button in children { button.remove() }
        ask(new.buttons)
    }

    override var canLeave: Bool { options.canLeave }
    override func view(_ content: AnyView?) -> AnyView { AnyView(DialogFace(model: self)) }
}

/// The model of a sheet. ``Stage/sheet(_:)`` opens one.
@MainActor @Observable public final class SheetModel: OverlayModel<SheetOptions> {
    /// The page in it. Put components in here.
    public let content: PageModel
    /// What a view put in it. That can be other views every time it is drawn.
    var inside: AnyView?

    init(_ options: SheetOptions, inside: AnyView? = nil) {
        content = PageModel(PageOptions(title: options.title, centered: options.centered, height: options.height))
        self.inside = inside
        super.init(options, id: options.id, label: options.title)
        children = [content]
        content.parent = self
    }

    override func given(_ new: SheetOptions, before old: SheetOptions) {
        relabel(new.title, before: old.title)
        content.take(PageOptions(title: new.title, centered: new.centered, height: new.height))
    }

    override var container: Component { content }
    override func view(_ content: AnyView?) -> AnyView { AnyView(SheetFace(model: self)) }
}

/// The model of a popover. ``Stage/popover(_:)`` opens one.
@MainActor @Observable public final class PopoverModel: OverlayModel<PopoverOptions> {
    /// The card in it. Put components in here.
    public let content: CardModel
    /// What a view put in it. That can be other views every time it is drawn.
    var inside: AnyView?

    init(_ options: PopoverOptions, inside: AnyView? = nil) {
        content = CardModel(CardOptions(id: options.about.id + "-card"))
        self.inside = inside
        super.init(options, id: options.about.id + "-more", label: "")      // Its context has this name, too
        children = [content]
        content.parent = self
    }

    override var container: Component { content }
    override func view(_ content: AnyView?) -> AnyView { AnyView(PopoverFace(model: self)) }
}

/// The model of the list that select and menu open. ``Stage/chooser(_:)`` opens one.
@MainActor @Observable public final class ChooserModel: OverlayModel<ChooserOptions> {
    init(_ options: ChooserOptions) {
        let name = options.id.isEmpty ? "chooser" : options.id
        super.init(options, id: name, label: "")
        fill(options)
    }

    private func fill(_ options: ChooserOptions) {
        let name = options.id.isEmpty ? "chooser" : options.id, list = options.list
        let pick: @MainActor (Int) -> Void = { [weak self] index in
            guard let self, stage != nil else { return }
            close()
            calls.list.onPick?(index)
        }
        if options.radial {
            let items = (0..<max(0, list.count)).map { list.item?($0) ?? ListItem() }
            add(RadialModel(RadialOptions(label: list.title, id: name + "-ring", items: items, onPick: pick)))
        } else {
            var all = list
            all.id = name + "-list"         // Whatever id it was given: others know the chooser
            all.onPick = pick
            if let list = children.first as? ListModel { list.take(all) } else { add(ListModel(all)) }
        }
    }

    override func given(_ new: ChooserOptions, before old: ChooserOptions) {
        guard new.list != old.list || new.radial != old.radial else { return }
        if new.radial || old.radial { for one in children { one.remove() } }
        fill(new)
        if stage?.focused == nil { stage?.aim() }
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(ChooserFace(model: self)) }
}

/// The model of a toast. ``Stage/toast(_:)`` shows one.
@MainActor @Observable public final class ToastModel: OptionsComponent<ToastOptions> {
    /// Its time is over, but the dial or a finger is on it, so it stays until that goes on.
    @ObservationIgnored var isOver = false
    /// It was taken away, maybe before it came.
    @ObservationIgnored private(set) var wasTakenAway = false
    /// How often it had something else to say. Its time begins again each time.
    @ObservationIgnored private(set) var times = 0

    override public func remove() {
        wasTakenAway = true
        super.remove()
    }

    init(_ options: ToastOptions) { super.init(options, id: Arxenal.id(options.id, or: options.action, is: "toast"), label: options.action) }

    /// It says something else from now on, with another action or none. It is the same one: it keeps its id and the focus, and its time begins again.
    public func set(_ options: ToastOptions) { take(options) }

    override func given(_ new: ToastOptions, before old: ToastOptions) {
        name(new.action)
        if old.action.isEmpty, !new.action.isEmpty, new.id.isEmpty { stage?.rename(self, Words.id(new.action)) }
        guard new.text != old.text || new.action != old.action || new.icon != old.icon || new.tone != old.tone || new.ms != old.ms else { return }
        times += 1
        isOver = false
        if stage != nil { stage?.wait(with: self, for: .milliseconds(new.ms)) }
    }

    override var stops: Int { options.action.isEmpty ? 0 : 1 }
    /// It goes because it was pressed, but not if it has something else to say by now.
    override func activate(_ stop: Int) {
        let before = times
        calls.onAction?()
        if times == before { remove() }
    }

    /// An action, if it has one.
    override public var affordances: [Affordance] { stops > 0 ? [about(.action)] : [] }
    /// Does it.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome { pressed(operation) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(ToastFace(model: self)) }
}

/// The model of a hint. ``Stage/hint(_:)`` shows one.
@MainActor @Observable public final class HintModel: OptionsComponent<HintOptions> {
    init(_ options: HintOptions) { super.init(options, id: "hint", label: options.text) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(HintFace(model: self)) }
}

extension Stage {
    /// Asks something over the screen. The dial starts on the last button, or on the first if the last is dangerous.
    @discardableResult public func dialog(_ options: DialogOptions) -> DialogModel {
        let one = DialogModel(options)
        open(one, id: options.id)
        if let last = options.buttons.last, let button = last.tone == .danger ? one.children.first : one.children.last {
            focus(button)
        }
        return one
    }

    /// Opens a sheet from the bottom. Put components into its `content`.
    @discardableResult public func sheet(_ options: SheetOptions = SheetOptions()) -> SheetModel {
        let one = SheetModel(options)
        open(one, id: options.id)
        return one
    }

    /// The same for a control's own use, such as its keyboard: it closes with that control.
    func sheet(_ options: SheetOptions, for opener: Component) -> SheetModel {
        let one = SheetModel(options)
        open(one, id: options.id, opener: opener)
        return one
    }

    /// Opens a sheet from the bottom, with these views in it.
    @discardableResult public func sheet(_ options: SheetOptions = SheetOptions(), @ViewBuilder content: () -> some View) -> SheetModel {
        let one = SheetModel(options, inside: AnyView(content()))
        open(one, id: options.id)
        return one
    }

    /// Opens a small card beside a component. Put components into its `content`.
    @discardableResult public func popover(_ options: PopoverOptions) -> PopoverModel {
        let one = PopoverModel(options)
        open(one, id: one.id)
        return one
    }

    /// Opens a small card beside a component, with these views in it.
    @discardableResult public func popover(_ options: PopoverOptions, @ViewBuilder content: () -> some View) -> PopoverModel {
        let one = PopoverModel(options, inside: AnyView(content()))
        open(one, id: one.id)
        return one
    }

    /// Opens a list over the whole screen. Select and menu do this by themselves.
    @discardableResult public func chooser(_ options: ChooserOptions) -> ChooserModel {
        let one = ChooserModel(options)
        open(one, id: options.id, owner: options.owner)
        if let list = one.children.first as? ListModel { focus(list, hold: true) }
        return one
    }

    /// Says something at the top, which goes away by itself. A new one takes the place of the last, unless that has the focus: then it
    /// comes when that one was used or left. One with the `id` of the one that is there isn't a new one: that one says something else, and is what you get.
    @discardableResult public func toast(_ options: ToastOptions) -> ToastModel {
        follow(ToastModel(options))
    }

    /// Says a few words about a component, for a moment.
    @discardableResult public func hint(_ options: HintOptions) -> HintModel {
        let one = HintModel(options)
        say(one, for: .milliseconds(options.ms))
        return one
    }
}
