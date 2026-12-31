import SwiftUI

/// Options of something to press.
public protocol PressingOptions: ArxOptions {
    /// What is called when it is pressed.
    var told: (@MainActor () -> Void)? { get set }
    /// Drawn before the words, or alone.
    var icon: ArxIcon? { get set }
    /// What a plain press on this screen should do.
    var leads: Bool { get }
    /// Whether it is busy at first.
    var busy: Bool { get }
}

extension ButtonOptions: PressingOptions {
    /// Whether it is busy at first.
    public var busy: Bool { loading }
    /// What is called when it is pressed.
    public var told: (@MainActor () -> Void)? { get { onPress } set { onPress = newValue } }
    /// What a plain press on this screen should do.
    public var leads: Bool { primary }
}

extension IconButtonOptions: PressingOptions {
    /// Not at first.
    public var busy: Bool { false }
    /// What is called when it is pressed.
    public var told: (@MainActor () -> Void)? { get { onPress } set { onPress = newValue } }
    /// Never what a plain press should do.
    public var leads: Bool { false }
}

/// Something to press, with words or only an icon.
@MainActor @Observable public class PressingModel<Options: PressingOptions>: OptionsComponent<Options> {
    /// Whether it shows that it is busy.
    public var isLoading: Bool { loads || viewed.loading }
    private var loads = false

    override init(_ options: Options, id: String, label: String, width: ArxWidth = .natural) {
        super.init(options, id: id, label: label, width: width)
        loads = options.busy
    }

    override func given(_ new: Options, before old: Options) {
        if new.busy != old.busy { setLoading(new.busy) }
    }

    override func agree(with options: Options, on names: Set<String>) {
        if names.contains("loading") { setLoading(options.busy) }
    }

    /// Replaces the callback.
    public func onPress(_ told: (@MainActor () -> Void)?) { calls.told = told }

    /// Changes the icon, or takes it away.
    public func setIcon(_ icon: ArxIcon?) { options.icon = icon }

    /// Shows that it is busy. Meanwhile it is offered as disabled and a press on it does nothing, but the dial can stay on it.
    public func setLoading(_ loading: Bool) {
        guard loading != loads else { return }
        loads = loading
        changed()
    }

    override var stops: Int { 1 }
    override var isBusy: Bool { isLoading }
    override func activate(_ stop: Int) {
        if !isLoading { calls.told?() }
    }

    /// An action.
    override public var affordances: [Affordance] {
        var one = about(.action)
        one.enabled = canBeUsed && !isLoading
        one.primary = options.leads
        return [one]
    }

    /// Presses it.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome { pressed(operation) }
}

/// The model of a button.
@MainActor @Observable public final class ButtonModel: PressingModel<ButtonOptions> {
    /// Makes a button.
    public init(_ options: ButtonOptions = ButtonOptions()) {
        super.init(options, id: options.id, label: options.label, width: options.width)
    }

    override func given(_ new: ButtonOptions, before old: ButtonOptions) {
        super.given(new, before: old)
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
    }

    override func view(_ content: AnyView?) -> AnyView {
        AnyView(ButtonFace(model: self, words: label, icon: options.icon, variant: options.variant, tone: options.tone, size: options.size, loading: isLoading))
    }
}

/// The model of a round button that shows only an icon.
@MainActor @Observable public final class IconButtonModel: PressingModel<IconButtonOptions> {
    /// Makes an icon button.
    public init(_ options: IconButtonOptions) {
        super.init(options, id: Words.id(options.label), label: options.label)
    }

    override func given(_ new: IconButtonOptions, before old: IconButtonOptions) {
        super.given(new, before: old)
        relabel(new.label, before: old.label)
    }

    override func view(_ content: AnyView?) -> AnyView {
        AnyView(ButtonFace(model: self, words: "", icon: options.icon, variant: options.variant,
                           tone: options.variant == .solid ? .primary : .neutral, size: options.size, loading: isLoading))
    }
}

/// The model of a segmented control.
@MainActor @Observable public final class SegmentedModel: ChoosingModel<SegmentedOptions> {
    /// Makes a segmented control.
    public init(_ options: SegmentedOptions = SegmentedOptions()) {
        super.init(options, id: options.id, label: options.label, width: options.width)
    }

    override func given(_ new: SegmentedOptions, before old: SegmentedOptions) {
        super.given(new, before: old)
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(SegmentedFace(model: self)) }
}

/// The model of a radio group.
@MainActor @Observable public final class RadioModel: ChoosingModel<RadioOptions> {
    /// Makes a radio group.
    public init(_ options: RadioOptions = RadioOptions()) {
        super.init(options, id: options.id, label: options.label, width: options.width)
    }

    override func given(_ new: RadioOptions, before old: RadioOptions) {
        super.given(new, before: old)
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(RadioFace(model: self)) }
}

/// The model of a switch.
@MainActor @Observable public final class ToggleModel: TogglingModel<ToggleOptions> {
    /// Makes a switch.
    public init(_ options: ToggleOptions = ToggleOptions()) {
        super.init(options, id: options.id, label: options.label, width: options.width)
    }

    override func given(_ new: ToggleOptions, before old: ToggleOptions) {
        super.given(new, before: old)
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
    }

    /// Nobody knows any more whether it is on. It is neither on nor off then, and a press does nothing. Doesn't call `onChange`.
    public func setUnknown() { forget() }

    /// While nobody knows how it is: that. Otherwise nothing, as the platform says it itself.
    override public var reads: String { isKnown ? "" : Words.named(label, ArxWords.notKnown) }

    override func view(_ content: AnyView?) -> AnyView { AnyView(ToggleFace(model: self)) }
}

/// The model of a checkbox.
@MainActor @Observable public final class CheckboxModel: TogglingModel<CheckboxOptions> {
    /// Makes a checkbox.
    public init(_ options: CheckboxOptions = CheckboxOptions()) {
        super.init(options, id: options.id, label: options.label, width: options.width)
    }

    override func given(_ new: CheckboxOptions, before old: CheckboxOptions) {
        super.given(new, before: old)
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(CheckboxFace(model: self)) }
}

/// The model of a chip.
@MainActor @Observable public final class ChipModel: TogglingModel<ChipOptions> {
    /// Makes a chip.
    public init(_ options: ChipOptions = ChipOptions()) { super.init(options, id: options.id, label: options.label, width: options.width) }

    override func given(_ new: ChipOptions, before old: ChipOptions) {
        super.given(new, before: old)
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(ChipFace(model: self)) }
}
