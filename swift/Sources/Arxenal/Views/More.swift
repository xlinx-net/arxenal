import SwiftUI

// What the generated views don't have

/// One page of an ``ArxCarousel``.
public struct ArxCarouselPage<Content: View>: View {
    @State private var model: CarouselPageModel
    private let label: String
    private let content: Content

    /// A page with a label for others, and what is on it.
    public init(_ label: String, @ViewBuilder content: () -> Content) {
        _model = State(initialValue: CarouselPageModel(label))
        self.label = label
        self.content = content()
    }

    public var body: some View {
        ComponentFrame(model: model, content: AnyView(content))
            .onChange(of: label) { model.setLabel(label) }
            .transformPreference(NodesKey.self) { [model] nodes in nodes = [Node(component: model, children: nodes)] }
    }
}

extension ArxList {
    /// A list of items that are all there.
    public init(
        title: String = "", id: String = "", items: [ListItem], focused: Int = 0, onPick: (@MainActor (_ index: Int) -> Void)? = nil,
        onFocus: (@MainActor (_ index: Int) -> Void)? = nil
    ) {
        self.init(ListOptions(
            title: title, id: id, count: items.count, item: { items.indices.contains($0) ? items[$0] : ListItem() }, focused: focused, onPick: onPick, onFocus: onFocus
        ))
    }
}

extension ArxColorPicker {
    /// A colour picker with what it is made of as bindings. Without one for the saturation or the alpha it doesn't ask for that.
    public init(
        label: String = "", id: String = "", hue: Binding<Int>, light: Binding<Int>, saturation: Binding<Int>? = nil, alpha: Binding<Int>? = nil,
        size: Int = 0, layout: PickerLayout = .ring, onChange: (@MainActor (_ rgb: ArxRGB) -> Void)? = nil, changed: Bool = false, now: String = ""
    ) {
        self.init(
            label: label, id: id, hue: hue.wrappedValue, light: light.wrappedValue, size: size,
            onChange: { rgb, newHue, newSaturation, newLight, newAlpha in
                hue.wrappedValue = newHue
                light.wrappedValue = newLight
                saturation?.wrappedValue = newSaturation
                alpha?.wrappedValue = newAlpha
                onChange?(rgb)
            },
            saturation: saturation?.wrappedValue ?? -1, alpha: alpha?.wrappedValue ?? -1, layout: layout, changed: changed, now: now
        )
    }
}

extension ArxSearchField {
    /// The same field, for an ``ArxList`` with this id on the same stage: it only shows what has every word of the text in its label or detail.
    public func searching(_ list: String) -> some View {
        var one = self
        one.configure = { $0.search(list) }
        return one
    }
}

extension ArxReorderList {
    /// Items in an order that a person changes, with the items as a binding: they are put in the new order.
    public init(
        label: String = "", id: String = "", items: Binding<[Choice]>, width: ArxWidth = .fill, onChange: (@MainActor (_ ids: [String]) -> Void)? = nil,
        changed: Bool = false, now: String = "", disabled: Bool = false, hidden: Bool = false, whyDisabled: String = ""
    ) {
        self.init(label: label, id: id, items: items.wrappedValue, width: width, onChange: { ids in
            let named = items.wrappedValue.named        // With the ids that were made, or two with the same label would change them when they change places
            items.wrappedValue = ids.compactMap { id in named.first { $0.id == id } }
            onChange?(ids)
        }, changed: changed, now: now, disabled: disabled, hidden: hidden, whyDisabled: whyDisabled)
    }
}

// MARK: - What isn't an option

/// What a view says about its component that the catalogue has as a method.
struct Standing: Equatable {
    var disabled = false
    var why = ""
    var hidden = false
    var loading = false
}

extension EnvironmentValues {
    @Entry var arxStanding = Standing()
}

extension View {
    /// Disables a component: it is still offered but can't be used, and the dial passes it by.
    /// `why` is for others, in words for a person.
    public func arxDisabled(_ disabled: Bool = true, why: String = "") -> some View {
        transformEnvironment(\.arxStanding) {
            if disabled, !why.isEmpty { $0.why = why }          // The nearest one that says something
            $0.disabled = $0.disabled || disabled
        }
    }

    /// Hides a component: it takes no room and isn't offered, but keeps its state.
    public func arxHidden(_ hidden: Bool = true) -> some View {
        transformEnvironment(\.arxStanding) { $0.hidden = $0.hidden || hidden }
    }

    /// Shows that a button is busy. Meanwhile a press on it does nothing.
    public func arxLoading(_ loading: Bool = true) -> some View {
        transformEnvironment(\.arxStanding) { $0.loading = loading }
    }
}
