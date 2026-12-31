// Written by Scripts/generate.py from the catalogue. Change that and run it again, never this file.

import ArxenalMath
import SwiftUI

/// A scrolling column over the whole screen that knows how wide a round screen is.
public struct PageOptions: ArxOptions {
    public static let component = "page"
    /// Drawn at the top, and scrolls with the rest.
    public var title: String
    /// Pixels between what is in it. -1 is the theme's gap.
    public var gap: Int
    /// For a few things: they are in the middle of the screen.
    public var centered: Bool
    /// Pixels. 0 is the whole screen; otherwise it is drawn as a sheet with a handle.
    public var height: Int

    /// A scrolling column over the whole screen that knows how wide a round screen is.
    public init(
        title: String = "",
        gap: Int = -1,
        centered: Bool = false,
        height: Int = 0
    ) {
        self.title = title
        self.gap = gap
        self.centered = centered
        self.height = height
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["title", "gap", "centered", "height"])
        title = try from.string("title", or: "")
        gap = try from.int("gap", or: -1)
        centered = try from.bool("centered", or: false)
        height = try from.int("height", or: 0)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.title == other.title
            && one.gap == other.gap
            && one.centered == other.centered
            && one.height == other.height
    }
}

/// A button to press, with words, an icon or both.
public struct ButtonOptions: ControlOptions {
    public static let component = "button"
    /// Its words. Without them but with an icon it is a circle: then give it an id.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// Drawn before the words, or alone.
    public var icon: ArxIcon?
    /// How strongly it is drawn.
    public var variant: Variant
    /// What it is about, as a colour.
    public var tone: Tone
    /// How large it is.
    public var size: ArxSize
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// It is what a plain press should do, for whoever shows this screen elsewhere.
    public var primary: Bool
    /// Called when it is pressed.
    public var onPress: (@MainActor () -> Void)?
    /// It is busy from the start: it turns, and a press does nothing. The dial stays on it.
    public var loading: Bool
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A button to press, with words, an icon or both.
    public init(
        label: String = "",
        id: String = "",
        icon: ArxIcon? = nil,
        variant: Variant = .solid,
        tone: Tone = .primary,
        size: ArxSize = .medium,
        width: ArxWidth = .natural,
        primary: Bool = false,
        onPress: (@MainActor () -> Void)? = nil,
        loading: Bool = false,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.icon = icon
        self.variant = variant
        self.tone = tone
        self.size = size
        self.width = width
        self.primary = primary
        self.onPress = onPress
        self.loading = loading
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "icon", "variant", "tone", "size", "width", "primary", "on_press", "loading", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        icon = try from.icon("icon")
        variant = try from.choice("variant", or: Variant.solid)
        tone = try from.choice("tone", or: Tone.primary)
        size = try from.choice("size", or: ArxSize.medium)
        width = try from.width("width", or: .natural)
        primary = try from.bool("primary", or: false)
        if try from.isGiven("on_press") { onPress = { from.send("on_press", []) } } else { onPress = nil }
        loading = try from.bool("loading", or: false)
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.icon == other.icon
            && one.variant == other.variant
            && one.tone == other.tone
            && one.size == other.size
            && one.width == other.width
            && one.primary == other.primary
            && (one.onPress == nil) == (other.onPress == nil)
            && one.loading == other.loading
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A round button that shows only an icon; its label is for those who can't see it.
public struct IconButtonOptions: ControlOptions {
    public static let component = "icon_button"
    /// What is drawn.
    public var icon: ArxIcon?
    /// What it is called to others. Its id is made from this. It isn't drawn.
    public var label: String
    /// Called when it is pressed.
    public var onPress: (@MainActor () -> Void)?
    /// How strongly it is drawn. Solid has the primary tone, the others the neutral one.
    public var variant: Variant
    /// How large it is.
    public var size: ArxSize
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A round button that shows only an icon; its label is for those who can't see it.
    public init(
        icon: ArxIcon?,
        label: String,
        onPress: (@MainActor () -> Void)?,
        variant: Variant = .soft,
        size: ArxSize = .medium,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.icon = icon
        self.label = label
        self.onPress = onPress
        self.variant = variant
        self.size = size
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["icon", "label", "on_press", "variant", "size", "disabled", "hidden", "learning", "why_disabled"])
        icon = try from.icon("icon")
        label = try from.string("label")
        if try from.isGiven("on_press") { onPress = { from.send("on_press", []) } } else { onPress = nil }
        variant = try from.choice("variant", or: Variant.soft)
        size = try from.choice("size", or: ArxSize.medium)
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.icon == other.icon
            && one.label == other.label
            && (one.onPress == nil) == (other.onPress == nil)
            && one.variant == other.variant
            && one.size == other.size
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// One of a few things to choose from.
public struct Choice: Equatable, Sendable {
    /// Its id. Made from its label if left out, with a number if one before it has that id.
    public var id: String
    /// Its words.
    public var label: String
    /// Drawn before its words.
    public var icon: ArxIcon?

    /// One of a few things to choose from.
    public init(
        id: String = "",
        label: String = "",
        icon: ArxIcon? = nil
    ) {
        self.id = id
        self.label = label
        self.icon = icon
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["id", "label", "icon"])
        id = try from.string("id", or: "")
        label = try from.string("label", or: "")
        icon = try from.icon("icon")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.id == other.id
            && one.label == other.label
            && one.icon == other.icon
    }
}

/// A few choices beside each other in one bar, one of them chosen.
public struct SegmentedOptions: ValueOptions {
    public static let component = "segmented"
    /// What is chosen here, for others. It isn't drawn.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// What can be chosen, in order. When they change, what is chosen and where the dial is stay, by their ids: set_choices().
    public var choices: [Choice]
    /// The index of the one that is chosen at first. -1 is none. Given before there are any choices, it counts once there are.
    public var chosen: Int
    /// How large it is.
    public var size: ArxSize
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person chose one, also if it was the chosen one already.
    public var onChange: (@MainActor (_ index: Int) -> Void)?
    /// The id of the choice that it is put back to: reset(). Others get it as `default`.
    public var resetTo: String
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A few choices beside each other in one bar, one of them chosen.
    public init(
        label: String = "",
        id: String = "",
        choices: [Choice] = [],
        chosen: Int = 0,
        size: ArxSize = .medium,
        width: ArxWidth = .natural,
        onChange: (@MainActor (_ index: Int) -> Void)? = nil,
        resetTo: String = "",
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.choices = choices
        self.chosen = chosen
        self.size = size
        self.width = width
        self.onChange = onChange
        self.resetTo = resetTo
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "choices", "chosen", "size", "width", "on_change", "reset_to", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        choices = try from.records("choices", or: []) { try Choice(from: $0) }
        chosen = try from.int("chosen", or: 0)
        size = try from.choice("size", or: ArxSize.medium)
        width = try from.width("width", or: .natural)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        resetTo = try from.string("reset_to", or: "")
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.choices == other.choices
            && one.chosen == other.chosen
            && one.size == other.size
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.resetTo == other.resetTo
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A switch that is on or off, with its label to the left.
public struct ToggleOptions: ValueOptions {
    public static let component = "toggle"
    /// What it is called, on the screen and to others.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// Whether it is on at first. Null: nobody knows it. It shows as --, and is neither on nor off. Who says what it is to be can set it; a press does nothing, as nothing says what the other way is.
    public var on: Bool?
    /// Whether the label is drawn.
    public var showsLabel: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person switched it.
    public var onChange: (@MainActor (_ on: Bool) -> Void)?
    /// How it begins, or is put back to: reset(). Others get it as `default`. Null: nobody knows.
    public var resetTo: Bool?
    /// It is of the moment. Others see that: who keeps how a page is leaves it out.
    public var passing: Bool
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A switch that is on or off, with its label to the left.
    public init(
        label: String = "",
        id: String = "",
        on: Bool? = false,
        showsLabel: Bool = true,
        width: ArxWidth = .natural,
        onChange: (@MainActor (_ on: Bool) -> Void)? = nil,
        resetTo: Bool? = nil,
        passing: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.on = on
        self.showsLabel = showsLabel
        self.width = width
        self.onChange = onChange
        self.resetTo = resetTo
        self.passing = passing
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "on", "shows_label", "width", "on_change", "reset_to", "passing", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        on = try from.given("on") ? from.bool("on") : from.isLeftOut("on") ? false : nil
        showsLabel = try from.bool("shows_label", or: true)
        width = try from.width("width", or: .natural)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        resetTo = try from.given("reset_to") ? from.bool("reset_to") : nil
        passing = try from.bool("passing", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.on == other.on
            && one.showsLabel == other.showsLabel
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.resetTo == other.resetTo
            && one.passing == other.passing
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A box to tick, with its label to the right.
public struct CheckboxOptions: ValueOptions {
    public static let component = "checkbox"
    /// What it is called, on the screen and to others.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// Whether it is ticked at first.
    public var on: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person switched it.
    public var onChange: (@MainActor (_ on: Bool) -> Void)?
    /// How it begins, or is put back to: reset(). Others get it as `default`. Null: nobody knows.
    public var resetTo: Bool?
    /// It is of the moment. Others see that: who keeps how a page is leaves it out.
    public var passing: Bool
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A box to tick, with its label to the right.
    public init(
        label: String = "",
        id: String = "",
        on: Bool = false,
        width: ArxWidth = .natural,
        onChange: (@MainActor (_ on: Bool) -> Void)? = nil,
        resetTo: Bool? = nil,
        passing: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.on = on
        self.width = width
        self.onChange = onChange
        self.resetTo = resetTo
        self.passing = passing
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "on", "width", "on_change", "reset_to", "passing", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        on = try from.bool("on", or: false)
        width = try from.width("width", or: .natural)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        resetTo = try from.given("reset_to") ? from.bool("reset_to") : nil
        passing = try from.bool("passing", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.on == other.on
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.resetTo == other.resetTo
            && one.passing == other.passing
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A few choices below each other, one of them chosen.
public struct RadioOptions: ValueOptions {
    public static let component = "radio"
    /// What is chosen here, for others. It isn't drawn.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// What can be chosen, in order. Their icons aren't drawn. When they change, what is chosen and where the dial is stay, by their ids: set_choices().
    public var choices: [Choice]
    /// The index of the one that is chosen at first. -1 is none. Given before there are any choices, it counts once there are.
    public var chosen: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person chose one, also if it was the chosen one already.
    public var onChange: (@MainActor (_ index: Int) -> Void)?
    /// The id of the choice that it is put back to: reset(). Others get it as `default`.
    public var resetTo: String
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A few choices below each other, one of them chosen.
    public init(
        label: String = "",
        id: String = "",
        choices: [Choice] = [],
        chosen: Int = 0,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ index: Int) -> Void)? = nil,
        resetTo: String = "",
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.choices = choices
        self.chosen = chosen
        self.width = width
        self.onChange = onChange
        self.resetTo = resetTo
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "choices", "chosen", "width", "on_change", "reset_to", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        choices = try from.records("choices", or: []) { try Choice(from: $0) }
        chosen = try from.int("chosen", or: 0)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        resetTo = try from.string("reset_to", or: "")
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.choices == other.choices
            && one.chosen == other.chosen
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.resetTo == other.resetTo
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A small thing to switch on, such as a filter.
public struct ChipOptions: ValueOptions {
    public static let component = "chip"
    /// What it is called, on the screen and to others.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// Drawn before the words.
    public var icon: ArxIcon?
    /// Whether it is on at first.
    public var on: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person switched it.
    public var onChange: (@MainActor (_ on: Bool) -> Void)?
    /// How it begins, or is put back to: reset(). Others get it as `default`. Null: nobody knows.
    public var resetTo: Bool?
    /// It is of the moment. Others see that: who keeps how a page is leaves it out.
    public var passing: Bool
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A small thing to switch on, such as a filter.
    public init(
        label: String = "",
        id: String = "",
        icon: ArxIcon? = nil,
        on: Bool = false,
        width: ArxWidth = .natural,
        onChange: (@MainActor (_ on: Bool) -> Void)? = nil,
        resetTo: Bool? = nil,
        passing: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.icon = icon
        self.on = on
        self.width = width
        self.onChange = onChange
        self.resetTo = resetTo
        self.passing = passing
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "icon", "on", "width", "on_change", "reset_to", "passing", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        icon = try from.icon("icon")
        on = try from.bool("on", or: false)
        width = try from.width("width", or: .natural)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        resetTo = try from.given("reset_to") ? from.bool("reset_to") : nil
        passing = try from.bool("passing", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.icon == other.icon
            && one.on == other.on
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.resetTo == other.resetTo
            && one.passing == other.passing
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A value of a range that matters.
public struct RangeMark: Equatable, Sendable {
    /// The value. It is on the nearest step, and with a scale that step has this very value from then on. One beyond the ends isn't there.
    public var value: Double?
    /// A word for it, drawn where there is room, such as "0 dB".
    public var word: String
    /// Its step in place of the value, on a range with a scale.
    public var at: Int?

    /// A value of a range that matters.
    public init(
        value: Double? = nil,
        word: String = "",
        at: Int? = nil
    ) {
        self.value = value
        self.word = word
        self.at = at
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["value", "word", "at"])
        value = try from.given("value") ? from.number("value") : nil
        word = try from.string("word", or: "")
        at = try from.given("at") ? from.int("at") : nil
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.value == other.value
            && one.word == other.word
            && one.at == other.at
    }
}

/// A number between two others, on a track.
public struct SliderOptions: ValueOptions {
    public static let component = "slider"
    /// Drawn above the track, with the value. Without it there is only the track.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// The value it starts with, kept between min and max. It is taken as it is, also between two steps. Null: nobody knows it. It shows as --, with nothing lit and no thumb, and can be set, but not turned. What isn't a number is null as well.
    public var value: Double?
    /// The lowest value. With points as its scale it is that of the first one.
    public var min: Double
    /// The highest value. With points as its scale it is that of the last one.
    public var max: Double
    /// How far one step of the dial goes. 0 or less counts as 1. Its digits after the point are those that are shown. With a scale it says nothing: there a value is written as exactly as it takes to tell it from the next step.
    public var step: Double
    /// Written after the value.
    public var unit: String
    /// Drawn before the track.
    public var icon: ArxIcon?
    /// Where what is lit begins. zero: at 0 if the scale goes from below it to above it, and else at the lowest value. start: at the lowest value, so that silence isn't lit. none: nothing is lit.
    public var fill: FillFrom
    /// Or at this value, such as that of a mark. Null: as `fill` says. Nothing is lit with none, whatever this says.
    public var fillFrom: Double?
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person set another value.
    public var onChange: (@MainActor (_ value: Double) -> Void)?
    /// Values that matter, each on a step. They are drawn, and others get them. The dial stops on one: it takes one more step in the same direction to go on.
    public var marks: [RangeMark]
    /// Gives it whole steps, and says which values they have. even: as far from one to the next everywhere. log: ten times as much is as far everywhere, for frequencies and lengths of time; only with min above 0. Points: straight between them, for a level in dB; the first is at 0, the last at 1, they rise in both, and their values are min and max. What can't be is even. Null: no scale, unless `steps` says that there is an even one. cases/scales.json.
    public var scale: RangeScale?
    /// How many whole steps go all the way on a scale. 0 is 200. Then `step` only says how exact a value is written.
    public var steps: Int
    /// What it is put back to, by reset() or by others, who get it as `default`. With a scale it is taken as it is, and without one it goes to the nearest step. Null: it has none.
    public var defaultValue: Double?
    /// Asked what to write in place of the number and its unit, such as Saw or 1/8. Others get it, too. Nothing: the number.
    public var says: (@MainActor (_ value: Double) -> String)?
    /// The number means nothing to a person, such as step 89 of 200 of a range whose values only the app knows: nothing is written for a value that `says` has no words for, and others get `says` as "".
    public var onlySays: Bool
    /// It is of the moment, such as how far a song is. Others see that: who keeps how a page is leaves it out. One that is sprung says so by itself.
    public var passing: Bool
    /// A jump would do harm here, as with a heater. Others get it as `takes_hold: pickup`: a control with a place of its own always has to reach the value before it changes it, whatever anybody has chosen for that one. The same counts for the control in the hand here, whatever `takes_hold` says. It doesn't count while nobody knows the value. There is no option to ask for less care.
    public var mustReach: Bool
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A number between two others, on a track.
    public init(
        label: String = "",
        id: String = "",
        value: Double? = 0,
        min: Double = 0,
        max: Double = 100,
        step: Double = 1,
        unit: String = "",
        icon: ArxIcon? = nil,
        fill: FillFrom = .zero,
        fillFrom: Double? = nil,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ value: Double) -> Void)? = nil,
        marks: [RangeMark] = [],
        scale: RangeScale? = nil,
        steps: Int = 0,
        defaultValue: Double? = nil,
        says: (@MainActor (_ value: Double) -> String)? = nil,
        onlySays: Bool = false,
        passing: Bool = false,
        mustReach: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.min = min
        self.max = max
        self.step = step
        self.unit = unit
        self.icon = icon
        self.fill = fill
        self.fillFrom = fillFrom
        self.width = width
        self.onChange = onChange
        self.marks = marks
        self.scale = scale
        self.steps = steps
        self.defaultValue = defaultValue
        self.says = says
        self.onlySays = onlySays
        self.passing = passing
        self.mustReach = mustReach
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "min", "max", "step", "unit", "icon", "fill", "fill_from", "width", "on_change", "marks", "scale", "steps", "default_value", "says", "only_says", "passing", "must_reach", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.number("value") : from.isLeftOut("value") ? 0 : nil
        min = try from.number("min", or: 0)
        max = try from.number("max", or: 100)
        step = try from.number("step", or: 1)
        unit = try from.string("unit", or: "")
        icon = try from.icon("icon")
        fill = try from.choice("fill", or: FillFrom.zero)
        fillFrom = try from.given("fill_from") ? from.number("fill_from") : nil
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        marks = try from.records("marks", or: []) { try RangeMark(from: $0) }
        scale = try from.given("scale") ? from.scale("scale") : nil
        steps = try from.int("steps", or: 0)
        defaultValue = try from.given("default_value") ? from.number("default_value") : nil
        says = try from.says("says")
        onlySays = try from.bool("only_says", or: false)
        passing = try from.bool("passing", or: false)
        mustReach = try from.bool("must_reach", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.min == other.min
            && one.max == other.max
            && one.step == other.step
            && one.unit == other.unit
            && one.icon == other.icon
            && one.fill == other.fill
            && one.fillFrom == other.fillFrom
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.marks == other.marks
            && one.scale == other.scale
            && one.steps == other.steps
            && one.defaultValue == other.defaultValue
            && (one.says == nil) == (other.says == nil)
            && one.onlySays == other.onlySays
            && one.passing == other.passing
            && one.mustReach == other.mustReach
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A slider that stands, with a cap to hold it by.
public struct FaderOptions: ValueOptions {
    public static let component = "fader"
    /// Below it.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// The value it starts with, kept between min and max. It is taken as it is, also between two steps. Null: nobody knows it. It shows as --, with nothing lit and no cap or thumb, and can be set, but not turned. What isn't a number is null as well.
    public var value: Double?
    /// The lowest value. With points as its scale it is that of the first one.
    public var min: Double
    /// The highest value. With points as its scale it is that of the last one.
    public var max: Double
    /// How far one step of the dial goes. 0 or less counts as 1. Its digits after the point are those that are shown. With a scale it says nothing: there a value is written as exactly as it takes to tell it from the next step.
    public var step: Double
    /// Written after the value.
    public var unit: String
    /// How long its way is, in pixels. 0 is 240 on a screen of 466 pixels, and as much smaller as the screen is.
    public var length: Int
    /// Numbers beside it: those of the points of its scale, powers of ten on a logarithmic one, or round ones, as many as have room. Marks come first.
    public var ruler: Bool
    /// The value above it. On a tiny screen it is beside it in any case.
    public var showsValue: Bool
    /// Whether its label is drawn. It is what others call it in any case.
    public var showsLabel: Bool
    /// The colour of what is lit, and of the line on its cap.
    public var tone: Tone
    /// Where what is lit begins. zero: at 0 if the scale goes from below it to above it, and else at the lowest value. start: at the lowest value, so that silence isn't lit. none: nothing is lit.
    public var fill: FillFrom
    /// Or at this value, such as that of a mark. Null: as `fill` says. Nothing is lit with none, whatever this says.
    public var fillFrom: Double?
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// It goes back when it is let go of, to default_value, or else to 0, or to the lowest value if 0 isn't on its scale: a pitch wheel. Letting go is what a hand does, by a finger, a press, back, or because it can't be used any more. No time does it. A tap doesn't move it, and what others set stays. It goes back to exactly that, also where no step is.
    public var sprung: Bool
    /// Where the control in the hand stands, if that has no motor. From when on the value follows it, and on_change is called, `takes_hold` says. As long as it has to reach the value it is drawn hollow, with an arrow to where it has to go, and moving it changes nothing. While this is disabled or hidden it changes nothing either, and has to be moved again after that. Null: there is no such control.
    public var pickup: Double?
    /// From when on the control in the hand has the value. pickup: once it reaches the value or goes past it, and until then the way there shows. jump: as soon as a hand has moved it 0.02 of its way, and the value goes to where it is. scaled: as soon as that too, and the value goes by a share of the way that is left. While nobody knows the value it is always jump. README.md, "How a control in the hand takes hold".
    public var takesHold: TakesHold
    /// Called when a person set another value.
    public var onChange: (@MainActor (_ value: Double) -> Void)?
    /// With `pickup`, while the hollow cap is to be seen: a finger dragged that, and let go of it before it had reached the value. A finger that drags takes that cap as long as there is one; the value follows from where the cap reaches it. Without a hollow cap, as with jump and scaled, a finger drags the value itself.
    public var onControl: (@MainActor (_ at: Double) -> Void)?
    /// Values that matter, each on a step. They are drawn, and others get them. The dial stops on one: it takes one more step in the same direction to go on.
    public var marks: [RangeMark]
    /// Gives it whole steps, and says which values they have. even: as far from one to the next everywhere. log: ten times as much is as far everywhere, for frequencies and lengths of time; only with min above 0. Points: straight between them, for a level in dB; the first is at 0, the last at 1, they rise in both, and their values are min and max. What can't be is even. Null: no scale, unless `steps` says that there is an even one. cases/scales.json.
    public var scale: RangeScale?
    /// How many whole steps go all the way on a scale. 0 is 200. Then `step` only says how exact a value is written.
    public var steps: Int
    /// What it is put back to, by reset() or by others, who get it as `default`. With a scale it is taken as it is, and without one it goes to the nearest step. Null: it has none.
    public var defaultValue: Double?
    /// Asked what to write in place of the number and its unit, such as Saw or 1/8. Others get it, too. Nothing: the number.
    public var says: (@MainActor (_ value: Double) -> String)?
    /// The number means nothing to a person, such as step 89 of 200 of a range whose values only the app knows: nothing is written for a value that `says` has no words for, and others get `says` as "".
    public var onlySays: Bool
    /// It is of the moment, such as how far a song is. Others see that: who keeps how a page is leaves it out. One that is sprung says so by itself.
    public var passing: Bool
    /// A jump would do harm here, as with a heater. Others get it as `takes_hold: pickup`: a control with a place of its own always has to reach the value before it changes it, whatever anybody has chosen for that one. The same counts for the control in the hand here, whatever `takes_hold` says. It doesn't count while nobody knows the value. There is no option to ask for less care.
    public var mustReach: Bool
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A slider that stands, with a cap to hold it by.
    public init(
        label: String = "",
        id: String = "",
        value: Double? = 0,
        min: Double = 0,
        max: Double = 100,
        step: Double = 1,
        unit: String = "",
        length: Int = 0,
        ruler: Bool = false,
        showsValue: Bool = true,
        showsLabel: Bool = true,
        tone: Tone = .primary,
        fill: FillFrom = .start,
        fillFrom: Double? = nil,
        width: ArxWidth = .natural,
        sprung: Bool = false,
        pickup: Double? = nil,
        takesHold: TakesHold = .pickup,
        onChange: (@MainActor (_ value: Double) -> Void)? = nil,
        onControl: (@MainActor (_ at: Double) -> Void)? = nil,
        marks: [RangeMark] = [],
        scale: RangeScale? = nil,
        steps: Int = 0,
        defaultValue: Double? = nil,
        says: (@MainActor (_ value: Double) -> String)? = nil,
        onlySays: Bool = false,
        passing: Bool = false,
        mustReach: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.min = min
        self.max = max
        self.step = step
        self.unit = unit
        self.length = length
        self.ruler = ruler
        self.showsValue = showsValue
        self.showsLabel = showsLabel
        self.tone = tone
        self.fill = fill
        self.fillFrom = fillFrom
        self.width = width
        self.sprung = sprung
        self.pickup = pickup
        self.takesHold = takesHold
        self.onChange = onChange
        self.onControl = onControl
        self.marks = marks
        self.scale = scale
        self.steps = steps
        self.defaultValue = defaultValue
        self.says = says
        self.onlySays = onlySays
        self.passing = passing
        self.mustReach = mustReach
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "min", "max", "step", "unit", "length", "ruler", "shows_value", "shows_label", "tone", "fill", "fill_from", "width", "sprung", "pickup", "takes_hold", "on_change", "on_control", "marks", "scale", "steps", "default_value", "says", "only_says", "passing", "must_reach", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.number("value") : from.isLeftOut("value") ? 0 : nil
        min = try from.number("min", or: 0)
        max = try from.number("max", or: 100)
        step = try from.number("step", or: 1)
        unit = try from.string("unit", or: "")
        length = try from.int("length", or: 0)
        ruler = try from.bool("ruler", or: false)
        showsValue = try from.bool("shows_value", or: true)
        showsLabel = try from.bool("shows_label", or: true)
        tone = try from.choice("tone", or: Tone.primary)
        fill = try from.choice("fill", or: FillFrom.start)
        fillFrom = try from.given("fill_from") ? from.number("fill_from") : nil
        width = try from.width("width", or: .natural)
        sprung = try from.bool("sprung", or: false)
        pickup = try from.given("pickup") ? from.number("pickup") : nil
        takesHold = try from.choice("takes_hold", or: TakesHold.pickup)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        if try from.isGiven("on_control") { onControl = { a0 in from.send("on_control", [ArxValue(a0)]) } } else { onControl = nil }
        marks = try from.records("marks", or: []) { try RangeMark(from: $0) }
        scale = try from.given("scale") ? from.scale("scale") : nil
        steps = try from.int("steps", or: 0)
        defaultValue = try from.given("default_value") ? from.number("default_value") : nil
        says = try from.says("says")
        onlySays = try from.bool("only_says", or: false)
        passing = try from.bool("passing", or: false)
        mustReach = try from.bool("must_reach", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.min == other.min
            && one.max == other.max
            && one.step == other.step
            && one.unit == other.unit
            && one.length == other.length
            && one.ruler == other.ruler
            && one.showsValue == other.showsValue
            && one.showsLabel == other.showsLabel
            && one.tone == other.tone
            && one.fill == other.fill
            && one.fillFrom == other.fillFrom
            && one.width == other.width
            && one.sprung == other.sprung
            && one.pickup == other.pickup
            && one.takesHold == other.takesHold
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onControl == nil) == (other.onControl == nil)
            && one.marks == other.marks
            && one.scale == other.scale
            && one.steps == other.steps
            && one.defaultValue == other.defaultValue
            && (one.says == nil) == (other.says == nil)
            && one.onlySays == other.onlySays
            && one.passing == other.passing
            && one.mustReach == other.mustReach
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// One part of a component that can't be changed now, while its others can.
public struct DisabledPart: Equatable, Sendable {
    /// The component's own word for it, as in `parts` of shown_as.json: attack, low, tempo. Others that it has are what their ids end with, with hyphens: attack-level, loop-from. Of an xy_field it is the id of a target. One that it hasn't counts for nothing.
    public var part: String
    /// For a person. Others get it, and it isn't drawn, as with `why_disabled`.
    public var why: String

    /// One part of a component that can't be changed now, while its others can.
    public init(
        part: String,
        why: String = ""
    ) {
        self.part = part
        self.why = why
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["part", "why"])
        part = try from.string("part")
        why = try from.string("why", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.part == other.part
            && one.why == other.why
    }
}

/// What an app calls one part of a component, in place of the kit's own word for it.
public struct PartName: Equatable, Sendable {
    /// Which, by the same word as in disabled_parts.
    public var part: String
    /// What it is called: a noun as it stands alone, such as Halten. Empty: it is written nowhere, for who writes it beside the component, and others hear the kit's own word, as something has to be there.
    public var name: String
    /// What is written where only a letter stands for it, as on the switches of a strip and on the days. Left out: the first letter of the name, or the kit's own if there is no name. Say it where two would have the same.
    public var letter: String

    /// What an app calls one part of a component, in place of the kit's own word for it.
    public init(
        part: String,
        name: String = "",
        letter: String = ""
    ) {
        self.part = part
        self.name = name
        self.letter = letter
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["part", "name", "letter"])
        part = try from.string("part")
        name = try from.string("name", or: "")
        letter = try from.string("letter", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.part == other.part
            && one.name == other.name
            && one.letter == other.letter
    }
}

/// Two numbers on one track, from one to the other.
public struct RangeSliderOptions: ValueOptions, PartsOptions {
    public static let component = "range_slider"
    /// Drawn above the track, with both values. Without it there is only the track.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// The lower value at first.
    public var low: Double
    /// The upper value at first.
    public var high: Double
    /// The lowest value.
    public var min: Double
    /// The highest value.
    public var max: Double
    /// How far one step of the dial goes.
    public var step: Double
    /// Written after the values.
    public var unit: String
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person set another value for either end.
    public var onChange: (@MainActor (_ low: Double, _ high: Double) -> Void)?
    /// Asked what to write in place of the lower value. Null: the number.
    public var lowSays: (@MainActor (_ value: Double) -> String)?
    /// The same for the upper one.
    public var highSays: (@MainActor (_ value: Double) -> String)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String
    /// These parts can't be changed now, while the others can. They are dim, the dial passes them by, and neither a finger nor others change them: `enabled` is false, with the reason. The app can still say what they are. While all of it is disabled so are they, each for its own reason if it has one. Everything that isn't in the list can be changed.
    public var disabledParts: [DisabledPart]
    /// This part has the mark of the dial, by the same word as in disabled_parts. For who has the dial itself and a scene of its own, and only draws with this component. The mark is drawn on any stage, also on one without a dial, and is nothing but drawn: the stage's own focus stays where it is, nothing is held, no value changes, and nobody is told. While a part is marked the component draws no other mark. It goes by the part and not by a place of the dial, as one place can be for two parts: x and y, on and amount. Empty, or a part that isn't there: no mark.
    public var markedPart: String
    /// Who has the dial holds that part, so the mark is that of something that is held.
    public var markedPartHeld: Bool
    /// What the app calls these parts, in place of the kit's own words: where the component writes a name, and for who hears it. A part that isn't in it has the kit's word. Ids don't go by it, and neither does the word in disabled_parts and marked_part. An envelope's stage and an xy_field's target can have a `label` of their own: this goes before it.
    public var partNames: [PartName]

    /// Two numbers on one track, from one to the other.
    public init(
        label: String = "",
        id: String = "",
        low: Double = 25,
        high: Double = 75,
        min: Double = 0,
        max: Double = 100,
        step: Double = 1,
        unit: String = "",
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ low: Double, _ high: Double) -> Void)? = nil,
        lowSays: (@MainActor (_ value: Double) -> String)? = nil,
        highSays: (@MainActor (_ value: Double) -> String)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = "",
        disabledParts: [DisabledPart] = [],
        markedPart: String = "",
        markedPartHeld: Bool = false,
        partNames: [PartName] = []
    ) {
        self.label = label
        self.id = id
        self.low = low
        self.high = high
        self.min = min
        self.max = max
        self.step = step
        self.unit = unit
        self.width = width
        self.onChange = onChange
        self.lowSays = lowSays
        self.highSays = highSays
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
        self.disabledParts = disabledParts
        self.markedPart = markedPart
        self.markedPartHeld = markedPartHeld
        self.partNames = partNames
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "low", "high", "min", "max", "step", "unit", "width", "on_change", "low_says", "high_says", "changed", "now", "disabled", "hidden", "learning", "why_disabled", "disabled_parts", "marked_part", "marked_part_held", "part_names"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        low = try from.number("low", or: 25)
        high = try from.number("high", or: 75)
        min = try from.number("min", or: 0)
        max = try from.number("max", or: 100)
        step = try from.number("step", or: 1)
        unit = try from.string("unit", or: "")
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0, a1 in from.send("on_change", [ArxValue(a0), ArxValue(a1)]) } } else { onChange = nil }
        lowSays = try from.says("low_says")
        highSays = try from.says("high_says")
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
        disabledParts = try from.records("disabled_parts", or: []) { try DisabledPart(from: $0) }
        markedPart = try from.string("marked_part", or: "")
        markedPartHeld = try from.bool("marked_part_held", or: false)
        partNames = try from.records("part_names", or: []) { try PartName(from: $0) }
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.low == other.low
            && one.high == other.high
            && one.min == other.min
            && one.max == other.max
            && one.step == other.step
            && one.unit == other.unit
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.lowSays == nil) == (other.lowSays == nil)
            && (one.highSays == nil) == (other.highSays == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
            && one.disabledParts == other.disabledParts
            && one.markedPart == other.markedPart
            && one.markedPartHeld == other.markedPartHeld
            && one.partNames == other.partNames
    }
}

/// An arc around a large number.
public struct DialOptions: ValueOptions {
    public static let component = "dial"
    /// Drawn below the number.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// The value it starts with, kept between min and max. It is taken as it is, also between two steps. Null: nobody knows it. It shows as --, with nothing lit and no cap or thumb, and can be set, but not turned. What isn't a number is null as well.
    public var value: Double?
    /// The lowest value. With points as its scale it is that of the first one.
    public var min: Double
    /// The highest value. With points as its scale it is that of the last one.
    public var max: Double
    /// How far one step of the dial goes. 0 or less counts as 1. Its digits after the point are those that are shown. With a scale it says nothing: there a value is written as exactly as it takes to tell it from the next step.
    public var step: Double
    /// Written after the value.
    public var unit: String
    /// Drawn above the number, if the dial is large enough.
    public var icon: ArxIcon?
    /// Pixels across. 0 is as large as the screen allows.
    public var size: Int
    /// The colour of the arc.
    public var tone: Tone
    /// Whether its label is drawn. It is what others call it in any case.
    public var showsLabel: Bool
    /// It has no place of its own on the way: a knob in a ring. The ring shows the value, whoever changes it. The knob turns only when a person turns it, and a finger turns it from the value that is there, so nothing jumps.
    public var endless: Bool
    /// A finger that comes down beside its ring, in the middle of it or outside, isn't for it, but for what is behind, as if nothing were there. For who puts it into a scene of its own, over something else that takes fingers. What a finger began on stays with it wherever it goes. The dial, keys and others don't notice.
    public var letsThrough: Bool
    /// Where what is lit begins. zero: at 0 if the scale goes from below it to above it, and else at the lowest value. start: at the lowest value, so that silence isn't lit. none: nothing is lit.
    public var fill: FillFrom
    /// Or at this value, such as that of a mark. Null: as `fill` says. Nothing is lit with none, whatever this says.
    public var fillFrom: Double?
    /// It goes back when it is let go of, to default_value, or else to 0, or to the lowest value if 0 isn't on its scale: a pitch wheel. Letting go is what a hand does, by a finger, a press, back, or because it can't be used any more. No time does it. A tap doesn't move it, and what others set stays. It goes back to exactly that, also where no step is.
    public var sprung: Bool
    /// Where the control in the hand stands, if that has no motor. From when on the value follows it, and on_change is called, `takes_hold` says. As long as it has to reach the value it is drawn hollow, with an arrow to where it has to go, and moving it changes nothing. While this is disabled or hidden it changes nothing either, and has to be moved again after that. Null: there is no such control.
    public var pickup: Double?
    /// From when on the control in the hand has the value. pickup: once it reaches the value or goes past it, and until then the way there shows. jump: as soon as a hand has moved it 0.02 of its way, and the value goes to where it is. scaled: as soon as that too, and the value goes by a share of the way that is left. While nobody knows the value it is always jump. README.md, "How a control in the hand takes hold".
    public var takesHold: TakesHold
    /// Called when a person set another value.
    public var onChange: (@MainActor (_ value: Double) -> Void)?
    /// Values that matter, each on a step. They are drawn, and others get them. The dial stops on one: it takes one more step in the same direction to go on.
    public var marks: [RangeMark]
    /// Gives it whole steps, and says which values they have. even: as far from one to the next everywhere. log: ten times as much is as far everywhere, for frequencies and lengths of time; only with min above 0. Points: straight between them, for a level in dB; the first is at 0, the last at 1, they rise in both, and their values are min and max. What can't be is even. Null: no scale, unless `steps` says that there is an even one. cases/scales.json.
    public var scale: RangeScale?
    /// How many whole steps go all the way on a scale. 0 is 200. Then `step` only says how exact a value is written.
    public var steps: Int
    /// What it is put back to, by reset() or by others, who get it as `default`. With a scale it is taken as it is, and without one it goes to the nearest step. Null: it has none.
    public var defaultValue: Double?
    /// Asked what to write in place of the number and its unit, such as Saw or 1/8. Others get it, too. Nothing: the number.
    public var says: (@MainActor (_ value: Double) -> String)?
    /// The number means nothing to a person, such as step 89 of 200 of a range whose values only the app knows: nothing is written for a value that `says` has no words for, and others get `says` as "".
    public var onlySays: Bool
    /// It is of the moment, such as how far a song is. Others see that: who keeps how a page is leaves it out. One that is sprung says so by itself.
    public var passing: Bool
    /// A jump would do harm here, as with a heater. Others get it as `takes_hold: pickup`: a control with a place of its own always has to reach the value before it changes it, whatever anybody has chosen for that one. The same counts for the control in the hand here, whatever `takes_hold` says. It doesn't count while nobody knows the value. There is no option to ask for less care.
    public var mustReach: Bool
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// An arc around a large number.
    public init(
        label: String = "",
        id: String = "",
        value: Double? = 0,
        min: Double = 0,
        max: Double = 100,
        step: Double = 1,
        unit: String = "",
        icon: ArxIcon? = nil,
        size: Int = 0,
        tone: Tone = .primary,
        showsLabel: Bool = true,
        endless: Bool = false,
        letsThrough: Bool = false,
        fill: FillFrom = .zero,
        fillFrom: Double? = nil,
        sprung: Bool = false,
        pickup: Double? = nil,
        takesHold: TakesHold = .pickup,
        onChange: (@MainActor (_ value: Double) -> Void)? = nil,
        marks: [RangeMark] = [],
        scale: RangeScale? = nil,
        steps: Int = 0,
        defaultValue: Double? = nil,
        says: (@MainActor (_ value: Double) -> String)? = nil,
        onlySays: Bool = false,
        passing: Bool = false,
        mustReach: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.min = min
        self.max = max
        self.step = step
        self.unit = unit
        self.icon = icon
        self.size = size
        self.tone = tone
        self.showsLabel = showsLabel
        self.endless = endless
        self.letsThrough = letsThrough
        self.fill = fill
        self.fillFrom = fillFrom
        self.sprung = sprung
        self.pickup = pickup
        self.takesHold = takesHold
        self.onChange = onChange
        self.marks = marks
        self.scale = scale
        self.steps = steps
        self.defaultValue = defaultValue
        self.says = says
        self.onlySays = onlySays
        self.passing = passing
        self.mustReach = mustReach
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "min", "max", "step", "unit", "icon", "size", "tone", "shows_label", "endless", "lets_through", "fill", "fill_from", "sprung", "pickup", "takes_hold", "on_change", "marks", "scale", "steps", "default_value", "says", "only_says", "passing", "must_reach", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.number("value") : from.isLeftOut("value") ? 0 : nil
        min = try from.number("min", or: 0)
        max = try from.number("max", or: 100)
        step = try from.number("step", or: 1)
        unit = try from.string("unit", or: "")
        icon = try from.icon("icon")
        size = try from.int("size", or: 0)
        tone = try from.choice("tone", or: Tone.primary)
        showsLabel = try from.bool("shows_label", or: true)
        endless = try from.bool("endless", or: false)
        letsThrough = try from.bool("lets_through", or: false)
        fill = try from.choice("fill", or: FillFrom.zero)
        fillFrom = try from.given("fill_from") ? from.number("fill_from") : nil
        sprung = try from.bool("sprung", or: false)
        pickup = try from.given("pickup") ? from.number("pickup") : nil
        takesHold = try from.choice("takes_hold", or: TakesHold.pickup)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        marks = try from.records("marks", or: []) { try RangeMark(from: $0) }
        scale = try from.given("scale") ? from.scale("scale") : nil
        steps = try from.int("steps", or: 0)
        defaultValue = try from.given("default_value") ? from.number("default_value") : nil
        says = try from.says("says")
        onlySays = try from.bool("only_says", or: false)
        passing = try from.bool("passing", or: false)
        mustReach = try from.bool("must_reach", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.min == other.min
            && one.max == other.max
            && one.step == other.step
            && one.unit == other.unit
            && one.icon == other.icon
            && one.size == other.size
            && one.tone == other.tone
            && one.showsLabel == other.showsLabel
            && one.endless == other.endless
            && one.letsThrough == other.letsThrough
            && one.fill == other.fill
            && one.fillFrom == other.fillFrom
            && one.sprung == other.sprung
            && one.pickup == other.pickup
            && one.takesHold == other.takesHold
            && (one.onChange == nil) == (other.onChange == nil)
            && one.marks == other.marks
            && one.scale == other.scale
            && one.steps == other.steps
            && one.defaultValue == other.defaultValue
            && (one.says == nil) == (other.says == nil)
            && one.onlySays == other.onlySays
            && one.passing == other.passing
            && one.mustReach == other.mustReach
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A number between a minus and a plus.
public struct NumberOptions: ValueOptions {
    public static let component = "number"
    /// Drawn to the left.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// The value it starts with, kept between min and max. It is taken as it is, also between two steps. Null: nobody knows it. It shows as --, and neither the plus nor the minus does anything. What isn't a number is null as well.
    public var value: Double?
    /// The lowest value. With points as its scale it is that of the first one.
    public var min: Double
    /// The highest value. With points as its scale it is that of the last one.
    public var max: Double
    /// How far one step of the dial goes. 0 or less counts as 1. Its digits after the point are those that are shown. With a scale it says nothing: there a value is written as exactly as it takes to tell it from the next step.
    public var step: Double
    /// Written after the value.
    public var unit: String
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person set another value.
    public var onChange: (@MainActor (_ value: Double) -> Void)?
    /// Values that matter, each on a step. They are drawn, and others get them. The dial stops on one: it takes one more step in the same direction to go on.
    public var marks: [RangeMark]
    /// Gives it whole steps, and says which values they have. even: as far from one to the next everywhere. log: ten times as much is as far everywhere, for frequencies and lengths of time; only with min above 0. Points: straight between them, for a level in dB; the first is at 0, the last at 1, they rise in both, and their values are min and max. What can't be is even. Null: no scale, unless `steps` says that there is an even one. cases/scales.json.
    public var scale: RangeScale?
    /// How many whole steps go all the way on a scale. 0 is 200. Then `step` only says how exact a value is written.
    public var steps: Int
    /// What it is put back to, by reset() or by others, who get it as `default`. With a scale it is taken as it is, and without one it goes to the nearest step. Null: it has none.
    public var defaultValue: Double?
    /// Asked what to write in place of the number and its unit, such as Saw or 1/8. Others get it, too. Nothing: the number.
    public var says: (@MainActor (_ value: Double) -> String)?
    /// The number means nothing to a person, such as step 89 of 200 of a range whose values only the app knows: nothing is written for a value that `says` has no words for, and others get `says` as "".
    public var onlySays: Bool
    /// It is of the moment, such as how far a song is. Others see that: who keeps how a page is leaves it out. One that is sprung says so by itself.
    public var passing: Bool
    /// A jump would do harm here, as with a heater. Others get it as `takes_hold: pickup`: a control with a place of its own always has to reach the value before it changes it, whatever anybody has chosen for that one. The same counts for the control in the hand here, whatever `takes_hold` says. It doesn't count while nobody knows the value. There is no option to ask for less care.
    public var mustReach: Bool
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A number between a minus and a plus.
    public init(
        label: String = "",
        id: String = "",
        value: Double? = 0,
        min: Double = 0,
        max: Double = 99,
        step: Double = 1,
        unit: String = "",
        width: ArxWidth = .natural,
        onChange: (@MainActor (_ value: Double) -> Void)? = nil,
        marks: [RangeMark] = [],
        scale: RangeScale? = nil,
        steps: Int = 0,
        defaultValue: Double? = nil,
        says: (@MainActor (_ value: Double) -> String)? = nil,
        onlySays: Bool = false,
        passing: Bool = false,
        mustReach: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.min = min
        self.max = max
        self.step = step
        self.unit = unit
        self.width = width
        self.onChange = onChange
        self.marks = marks
        self.scale = scale
        self.steps = steps
        self.defaultValue = defaultValue
        self.says = says
        self.onlySays = onlySays
        self.passing = passing
        self.mustReach = mustReach
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "min", "max", "step", "unit", "width", "on_change", "marks", "scale", "steps", "default_value", "says", "only_says", "passing", "must_reach", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.number("value") : from.isLeftOut("value") ? 0 : nil
        min = try from.number("min", or: 0)
        max = try from.number("max", or: 99)
        step = try from.number("step", or: 1)
        unit = try from.string("unit", or: "")
        width = try from.width("width", or: .natural)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        marks = try from.records("marks", or: []) { try RangeMark(from: $0) }
        scale = try from.given("scale") ? from.scale("scale") : nil
        steps = try from.int("steps", or: 0)
        defaultValue = try from.given("default_value") ? from.number("default_value") : nil
        says = try from.says("says")
        onlySays = try from.bool("only_says", or: false)
        passing = try from.bool("passing", or: false)
        mustReach = try from.bool("must_reach", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.min == other.min
            && one.max == other.max
            && one.step == other.step
            && one.unit == other.unit
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.marks == other.marks
            && one.scale == other.scale
            && one.steps == other.steps
            && one.defaultValue == other.defaultValue
            && (one.says == nil) == (other.says == nil)
            && one.onlySays == other.onlySays
            && one.passing == other.passing
            && one.mustReach == other.mustReach
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A few stars to give, from none to all.
public struct RatingOptions: ValueOptions {
    public static let component = "rating"
    /// What is rated, for others. It isn't drawn.
    public var label: String
    /// Its id for others. Made from the label if left out, or "rating" without one.
    public var id: String
    /// How many are lit at first.
    public var value: Int
    /// How many there are.
    public var max: Int
    /// Drawn for each. A star if left out.
    public var icon: ArxIcon?
    /// Called when a person set another value.
    public var onChange: (@MainActor (_ value: Int) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A few stars to give, from none to all.
    public init(
        label: String = "",
        id: String = "",
        value: Int = 0,
        max: Int = 5,
        icon: ArxIcon? = nil,
        onChange: (@MainActor (_ value: Int) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.max = max
        self.icon = icon
        self.onChange = onChange
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "max", "icon", "on_change", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.int("value", or: 0)
        max = try from.int("max", or: 5)
        icon = try from.icon("icon")
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.max == other.max
            && one.icon == other.icon
            && (one.onChange == nil) == (other.onChange == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A lit pad: off or on, with an amount that it keeps either way.
public struct CellOptions: ValueOptions, PartsOptions {
    public static let component = "cell"
    /// In it. Not on a tiny screen.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// Whether it is on.
    public var on: Bool
    /// How much, from 0 to 1, or from -1 on. It is drawn as a bar, and as its light while it is on.
    public var amount: Double
    /// The amount goes from -1 to 1. The bar begins in the middle then.
    public var twoSided: Bool
    /// How far one step of the dial changes the amount.
    public var step: Double
    /// The colour of its light.
    public var tone: Tone
    /// A colour of its own in place of the tone. Null: the tone.
    public var color: ArxRGB?
    /// Somebody keeps it, as the app says: with a button that holds for one hand, or from another device. It is drawn and told to others as if a hand had it.
    public var held: Bool
    /// Pixels across. 0 is 84 on a screen of 466 pixels, and as much smaller as the screen is.
    public var size: Int
    /// How wide it is, if not as `size` says: pixels, natural for that, or fill.
    public var width: ArxWidth
    /// The same. 0: as `size`.
    public var height: Int
    /// It is only pressed: no switch and no amount, and to others an action that says whether it is held. It is lit while a hand has it, and on_press comes when that lets go.
    public var momentary: Bool
    /// Amounts that matter. A dial stops on them, and others get them.
    public var amountMarks: [RangeMark]
    /// What the amount is put back to: reset_amount(). Others get it as `default`.
    public var amountResetTo: Double?
    /// What the id of the amount has after that of the pad.
    public var amountEnding: String
    /// A person or another program switched it.
    public var onChange: (@MainActor (_ on: Bool) -> Void)?
    /// The amount was changed.
    public var onAmount: (@MainActor (_ amount: Double) -> Void)?
    /// A hand took it, or let go of it. Comes before on_change where letting go switches it. Not for `held`. Each that was told of ends, also if the pad is deleted meanwhile.
    public var onHold: (@MainActor (_ held: Bool) -> Void)?
    /// One that is momentary was pressed, by a person or another program, and its hold wasn't used for anything else.
    public var onPress: (@MainActor () -> Void)?
    /// Asked what to say in place of the amount. It is drawn as a bar, so this is for others and for who hears it. Null: percent.
    public var amountSays: (@MainActor (_ value: Double) -> String)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String
    /// These parts can't be changed now, while the others can. They are dim, the dial passes them by, and neither a finger nor others change them: `enabled` is false, with the reason. The app can still say what they are. While all of it is disabled so are they, each for its own reason if it has one. Everything that isn't in the list can be changed.
    public var disabledParts: [DisabledPart]
    /// This part has the mark of the dial, by the same word as in disabled_parts. For who has the dial itself and a scene of its own, and only draws with this component. The mark is drawn on any stage, also on one without a dial, and is nothing but drawn: the stage's own focus stays where it is, nothing is held, no value changes, and nobody is told. While a part is marked the component draws no other mark. It goes by the part and not by a place of the dial, as one place can be for two parts: x and y, on and amount. Empty, or a part that isn't there: no mark.
    public var markedPart: String
    /// Who has the dial holds that part, so the mark is that of something that is held.
    public var markedPartHeld: Bool
    /// What the app calls these parts, in place of the kit's own words: where the component writes a name, and for who hears it. A part that isn't in it has the kit's word. Ids don't go by it, and neither does the word in disabled_parts and marked_part. An envelope's stage and an xy_field's target can have a `label` of their own: this goes before it.
    public var partNames: [PartName]

    /// A lit pad: off or on, with an amount that it keeps either way.
    public init(
        label: String = "",
        id: String = "",
        on: Bool = false,
        amount: Double = 0,
        twoSided: Bool = false,
        step: Double = 0.05,
        tone: Tone = .primary,
        color: ArxRGB? = nil,
        held: Bool = false,
        size: Int = 0,
        width: ArxWidth = .natural,
        height: Int = 0,
        momentary: Bool = false,
        amountMarks: [RangeMark] = [],
        amountResetTo: Double? = nil,
        amountEnding: String = "-amount",
        onChange: (@MainActor (_ on: Bool) -> Void)? = nil,
        onAmount: (@MainActor (_ amount: Double) -> Void)? = nil,
        onHold: (@MainActor (_ held: Bool) -> Void)? = nil,
        onPress: (@MainActor () -> Void)? = nil,
        amountSays: (@MainActor (_ value: Double) -> String)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = "",
        disabledParts: [DisabledPart] = [],
        markedPart: String = "",
        markedPartHeld: Bool = false,
        partNames: [PartName] = []
    ) {
        self.label = label
        self.id = id
        self.on = on
        self.amount = amount
        self.twoSided = twoSided
        self.step = step
        self.tone = tone
        self.color = color
        self.held = held
        self.size = size
        self.width = width
        self.height = height
        self.momentary = momentary
        self.amountMarks = amountMarks
        self.amountResetTo = amountResetTo
        self.amountEnding = amountEnding
        self.onChange = onChange
        self.onAmount = onAmount
        self.onHold = onHold
        self.onPress = onPress
        self.amountSays = amountSays
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
        self.disabledParts = disabledParts
        self.markedPart = markedPart
        self.markedPartHeld = markedPartHeld
        self.partNames = partNames
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "on", "amount", "two_sided", "step", "tone", "color", "held", "size", "width", "height", "momentary", "amount_marks", "amount_reset_to", "amount_ending", "on_change", "on_amount", "on_hold", "on_press", "amount_says", "changed", "now", "disabled", "hidden", "learning", "why_disabled", "disabled_parts", "marked_part", "marked_part_held", "part_names"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        on = try from.bool("on", or: false)
        amount = try from.number("amount", or: 0)
        twoSided = try from.bool("two_sided", or: false)
        step = try from.number("step", or: 0.05)
        tone = try from.choice("tone", or: Tone.primary)
        color = try from.given("color") ? from.color("color") : nil
        held = try from.bool("held", or: false)
        size = try from.int("size", or: 0)
        width = try from.width("width", or: .natural)
        height = try from.int("height", or: 0)
        momentary = try from.bool("momentary", or: false)
        amountMarks = try from.records("amount_marks", or: []) { try RangeMark(from: $0) }
        amountResetTo = try from.given("amount_reset_to") ? from.number("amount_reset_to") : nil
        amountEnding = try from.string("amount_ending", or: "-amount")
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        if try from.isGiven("on_amount") { onAmount = { a0 in from.send("on_amount", [ArxValue(a0)]) } } else { onAmount = nil }
        if try from.isGiven("on_hold") { onHold = { a0 in from.send("on_hold", [ArxValue(a0)]) } } else { onHold = nil }
        if try from.isGiven("on_press") { onPress = { from.send("on_press", []) } } else { onPress = nil }
        amountSays = try from.says("amount_says")
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
        disabledParts = try from.records("disabled_parts", or: []) { try DisabledPart(from: $0) }
        markedPart = try from.string("marked_part", or: "")
        markedPartHeld = try from.bool("marked_part_held", or: false)
        partNames = try from.records("part_names", or: []) { try PartName(from: $0) }
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.on == other.on
            && one.amount == other.amount
            && one.twoSided == other.twoSided
            && one.step == other.step
            && one.tone == other.tone
            && one.color == other.color
            && one.held == other.held
            && one.size == other.size
            && one.width == other.width
            && one.height == other.height
            && one.momentary == other.momentary
            && one.amountMarks == other.amountMarks
            && one.amountResetTo == other.amountResetTo
            && one.amountEnding == other.amountEnding
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onAmount == nil) == (other.onAmount == nil)
            && (one.onHold == nil) == (other.onHold == nil)
            && (one.onPress == nil) == (other.onPress == nil)
            && (one.amountSays == nil) == (other.amountSays == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
            && one.disabledParts == other.disabledParts
            && one.markedPart == other.markedPart
            && one.markedPartHeld == other.markedPartHeld
            && one.partNames == other.partNames
    }
}

/// What one pad of a grid has.
public struct GridCell: Equatable, Sendable {
    /// The id of its row.
    public var row: String
    /// The id of its column.
    public var column: String
    /// Whether it is on.
    public var on: Bool
    /// How much.
    public var amount: Double
    /// A colour of its own in place of the tone.
    public var color: ArxRGB?
    /// Somebody keeps it, as the app says.
    public var held: Bool

    /// What one pad of a grid has.
    public init(
        row: String,
        column: String,
        on: Bool = false,
        amount: Double = 0,
        color: ArxRGB? = nil,
        held: Bool = false
    ) {
        self.row = row
        self.column = column
        self.on = on
        self.amount = amount
        self.color = color
        self.held = held
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["row", "column", "on", "amount", "color", "held"])
        row = try from.string("row")
        column = try from.string("column")
        on = try from.bool("on", or: false)
        amount = try from.number("amount", or: 0)
        color = try from.given("color") ? from.color("color") : nil
        held = try from.bool("held", or: false)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.row == other.row
            && one.column == other.column
            && one.on == other.on
            && one.amount == other.amount
            && one.color == other.color
            && one.held == other.held
    }
}

/// Rows and columns of lit pads, with names for both.
public struct CellGridOptions: ValueOptions {
    public static let component = "cell_grid"
    /// Above it. While a cell has the dial or a hand its name and its amount stand there.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// Their names. Short ones: the id of a cell is made of all three.
    public var rows: [Choice]
    /// The same for the columns.
    public var columns: [Choice]
    /// What each has, by the ids of its row and its column. One that isn't named is off, with nothing kept.
    public var cells: [GridCell]
    /// The amount goes from -1 to 1. The bar begins in the middle then.
    public var twoSided: Bool
    /// How far one step of the dial changes the amount.
    public var step: Double
    /// The colour of its light.
    public var tone: Tone
    /// How wide and high a cell is at most, in pixels. 0 is 64 on a screen of 466 pixels, and as much smaller as the screen is.
    public var size: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// As those of a cell.
    public var amountMarks: [RangeMark]
    /// As that of a cell.
    public var amountResetTo: Double?
    /// What the ids of the amounts have after those of the pads.
    public var amountEnding: String
    /// A person or another program switched it.
    public var onChange: (@MainActor (_ row: String, _ column: String, _ on: Bool) -> Void)?
    /// The amount was changed.
    public var onAmount: (@MainActor (_ row: String, _ column: String, _ amount: Double) -> Void)?
    /// A hand took it, or let go of it. Comes before on_change where letting go switches it. Not for `held`.
    public var onHold: (@MainActor (_ row: String, _ column: String, _ held: Bool) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Rows and columns of lit pads, with names for both.
    public init(
        label: String = "",
        id: String = "",
        rows: [Choice] = [],
        columns: [Choice] = [],
        cells: [GridCell] = [],
        twoSided: Bool = false,
        step: Double = 0.05,
        tone: Tone = .primary,
        size: Int = 0,
        width: ArxWidth = .fill,
        amountMarks: [RangeMark] = [],
        amountResetTo: Double? = nil,
        amountEnding: String = "-amount",
        onChange: (@MainActor (_ row: String, _ column: String, _ on: Bool) -> Void)? = nil,
        onAmount: (@MainActor (_ row: String, _ column: String, _ amount: Double) -> Void)? = nil,
        onHold: (@MainActor (_ row: String, _ column: String, _ held: Bool) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.rows = rows
        self.columns = columns
        self.cells = cells
        self.twoSided = twoSided
        self.step = step
        self.tone = tone
        self.size = size
        self.width = width
        self.amountMarks = amountMarks
        self.amountResetTo = amountResetTo
        self.amountEnding = amountEnding
        self.onChange = onChange
        self.onAmount = onAmount
        self.onHold = onHold
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "rows", "columns", "cells", "two_sided", "step", "tone", "size", "width", "amount_marks", "amount_reset_to", "amount_ending", "on_change", "on_amount", "on_hold", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        rows = try from.records("rows", or: []) { try Choice(from: $0) }
        columns = try from.records("columns", or: []) { try Choice(from: $0) }
        cells = try from.records("cells", or: []) { try GridCell(from: $0) }
        twoSided = try from.bool("two_sided", or: false)
        step = try from.number("step", or: 0.05)
        tone = try from.choice("tone", or: Tone.primary)
        size = try from.int("size", or: 0)
        width = try from.width("width", or: .fill)
        amountMarks = try from.records("amount_marks", or: []) { try RangeMark(from: $0) }
        amountResetTo = try from.given("amount_reset_to") ? from.number("amount_reset_to") : nil
        amountEnding = try from.string("amount_ending", or: "-amount")
        if try from.isGiven("on_change") { onChange = { a0, a1, a2 in from.send("on_change", [ArxValue(a0), ArxValue(a1), ArxValue(a2)]) } } else { onChange = nil }
        if try from.isGiven("on_amount") { onAmount = { a0, a1, a2 in from.send("on_amount", [ArxValue(a0), ArxValue(a1), ArxValue(a2)]) } } else { onAmount = nil }
        if try from.isGiven("on_hold") { onHold = { a0, a1, a2 in from.send("on_hold", [ArxValue(a0), ArxValue(a1), ArxValue(a2)]) } } else { onHold = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.rows == other.rows
            && one.columns == other.columns
            && one.cells == other.cells
            && one.twoSided == other.twoSided
            && one.step == other.step
            && one.tone == other.tone
            && one.size == other.size
            && one.width == other.width
            && one.amountMarks == other.amountMarks
            && one.amountResetTo == other.amountResetTo
            && one.amountEnding == other.amountEnding
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onAmount == nil) == (other.onAmount == nil)
            && (one.onHold == nil) == (other.onHold == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A bar that shows how far along something is.
public struct ProgressOptions: ArxOptions {
    public static let component = "progress"
    /// Drawn above the bar, with the percentage.
    public var label: String
    /// From 0 to 1.
    public var value: Double
    /// The colour of the bar.
    public var tone: Tone
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth

    /// A bar that shows how far along something is.
    public init(
        label: String = "",
        value: Double = 0,
        tone: Tone = .primary,
        width: ArxWidth = .fill
    ) {
        self.label = label
        self.value = value
        self.tone = tone
        self.width = width
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "value", "tone", "width"])
        label = try from.string("label", or: "")
        value = try from.number("value", or: 0)
        tone = try from.choice("tone", or: Tone.primary)
        width = try from.width("width", or: .fill)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.value == other.value
            && one.tone == other.tone
            && one.width == other.width
    }
}

/// A ring that shows how far along something is, with words in it.
public struct ProgressRingOptions: ArxOptions {
    public static let component = "progress_ring"
    /// From 0 to 1.
    public var value: Double
    /// In the middle. The percentage if left out.
    public var text: String
    /// The colour of the ring.
    public var tone: Tone
    /// Pixels across. 0 is 140 on a screen of 466 pixels, and as much smaller as the screen is.
    public var size: Int

    /// A ring that shows how far along something is, with words in it.
    public init(
        value: Double = 0,
        text: String = "",
        tone: Tone = .primary,
        size: Int = 0
    ) {
        self.value = value
        self.text = text
        self.tone = tone
        self.size = size
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["value", "text", "tone", "size"])
        value = try from.number("value", or: 0)
        text = try from.string("text", or: "")
        tone = try from.choice("tone", or: Tone.primary)
        size = try from.int("size", or: 0)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.value == other.value
            && one.text == other.text
            && one.tone == other.tone
            && one.size == other.size
    }
}

/// A part of a gauge's scale with a colour.
public struct Band: Equatable, Sendable {
    /// It goes from the end of the one before it up to here.
    public var to: Double
    /// Its colour.
    public var tone: Tone

    /// A part of a gauge's scale with a colour.
    public init(
        to: Double,
        tone: Tone
    ) {
        self.to = to
        self.tone = tone
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["to", "tone"])
        to = try from.number("to")
        tone = try from.choice("tone")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.to == other.to
            && one.tone == other.tone
    }
}

/// A measurement on a scale, with a needle.
public struct GaugeOptions: ArxOptions {
    public static let component = "gauge"
    /// Drawn at the bottom.
    public var label: String
    /// What was measured.
    public var value: Double
    /// Where the scale starts.
    public var min: Double
    /// Where the scale ends.
    public var max: Double
    /// Only says how many digits after the point are shown.
    public var step: Double
    /// Written after the value.
    public var unit: String
    /// Colours along the scale, in order.
    public var bands: [Band]
    /// Pixels across. 0 is 300 on a screen of 466 pixels, and as much smaller as the screen is.
    public var size: Int

    /// A measurement on a scale, with a needle.
    public init(
        label: String = "",
        value: Double = 0,
        min: Double = 0,
        max: Double = 100,
        step: Double = 1,
        unit: String = "",
        bands: [Band] = [],
        size: Int = 0
    ) {
        self.label = label
        self.value = value
        self.min = min
        self.max = max
        self.step = step
        self.unit = unit
        self.bands = bands
        self.size = size
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "value", "min", "max", "step", "unit", "bands", "size"])
        label = try from.string("label", or: "")
        value = try from.number("value", or: 0)
        min = try from.number("min", or: 0)
        max = try from.number("max", or: 100)
        step = try from.number("step", or: 1)
        unit = try from.string("unit", or: "")
        bands = try from.records("bands", or: []) { try Band(from: $0) }
        size = try from.int("size", or: 0)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.value == other.value
            && one.min == other.min
            && one.max == other.max
            && one.step == other.step
            && one.unit == other.unit
            && one.bands == other.bands
            && one.size == other.size
    }
}

/// Turns while something is being done.
public struct SpinnerOptions: ArxOptions {
    public static let component = "spinner"
    /// How large it is.
    public var size: ArxSize

    /// Turns while something is being done.
    public init(
        size: ArxSize = .medium
    ) {
        self.size = size
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["size"])
        size = try from.choice("size", or: ArxSize.medium)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.size == other.size
    }
}

/// Holds the place of what is still loading.
public struct SkeletonOptions: ArxOptions {
    public static let component = "skeleton"
    /// What will be there.
    public var shape: SkeletonShape
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Pixels. 0 is what fits the shape.
    public var height: Int

    /// Holds the place of what is still loading.
    public init(
        shape: SkeletonShape,
        width: ArxWidth = .fill,
        height: Int = 0
    ) {
        self.shape = shape
        self.width = width
        self.height = height
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["shape", "width", "height"])
        shape = try from.choice("shape")
        width = try from.width("width", or: .fill)
        height = try from.int("height", or: 0)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.shape == other.shape
            && one.width == other.width
            && one.height == other.height
    }
}

/// One large value with its name, and how it changed.
public struct StatOptions: ArxOptions {
    public static let component = "stat"
    /// Its name, above the value.
    public var label: String
    /// The value, as text.
    public var value: String
    /// Written smaller after the value.
    public var unit: String
    /// Drawn below, such as "+4%".
    public var change: String
    /// The colour of the change.
    public var changeTone: Tone
    /// An arrow before the change, so that its colour isn't all that says which way it went.
    public var trend: Trend
    /// Drawn before the name.
    public var icon: ArxIcon?
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth

    /// One large value with its name, and how it changed.
    public init(
        label: String = "",
        value: String = "",
        unit: String = "",
        change: String = "",
        changeTone: Tone = .success,
        trend: Trend = .none,
        icon: ArxIcon? = nil,
        width: ArxWidth = .natural
    ) {
        self.label = label
        self.value = value
        self.unit = unit
        self.change = change
        self.changeTone = changeTone
        self.trend = trend
        self.icon = icon
        self.width = width
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "value", "unit", "change", "change_tone", "trend", "icon", "width"])
        label = try from.string("label", or: "")
        value = try from.string("value", or: "")
        unit = try from.string("unit", or: "")
        change = try from.string("change", or: "")
        changeTone = try from.choice("change_tone", or: Tone.success)
        trend = try from.choice("trend", or: Trend.none)
        icon = try from.icon("icon")
        width = try from.width("width", or: .natural)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.value == other.value
            && one.unit == other.unit
            && one.change == other.change
            && one.changeTone == other.changeTone
            && one.trend == other.trend
            && one.icon == other.icon
            && one.width == other.width
    }
}

/// A few values over time without a scale; the last one is marked.
public struct SparklineOptions: ArxOptions {
    public static let component = "sparkline"
    /// What it is called for who doesn't see it. It isn't drawn.
    public var label: String
    /// The values, the oldest first. Null is a hole: nobody knew it then. No line goes through one, and a value alone between two is a dot. With only holes nothing is drawn.
    public var values: [Double?]
    /// The number of the value with the mark, from 0. -1 is the last.
    public var marked: Int
    /// How exact its values are said.
    public var step: Double
    /// The values' own smallest step, such as 0.1 for 21.5, as the app or whoever measures says it. The scale then never spans less than ten of these, around the middle of what is known, so what hardly changes looks so. Null: it goes from the lowest value to the highest one. Nothing is guessed from the values: cases/series.json, `spans`. Bars stand on 0, so it is their upper end that goes further.
    public var leastStep: Double?
    /// Said after a value.
    public var unit: String
    /// Draws bars in place of a line.
    public var bars: Bool
    /// Its colour.
    public var tone: Tone
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Pixels. 0 is 84 on a screen of 466 pixels, and as much smaller as the screen is.
    public var height: Int

    /// A few values over time without a scale; the last one is marked.
    public init(
        label: String = "",
        values: [Double?] = [],
        marked: Int = -1,
        step: Double = 1,
        leastStep: Double? = nil,
        unit: String = "",
        bars: Bool = false,
        tone: Tone = .primary,
        width: ArxWidth = .fill,
        height: Int = 0
    ) {
        self.label = label
        self.values = values
        self.marked = marked
        self.step = step
        self.leastStep = leastStep
        self.unit = unit
        self.bars = bars
        self.tone = tone
        self.width = width
        self.height = height
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "values", "marked", "step", "least_step", "unit", "bars", "tone", "width", "height"])
        label = try from.string("label", or: "")
        values = try from.holed("values", or: [])
        marked = try from.int("marked", or: -1)
        step = try from.number("step", or: 1)
        leastStep = try from.given("least_step") ? from.number("least_step") : nil
        unit = try from.string("unit", or: "")
        bars = try from.bool("bars", or: false)
        tone = try from.choice("tone", or: Tone.primary)
        width = try from.width("width", or: .fill)
        height = try from.int("height", or: 0)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.values == other.values
            && one.marked == other.marked
            && one.step == other.step
            && one.leastStep == other.leastStep
            && one.unit == other.unit
            && one.bars == other.bars
            && one.tone == other.tone
            && one.width == other.width
            && one.height == other.height
    }
}

/// A value that somebody else says, with its name, its unit and maybe how it came there.
public struct ReadingOptions: ArxOptions {
    public static let component = "reading"
    /// What it is, to the left and to others.
    public var label: String
    /// Its id for others. Made from the label if left out, or "reading" without one.
    public var id: String
    /// The number. Null: nobody knows it, and it shows as --.
    public var value: Double?
    /// In place of the number, such as Open.
    public var text: String
    /// How exact the number is written, and told to others: 21.46 is 21.5 with 0.5.
    public var step: Double
    /// Written after the value.
    public var unit: String
    /// How it came there: a small line beside it, or below it if there is no room, the oldest first. Null is a hole. The newest that fit are drawn: cases/series.json, `newest`. Others don't get it.
    public var past: [Double?]
    /// Of that line, as with a sparkline.
    public var leastStep: Double?
    /// The colour of that line.
    public var tone: Tone
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth

    /// A value that somebody else says, with its name, its unit and maybe how it came there.
    public init(
        label: String = "",
        id: String = "",
        value: Double? = nil,
        text: String = "",
        step: Double = 1,
        unit: String = "",
        past: [Double?] = [],
        leastStep: Double? = nil,
        tone: Tone = .primary,
        width: ArxWidth = .fill
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.text = text
        self.step = step
        self.unit = unit
        self.past = past
        self.leastStep = leastStep
        self.tone = tone
        self.width = width
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "text", "step", "unit", "past", "least_step", "tone", "width"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.number("value") : nil
        text = try from.string("text", or: "")
        step = try from.number("step", or: 1)
        unit = try from.string("unit", or: "")
        past = try from.holed("past", or: [])
        leastStep = try from.given("least_step") ? from.number("least_step") : nil
        tone = try from.choice("tone", or: Tone.primary)
        width = try from.width("width", or: .fill)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.text == other.text
            && one.step == other.step
            && one.unit == other.unit
            && one.past == other.past
            && one.leastStep == other.leastStep
            && one.tone == other.tone
            && one.width == other.width
    }
}

/// One value of a chart, and what it stands for.
public struct ChartPoint: Equatable, Sendable {
    /// What it stands for, such as a day. The first and the last are written below.
    public var label: String
    /// Its value. Null: nobody knew it then, a hole. It is in no scale, and nothing is drawn there. With `series` it counts for nothing.
    public var value: Double?
    /// Its id for others. Made from the label if left out.
    public var id: String

    /// One value of a chart, and what it stands for.
    public init(
        label: String = "",
        value: Double? = 0,
        id: String = ""
    ) {
        self.label = label
        self.value = value
        self.id = id
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "value", "id"])
        label = try from.string("label", or: "")
        value = try from.given("value") ? from.number("value") : from.isLeftOut("value") ? 0 : nil
        id = try from.string("id", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.value == other.value
            && one.id == other.id
    }
}

/// One of several lines of a chart.
public struct ChartSeries: Equatable, Sendable {
    /// What it is, such as Outside. Left out: line 2.
    public var label: String
    /// One for each point, the oldest first. Null, or one that isn't there, is a hole.
    public var values: [Double?]
    /// Its colour. Null: by its place among them, as the parts of a donut have theirs.
    public var tone: Tone?
    /// How exact its values are written. 0: as the chart's.
    public var step: Double
    /// Written after its values. Left out: that of the chart.
    public var unit: String
    /// As that of the chart. Null: that one. Of several on one scale the largest counts.
    public var leastStep: Double?

    /// One of several lines of a chart.
    public init(
        label: String = "",
        values: [Double?] = [],
        tone: Tone? = nil,
        step: Double = 0,
        unit: String = "",
        leastStep: Double? = nil
    ) {
        self.label = label
        self.values = values
        self.tone = tone
        self.step = step
        self.unit = unit
        self.leastStep = leastStep
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "values", "tone", "step", "unit", "least_step"])
        label = try from.string("label", or: "")
        values = try from.holed("values", or: [])
        tone = try from.given("tone") ? from.choice("tone") : nil
        step = try from.number("step", or: 0)
        unit = try from.string("unit", or: "")
        leastStep = try from.given("least_step") ? from.number("least_step") : nil
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.values == other.values
            && one.tone == other.tone
            && one.step == other.step
            && one.unit == other.unit
            && one.leastStep == other.leastStep
    }
}

/// Values as one line or several, with a point that the dial can go through.
public struct LineChartOptions: ControlOptions {
    public static let component = "line_chart"
    /// Above it, across from the point that it is on.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// What it shows, from left to right. No line goes through a hole, and a value alone between two is a dot. With `series` they only say what the values of each stand for.
    public var points: [ChartPoint]
    /// Several lines in one chart, each with a value for every point. A name for each stands below, with its value at the point that the chart is on. They differ in colour, in how the line is drawn and in the shape of their dots: cases/series.json, `strokes`. The first four can be told apart without their colours. Empty: one line, of the values of `points`.
    public var series: [ChartSeries]
    /// The number of the point that it is on, from 0. -1 is the last. It stays on the last while others come, until somebody goes elsewhere.
    public var point: Int
    /// The lower end of its scale. If both ends are the same they are round numbers around the values: cases/series.json.
    public var min: Double
    /// The upper end.
    public var max: Double
    /// How exact values are written: 0.5 gives 21.5.
    public var step: Double
    /// The values' own smallest step, such as 0.1 for 21.5, as the app or whoever measures says it. The scale then never spans less than ten of these, around the middle of what is known, so what hardly changes looks so. Null: it goes from the lowest value to the highest one. Nothing is guessed from the values: cases/series.json, `spans`. Without `min` and `max` only.
    public var leastStep: Double?
    /// Written after a value.
    public var unit: String
    /// Each of several lines has a scale of its own, such as °C beside %. Then no numbers stand beside them. Off: one for all.
    public var ownScales: Bool
    /// The area below the line has its colour, too, but fainter. Not with one bit, and not with several lines.
    public var filled: Bool
    /// Its colour.
    public var tone: Tone
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Of the picture, in pixels. 0 is 150.
    public var height: Int
    /// Called when a person went to another point.
    public var onChange: (@MainActor (_ point: Int) -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Values as one line or several, with a point that the dial can go through.
    public init(
        label: String = "",
        id: String = "",
        points: [ChartPoint] = [],
        series: [ChartSeries] = [],
        point: Int = -1,
        min: Double = 0,
        max: Double = 0,
        step: Double = 1,
        leastStep: Double? = nil,
        unit: String = "",
        ownScales: Bool = false,
        filled: Bool = false,
        tone: Tone = .primary,
        width: ArxWidth = .fill,
        height: Int = 0,
        onChange: (@MainActor (_ point: Int) -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.points = points
        self.series = series
        self.point = point
        self.min = min
        self.max = max
        self.step = step
        self.leastStep = leastStep
        self.unit = unit
        self.ownScales = ownScales
        self.filled = filled
        self.tone = tone
        self.width = width
        self.height = height
        self.onChange = onChange
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "points", "series", "point", "min", "max", "step", "least_step", "unit", "own_scales", "filled", "tone", "width", "height", "on_change", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        points = try from.records("points", or: []) { try ChartPoint(from: $0) }
        series = try from.records("series", or: []) { try ChartSeries(from: $0) }
        point = try from.int("point", or: -1)
        min = try from.number("min", or: 0)
        max = try from.number("max", or: 0)
        step = try from.number("step", or: 1)
        leastStep = try from.given("least_step") ? from.number("least_step") : nil
        unit = try from.string("unit", or: "")
        ownScales = try from.bool("own_scales", or: false)
        filled = try from.bool("filled", or: false)
        tone = try from.choice("tone", or: Tone.primary)
        width = try from.width("width", or: .fill)
        height = try from.int("height", or: 0)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.points == other.points
            && one.series == other.series
            && one.point == other.point
            && one.min == other.min
            && one.max == other.max
            && one.step == other.step
            && one.leastStep == other.leastStep
            && one.unit == other.unit
            && one.ownScales == other.ownScales
            && one.filled == other.filled
            && one.tone == other.tone
            && one.width == other.width
            && one.height == other.height
            && (one.onChange == nil) == (other.onChange == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// Values as bars, one of which the dial can be on.
public struct BarChartOptions: ControlOptions {
    public static let component = "bar_chart"
    /// Above it, across from the point that it is on.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// What it shows, from left to right.
    public var points: [ChartPoint]
    /// The number of the point that it is on, from 0. -1 is the last. It stays on the last while others come, until somebody goes elsewhere.
    public var point: Int
    /// The lower end of its scale. If both ends are the same they are round numbers around the values: cases/series.json. 0 is always on it then.
    public var min: Double
    /// The upper end.
    public var max: Double
    /// How exact values are written: 0.5 gives 21.5.
    public var step: Double
    /// Written after a value.
    public var unit: String
    /// Its colour.
    public var tone: Tone
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Of the picture, in pixels. 0 is 150.
    public var height: Int
    /// Called when a person went to another point.
    public var onChange: (@MainActor (_ point: Int) -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Values as bars, one of which the dial can be on.
    public init(
        label: String = "",
        id: String = "",
        points: [ChartPoint] = [],
        point: Int = -1,
        min: Double = 0,
        max: Double = 0,
        step: Double = 1,
        unit: String = "",
        tone: Tone = .primary,
        width: ArxWidth = .fill,
        height: Int = 0,
        onChange: (@MainActor (_ point: Int) -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.points = points
        self.point = point
        self.min = min
        self.max = max
        self.step = step
        self.unit = unit
        self.tone = tone
        self.width = width
        self.height = height
        self.onChange = onChange
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "points", "point", "min", "max", "step", "unit", "tone", "width", "height", "on_change", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        points = try from.records("points", or: []) { try ChartPoint(from: $0) }
        point = try from.int("point", or: -1)
        min = try from.number("min", or: 0)
        max = try from.number("max", or: 0)
        step = try from.number("step", or: 1)
        unit = try from.string("unit", or: "")
        tone = try from.choice("tone", or: Tone.primary)
        width = try from.width("width", or: .fill)
        height = try from.int("height", or: 0)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.points == other.points
            && one.point == other.point
            && one.min == other.min
            && one.max == other.max
            && one.step == other.step
            && one.unit == other.unit
            && one.tone == other.tone
            && one.width == other.width
            && one.height == other.height
            && (one.onChange == nil) == (other.onChange == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// How much there is right now, and how much there was at most.
public struct LevelMeterOptions: ArxOptions {
    public static let component = "level_meter"
    /// Above it, with the value.
    public var label: String
    /// How much there is now.
    public var value: Double
    /// The most there was of late: a mark. What that means is for the app to say, as the meter remembers nothing. Null: nobody said it, and none is drawn. Neither is one that isn't more than the value.
    public var peak: Double?
    /// Where the scale begins.
    public var min: Double
    /// Where it ends.
    public var max: Double
    /// How exact the value is written.
    public var step: Double
    /// Written after the value.
    public var unit: String
    /// Its colour, by where the value is.
    public var bands: [Band]
    /// Its colour if there are no bands.
    public var tone: Tone
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth

    /// How much there is right now, and how much there was at most.
    public init(
        label: String = "",
        value: Double = 0,
        peak: Double? = nil,
        min: Double = 0,
        max: Double = 100,
        step: Double = 1,
        unit: String = "",
        bands: [Band] = [],
        tone: Tone = .primary,
        width: ArxWidth = .fill
    ) {
        self.label = label
        self.value = value
        self.peak = peak
        self.min = min
        self.max = max
        self.step = step
        self.unit = unit
        self.bands = bands
        self.tone = tone
        self.width = width
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "value", "peak", "min", "max", "step", "unit", "bands", "tone", "width"])
        label = try from.string("label", or: "")
        value = try from.number("value", or: 0)
        peak = try from.given("peak") ? from.number("peak") : nil
        min = try from.number("min", or: 0)
        max = try from.number("max", or: 100)
        step = try from.number("step", or: 1)
        unit = try from.string("unit", or: "")
        bands = try from.records("bands", or: []) { try Band(from: $0) }
        tone = try from.choice("tone", or: Tone.primary)
        width = try from.width("width", or: .fill)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.value == other.value
            && one.peak == other.peak
            && one.min == other.min
            && one.max == other.max
            && one.step == other.step
            && one.unit == other.unit
            && one.bands == other.bands
            && one.tone == other.tone
            && one.width == other.width
    }
}

/// Where a value lies: within what is usual, or beside it.
public struct RangeBarOptions: ArxOptions {
    public static let component = "range_bar"
    /// Above it, with the value.
    public var label: String
    /// The value.
    public var value: Double
    /// From here on it is as it should be.
    public var low: Double
    /// Up to here.
    public var high: Double
    /// Where the scale begins.
    public var min: Double
    /// Where it ends.
    public var max: Double
    /// How exact values are written.
    public var step: Double
    /// Written after the value.
    public var unit: String
    /// The colour of what is usual, and of the value while it is within.
    public var tone: Tone
    /// The colour of the value while it isn't.
    public var outside: Tone
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth

    /// Where a value lies: within what is usual, or beside it.
    public init(
        label: String = "",
        value: Double = 0,
        low: Double = 25,
        high: Double = 75,
        min: Double = 0,
        max: Double = 100,
        step: Double = 1,
        unit: String = "",
        tone: Tone = .success,
        outside: Tone = .warning,
        width: ArxWidth = .fill
    ) {
        self.label = label
        self.value = value
        self.low = low
        self.high = high
        self.min = min
        self.max = max
        self.step = step
        self.unit = unit
        self.tone = tone
        self.outside = outside
        self.width = width
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "value", "low", "high", "min", "max", "step", "unit", "tone", "outside", "width"])
        label = try from.string("label", or: "")
        value = try from.number("value", or: 0)
        low = try from.number("low", or: 25)
        high = try from.number("high", or: 75)
        min = try from.number("min", or: 0)
        max = try from.number("max", or: 100)
        step = try from.number("step", or: 1)
        unit = try from.string("unit", or: "")
        tone = try from.choice("tone", or: Tone.success)
        outside = try from.choice("outside", or: Tone.warning)
        width = try from.width("width", or: .fill)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.value == other.value
            && one.low == other.low
            && one.high == other.high
            && one.min == other.min
            && one.max == other.max
            && one.step == other.step
            && one.unit == other.unit
            && one.tone == other.tone
            && one.outside == other.outside
            && one.width == other.width
    }
}

/// One part of a whole.
public struct Share: Equatable, Sendable {
    /// What it is.
    public var label: String
    /// How much. Less than 0 is 0.
    public var value: Double
    /// Made from the label if left out.
    public var id: String

    /// One part of a whole.
    public init(
        label: String = "",
        value: Double = 0,
        id: String = ""
    ) {
        self.label = label
        self.value = value
        self.id = id
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "value", "id"])
        label = try from.string("label", or: "")
        value = try from.number("value", or: 0)
        id = try from.string("id", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.value == other.value
            && one.id == other.id
    }
}

/// How a whole is divided, as a ring.
public struct DonutOptions: ArxOptions {
    public static let component = "donut"
    /// What it is called. In a donut it stands in the middle.
    public var label: String
    /// The parts, in their order.
    public var shares: [Share]
    /// What all of it is. If it is more than the parts the rest stays empty, and otherwise the parts are all of it.
    public var total: Double
    /// How exact values are written.
    public var step: Double
    /// Written after a value.
    public var unit: String
    /// Whether it says below what each part is. It is read out in any case.
    public var legend: Bool
    /// Of a donut, across. 0 is 200 on a screen of 466 pixels. A usage_bar doesn't go by it.
    public var size: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth

    /// How a whole is divided, as a ring.
    public init(
        label: String = "",
        shares: [Share] = [],
        total: Double = 0,
        step: Double = 1,
        unit: String = "",
        legend: Bool = true,
        size: Int = 0,
        width: ArxWidth = .fill
    ) {
        self.label = label
        self.shares = shares
        self.total = total
        self.step = step
        self.unit = unit
        self.legend = legend
        self.size = size
        self.width = width
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "shares", "total", "step", "unit", "legend", "size", "width"])
        label = try from.string("label", or: "")
        shares = try from.records("shares", or: []) { try Share(from: $0) }
        total = try from.number("total", or: 0)
        step = try from.number("step", or: 1)
        unit = try from.string("unit", or: "")
        legend = try from.bool("legend", or: true)
        size = try from.int("size", or: 0)
        width = try from.width("width", or: .fill)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.shares == other.shares
            && one.total == other.total
            && one.step == other.step
            && one.unit == other.unit
            && one.legend == other.legend
            && one.size == other.size
            && one.width == other.width
    }
}

/// How a whole is divided, as one bar: what fills a disk.
public struct UsageBarOptions: ArxOptions {
    public static let component = "usage_bar"
    /// What it is called. In a donut it stands in the middle.
    public var label: String
    /// The parts, in their order.
    public var shares: [Share]
    /// What all of it is. If it is more than the parts the rest stays empty, and otherwise the parts are all of it.
    public var total: Double
    /// How exact values are written.
    public var step: Double
    /// Written after a value.
    public var unit: String
    /// Whether it says below what each part is. It is read out in any case.
    public var legend: Bool
    /// Of a donut, across. 0 is 200 on a screen of 466 pixels. A usage_bar doesn't go by it.
    public var size: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth

    /// How a whole is divided, as one bar: what fills a disk.
    public init(
        label: String = "",
        shares: [Share] = [],
        total: Double = 0,
        step: Double = 1,
        unit: String = "",
        legend: Bool = true,
        size: Int = 0,
        width: ArxWidth = .fill
    ) {
        self.label = label
        self.shares = shares
        self.total = total
        self.step = step
        self.unit = unit
        self.legend = legend
        self.size = size
        self.width = width
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "shares", "total", "step", "unit", "legend", "size", "width"])
        label = try from.string("label", or: "")
        shares = try from.records("shares", or: []) { try Share(from: $0) }
        total = try from.number("total", or: 0)
        step = try from.number("step", or: 1)
        unit = try from.string("unit", or: "")
        legend = try from.bool("legend", or: true)
        size = try from.int("size", or: 0)
        width = try from.width("width", or: .fill)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.shares == other.shares
            && one.total == other.total
            && one.step == other.step
            && one.unit == other.unit
            && one.legend == other.legend
            && one.size == other.size
            && one.width == other.width
    }
}

/// A word or two in a small pill, or a dot.
public struct BadgeOptions: ArxOptions {
    public static let component = "badge"
    /// Its words. Without them it is a dot.
    public var text: String
    /// Its colour.
    public var tone: Tone
    /// How strongly it is drawn.
    public var variant: Variant

    /// A word or two in a small pill, or a dot.
    public init(
        text: String = "",
        tone: Tone = .primary,
        variant: Variant = .solid
    ) {
        self.text = text
        self.tone = tone
        self.variant = variant
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["text", "tone", "variant"])
        text = try from.string("text", or: "")
        tone = try from.choice("tone", or: Tone.primary)
        variant = try from.choice("variant", or: Variant.solid)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.text == other.text
            && one.tone == other.tone
            && one.variant == other.variant
    }
}

/// Someone or something as a picture, an icon or initials.
public struct AvatarOptions: ArxOptions {
    public static let component = "avatar"
    /// Its initials are drawn if there is no picture and no icon.
    public var name: String
    /// Drawn if there is no picture.
    public var icon: ArxIcon?
    /// Drawn before anything else. It isn't copied, so it has to stay where it is.
    public var picture: ArxPicture?
    /// How large it is.
    public var size: ArxSize
    /// The colour of the icon or the initials, and of what is behind them.
    public var tone: Tone
    /// Adds a dot, such as for someone who is home.
    public var dot: Bool

    /// Someone or something as a picture, an icon or initials.
    public init(
        name: String = "",
        icon: ArxIcon? = nil,
        picture: ArxPicture? = nil,
        size: ArxSize = .medium,
        tone: Tone = .primary,
        dot: Bool = false
    ) {
        self.name = name
        self.icon = icon
        self.picture = picture
        self.size = size
        self.tone = tone
        self.dot = dot
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["name", "icon", "picture", "size", "tone", "dot"])
        name = try from.string("name", or: "")
        icon = try from.icon("icon")
        picture = try from.picture("picture")
        size = try from.choice("size", or: ArxSize.medium)
        tone = try from.choice("tone", or: Tone.primary)
        dot = try from.bool("dot", or: false)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.name == other.name
            && one.icon == other.icon
            && one.picture == other.picture
            && one.size == other.size
            && one.tone == other.tone
            && one.dot == other.dot
    }
}

/// A surface with a title, and whatever is put in it.
public struct CardOptions: ControlOptions {
    public static let component = "card"
    /// Drawn at the top.
    public var title: String
    /// Drawn below the title.
    public var text: String
    /// Drawn before the title.
    public var icon: ArxIcon?
    /// Its id for others. Made from the title if left out.
    public var id: String
    /// Pixels between what is in it. -1 is the theme's gap.
    public var gap: Int
    /// What is in it goes up to its edges, such as rows.
    public var flush: Bool
    /// Makes the whole card a button.
    public var onPress: (@MainActor () -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A surface with a title, and whatever is put in it.
    public init(
        title: String = "",
        text: String = "",
        icon: ArxIcon? = nil,
        id: String = "",
        gap: Int = -1,
        flush: Bool = false,
        onPress: (@MainActor () -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.title = title
        self.text = text
        self.icon = icon
        self.id = id
        self.gap = gap
        self.flush = flush
        self.onPress = onPress
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["title", "text", "icon", "id", "gap", "flush", "on_press", "disabled", "hidden", "learning", "why_disabled"])
        title = try from.string("title", or: "")
        text = try from.string("text", or: "")
        icon = try from.icon("icon")
        id = try from.string("id", or: "")
        gap = try from.int("gap", or: -1)
        flush = try from.bool("flush", or: false)
        if try from.isGiven("on_press") { onPress = { from.send("on_press", []) } } else { onPress = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.title == other.title
            && one.text == other.text
            && one.icon == other.icon
            && one.id == other.id
            && one.gap == other.gap
            && one.flush == other.flush
            && (one.onPress == nil) == (other.onPress == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// One line of a list: something before, a label with a detail, something after.
public struct RowOptions: ValueOptions {
    public static let component = "row"
    /// What it is called, on the screen and to others.
    public var label: String
    /// Below the label.
    public var detail: String
    /// At the end.
    public var value: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// Drawn before the label.
    public var icon: ArxIcon?
    /// A name whose initials are drawn before the label, in place of an icon.
    public var avatar: String
    /// The colour of the icon or the initials. Danger also colours the label.
    public var tone: Tone
    /// What is at its end.
    public var trailing: Trailing
    /// For switch and check: whether it is on at first.
    public var on: Bool
    /// Called when it is pressed. Not with switch or check.
    public var onPress: (@MainActor () -> Void)?
    /// For switch and check: called when a person switched it.
    public var onChange: (@MainActor (_ on: Bool) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// One line of a list: something before, a label with a detail, something after.
    public init(
        label: String = "",
        detail: String = "",
        value: String = "",
        id: String = "",
        icon: ArxIcon? = nil,
        avatar: String = "",
        tone: Tone = .neutral,
        trailing: Trailing = .none,
        on: Bool = false,
        onPress: (@MainActor () -> Void)? = nil,
        onChange: (@MainActor (_ on: Bool) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.detail = detail
        self.value = value
        self.id = id
        self.icon = icon
        self.avatar = avatar
        self.tone = tone
        self.trailing = trailing
        self.on = on
        self.onPress = onPress
        self.onChange = onChange
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "detail", "value", "id", "icon", "avatar", "tone", "trailing", "on", "on_press", "on_change", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        detail = try from.string("detail", or: "")
        value = try from.string("value", or: "")
        id = try from.string("id", or: "")
        icon = try from.icon("icon")
        avatar = try from.string("avatar", or: "")
        tone = try from.choice("tone", or: Tone.neutral)
        trailing = try from.choice("trailing", or: Trailing.none)
        on = try from.bool("on", or: false)
        if try from.isGiven("on_press") { onPress = { from.send("on_press", []) } } else { onPress = nil }
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.detail == other.detail
            && one.value == other.value
            && one.id == other.id
            && one.icon == other.icon
            && one.avatar == other.avatar
            && one.tone == other.tone
            && one.trailing == other.trailing
            && one.on == other.on
            && (one.onPress == nil) == (other.onPress == nil)
            && (one.onChange == nil) == (other.onChange == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A small heading over a group, such as rows.
public struct SectionOptions: ArxOptions {
    public static let component = "section"
    /// The heading.
    public var label: String
    /// Drawn at the other end.
    public var value: String

    /// A small heading over a group, such as rows.
    public init(
        label: String,
        value: String = ""
    ) {
        self.label = label
        self.value = value
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "value"])
        label = try from.string("label")
        value = try from.string("value", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.value == other.value
    }
}

/// A line between things, with or without a word in it.
public struct DividerOptions: ArxOptions {
    public static let component = "divider"
    /// Drawn in the middle of the line.
    public var label: String

    /// A line between things, with or without a word in it.
    public init(
        label: String = ""
    ) {
        self.label = label
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label"])
        label = try from.string("label", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
    }
}

/// Words, broken into lines.
public struct TextOptions: ArxOptions {
    public static let component = "text"
    /// The words.
    public var text: String
    /// In the colour for what matters less.
    public var muted: Bool
    /// In the size of titles.
    public var title: Bool
    /// Where its lines are.
    public var align: ArxAlign
    /// The last line is cut if there would be more. 0 is all of them.
    public var maxLines: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth

    /// Words, broken into lines.
    public init(
        text: String = "",
        muted: Bool = false,
        title: Bool = false,
        align: ArxAlign = .center,
        maxLines: Int = 0,
        width: ArxWidth = .fill
    ) {
        self.text = text
        self.muted = muted
        self.title = title
        self.align = align
        self.maxLines = maxLines
        self.width = width
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["text", "muted", "title", "align", "max_lines", "width"])
        text = try from.string("text", or: "")
        muted = try from.bool("muted", or: false)
        title = try from.bool("title", or: false)
        align = try from.choice("align", or: ArxAlign.center)
        maxLines = try from.int("max_lines", or: 0)
        width = try from.width("width", or: .fill)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.text == other.text
            && one.muted == other.muted
            && one.title == other.title
            && one.align == other.align
            && one.maxLines == other.maxLines
            && one.width == other.width
    }
}

/// One line of words that go by while they are too long for their place.
public struct MarqueeOptions: ArxOptions {
    public static let component = "marquee"
    /// The words.
    public var text: String
    /// In the colour for what matters less.
    public var muted: Bool
    /// In the size of titles.
    public var title: Bool
    /// Where they are while they stand still.
    public var align: ArxAlign
    /// Pixels in a second. 0 is 60 on a screen of 466 pixels, as much less as the screen is smaller, and 20 on a tiny one.
    public var speed: Int
    /// Off: it stands still, such as after somebody has stopped it. Whoever shows it for more than five seconds beside other things to read gives people a way to do that.
    public var moves: Bool
    /// Milliseconds since anything, as long as it only goes on. A test hands in its own. Left out: the platform's.
    public var clock: (@MainActor () -> Int)?
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth

    /// One line of words that go by while they are too long for their place.
    public init(
        text: String = "",
        muted: Bool = false,
        title: Bool = false,
        align: ArxAlign = .left,
        speed: Int = 0,
        moves: Bool = true,
        clock: (@MainActor () -> Int)? = nil,
        width: ArxWidth = .fill
    ) {
        self.text = text
        self.muted = muted
        self.title = title
        self.align = align
        self.speed = speed
        self.moves = moves
        self.clock = clock
        self.width = width
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["text", "muted", "title", "align", "speed", "moves", "at", "width"])
        text = try from.string("text", or: "")
        muted = try from.bool("muted", or: false)
        title = try from.bool("title", or: false)
        align = try from.choice("align", or: ArxAlign.left)
        speed = try from.int("speed", or: 0)
        moves = try from.bool("moves", or: true)
        clock = try from.clock("at")
        width = try from.width("width", or: .fill)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.text == other.text
            && one.muted == other.muted
            && one.title == other.title
            && one.align == other.align
            && one.speed == other.speed
            && one.moves == other.moves
            && (one.clock == nil) == (other.clock == nil)
            && one.width == other.width
    }
}

/// Something to know, in between other things.
public struct AlertOptions: ControlOptions {
    public static let component = "alert"
    /// The first line.
    public var title: String
    /// What there is to know.
    public var text: String
    /// Its id for others. "close-" and the title if left out.
    public var id: String
    /// What kind of news it is, as a colour.
    public var tone: Tone
    /// Left out, it is one that fits the tone.
    public var icon: ArxIcon?
    /// Adds a cross that hides it.
    public var canClose: Bool
    /// Called when a person closed it.
    public var onClose: (@MainActor () -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Something to know, in between other things.
    public init(
        title: String = "",
        text: String = "",
        id: String = "",
        tone: Tone = .primary,
        icon: ArxIcon? = nil,
        canClose: Bool = false,
        onClose: (@MainActor () -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.title = title
        self.text = text
        self.id = id
        self.tone = tone
        self.icon = icon
        self.canClose = canClose
        self.onClose = onClose
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["title", "text", "id", "tone", "icon", "can_close", "on_close", "disabled", "hidden", "learning", "why_disabled"])
        title = try from.string("title", or: "")
        text = try from.string("text", or: "")
        id = try from.string("id", or: "")
        tone = try from.choice("tone", or: Tone.primary)
        icon = try from.icon("icon")
        canClose = try from.bool("can_close", or: false)
        if try from.isGiven("on_close") { onClose = { from.send("on_close", []) } } else { onClose = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.title == other.title
            && one.text == other.text
            && one.id == other.id
            && one.tone == other.tone
            && one.icon == other.icon
            && one.canClose == other.canClose
            && (one.onClose == nil) == (other.onClose == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// What to show where there is nothing yet.
public struct EmptyOptions: ArxOptions {
    public static let component = "empty"
    /// Drawn above the title.
    public var icon: ArxIcon?
    /// What is missing.
    public var title: String
    /// What to do about it.
    public var text: String
    /// A button below, such as "Add one". Left out: none.
    public var action: String
    /// Called when it was pressed.
    public var onAction: (@MainActor () -> Void)?

    /// What to show where there is nothing yet.
    public init(
        icon: ArxIcon? = nil,
        title: String = "",
        text: String = "",
        action: String = "",
        onAction: (@MainActor () -> Void)? = nil
    ) {
        self.icon = icon
        self.title = title
        self.text = text
        self.action = action
        self.onAction = onAction
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["icon", "title", "text", "action", "on_action"])
        icon = try from.icon("icon")
        title = try from.string("title", or: "")
        text = try from.string("text", or: "")
        action = try from.string("action", or: "")
        if try from.isGiven("on_action") { onAction = { from.send("on_action", []) } } else { onAction = nil }
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.icon == other.icon
            && one.title == other.title
            && one.text == other.text
            && one.action == other.action
            && (one.onAction == nil) == (other.onAction == nil)
    }
}

/// Something that happened, or is still to come.
public struct Moment: Equatable, Sendable {
    /// What it was.
    public var title: String
    /// Below the title.
    public var detail: String
    /// When, at the end of the line.
    public var time: String
    /// The colour of its dot.
    public var tone: Tone
    /// False if it is still to come.
    public var done: Bool

    /// Something that happened, or is still to come.
    public init(
        title: String = "",
        detail: String = "",
        time: String = "",
        tone: Tone = .primary,
        done: Bool = true
    ) {
        self.title = title
        self.detail = detail
        self.time = time
        self.tone = tone
        self.done = done
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["title", "detail", "time", "tone", "done"])
        title = try from.string("title", or: "")
        detail = try from.string("detail", or: "")
        time = try from.string("time", or: "")
        tone = try from.choice("tone", or: Tone.primary)
        done = try from.bool("done", or: true)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.title == other.title
            && one.detail == other.detail
            && one.time == other.time
            && one.tone == other.tone
            && one.done == other.done
    }
}

/// What happened, and what is still to come.
public struct TimelineOptions: ArxOptions {
    public static let component = "timeline"
    /// What happened and what is to come, in order.
    public var moments: [Moment]

    /// What happened, and what is still to come.
    public init(
        moments: [Moment]
    ) {
        self.moments = moments
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["moments"])
        moments = try from.records("moments") { try Moment(from: $0) }
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.moments == other.moments
    }
}

/// Where someone is in a few steps.
public struct StepsOptions: ArxOptions {
    public static let component = "steps"
    /// Their names, in order.
    public var steps: [String]
    /// The index of the step one is at. The number of steps when all are done.
    public var now: Int

    /// Where someone is in a few steps.
    public init(
        steps: [String],
        now: Int = 0
    ) {
        self.steps = steps
        self.now = now
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["steps", "now"])
        steps = try from.strings("steps")
        now = try from.int("now", or: 0)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.steps == other.steps
            && one.now == other.now
    }
}

/// The way to where one is; its earlier parts lead back.
public struct BreadcrumbOptions: ControlOptions {
    public static let component = "breadcrumb"
    /// What it is called to others. It isn't drawn.
    public var label: String
    /// From the start to here. What doesn't fit is left out from the start.
    public var path: [Choice]
    /// Called when a person chose a part to go back to.
    public var onChange: (@MainActor (_ index: Int) -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// The way to where one is; its earlier parts lead back.
    public init(
        label: String,
        path: [Choice],
        onChange: (@MainActor (_ index: Int) -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.path = path
        self.onChange = onChange
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "path", "on_change", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label")
        path = try from.records("path") { try Choice(from: $0) }
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.path == other.path
            && (one.onChange == nil) == (other.onChange == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A few rows and columns of text.
public struct TableOptions: ArxOptions {
    public static let component = "table"
    /// The names of the columns.
    public var head: [String]
    /// The cells, by row.
    public var rows: [[String]]
    /// Where the text is, by column. Left if left out.
    public var align: [ArxAlign]
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth

    /// A few rows and columns of text.
    public init(
        head: [String] = [],
        rows: [[String]] = [],
        align: [ArxAlign] = [],
        width: ArxWidth = .fill
    ) {
        self.head = head
        self.rows = rows
        self.align = align
        self.width = width
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["head", "rows", "align", "width"])
        head = try from.strings("head", or: [])
        rows = try from.rows("rows", or: [])
        align = try from.choices("align")
        width = try from.width("width", or: .fill)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.head == other.head
            && one.rows == other.rows
            && one.align == other.align
            && one.width == other.width
    }
}

/// A QR code for an address, a network or anything else that is up to 271 bytes long.
public struct QrCodeOptions: ArxOptions {
    public static let component = "qr_code"
    /// Below the code, and what it is called for who doesn't see it.
    public var label: String
    /// What is in it. UTF-8 goes in as it is.
    public var text: String
    /// How much of it may be unreadable: about 7, 15, 25 or 30 percent.
    public var level: QRLevel
    /// Across, in pixels, with the four dots around it that have to stay empty. 0 is 240.
    public var size: Int

    /// A QR code for an address, a network or anything else that is up to 271 bytes long.
    public init(
        label: String = "",
        text: String = "",
        level: QRLevel = .medium,
        size: Int = 0
    ) {
        self.label = label
        self.text = text
        self.level = level
        self.size = size
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "text", "level", "size"])
        label = try from.string("label", or: "")
        text = try from.string("text", or: "")
        level = try from.choice("level", or: QRLevel.medium)
        size = try from.int("size", or: 0)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.text == other.text
            && one.level == other.level
            && one.size == other.size
    }
}

/// Lines that arrive, with the newest in view until somebody scrolls up.
public struct LogViewOptions: ControlOptions {
    public static let component = "log_view"
    /// Above it.
    public var label: String
    /// Its id for others. Made from the label if left out, or "log" without one.
    public var id: String
    /// What is there already, the oldest first.
    public var lines: [String]
    /// How many lines are in view.
    public var rows: Int
    /// How many it keeps. The oldest go.
    public var most: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Lines that arrive, with the newest in view until somebody scrolls up.
    public init(
        label: String = "",
        id: String = "",
        lines: [String] = [],
        rows: Int = 6,
        most: Int = 500,
        width: ArxWidth = .fill,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.lines = lines
        self.rows = rows
        self.most = most
        self.width = width
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "lines", "rows", "most", "width", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        lines = try from.strings("lines", or: [])
        rows = try from.int("rows", or: 6)
        most = try from.int("most", or: 500)
        width = try from.width("width", or: .fill)
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.lines == other.lines
            && one.rows == other.rows
            && one.most == other.most
            && one.width == other.width
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A name, and what stands across from it.
public struct KeyValue: Equatable, Sendable {
    /// The name.
    public var label: String
    /// What stands across from it. Nothing is read out as not set.
    public var value: String
    /// For set_value. Made from the label if left out.
    public var id: String

    /// A name, and what stands across from it.
    public init(
        label: String = "",
        value: String = "",
        id: String = ""
    ) {
        self.label = label
        self.value = value
        self.id = id
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "value", "id"])
        label = try from.string("label", or: "")
        value = try from.string("value", or: "")
        id = try from.string("id", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.value == other.value
            && one.id == other.id
    }
}

/// Names, and across from each its value.
public struct KeyValuesOptions: ArxOptions {
    public static let component = "key_values"
    /// Above them.
    public var title: String
    /// From top to bottom.
    public var rows: [KeyValue]
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth

    /// Names, and across from each its value.
    public init(
        title: String = "",
        rows: [KeyValue] = [],
        width: ArxWidth = .fill
    ) {
        self.title = title
        self.rows = rows
        self.width = width
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["title", "rows", "width"])
        title = try from.string("title", or: "")
        rows = try from.records("rows", or: []) { try KeyValue(from: $0) }
        width = try from.width("width", or: .fill)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.title == other.title
            && one.rows == other.rows
            && one.width == other.width
    }
}

/// Text whose letters are all equally wide: code, or a key to write down.
public struct CodeBlockOptions: ControlOptions {
    public static let component = "code_block"
    /// Above it.
    public var label: String
    /// Its id. Made from the label if left out, or "code" without one.
    public var id: String
    /// What is in it. A line that is too long goes on in the next row.
    public var text: String
    /// How many rows are in view, and the dial scrolls. 0 is all of them, and then it is no place for the dial.
    public var rows: Int
    /// The number of each line is before it.
    public var numbers: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Text whose letters are all equally wide: code, or a key to write down.
    public init(
        label: String = "",
        id: String = "",
        text: String = "",
        rows: Int = 0,
        numbers: Bool = false,
        width: ArxWidth = .fill,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.text = text
        self.rows = rows
        self.numbers = numbers
        self.width = width
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "text", "rows", "numbers", "width", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        text = try from.string("text", or: "")
        rows = try from.int("rows", or: 0)
        numbers = try from.bool("numbers", or: false)
        width = try from.width("width", or: .fill)
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.text == other.text
            && one.rows == other.rows
            && one.numbers == other.numbers
            && one.width == other.width
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// Several badges beside each other, in as many rows as they need.
public struct BadgeRowOptions: ArxOptions {
    public static let component = "badge_row"
    /// What they are, for who doesn't see it. It isn't drawn.
    public var label: String
    /// From first to last.
    public var badges: [BadgeOptions]
    /// After so many it says how many more there are. 0 shows all.
    public var most: Int
    /// Where a row that isn't full stands.
    public var align: ArxAlign
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth

    /// Several badges beside each other, in as many rows as they need.
    public init(
        label: String = "",
        badges: [BadgeOptions] = [],
        most: Int = 0,
        align: ArxAlign = .left,
        width: ArxWidth = .fill
    ) {
        self.label = label
        self.badges = badges
        self.most = most
        self.align = align
        self.width = width
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "badges", "most", "align", "width"])
        label = try from.string("label", or: "")
        badges = try from.records("badges", or: []) { try BadgeOptions(from: $0) }
        most = try from.int("most", or: 0)
        align = try from.choice("align", or: ArxAlign.left)
        width = try from.width("width", or: .fill)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.badges == other.badges
            && one.most == other.most
            && one.align == other.align
            && one.width == other.width
    }
}

/// A bar in as many parts as there are steps, with the name of the one that is being done.
public struct StepProgressOptions: ArxOptions {
    public static let component = "step_progress"
    /// Their names.
    public var steps: [String]
    /// The one that is being done, from 0. As many as there are: all of them are done.
    public var step: Int
    /// How far along that one is, from 0 to 1.
    public var value: Double
    /// Its colour.
    public var tone: Tone
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth

    /// A bar in as many parts as there are steps, with the name of the one that is being done.
    public init(
        steps: [String] = [],
        step: Int = 0,
        value: Double = 0,
        tone: Tone = .primary,
        width: ArxWidth = .fill
    ) {
        self.steps = steps
        self.step = step
        self.value = value
        self.tone = tone
        self.width = width
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["steps", "step", "value", "tone", "width"])
        steps = try from.strings("steps", or: [])
        step = try from.int("step", or: 0)
        value = try from.number("value", or: 0)
        tone = try from.choice("tone", or: Tone.primary)
        width = try from.width("width", or: .fill)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.steps == other.steps
            && one.step == other.step
            && one.value == other.value
            && one.tone == other.tone
            && one.width == other.width
    }
}

/// A dot with a colour, and a word.
public struct StatusDotOptions: ArxOptions {
    public static let component = "status_dot"
    /// What it means, such as Connected. A colour alone says nothing to many.
    public var text: String
    /// Its colour.
    public var tone: Tone
    /// Only its edge, for what is off or isn't known.
    public var hollow: Bool

    /// A dot with a colour, and a word.
    public init(
        text: String = "",
        tone: Tone = .success,
        hollow: Bool = false
    ) {
        self.text = text
        self.tone = tone
        self.hollow = hollow
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["text", "tone", "hollow"])
        text = try from.string("text", or: "")
        tone = try from.choice("tone", or: Tone.success)
        hollow = try from.bool("hollow", or: false)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.text == other.text
            && one.tone == other.tone
            && one.hollow == other.hollow
    }
}

/// Names of a few places beside each other, one of them chosen; scrolls when there are more than fit.
public struct TabsOptions: ControlOptions {
    public static let component = "tabs"
    /// What is chosen here, for others. It isn't drawn.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// What can be chosen, in order. When they change, what is chosen and where the dial is stay, by their ids: set_choices().
    public var choices: [Choice]
    /// The index of the one that is chosen at first. -1 is none. Given before there are any choices, it counts once there are.
    public var chosen: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person chose one, also if it was the chosen one already.
    public var onChange: (@MainActor (_ index: Int) -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Names of a few places beside each other, one of them chosen; scrolls when there are more than fit.
    public init(
        label: String = "",
        id: String = "",
        choices: [Choice] = [],
        chosen: Int = 0,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ index: Int) -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.choices = choices
        self.chosen = chosen
        self.width = width
        self.onChange = onChange
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "choices", "chosen", "width", "on_change", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        choices = try from.records("choices", or: []) { try Choice(from: $0) }
        chosen = try from.int("chosen", or: 0)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.choices == other.choices
            && one.chosen == other.chosen
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// Which of a few pages this is.
public struct DotsOptions: ArxOptions {
    public static let component = "dots"
    /// How many pages there are. At most nine dots are drawn at once.
    public var count: Int
    /// The index of this one.
    public var now: Int

    /// Which of a few pages this is.
    public init(
        count: Int,
        now: Int = 0
    ) {
        self.count = count
        self.now = now
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["count", "now"])
        count = try from.int("count")
        now = try from.int("now", or: 0)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.count == other.count
            && one.now == other.now
    }
}

/// Pages beside each other to swipe through, with their own dots.
public struct CarouselOptions: ControlOptions {
    public static let component = "carousel"
    /// What the pages are, for others. It isn't drawn.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Pixels. 0 is 240 on a screen of 466 pixels, and as much smaller as the screen is.
    public var height: Int
    /// Called when a person went to another page.
    public var onChange: (@MainActor (_ page: Int) -> Void)?
    /// The index of the page it starts with.
    public var chosen: Int
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Pages beside each other to swipe through, with their own dots.
    public init(
        label: String = "",
        id: String = "",
        width: ArxWidth = .fill,
        height: Int = 0,
        onChange: (@MainActor (_ page: Int) -> Void)? = nil,
        chosen: Int = 0,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.width = width
        self.height = height
        self.onChange = onChange
        self.chosen = chosen
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "width", "height", "on_change", "chosen", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        width = try from.width("width", or: .fill)
        height = try from.int("height", or: 0)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        chosen = try from.int("chosen", or: 0)
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.width == other.width
            && one.height == other.height
            && (one.onChange == nil) == (other.onChange == nil)
            && one.chosen == other.chosen
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// One item of a list or a radial menu.
public struct ListItem: Equatable, Sendable {
    /// Its id. Made from its label if left out, with a number if one above it has that id.
    public var id: String
    /// Its words.
    public var label: String
    /// A second line below the label.
    public var detail: String
    /// Drawn before its words.
    public var icon: ArxIcon?
    /// The colour of its icon. Danger also colours the label.
    public var tone: Tone
    /// Marks it as the one that is chosen now.
    public var chosen: Bool

    /// One item of a list or a radial menu.
    public init(
        id: String = "",
        label: String = "",
        detail: String = "",
        icon: ArxIcon? = nil,
        tone: Tone = .neutral,
        chosen: Bool = false
    ) {
        self.id = id
        self.label = label
        self.detail = detail
        self.icon = icon
        self.tone = tone
        self.chosen = chosen
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["id", "label", "detail", "icon", "tone", "chosen"])
        id = try from.string("id", or: "")
        label = try from.string("label", or: "")
        detail = try from.string("detail", or: "")
        icon = try from.icon("icon")
        tone = try from.choice("tone", or: Tone.neutral)
        chosen = try from.bool("chosen", or: false)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.id == other.id
            && one.label == other.label
            && one.detail == other.detail
            && one.icon == other.icon
            && one.tone == other.tone
            && one.chosen == other.chosen
    }
}

/// A list that fills the screen and turns behind a window in the middle.
public struct ListOptions: ControlOptions {
    public static let component = "list"
    /// Drawn before the first item.
    public var title: String
    /// Its id for others. Made from the title if left out.
    public var id: String
    /// How many items there are.
    public var count: Int
    /// Asked for the item at an index whenever it is needed. Other items are data: call set_count() when they changed.
    public var item: (@MainActor (_ index: Int) -> ListItem)?
    /// The index of the item that is in the window at first.
    public var focused: Int
    /// Called when a person picked one.
    public var onPick: (@MainActor (_ index: Int) -> Void)?
    /// Called when a person moved to another item, without picking it. Not for what the app did.
    public var onFocus: (@MainActor (_ index: Int) -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A list that fills the screen and turns behind a window in the middle.
    public init(
        title: String = "",
        id: String = "",
        count: Int = 0,
        item: (@MainActor (_ index: Int) -> ListItem)? = nil,
        focused: Int = 0,
        onPick: (@MainActor (_ index: Int) -> Void)? = nil,
        onFocus: (@MainActor (_ index: Int) -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.title = title
        self.id = id
        self.count = count
        self.item = item
        self.focused = focused
        self.onPick = onPick
        self.onFocus = onFocus
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["title", "id", "count", "items", "focused", "on_pick", "on_focus", "disabled", "hidden", "learning", "why_disabled"])
        title = try from.string("title", or: "")
        id = try from.string("id", or: "")
        count = try from.count("count", of: "items")
        item = try from.item("items") { try ListItem(from: $0) }
        focused = try from.int("focused", or: 0)
        if try from.isGiven("on_pick") { onPick = { a0 in from.send("on_pick", [ArxValue(a0)]) } } else { onPick = nil }
        if try from.isGiven("on_focus") { onFocus = { a0 in from.send("on_focus", [ArxValue(a0)]) } } else { onFocus = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.title == other.title
            && one.id == other.id
            && one.count == other.count
            && (one.item == nil) == (other.item == nil)
            && one.focused == other.focused
            && (one.onPick == nil) == (other.onPick == nil)
            && (one.onFocus == nil) == (other.onFocus == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A few values that turn behind a window; the one in the middle is chosen.
public struct WheelOptions: ValueOptions {
    public static let component = "wheel"
    /// What is chosen here, for others. It isn't drawn.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// The values. Their ids are made from them. When they change it stays on its value: set_items().
    public var items: [String]
    /// With item: how many there are. Otherwise it follows items.
    public var count: Int
    /// In place of items: asked for the value at an index.
    public var item: (@MainActor (_ index: Int) -> String)?
    /// The ids of the items for others, in their order. Left out: made from their words. For words that are translated, as an id stays the same in every language.
    public var ids: [String]
    /// The index of the one that is chosen at first.
    public var chosen: Int
    /// How many are seen at once.
    public var rows: Int
    /// The first one follows the last.
    public var loops: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person chose another one.
    public var onChange: (@MainActor (_ index: Int) -> Void)?
    /// The id of the item that it is put back to: reset(). Others get it as `default`.
    public var resetTo: String
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A few values that turn behind a window; the one in the middle is chosen.
    public init(
        label: String = "",
        id: String = "",
        items: [String] = [],
        count: Int = 0,
        item: (@MainActor (_ index: Int) -> String)? = nil,
        ids: [String] = [],
        chosen: Int = 0,
        rows: Int = 3,
        loops: Bool = false,
        width: ArxWidth = .natural,
        onChange: (@MainActor (_ index: Int) -> Void)? = nil,
        resetTo: String = "",
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.items = items
        self.count = count
        self.item = item
        self.ids = ids
        self.chosen = chosen
        self.rows = rows
        self.loops = loops
        self.width = width
        self.onChange = onChange
        self.resetTo = resetTo
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "items", "count", "ids", "chosen", "rows", "loops", "width", "on_change", "reset_to", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        items = try from.strings("items", or: [])
        count = try from.int("count", or: 0)
        item = nil
        ids = try from.strings("ids", or: [])
        chosen = try from.int("chosen", or: 0)
        rows = try from.int("rows", or: 3)
        loops = try from.bool("loops", or: false)
        width = try from.width("width", or: .natural)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        resetTo = try from.string("reset_to", or: "")
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.items == other.items
            && one.count == other.count
            && (one.item == nil) == (other.item == nil)
            && one.ids == other.ids
            && one.chosen == other.chosen
            && one.rows == other.rows
            && one.loops == other.loops
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.resetTo == other.resetTo
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// Shows what is chosen, and opens a list to choose another.
public struct SelectOptions: ValueOptions {
    public static let component = "select"
    /// Drawn above what is chosen, and the title of the list.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// What can be chosen, in order. When they change, what is chosen and where the dial is stay, by their ids: set_choices().
    public var choices: [Choice]
    /// The index of the one that is chosen at first. -1 is none. Given before there are any choices, it counts once there are.
    public var chosen: Int
    /// Drawn while nothing is chosen.
    public var hint: String
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person chose another one.
    public var onChange: (@MainActor (_ index: Int) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Shows what is chosen, and opens a list to choose another.
    public init(
        label: String = "",
        id: String = "",
        choices: [Choice] = [],
        chosen: Int = 0,
        hint: String = ArxWords.choose,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ index: Int) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.choices = choices
        self.chosen = chosen
        self.hint = hint
        self.width = width
        self.onChange = onChange
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "choices", "chosen", "hint", "width", "on_change", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        choices = try from.records("choices", or: []) { try Choice(from: $0) }
        chosen = try from.int("chosen", or: 0)
        hint = try from.string("hint", or: ArxWords.choose)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.choices == other.choices
            && one.chosen == other.chosen
            && one.hint == other.hint
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// One thing to do in a menu.
public struct MenuItem: Equatable, Sendable {
    /// Its words.
    public var label: String
    /// Drawn before the words, or alone in a circle.
    public var icon: ArxIcon?
    /// Danger for what can't be undone.
    public var tone: Tone
    /// Called when it was picked.
    public var onPress: (@MainActor () -> Void)?
    /// Its id. Made from its label if left out.
    public var id: String

    /// One thing to do in a menu.
    public init(
        label: String = "",
        icon: ArxIcon? = nil,
        tone: Tone = .neutral,
        onPress: (@MainActor () -> Void)? = nil,
        id: String = ""
    ) {
        self.label = label
        self.icon = icon
        self.tone = tone
        self.onPress = onPress
        self.id = id
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "icon", "tone", "on_press", "id"])
        label = try from.string("label", or: "")
        icon = try from.icon("icon")
        tone = try from.choice("tone", or: Tone.neutral)
        if try from.isGiven("on_press") { onPress = { from.send("on_press", []) } } else { onPress = nil }
        id = try from.string("id", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.icon == other.icon
            && one.tone == other.tone
            && (one.onPress == nil) == (other.onPress == nil)
            && one.id == other.id
    }
}

/// A button that opens a list of things to do.
public struct MenuOptions: ControlOptions {
    public static let component = "menu"
    /// Its words, and the title of the list. "More" to others if left out.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// Alone it is a round button. Three dots if there is neither label nor icon.
    public var icon: ArxIcon?
    /// What can be done, in order.
    public var items: [MenuItem]
    /// Opens them in a circle, which holds up to eight.
    public var radial: Bool
    /// How strongly it is drawn.
    public var variant: Variant
    /// Whether the label is drawn.
    public var showsLabel: Bool
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A button that opens a list of things to do.
    public init(
        label: String = "",
        id: String = "",
        icon: ArxIcon? = nil,
        items: [MenuItem] = [],
        radial: Bool = false,
        variant: Variant = .soft,
        showsLabel: Bool = true,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.icon = icon
        self.items = items
        self.radial = radial
        self.variant = variant
        self.showsLabel = showsLabel
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "icon", "items", "radial", "variant", "shows_label", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        icon = try from.icon("icon")
        items = try from.records("items", or: []) { try MenuItem(from: $0) }
        radial = try from.bool("radial", or: false)
        variant = try from.choice("variant", or: Variant.soft)
        showsLabel = try from.bool("shows_label", or: true)
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.icon == other.icon
            && one.items == other.items
            && one.radial == other.radial
            && one.variant == other.variant
            && one.showsLabel == other.showsLabel
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A few things in a circle, with the name of the focused one in the middle.
public struct RadialOptions: ControlOptions {
    public static let component = "radial"
    /// In the middle until something has the focus.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// What is in the circle, clockwise from the top. Only the first eight are used. Without an icon their initials are drawn.
    public var items: [ListItem]
    /// Pixels across. 0 is the whole screen.
    public var size: Int
    /// A finger that comes down beside its items, in the middle of them or outside, isn't for it, but for what is behind, as if nothing were there. For who puts it into a scene of its own, over something else that takes fingers. What a finger began on stays with it wherever it goes. The dial, keys and others don't notice.
    public var letsThrough: Bool
    /// Called when a person pressed one.
    public var onPick: (@MainActor (_ index: Int) -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A few things in a circle, with the name of the focused one in the middle.
    public init(
        label: String = "",
        id: String = "",
        items: [ListItem] = [],
        size: Int = 0,
        letsThrough: Bool = false,
        onPick: (@MainActor (_ index: Int) -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.items = items
        self.size = size
        self.letsThrough = letsThrough
        self.onPick = onPick
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "items", "size", "lets_through", "on_pick", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        items = try from.records("items", or: []) { try ListItem(from: $0) }
        size = try from.int("size", or: 0)
        letsThrough = try from.bool("lets_through", or: false)
        if try from.isGiven("on_pick") { onPick = { a0 in from.send("on_pick", [ArxValue(a0)]) } } else { onPick = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.items == other.items
            && one.size == other.size
            && one.letsThrough == other.letsThrough
            && (one.onPick == nil) == (other.onPick == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A heading that opens to show what is below it.
public struct AccordionOptions: ControlOptions {
    public static let component = "accordion"
    /// The heading.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// Drawn before the heading.
    public var icon: ArxIcon?
    /// What it hides, unless content() was asked for.
    public var text: String
    /// Whether it is open at first.
    public var open: Bool
    /// Opening it by a tap or the dial closes the ones beside it that say the same.
    public var alone: Bool
    /// Called when a person opened or closed it.
    public var onChange: (@MainActor (_ open: Bool) -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A heading that opens to show what is below it.
    public init(
        label: String = "",
        id: String = "",
        icon: ArxIcon? = nil,
        text: String = "",
        open: Bool = false,
        alone: Bool = true,
        onChange: (@MainActor (_ open: Bool) -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.icon = icon
        self.text = text
        self.open = open
        self.alone = alone
        self.onChange = onChange
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "icon", "text", "open", "alone", "on_change", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        icon = try from.icon("icon")
        text = try from.string("text", or: "")
        open = try from.bool("open", or: false)
        alone = try from.bool("alone", or: true)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.icon == other.icon
            && one.text == other.text
            && one.open == other.open
            && one.alone == other.alone
            && (one.onChange == nil) == (other.onChange == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// Earlier and later pages of something long, and which one it is.
public struct PagerOptions: ControlOptions {
    public static let component = "pager"
    /// For who doesn't see it. Not drawn.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// From 0.
    public var page: Int
    /// How many there are.
    public var count: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// A person went to another one.
    public var onChange: (@MainActor (_ page: Int) -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Earlier and later pages of something long, and which one it is.
    public init(
        label: String = "",
        id: String = "",
        page: Int = 0,
        count: Int = 1,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ page: Int) -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.page = page
        self.count = count
        self.width = width
        self.onChange = onChange
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "page", "count", "width", "on_change", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        page = try from.int("page", or: 0)
        count = try from.int("count", or: 1)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.page == other.page
            && one.count == other.count
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// The few places of an app beside each other, each with its icon over its name.
public struct BottomBarOptions: ControlOptions {
    public static let component = "bottom_bar"
    /// For who doesn't see it. Not drawn.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// From left to right. Three to five are fine, each with an icon.
    public var choices: [Choice]
    /// The number of the one where somebody is, from 0. -1: none.
    public var chosen: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// A person pressed one, also the one where they are.
    public var onChange: (@MainActor (_ index: Int) -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// The few places of an app beside each other, each with its icon over its name.
    public init(
        label: String = "",
        id: String = "",
        choices: [Choice] = [],
        chosen: Int = 0,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ index: Int) -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.choices = choices
        self.chosen = chosen
        self.width = width
        self.onChange = onChange
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "choices", "chosen", "width", "on_change", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        choices = try from.records("choices", or: []) { try Choice(from: $0) }
        chosen = try from.int("chosen", or: 0)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.choices == other.choices
            && one.chosen == other.chosen
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// One row of a tree.
public struct TreeNode: Equatable, Sendable {
    /// Made from the label if left out.
    public var id: String
    /// What it says.
    public var label: String
    /// The id of the one that it is in. Nothing: it is at the top. One whose parent isn't there is left out, with all that is in it.
    public var parent: String
    /// Before its label.
    public var icon: ArxIcon?
    /// At its end, smaller.
    public var detail: String

    /// One row of a tree.
    public init(
        id: String = "",
        label: String = "",
        parent: String = "",
        icon: ArxIcon? = nil,
        detail: String = ""
    ) {
        self.id = id
        self.label = label
        self.parent = parent
        self.icon = icon
        self.detail = detail
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["id", "label", "parent", "icon", "detail"])
        id = try from.string("id", or: "")
        label = try from.string("label", or: "")
        parent = try from.string("parent", or: "")
        icon = try from.icon("icon")
        detail = try from.string("detail", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.id == other.id
            && one.label == other.label
            && one.parent == other.parent
            && one.icon == other.icon
            && one.detail == other.detail
    }
}

/// Rows with levels that open and close.
public struct TreeOptions: ValueOptions {
    public static let component = "tree"
    /// Above it.
    public var label: String
    /// Its id for others. Made from the label if left out, or "tree" without one.
    public var id: String
    /// All of them, in order.
    public var nodes: [TreeNode]
    /// The ids of those that are open.
    public var open: [String]
    /// The id of the one that is chosen.
    public var chosen: String
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person picked another one.
    public var onChange: (@MainActor (_ id: String) -> Void)?
    /// Called when a person opened or closed one.
    public var onOpen: (@MainActor (_ id: String, _ open: Bool) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Rows with levels that open and close.
    public init(
        label: String = "",
        id: String = "",
        nodes: [TreeNode] = [],
        open: [String] = [],
        chosen: String = "",
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ id: String) -> Void)? = nil,
        onOpen: (@MainActor (_ id: String, _ open: Bool) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.nodes = nodes
        self.open = open
        self.chosen = chosen
        self.width = width
        self.onChange = onChange
        self.onOpen = onOpen
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "nodes", "open", "chosen", "width", "on_change", "on_open", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        nodes = try from.records("nodes", or: []) { try TreeNode(from: $0) }
        open = try from.strings("open", or: [])
        chosen = try from.string("chosen", or: "")
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        if try from.isGiven("on_open") { onOpen = { a0, a1 in from.send("on_open", [ArxValue(a0), ArxValue(a1)]) } } else { onOpen = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.nodes == other.nodes
            && one.open == other.open
            && one.chosen == other.chosen
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onOpen == nil) == (other.onOpen == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// One thing that can be in either of two lists.
public struct TransferItem: Equatable, Sendable {
    /// Made from the label if left out.
    public var id: String
    /// What it says.
    public var label: String

    /// One thing that can be in either of two lists.
    public init(
        id: String = "",
        label: String = ""
    ) {
        self.id = id
        self.label = label
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["id", "label"])
        id = try from.string("id", or: "")
        label = try from.string("label", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.id == other.id
            && one.label == other.label
    }
}

/// Two lists, and items that go from the one to the other.
public struct TransferListOptions: ValueOptions {
    public static let component = "transfer_list"
    /// What it is called to others. The lists have their own names above them.
    public var label: String
    /// Its id for others. Made from the label if left out, or "transfer" without one.
    public var id: String
    /// All of them, in the order of the first list.
    public var items: [TransferItem]
    /// The ids of those in the second list, in its order.
    public var chosen: [String]
    /// Over the first list. Left out: the word for available.
    public var availableLabel: String
    /// Over the second. Left out: the word for chosen.
    public var chosenLabel: String
    /// How many can be chosen. 0 is all.
    public var most: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person moved one, with the ids of all that are chosen.
    public var onChange: (@MainActor (_ chosen: [String]) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Two lists, and items that go from the one to the other.
    public init(
        label: String = "",
        id: String = "",
        items: [TransferItem] = [],
        chosen: [String] = [],
        availableLabel: String = "",
        chosenLabel: String = "",
        most: Int = 0,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ chosen: [String]) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.items = items
        self.chosen = chosen
        self.availableLabel = availableLabel
        self.chosenLabel = chosenLabel
        self.most = most
        self.width = width
        self.onChange = onChange
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "items", "chosen", "available_label", "chosen_label", "most", "width", "on_change", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        items = try from.records("items", or: []) { try TransferItem(from: $0) }
        chosen = try from.strings("chosen", or: [])
        availableLabel = try from.string("available_label", or: "")
        chosenLabel = try from.string("chosen_label", or: "")
        most = try from.int("most", or: 0)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.items == other.items
            && one.chosen == other.chosen
            && one.availableLabel == other.availableLabel
            && one.chosenLabel == other.chosenLabel
            && one.most == other.most
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// Short texts that can be added and taken away, each once.
public struct TagFieldOptions: FieldOptions {
    public static let component = "tag_field"
    /// Drawn above them.
    public var label: String
    /// Its id for others. Made from the label if left out, or "tags" without one.
    public var id: String
    /// What is there at first.
    public var tags: [String]
    /// How many there can be. 0 is any number.
    public var most: Int
    /// How many letters one can have. 0 is 40.
    public var maxLength: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person added or took away one, with all of them.
    public var onChange: (@MainActor (_ tags: [String]) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Short texts that can be added and taken away, each once.
    public init(
        label: String = "",
        id: String = "",
        tags: [String] = [],
        most: Int = 0,
        maxLength: Int = 0,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ tags: [String]) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.tags = tags
        self.most = most
        self.maxLength = maxLength
        self.width = width
        self.onChange = onChange
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "tags", "most", "max_length", "width", "on_change", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        tags = try from.strings("tags", or: [])
        most = try from.int("most", or: 0)
        maxLength = try from.int("max_length", or: 0)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.tags == other.tags
            && one.most == other.most
            && one.maxLength == other.maxLength
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A select whose list gets shorter as somebody types.
public struct ComboBoxOptions: ValueOptions {
    public static let component = "combo_box"
    /// What it is called, on the screen and to others.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// What there is to choose from.
    public var choices: [Choice]
    /// The number of the one that is chosen at first, from 0. -1 is none.
    public var chosen: Int
    /// Shown while nothing is chosen.
    public var hint: String
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person chose another one.
    public var onChange: (@MainActor (_ index: Int) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A select whose list gets shorter as somebody types.
    public init(
        label: String = "",
        id: String = "",
        choices: [Choice] = [],
        chosen: Int = -1,
        hint: String = ArxWords.choose,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ index: Int) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.choices = choices
        self.chosen = chosen
        self.hint = hint
        self.width = width
        self.onChange = onChange
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "choices", "chosen", "hint", "width", "on_change", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        choices = try from.records("choices", or: []) { try Choice(from: $0) }
        chosen = try from.int("chosen", or: -1)
        hint = try from.string("hint", or: ArxWords.choose)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.choices == other.choices
            && one.chosen == other.chosen
            && one.hint == other.hint
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// One of the units that a number can be shown in.
public struct ArxUnit: Equatable, Sendable {
    /// Such as °F.
    public var label: String
    /// Made from the label if left out.
    public var id: String
    /// One of these is so many of the first unit.
    public var factor: Double
    /// None of these is so much of the first unit: °F has -17.77778 beside °C.
    public var offset: Double
    /// How far a step goes in this one. 0 is as far as the component's.
    public var step: Double

    /// One of the units that a number can be shown in.
    public init(
        label: String = "",
        id: String = "",
        factor: Double = 1,
        offset: Double = 0,
        step: Double = 0
    ) {
        self.label = label
        self.id = id
        self.factor = factor
        self.offset = offset
        self.step = step
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "factor", "offset", "step"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        factor = try from.number("factor", or: 1)
        offset = try from.number("offset", or: 0)
        step = try from.number("step", or: 0)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.factor == other.factor
            && one.offset == other.offset
            && one.step == other.step
    }
}

/// A number between a minus and a plus, in a unit that can be changed.
public struct StepperOptions: ValueOptions {
    public static let component = "stepper"
    /// Above it.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// What it starts with, in the first unit. Null: nobody knows it. It shows as --, neither the plus nor the minus does anything, and its unit can still be another one. What isn't a number is null as well.
    public var value: Double?
    /// The smallest, in the first unit.
    public var min: Double
    /// The largest, in the first unit.
    public var max: Double
    /// How far a step goes, in what is shown.
    public var step: Double
    /// The first is the app's own, and has the factor 1. None: it is just a number.
    public var units: [ArxUnit]
    /// The id of the one that is shown. Left out: the first.
    public var unit: String
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person changed the value or the unit. The value is always in the first unit, and null while nobody knows it.
    public var onChange: (@MainActor (_ value: Double?, _ unit: String) -> Void)?
    /// As with a slider: others get it as `takes_hold: pickup`.
    public var mustReach: Bool
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A number between a minus and a plus, in a unit that can be changed.
    public init(
        label: String = "",
        id: String = "",
        value: Double? = 0,
        min: Double = 0,
        max: Double = 100,
        step: Double = 1,
        units: [ArxUnit] = [],
        unit: String = "",
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ value: Double?, _ unit: String) -> Void)? = nil,
        mustReach: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.min = min
        self.max = max
        self.step = step
        self.units = units
        self.unit = unit
        self.width = width
        self.onChange = onChange
        self.mustReach = mustReach
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "min", "max", "step", "units", "unit", "width", "on_change", "must_reach", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.number("value") : from.isLeftOut("value") ? 0 : nil
        min = try from.number("min", or: 0)
        max = try from.number("max", or: 100)
        step = try from.number("step", or: 1)
        units = try from.records("units", or: []) { try ArxUnit(from: $0) }
        unit = try from.string("unit", or: "")
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0, a1 in from.send("on_change", [ArxValue(a0), ArxValue(a1)]) } } else { onChange = nil }
        mustReach = try from.bool("must_reach", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.min == other.min
            && one.max == other.max
            && one.step == other.step
            && one.units == other.units
            && one.unit == other.unit
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.mustReach == other.mustReach
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A code to get in, with tries that are counted.
public struct PinPadOptions: ControlOptions {
    public static let component = "pin_pad"
    /// Over the keys, while nothing is entered.
    public var label: String
    /// Its id for others. Made from the label if left out, or "pin" without one.
    public var id: String
    /// How many it has, up to 12.
    public var digits: Int
    /// After so many wrong ones it is locked until the app unlocks it. 0 is never.
    public var tries: Int
    /// Called with the code once all digits are there. Say wrong() or right() then.
    public var onDone: (@MainActor (_ code: String) -> Void)?
    /// Called when the last try was wrong.
    public var onLocked: (@MainActor () -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A code to get in, with tries that are counted.
    public init(
        label: String = "",
        id: String = "",
        digits: Int = 4,
        tries: Int = 0,
        onDone: (@MainActor (_ code: String) -> Void)? = nil,
        onLocked: (@MainActor () -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.digits = digits
        self.tries = tries
        self.onDone = onDone
        self.onLocked = onLocked
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "digits", "tries", "on_done", "on_locked", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        digits = try from.int("digits", or: 4)
        tries = try from.int("tries", or: 0)
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        if try from.isGiven("on_locked") { onLocked = { from.send("on_locked", []) } } else { onLocked = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.digits == other.digits
            && one.tries == other.tries
            && (one.onDone == nil) == (other.onDone == nil)
            && (one.onLocked == nil) == (other.onLocked == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// Two values at once: a point on a square that a finger drags.
public struct PadOptions: ValueOptions, PartsOptions {
    public static let component = "pad"
    /// What it is called.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// To the right.
    public var x: Double
    /// Upwards.
    public var y: Double
    /// At its left edge.
    public var minX: Double
    /// At its right edge.
    public var maxX: Double
    /// At its lower edge.
    public var minY: Double
    /// At its upper edge.
    public var maxY: Double
    /// Of both.
    public var step: Double
    /// Written after both.
    public var unit: String
    /// Pixels across. 0 is 240 on a screen of 466 pixels, and as much smaller as the screen is.
    public var size: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// A person moved it.
    public var onChange: (@MainActor (_ x: Double, _ y: Double) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String
    /// These parts can't be changed now, while the others can. They are dim, the dial passes them by, and neither a finger nor others change them: `enabled` is false, with the reason. The app can still say what they are. While all of it is disabled so are they, each for its own reason if it has one. Everything that isn't in the list can be changed.
    public var disabledParts: [DisabledPart]
    /// This part has the mark of the dial, by the same word as in disabled_parts. For who has the dial itself and a scene of its own, and only draws with this component. The mark is drawn on any stage, also on one without a dial, and is nothing but drawn: the stage's own focus stays where it is, nothing is held, no value changes, and nobody is told. While a part is marked the component draws no other mark. It goes by the part and not by a place of the dial, as one place can be for two parts: x and y, on and amount. Empty, or a part that isn't there: no mark.
    public var markedPart: String
    /// Who has the dial holds that part, so the mark is that of something that is held.
    public var markedPartHeld: Bool
    /// What the app calls these parts, in place of the kit's own words: where the component writes a name, and for who hears it. A part that isn't in it has the kit's word. Ids don't go by it, and neither does the word in disabled_parts and marked_part. An envelope's stage and an xy_field's target can have a `label` of their own: this goes before it.
    public var partNames: [PartName]

    /// Two values at once: a point on a square that a finger drags.
    public init(
        label: String = "",
        id: String = "",
        x: Double = 0,
        y: Double = 0,
        minX: Double = -100,
        maxX: Double = 100,
        minY: Double = -100,
        maxY: Double = 100,
        step: Double = 1,
        unit: String = "",
        size: Int = 0,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ x: Double, _ y: Double) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = "",
        disabledParts: [DisabledPart] = [],
        markedPart: String = "",
        markedPartHeld: Bool = false,
        partNames: [PartName] = []
    ) {
        self.label = label
        self.id = id
        self.x = x
        self.y = y
        self.minX = minX
        self.maxX = maxX
        self.minY = minY
        self.maxY = maxY
        self.step = step
        self.unit = unit
        self.size = size
        self.width = width
        self.onChange = onChange
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
        self.disabledParts = disabledParts
        self.markedPart = markedPart
        self.markedPartHeld = markedPartHeld
        self.partNames = partNames
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "x", "y", "min_x", "max_x", "min_y", "max_y", "step", "unit", "size", "width", "on_change", "changed", "now", "disabled", "hidden", "learning", "why_disabled", "disabled_parts", "marked_part", "marked_part_held", "part_names"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        x = try from.number("x", or: 0)
        y = try from.number("y", or: 0)
        minX = try from.number("min_x", or: -100)
        maxX = try from.number("max_x", or: 100)
        minY = try from.number("min_y", or: -100)
        maxY = try from.number("max_y", or: 100)
        step = try from.number("step", or: 1)
        unit = try from.string("unit", or: "")
        size = try from.int("size", or: 0)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0, a1 in from.send("on_change", [ArxValue(a0), ArxValue(a1)]) } } else { onChange = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
        disabledParts = try from.records("disabled_parts", or: []) { try DisabledPart(from: $0) }
        markedPart = try from.string("marked_part", or: "")
        markedPartHeld = try from.bool("marked_part_held", or: false)
        partNames = try from.records("part_names", or: []) { try PartName(from: $0) }
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.x == other.x
            && one.y == other.y
            && one.minX == other.minX
            && one.maxX == other.maxX
            && one.minY == other.minY
            && one.maxY == other.maxY
            && one.step == other.step
            && one.unit == other.unit
            && one.size == other.size
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
            && one.disabledParts == other.disabledParts
            && one.markedPart == other.markedPart
            && one.markedPartHeld == other.markedPartHeld
            && one.partNames == other.partNames
    }
}

/// Items in an order that a person changes.
public struct ReorderListOptions: ValueOptions {
    public static let component = "reorder_list"
    /// What it is called.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// In their order. Give each an id of its own: on_change tells only those, and one that is made from a label changes with the language.
    public var items: [Choice]
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// A person moved one.
    public var onChange: (@MainActor (_ ids: [String]) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Items in an order that a person changes.
    public init(
        label: String = "",
        id: String = "",
        items: [Choice] = [],
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ ids: [String]) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.items = items
        self.width = width
        self.onChange = onChange
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "items", "width", "on_change", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        items = try from.records("items", or: []) { try Choice(from: $0) }
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.items == other.items
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// One answer of a dialog.
public struct DialogButton: Equatable, Sendable {
    /// Its words.
    public var label: String
    /// Danger for what can't be undone.
    public var tone: Tone
    /// Called when it was pressed. The dialog is closed by then.
    public var onPress: (@MainActor () -> Void)?
    /// Its id. Made from its label if left out.
    public var id: String

    /// One answer of a dialog.
    public init(
        label: String = "",
        tone: Tone = .primary,
        onPress: (@MainActor () -> Void)? = nil,
        id: String = ""
    ) {
        self.label = label
        self.tone = tone
        self.onPress = onPress
        self.id = id
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "tone", "on_press", "id"])
        label = try from.string("label", or: "")
        tone = try from.choice("tone", or: Tone.primary)
        if try from.isGiven("on_press") { onPress = { from.send("on_press", []) } } else { onPress = nil }
        id = try from.string("id", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.tone == other.tone
            && (one.onPress == nil) == (other.onPress == nil)
            && one.id == other.id
    }
}

/// A question over the screen, with its answers as buttons.
public struct DialogOptions: ArxOptions {
    public static let component = "dialog"
    /// The question.
    public var title: String
    /// What there is to know about it.
    public var text: String
    /// Its id as a context.
    public var id: String
    /// Drawn above the title, if there is room.
    public var icon: ArxIcon?
    /// The colour of the icon.
    public var tone: Tone
    /// The answers. The last one is the one to press, unless it is dangerous.
    public var buttons: [DialogButton]
    /// Whether a tap beside it or back closes it.
    public var canLeave: Bool
    /// Called once it was closed, however that happened.
    public var onClosed: (@MainActor () -> Void)?

    /// A question over the screen, with its answers as buttons.
    public init(
        title: String = "",
        text: String = "",
        id: String = "dialog",
        icon: ArxIcon? = nil,
        tone: Tone = .primary,
        buttons: [DialogButton] = [],
        canLeave: Bool = true,
        onClosed: (@MainActor () -> Void)? = nil
    ) {
        self.title = title
        self.text = text
        self.id = id
        self.icon = icon
        self.tone = tone
        self.buttons = buttons
        self.canLeave = canLeave
        self.onClosed = onClosed
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["title", "text", "id", "icon", "tone", "buttons", "can_leave", "on_closed"])
        title = try from.string("title", or: "")
        text = try from.string("text", or: "")
        id = try from.string("id", or: "dialog")
        icon = try from.icon("icon")
        tone = try from.choice("tone", or: Tone.primary)
        buttons = try from.records("buttons", or: []) { try DialogButton(from: $0) }
        canLeave = try from.bool("can_leave", or: true)
        if try from.isGiven("on_closed") { onClosed = { from.send("on_closed", []) } } else { onClosed = nil }
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.title == other.title
            && one.text == other.text
            && one.id == other.id
            && one.icon == other.icon
            && one.tone == other.tone
            && one.buttons == other.buttons
            && one.canLeave == other.canLeave
            && (one.onClosed == nil) == (other.onClosed == nil)
    }
}

/// Comes in from the bottom, with room for controls.
public struct SheetOptions: ArxOptions {
    public static let component = "sheet"
    /// Drawn at its top.
    public var title: String
    /// Its id as a context.
    public var id: String
    /// Pixels. 0 is 86% of a round screen, 76% of any other, and all of a tiny one.
    public var height: Int
    /// For a few things: in its middle, and nothing scrolls as long as they fit.
    public var centered: Bool
    /// Called once it was closed, however that happened.
    public var onClosed: (@MainActor () -> Void)?

    /// Comes in from the bottom, with room for controls.
    public init(
        title: String = "",
        id: String = "sheet",
        height: Int = 0,
        centered: Bool = false,
        onClosed: (@MainActor () -> Void)? = nil
    ) {
        self.title = title
        self.id = id
        self.height = height
        self.centered = centered
        self.onClosed = onClosed
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["title", "id", "height", "centered", "on_closed"])
        title = try from.string("title", or: "")
        id = try from.string("id", or: "sheet")
        height = try from.int("height", or: 0)
        centered = try from.bool("centered", or: false)
        if try from.isGiven("on_closed") { onClosed = { from.send("on_closed", []) } } else { onClosed = nil }
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.title == other.title
            && one.id == other.id
            && one.height == other.height
            && one.centered == other.centered
            && (one.onClosed == nil) == (other.onClosed == nil)
    }
}

/// A small card above or below the component it is about.
public struct PopoverOptions: ArxOptions {
    public static let component = "popover"
    /// What it is about.
    public var about: Component
    /// Pixels. 0 is 290 on a screen of 466 pixels, and as much smaller as the screen is.
    public var width: Int
    /// Called once it was closed, however that happened.
    public var onClosed: (@MainActor () -> Void)?

    /// A small card above or below the component it is about.
    public init(
        about: Component,
        width: Int = 0,
        onClosed: (@MainActor () -> Void)? = nil
    ) {
        self.about = about
        self.width = width
        self.onClosed = onClosed
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["about", "width", "on_closed"])
        about = try from.component("about")
        width = try from.int("width", or: 0)
        if try from.isGiven("on_closed") { onClosed = { from.send("on_closed", []) } } else { onClosed = nil }
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.about === other.about
            && one.width == other.width
            && (one.onClosed == nil) == (other.onClosed == nil)
    }
}

/// The list that select and menu open, over the whole screen.
public struct ChooserOptions: ArxOptions {
    public static let component = "chooser"
    /// Its id as a context, or "chooser" without one.
    public var id: String
    /// The id of the affordance that opened it for its own use.
    public var owner: String
    /// What to choose from. Its id isn't used. on_pick is called once it is closed.
    public var list: ListOptions
    /// In a circle in place of a list.
    public var radial: Bool
    /// Called once it was closed, however that happened.
    public var onClosed: (@MainActor () -> Void)?

    /// The list that select and menu open, over the whole screen.
    public init(
        id: String = "",
        owner: String = "",
        list: ListOptions = .init(),
        radial: Bool = false,
        onClosed: (@MainActor () -> Void)? = nil
    ) {
        self.id = id
        self.owner = owner
        self.list = list
        self.radial = radial
        self.onClosed = onClosed
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["id", "owner", "list", "radial", "on_closed"])
        id = try from.string("id", or: "")
        owner = try from.string("owner", or: "")
        list = try ListOptions(from: from.options("list"))
        radial = try from.bool("radial", or: false)
        if try from.isGiven("on_closed") { onClosed = { from.send("on_closed", []) } } else { onClosed = nil }
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.id == other.id
            && one.owner == other.owner
            && one.list == other.list
            && one.radial == other.radial
            && (one.onClosed == nil) == (other.onClosed == nil)
    }
}

/// Says something at the top, and goes away by itself.
public struct ToastOptions: ArxOptions {
    public static let component = "toast"
    /// What it says, in at most two lines.
    public var text: String
    /// While this is the same it is the same toast, also when it says something else. Made from the action if left out, and then it keeps that when it gets another one.
    public var id: String
    /// Left out, it is one that fits the tone, or none if that is neutral.
    public var icon: ArxIcon?
    /// What kind of news it is, as the colour of the icon.
    public var tone: Tone
    /// Something to do about it, such as "Undo".
    public var action: String
    /// Called when that was pressed.
    public var onAction: (@MainActor () -> Void)?
    /// How long it stays, in milliseconds. With the focus it stays longer.
    public var ms: Int

    /// Says something at the top, and goes away by itself.
    public init(
        text: String = "",
        id: String = "",
        icon: ArxIcon? = nil,
        tone: Tone = .neutral,
        action: String = "",
        onAction: (@MainActor () -> Void)? = nil,
        ms: Int = 3500
    ) {
        self.text = text
        self.id = id
        self.icon = icon
        self.tone = tone
        self.action = action
        self.onAction = onAction
        self.ms = ms
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["text", "id", "icon", "tone", "action", "on_action", "ms"])
        text = try from.string("text", or: "")
        id = try from.string("id", or: "")
        icon = try from.icon("icon")
        tone = try from.choice("tone", or: Tone.neutral)
        action = try from.string("action", or: "")
        if try from.isGiven("on_action") { onAction = { from.send("on_action", []) } } else { onAction = nil }
        ms = try from.int("ms", or: 3500)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.text == other.text
            && one.id == other.id
            && one.icon == other.icon
            && one.tone == other.tone
            && one.action == other.action
            && (one.onAction == nil) == (other.onAction == nil)
            && one.ms == other.ms
    }
}

/// A few words about a control, for a moment.
public struct HintOptions: ArxOptions {
    public static let component = "hint"
    /// What it is about.
    public var about: Component
    /// The words, in one line.
    public var text: String
    /// How long it stays, in milliseconds.
    public var ms: Int

    /// A few words about a control, for a moment.
    public init(
        about: Component,
        text: String,
        ms: Int = 2500
    ) {
        self.about = about
        self.text = text
        self.ms = ms
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["about", "text", "ms"])
        about = try from.component("about")
        text = try from.string("text")
        ms = try from.int("ms", or: 2500)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.about === other.about
            && one.text == other.text
            && one.ms == other.ms
    }
}

/// The places of an app, from the side.
public struct DrawerOptions: ArxOptions {
    public static let component = "drawer"
    /// Above them.
    public var title: String
    /// The id of its context for others.
    public var id: String
    /// From top to bottom.
    public var choices: [Choice]
    /// The number of the one where somebody is, from 0. -1: none.
    public var chosen: Int
    /// Where it comes from.
    public var side: DrawerSide
    /// A person went to one, also to the one where they are. It is closed already then.
    public var onChange: (@MainActor (_ index: Int) -> Void)?
    /// It was closed, whatever closed it.
    public var onClosed: (@MainActor () -> Void)?

    /// The places of an app, from the side.
    public init(
        title: String = "",
        id: String = "drawer",
        choices: [Choice] = [],
        chosen: Int = -1,
        side: DrawerSide = .left,
        onChange: (@MainActor (_ index: Int) -> Void)? = nil,
        onClosed: (@MainActor () -> Void)? = nil
    ) {
        self.title = title
        self.id = id
        self.choices = choices
        self.chosen = chosen
        self.side = side
        self.onChange = onChange
        self.onClosed = onClosed
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["title", "id", "choices", "chosen", "side", "on_change", "on_closed"])
        title = try from.string("title", or: "")
        id = try from.string("id", or: "drawer")
        choices = try from.records("choices", or: []) { try Choice(from: $0) }
        chosen = try from.int("chosen", or: -1)
        side = try from.choice("side", or: DrawerSide.left)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        if try from.isGiven("on_closed") { onClosed = { from.send("on_closed", []) } } else { onClosed = nil }
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.title == other.title
            && one.id == other.id
            && one.choices == other.choices
            && one.chosen == other.chosen
            && one.side == other.side
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onClosed == nil) == (other.onClosed == nil)
    }
}

/// Digits to enter a code, in a grid that fits a circle.
public struct KeypadOptions: ControlOptions {
    public static let component = "keypad"
    /// Drawn above the keys until something was entered.
    public var label: String
    /// Its id for others. Made from the label if left out, or "keypad" without one.
    public var id: String
    /// It is done after so many. 0 is any number of them up to 32, and adds a key to finish.
    public var digits: Int
    /// Dots in place of the digits.
    public var secret: Bool
    /// Called with what was entered. Then it is cleared.
    public var onDone: (@MainActor (_ code: String) -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Digits to enter a code, in a grid that fits a circle.
    public init(
        label: String = "",
        id: String = "",
        digits: Int = 4,
        secret: Bool = true,
        onDone: (@MainActor (_ code: String) -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.digits = digits
        self.secret = secret
        self.onDone = onDone
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "digits", "secret", "on_done", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        digits = try from.int("digits", or: 4)
        secret = try from.bool("secret", or: true)
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.digits == other.digits
            && one.secret == other.secret
            && (one.onDone == nil) == (other.onDone == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// Hours and minutes on two wheels, and the seconds on a third if there are some.
public struct TimePickerOptions: ValueOptions, PartsOptions {
    public static let component = "time_picker"
    /// What the time is for, for others. It isn't drawn.
    public var label: String
    /// Its id for others. Made from the label if left out, or "time" without one.
    public var id: String
    /// From 0 to 23.
    public var hour: Int
    /// From 0 to 59, moved down to a step.
    public var minute: Int
    /// What a step of the minutes is.
    public var step: Int
    /// Shows 1 to 12 with AM and PM.
    public var twelve: Bool
    /// From 0 to 59, on a third wheel. Null: the time has no seconds, there is no wheel for them, and nobody is told of any. So a time with seconds is never shown as one without: who has such a time gives them.
    public var second: Int?
    /// Called when a person set another hour or minute.
    public var onChange: (@MainActor (_ hour: Int, _ minute: Int) -> Void)?
    /// Called when a person set another time that has seconds: also where only those are others, and after on_change where the hour or the minute is. Without `second` it isn't called.
    public var onTime: (@MainActor (_ hour: Int, _ minute: Int, _ second: Int) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String
    /// These parts can't be changed now, while the others can. They are dim, the dial passes them by, and neither a finger nor others change them: `enabled` is false, with the reason. The app can still say what they are. While all of it is disabled so are they, each for its own reason if it has one. Everything that isn't in the list can be changed.
    public var disabledParts: [DisabledPart]
    /// This part has the mark of the dial, by the same word as in disabled_parts. For who has the dial itself and a scene of its own, and only draws with this component. The mark is drawn on any stage, also on one without a dial, and is nothing but drawn: the stage's own focus stays where it is, nothing is held, no value changes, and nobody is told. While a part is marked the component draws no other mark. It goes by the part and not by a place of the dial, as one place can be for two parts: x and y, on and amount. Empty, or a part that isn't there: no mark.
    public var markedPart: String
    /// Who has the dial holds that part, so the mark is that of something that is held.
    public var markedPartHeld: Bool
    /// What the app calls these parts, in place of the kit's own words: where the component writes a name, and for who hears it. A part that isn't in it has the kit's word. Ids don't go by it, and neither does the word in disabled_parts and marked_part. An envelope's stage and an xy_field's target can have a `label` of their own: this goes before it.
    public var partNames: [PartName]

    /// Hours and minutes on two wheels, and the seconds on a third if there are some.
    public init(
        label: String = "",
        id: String = "",
        hour: Int = 0,
        minute: Int = 0,
        step: Int = 1,
        twelve: Bool = false,
        second: Int? = nil,
        onChange: (@MainActor (_ hour: Int, _ minute: Int) -> Void)? = nil,
        onTime: (@MainActor (_ hour: Int, _ minute: Int, _ second: Int) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = "",
        disabledParts: [DisabledPart] = [],
        markedPart: String = "",
        markedPartHeld: Bool = false,
        partNames: [PartName] = []
    ) {
        self.label = label
        self.id = id
        self.hour = hour
        self.minute = minute
        self.step = step
        self.twelve = twelve
        self.second = second
        self.onChange = onChange
        self.onTime = onTime
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
        self.disabledParts = disabledParts
        self.markedPart = markedPart
        self.markedPartHeld = markedPartHeld
        self.partNames = partNames
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "hour", "minute", "step", "twelve", "second", "on_change", "on_time", "changed", "now", "disabled", "hidden", "learning", "why_disabled", "disabled_parts", "marked_part", "marked_part_held", "part_names"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        hour = try from.int("hour", or: 0)
        minute = try from.int("minute", or: 0)
        step = try from.int("step", or: 1)
        twelve = try from.bool("twelve", or: false)
        second = try from.given("second") ? from.int("second") : nil
        if try from.isGiven("on_change") { onChange = { a0, a1 in from.send("on_change", [ArxValue(a0), ArxValue(a1)]) } } else { onChange = nil }
        if try from.isGiven("on_time") { onTime = { a0, a1, a2 in from.send("on_time", [ArxValue(a0), ArxValue(a1), ArxValue(a2)]) } } else { onTime = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
        disabledParts = try from.records("disabled_parts", or: []) { try DisabledPart(from: $0) }
        markedPart = try from.string("marked_part", or: "")
        markedPartHeld = try from.bool("marked_part_held", or: false)
        partNames = try from.records("part_names", or: []) { try PartName(from: $0) }
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.hour == other.hour
            && one.minute == other.minute
            && one.step == other.step
            && one.twelve == other.twelve
            && one.second == other.second
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onTime == nil) == (other.onTime == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
            && one.disabledParts == other.disabledParts
            && one.markedPart == other.markedPart
            && one.markedPartHeld == other.markedPartHeld
            && one.partNames == other.partNames
    }
}

/// A colour by its hue and how light it is, and if wanted by its saturation and alpha, as a ring, a square or sliders.
public struct ColorPickerOptions: ValueOptions, PartsOptions {
    public static let component = "color_picker"
    /// Drawn in the middle.
    public var label: String
    /// Its id for others. Made from the label if left out, or "color" without one.
    public var id: String
    /// From 0 to 359.
    public var hue: Int
    /// 0 is black, 50 the pure colour, 100 white.
    public var light: Int
    /// Pixels across. 0 is as large as the screen allows.
    public var size: Int
    /// Called when a person set another colour, with what it is made of. Hue in degrees, the others in percent, always of HSL. The colour is written in capitals, #3D9BFF, as everything of type color is.
    public var onChange: (@MainActor (_ rgb: ArxRGB, _ hue: Int, _ saturation: Int, _ light: Int, _ alpha: Int) -> Void)?
    /// 0 to 100, of HSL. -1 is 100, and then a ring doesn't ask for it. The other layouts always do.
    public var saturation: Int
    /// Percent. -1 is opaque, and then it doesn't ask for it.
    public var alpha: Int
    /// ring: the hue around, the others on arcs in it. square: saturation and value on a square, with a bar for the hue beside it and one for alpha. sliders: a track for each.
    public var layout: PickerLayout
    /// Nothing is written in the middle of the ring, neither its name nor what the dial changes: only the colour is there. For who writes that beside it. The other layouts have no middle. Without it a name that has no room there as a whole, in one line or two, isn't written.
    public var emptyMiddle: Bool
    /// Called after on_change, with the alpha channel: 0xRRGGBBAA.
    public var onRgba: (@MainActor (_ rgba: Int) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String
    /// These parts can't be changed now, while the others can. They are dim, the dial passes them by, and neither a finger nor others change them: `enabled` is false, with the reason. The app can still say what they are. While all of it is disabled so are they, each for its own reason if it has one. Everything that isn't in the list can be changed.
    public var disabledParts: [DisabledPart]
    /// This part has the mark of the dial, by the same word as in disabled_parts. For who has the dial itself and a scene of its own, and only draws with this component. The mark is drawn on any stage, also on one without a dial, and is nothing but drawn: the stage's own focus stays where it is, nothing is held, no value changes, and nobody is told. While a part is marked the component draws no other mark. It goes by the part and not by a place of the dial, as one place can be for two parts: x and y, on and amount. Empty, or a part that isn't there: no mark.
    public var markedPart: String
    /// Who has the dial holds that part, so the mark is that of something that is held.
    public var markedPartHeld: Bool
    /// What the app calls these parts, in place of the kit's own words: where the component writes a name, and for who hears it. A part that isn't in it has the kit's word. Ids don't go by it, and neither does the word in disabled_parts and marked_part. An envelope's stage and an xy_field's target can have a `label` of their own: this goes before it.
    public var partNames: [PartName]

    /// A colour by its hue and how light it is, and if wanted by its saturation and alpha, as a ring, a square or sliders.
    public init(
        label: String = "",
        id: String = "",
        hue: Int = 0,
        light: Int = 50,
        size: Int = 0,
        onChange: (@MainActor (_ rgb: ArxRGB, _ hue: Int, _ saturation: Int, _ light: Int, _ alpha: Int) -> Void)? = nil,
        saturation: Int = -1,
        alpha: Int = -1,
        layout: PickerLayout = .ring,
        emptyMiddle: Bool = false,
        onRgba: (@MainActor (_ rgba: Int) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = "",
        disabledParts: [DisabledPart] = [],
        markedPart: String = "",
        markedPartHeld: Bool = false,
        partNames: [PartName] = []
    ) {
        self.label = label
        self.id = id
        self.hue = hue
        self.light = light
        self.size = size
        self.onChange = onChange
        self.saturation = saturation
        self.alpha = alpha
        self.layout = layout
        self.emptyMiddle = emptyMiddle
        self.onRgba = onRgba
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
        self.disabledParts = disabledParts
        self.markedPart = markedPart
        self.markedPartHeld = markedPartHeld
        self.partNames = partNames
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "hue", "light", "size", "on_change", "saturation", "alpha", "layout", "empty_middle", "on_rgba", "changed", "now", "disabled", "hidden", "learning", "why_disabled", "disabled_parts", "marked_part", "marked_part_held", "part_names"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        hue = try from.int("hue", or: 0)
        light = try from.int("light", or: 50)
        size = try from.int("size", or: 0)
        if try from.isGiven("on_change") { onChange = { a0, a1, a2, a3, a4 in from.send("on_change", [ArxValue(a0), ArxValue(a1), ArxValue(a2), ArxValue(a3), ArxValue(a4)]) } } else { onChange = nil }
        saturation = try from.int("saturation", or: -1)
        alpha = try from.int("alpha", or: -1)
        layout = try from.choice("layout", or: PickerLayout.ring)
        emptyMiddle = try from.bool("empty_middle", or: false)
        if try from.isGiven("on_rgba") { onRgba = { a0 in from.send("on_rgba", [ArxValue(a0)]) } } else { onRgba = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
        disabledParts = try from.records("disabled_parts", or: []) { try DisabledPart(from: $0) }
        markedPart = try from.string("marked_part", or: "")
        markedPartHeld = try from.bool("marked_part_held", or: false)
        partNames = try from.records("part_names", or: []) { try PartName(from: $0) }
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.hue == other.hue
            && one.light == other.light
            && one.size == other.size
            && (one.onChange == nil) == (other.onChange == nil)
            && one.saturation == other.saturation
            && one.alpha == other.alpha
            && one.layout == other.layout
            && one.emptyMiddle == other.emptyMiddle
            && (one.onRgba == nil) == (other.onRgba == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
            && one.disabledParts == other.disabledParts
            && one.markedPart == other.markedPart
            && one.markedPartHeld == other.markedPartHeld
            && one.partNames == other.partNames
    }
}

/// One month, with one of its days chosen.
public struct CalendarOptions: ValueOptions {
    public static let component = "calendar"
    /// What the day is for, for others. It isn't drawn.
    public var label: String
    /// Its id for others. Made from the label if left out, or "calendar" without one.
    public var id: String
    /// The day that is chosen at first. In C++ a year, a month and a day. One that doesn't exist becomes the nearest that does. The empty text: there is none, if `allow_empty` says that there may be none. Null: nobody knows it. No day has the mark of the chosen one then.
    public var date: FieldDate?
    /// There may be none: the empty text is a value like any other then. In the last row, where no day ever is, there is a place that says so at once, by a dial and by a finger, as long as there is something.
    public var allowEmpty: Bool
    /// The first day that will do. Those before it are faint and can't be chosen, and others don't get them. Left out: 1 January of the year 1.
    public var first: String
    /// The last day that will do. Left out: 31 December 9999.
    public var last: String
    /// The day that a hand begins with while there is none, and whose month is seen then. The calendar doesn't know what day it is. Left out: 1 January 2000.
    public var today: String
    /// What a week starts with: 0 is Sunday, 1 Monday.
    public var firstWeekday: Int
    /// Twelve names. English if left out.
    public var months: [String]
    /// Seven short names, from Sunday. English if left out.
    public var weekdays: [String]
    /// Asked whether a day gets a dot, for something that is on it.
    public var marked: (@MainActor (_ day: ArxDate) -> Bool)?
    /// Called when a person chose another day.
    public var onChange: (@MainActor (_ day: FieldDate) -> Void)?
    /// Called once the focus leaves all of it and the day is another than when it came. Also when somebody else gives a whole day. Not when a day is tapped or a wheel rests, as another may follow. on_change is called as before.
    public var onDone: (@MainActor (_ day: FieldDate) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// One month, with one of its days chosen.
    public init(
        label: String = "",
        id: String = "",
        date: FieldDate? = .day(ArxDate(year: 2000, month: 1, day: 1)),
        allowEmpty: Bool = false,
        first: String = "",
        last: String = "",
        today: String = "",
        firstWeekday: Int = 1,
        months: [String] = [],
        weekdays: [String] = [],
        marked: (@MainActor (_ day: ArxDate) -> Bool)? = nil,
        onChange: (@MainActor (_ day: FieldDate) -> Void)? = nil,
        onDone: (@MainActor (_ day: FieldDate) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.date = date
        self.allowEmpty = allowEmpty
        self.first = first
        self.last = last
        self.today = today
        self.firstWeekday = firstWeekday
        self.months = months
        self.weekdays = weekdays
        self.marked = marked
        self.onChange = onChange
        self.onDone = onDone
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "date", "allow_empty", "first", "last", "today", "first_weekday", "months", "weekdays", "marked", "on_change", "on_done", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        date = try from.isLeftOut("date") ? .day(ArxDate(year: 2000, month: 1, day: 1)) : from.dayOrNone("date")
        allowEmpty = try from.bool("allow_empty", or: false)
        first = try from.string("first", or: "")
        last = try from.string("last", or: "")
        today = try from.string("today", or: "")
        firstWeekday = try from.int("first_weekday", or: 1)
        months = try from.strings("months", or: [])
        weekdays = try from.strings("weekdays", or: [])
        marked = try from.days("marked")
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.date == other.date
            && one.allowEmpty == other.allowEmpty
            && one.first == other.first
            && one.last == other.last
            && one.today == other.today
            && one.firstWeekday == other.firstWeekday
            && one.months == other.months
            && one.weekdays == other.weekdays
            && (one.marked == nil) == (other.marked == nil)
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A date in three parts: day, month and year.
public struct DateFieldOptions: MaybeEmptyOptions {
    public static let component = "date_field"
    /// Drawn above the box.
    public var label: String
    /// Its id for others. Made from the label if left out, or "date" without one.
    public var id: String
    /// What it starts with, such as 2026-12-28. Left out it is 1 January 2000, or empty if it may be. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing.
    public var value: String?
    /// How it is shown and typed: 28.12.2026, 12/28/2026 or 2026-12-28. The value is always written like the last.
    public var order: DateOrder
    /// The first date that will do. With `last`, years are turned from the one to the other.
    public var first: String
    /// The last one.
    public var last: String
    /// What an empty one begins with once somebody turns or types. The field doesn't know what day it is. Left out: `first` if there is a `last` too, or else 1 January 2000.
    public var today: String
    /// There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do.
    public var allowEmpty: Bool
    /// Says the number of the week as well, across from the label.
    public var week: Bool
    /// The day that weeks begin with, for that number: 0 is Sunday, 1 Monday. From Monday they are counted as ISO 8601 does; from another day the week with 1 January is the first.
    public var firstWeekday: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person changed it.
    public var onChange: (@MainActor (_ text: String, _ valid: Bool) -> Void)?
    /// Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one.
    public var onDone: (@MainActor (_ text: String) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A date in three parts: day, month and year.
    public init(
        label: String = "",
        id: String = "",
        value: String? = "",
        order: DateOrder = .dayMonthYear,
        first: String = "",
        last: String = "",
        today: String = "",
        allowEmpty: Bool = false,
        week: Bool = false,
        firstWeekday: Int = 1,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ text: String, _ valid: Bool) -> Void)? = nil,
        onDone: (@MainActor (_ text: String) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.order = order
        self.first = first
        self.last = last
        self.today = today
        self.allowEmpty = allowEmpty
        self.week = week
        self.firstWeekday = firstWeekday
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "order", "first", "last", "today", "allow_empty", "week", "first_weekday", "width", "on_change", "on_done", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.string("value") : from.isLeftOut("value") ? "" : nil
        order = try from.choice("order", or: DateOrder.dayMonthYear)
        first = try from.string("first", or: "")
        last = try from.string("last", or: "")
        today = try from.string("today", or: "")
        allowEmpty = try from.bool("allow_empty", or: false)
        week = try from.bool("week", or: false)
        firstWeekday = try from.int("first_weekday", or: 1)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0, a1 in from.send("on_change", [ArxValue(a0), ArxValue(a1)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.order == other.order
            && one.first == other.first
            && one.last == other.last
            && one.today == other.today
            && one.allowEmpty == other.allowEmpty
            && one.week == other.week
            && one.firstWeekday == other.firstWeekday
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// From one date until another, both of them in it.
public struct DateRangeOptions: MaybeEmptyOptions {
    public static let component = "date_range"
    /// Drawn above the box.
    public var label: String
    /// Its id for others. Made from the label if left out, or "dates" without one.
    public var id: String
    /// What it starts with: 2026-12-24/2026-12-31. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing.
    public var value: String?
    /// How it is shown and typed: 28.12.2026, 12/28/2026 or 2026-12-28. The value is always written like the last.
    public var order: DateOrder
    /// The first date that will do, for both. With `last`, years are turned from the one to the other.
    public var first: String
    /// The last one, for both.
    public var last: String
    /// What an empty one begins with once somebody turns or types. The field doesn't know what day it is. Left out: `first` if there is a `last` too, or else 1 January 2000.
    public var today: String
    /// There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do.
    public var allowEmpty: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person changed one of them.
    public var onChange: (@MainActor (_ text: String, _ valid: Bool) -> Void)?
    /// Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one.
    public var onDone: (@MainActor (_ text: String) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// From one date until another, both of them in it.
    public init(
        label: String = "",
        id: String = "",
        value: String? = "",
        order: DateOrder = .dayMonthYear,
        first: String = "",
        last: String = "",
        today: String = "",
        allowEmpty: Bool = false,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ text: String, _ valid: Bool) -> Void)? = nil,
        onDone: (@MainActor (_ text: String) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.order = order
        self.first = first
        self.last = last
        self.today = today
        self.allowEmpty = allowEmpty
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "order", "first", "last", "today", "allow_empty", "width", "on_change", "on_done", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.string("value") : from.isLeftOut("value") ? "" : nil
        order = try from.choice("order", or: DateOrder.dayMonthYear)
        first = try from.string("first", or: "")
        last = try from.string("last", or: "")
        today = try from.string("today", or: "")
        allowEmpty = try from.bool("allow_empty", or: false)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0, a1 in from.send("on_change", [ArxValue(a0), ArxValue(a1)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.order == other.order
            && one.first == other.first
            && one.last == other.last
            && one.today == other.today
            && one.allowEmpty == other.allowEmpty
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A time of a day in parts: hours and minutes, and seconds if it has some. time_picker has the same as wheels.
public struct TimeFieldOptions: MaybeEmptyOptions {
    public static let component = "time_field"
    /// Drawn above the box.
    public var label: String
    /// Its id for others. Made from the label if left out, or "time" without one.
    public var id: String
    /// What it starts with: 06:45, or 06:45:30, from 00:00 to 23:59:59, whatever `twelve` says. Seconds that it has stay, with a part for them. With `step` 1 one without seconds isn't a time, as nobody said that it is on the minute. Empty, or no time: none if there may be none, or else `first`, or midnight. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing.
    public var value: String?
    /// There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do.
    public var allowEmpty: Bool
    /// In seconds. 60: whole minutes, without a part for seconds unless the value has some. 1: with one. Others aren't there: with 60 or more it is whole minutes, and otherwise seconds.
    public var step: Int
    /// The first time that will do, with or without seconds. Left out: any. One before it stays, and is `too_early`.
    public var first: String
    /// The last that will do, of the same day. One after it is `too_late`. There is no night from 22:00 to 06:00: with `first` after `last` no time will do, and an app has two fields for that, one for each end.
    public var last: String
    /// Hours from 1 to 12, and AM or PM as a part of its own, in the words of `am` and `pm`. An A or a P on a keyboard says it from any part, and hours that are turned go through all of the day. It is the person's, and changes nothing that the field gives back. What is pasted may be 6:45 PM then.
    public var twelve: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person changed it.
    public var onChange: (@MainActor (_ text: String, _ valid: Bool) -> Void)?
    /// Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one.
    public var onDone: (@MainActor (_ text: String) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A time of a day in parts: hours and minutes, and seconds if it has some. time_picker has the same as wheels.
    public init(
        label: String = "",
        id: String = "",
        value: String? = "",
        allowEmpty: Bool = false,
        step: Int = 60,
        first: String = "",
        last: String = "",
        twelve: Bool = false,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ text: String, _ valid: Bool) -> Void)? = nil,
        onDone: (@MainActor (_ text: String) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.allowEmpty = allowEmpty
        self.step = step
        self.first = first
        self.last = last
        self.twelve = twelve
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "allow_empty", "step", "first", "last", "twelve", "width", "on_change", "on_done", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.string("value") : from.isLeftOut("value") ? "" : nil
        allowEmpty = try from.bool("allow_empty", or: false)
        step = try from.int("step", or: 60)
        first = try from.string("first", or: "")
        last = try from.string("last", or: "")
        twelve = try from.bool("twelve", or: false)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0, a1 in from.send("on_change", [ArxValue(a0), ArxValue(a1)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.allowEmpty == other.allowEmpty
            && one.step == other.step
            && one.first == other.first
            && one.last == other.last
            && one.twelve == other.twelve
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A length of time in hours, minutes and seconds.
public struct DurationFieldOptions: MaybeEmptyOptions {
    public static let component = "duration_field"
    /// Drawn above the box.
    public var label: String
    /// Its id for others. Made from the label if left out, or "duration" without one.
    public var id: String
    /// What it starts with, in seconds. The empty text: there is none, if that is allowed or it is `required`. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing.
    public var value: FieldNumber?
    /// There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do.
    public var allowEmpty: Bool
    /// Has a part for days, and hours go up to 23. Without it they go up to 99.
    public var days: Bool
    /// Has a part for seconds. Without one it goes in whole minutes.
    public var seconds: Bool
    /// In seconds. It goes in steps of so many: 300 is every five minutes. With whole minutes there is no part for seconds, whatever `seconds` says. One of 1, 2, 3, 4, 5, 6, 10, 12, 15, 20 and 30, or so many minutes. Any other counts as 1. A value between two steps is shown and won't do.
    public var step: Int
    /// The shortest that will do, in seconds.
    public var min: Int
    /// The longest. 0 is as long as its parts can show.
    public var max: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person changed it.
    public var onChange: (@MainActor (_ seconds: FieldNumber, _ valid: Bool) -> Void)?
    /// Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one.
    public var onDone: (@MainActor (_ seconds: FieldNumber) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A length of time in hours, minutes and seconds.
    public init(
        label: String = "",
        id: String = "",
        value: FieldNumber? = 0,
        allowEmpty: Bool = false,
        days: Bool = false,
        seconds: Bool = true,
        step: Int = 1,
        min: Int = 0,
        max: Int = 0,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ seconds: FieldNumber, _ valid: Bool) -> Void)? = nil,
        onDone: (@MainActor (_ seconds: FieldNumber) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.allowEmpty = allowEmpty
        self.days = days
        self.seconds = seconds
        self.step = step
        self.min = min
        self.max = max
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "allow_empty", "days", "seconds", "step", "min", "max", "width", "on_change", "on_done", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.isLeftOut("value") ? 0 : from.numberOrNone("value")
        allowEmpty = try from.bool("allow_empty", or: false)
        days = try from.bool("days", or: false)
        seconds = try from.bool("seconds", or: true)
        step = try from.int("step", or: 1)
        min = try from.int("min", or: 0)
        max = try from.int("max", or: 0)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0, a1 in from.send("on_change", [ArxValue(a0), ArxValue(a1)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.allowEmpty == other.allowEmpty
            && one.days == other.days
            && one.seconds == other.seconds
            && one.step == other.step
            && one.min == other.min
            && one.max == other.max
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A ring that runs down, with the time that is left.
public struct CountdownOptions: ArxOptions {
    public static let component = "countdown"
    /// Below the time, if there is room.
    public var label: String
    /// How long it is, in milliseconds.
    public var length: Int
    /// How much of that has gone already.
    public var elapsed: Int
    /// Whether it runs.
    public var running: Bool
    /// Milliseconds since anything, as long as it only goes on. The app's own: the component never asks another clock, and stands still without one.
    public var clock: (@MainActor () -> Int)?
    /// Its colour.
    public var tone: Tone
    /// How wide and high, in pixels. 0 is 200.
    public var size: Int
    /// Called once, when nothing is left.
    public var onDone: (@MainActor () -> Void)?

    /// A ring that runs down, with the time that is left.
    public init(
        label: String = "",
        length: Int = 60000,
        elapsed: Int = 0,
        running: Bool = true,
        clock: (@MainActor () -> Int)? = nil,
        tone: Tone = .primary,
        size: Int = 0,
        onDone: (@MainActor () -> Void)? = nil
    ) {
        self.label = label
        self.length = length
        self.elapsed = elapsed
        self.running = running
        self.clock = clock
        self.tone = tone
        self.size = size
        self.onDone = onDone
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "length", "elapsed", "running", "at", "tone", "size", "on_done"])
        label = try from.string("label", or: "")
        length = try from.int("length", or: 60000)
        elapsed = try from.int("elapsed", or: 0)
        running = try from.bool("running", or: true)
        clock = try from.clock("at")
        tone = try from.choice("tone", or: Tone.primary)
        size = try from.int("size", or: 0)
        if try from.isGiven("on_done") { onDone = { from.send("on_done", []) } } else { onDone = nil }
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.length == other.length
            && one.elapsed == other.elapsed
            && one.running == other.running
            && (one.clock == nil) == (other.clock == nil)
            && one.tone == other.tone
            && one.size == other.size
            && (one.onDone == nil) == (other.onDone == nil)
    }
}

/// The time that has gone, in large digits.
public struct StopwatchOptions: ArxOptions {
    public static let component = "stopwatch"
    /// Above the time.
    public var label: String
    /// How much has gone already, in milliseconds.
    public var elapsed: Int
    /// Whether it runs.
    public var running: Bool
    /// Milliseconds since anything, as long as it only goes on. The app's own: the component never asks another clock, and stands still without one.
    public var clock: (@MainActor () -> Int)?
    /// Shows tenths of a second.
    public var tenths: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth

    /// The time that has gone, in large digits.
    public init(
        label: String = "",
        elapsed: Int = 0,
        running: Bool = true,
        clock: (@MainActor () -> Int)? = nil,
        tenths: Bool = false,
        width: ArxWidth = .natural
    ) {
        self.label = label
        self.elapsed = elapsed
        self.running = running
        self.clock = clock
        self.tenths = tenths
        self.width = width
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "elapsed", "running", "at", "tenths", "width"])
        label = try from.string("label", or: "")
        elapsed = try from.int("elapsed", or: 0)
        running = try from.bool("running", or: true)
        clock = try from.clock("at")
        tenths = try from.bool("tenths", or: false)
        width = try from.width("width", or: .natural)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.elapsed == other.elapsed
            && one.running == other.running
            && (one.clock == nil) == (other.clock == nil)
            && one.tenths == other.tenths
            && one.width == other.width
    }
}

/// The time of the day, with hands or as digits.
public struct ClockOptions: ArxOptions {
    public static let component = "clock"
    /// What it is called.
    public var label: String
    /// 10:09, or 10:09:30 for a second hand, from 00:00 to 23:59:59: cases/clocks.json. What isn't a time isn't known.
    public var time: String
    /// Digits in place of hands.
    public var digits: Bool
    /// Counts to twelve, with AM and PM. That goes for the digits, and for what is read out.
    public var twelve: Bool
    /// Pixels across. 0 is 240 on a screen of 466 pixels, and as much smaller as the screen is. Digits are as large as their font.
    public var size: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth

    /// The time of the day, with hands or as digits.
    public init(
        label: String = "",
        time: String = "",
        digits: Bool = false,
        twelve: Bool = false,
        size: Int = 0,
        width: ArxWidth = .fill
    ) {
        self.label = label
        self.time = time
        self.digits = digits
        self.twelve = twelve
        self.size = size
        self.width = width
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "time", "digits", "twelve", "size", "width"])
        label = try from.string("label", or: "")
        time = try from.string("time", or: "")
        digits = try from.bool("digits", or: false)
        twelve = try from.bool("twelve", or: false)
        size = try from.int("size", or: 0)
        width = try from.width("width", or: .fill)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.time == other.time
            && one.digits == other.digits
            && one.twelve == other.twelve
            && one.size == other.size
            && one.width == other.width
    }
}

/// On which days of the week.
public struct WeekdaysOptions: ValueOptions, PartsOptions {
    public static let component = "weekdays"
    /// What it is called.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// Those that are on: monday to sunday, in every language.
    public var days: [String]
    /// Which one is first here. 0 is Sunday, 1 Monday.
    public var firstWeekday: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// A person switched one.
    public var onChange: (@MainActor (_ days: [String]) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String
    /// These parts can't be changed now, while the others can. They are dim, the dial passes them by, and neither a finger nor others change them: `enabled` is false, with the reason. The app can still say what they are. While all of it is disabled so are they, each for its own reason if it has one. Everything that isn't in the list can be changed.
    public var disabledParts: [DisabledPart]
    /// This part has the mark of the dial, by the same word as in disabled_parts. For who has the dial itself and a scene of its own, and only draws with this component. The mark is drawn on any stage, also on one without a dial, and is nothing but drawn: the stage's own focus stays where it is, nothing is held, no value changes, and nobody is told. While a part is marked the component draws no other mark. It goes by the part and not by a place of the dial, as one place can be for two parts: x and y, on and amount. Empty, or a part that isn't there: no mark.
    public var markedPart: String
    /// Who has the dial holds that part, so the mark is that of something that is held.
    public var markedPartHeld: Bool
    /// What the app calls these parts, in place of the kit's own words: where the component writes a name, and for who hears it. A part that isn't in it has the kit's word. Ids don't go by it, and neither does the word in disabled_parts and marked_part. An envelope's stage and an xy_field's target can have a `label` of their own: this goes before it.
    public var partNames: [PartName]

    /// On which days of the week.
    public init(
        label: String = "",
        id: String = "",
        days: [String] = [],
        firstWeekday: Int = 1,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ days: [String]) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = "",
        disabledParts: [DisabledPart] = [],
        markedPart: String = "",
        markedPartHeld: Bool = false,
        partNames: [PartName] = []
    ) {
        self.label = label
        self.id = id
        self.days = days
        self.firstWeekday = firstWeekday
        self.width = width
        self.onChange = onChange
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
        self.disabledParts = disabledParts
        self.markedPart = markedPart
        self.markedPartHeld = markedPartHeld
        self.partNames = partNames
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "days", "first_weekday", "width", "on_change", "changed", "now", "disabled", "hidden", "learning", "why_disabled", "disabled_parts", "marked_part", "marked_part_held", "part_names"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        days = try from.strings("days", or: [])
        firstWeekday = try from.int("first_weekday", or: 1)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
        disabledParts = try from.records("disabled_parts", or: []) { try DisabledPart(from: $0) }
        markedPart = try from.string("marked_part", or: "")
        markedPartHeld = try from.bool("marked_part_held", or: false)
        partNames = try from.records("part_names", or: []) { try PartName(from: $0) }
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.days == other.days
            && one.firstWeekday == other.firstWeekday
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
            && one.disabledParts == other.disabledParts
            && one.markedPart == other.markedPart
            && one.markedPartHeld == other.markedPartHeld
            && one.partNames == other.partNames
    }
}

/// A date on three wheels. For who knows it already date_field is quicker, and calendar has a whole month.
public struct DatePickerOptions: ValueOptions {
    public static let component = "date_picker"
    /// What it is called.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// 2026-12-28. The empty text, or left out: none if `allow_empty` says that there may be none, and else today, or 1 January 2000. Null: nobody knows it. The wheels show -- then.
    public var value: String?
    /// There may be none: the empty text is a value like any other then. Below the wheels is a place that says so at once, by a dial and by a finger, as long as there is something.
    public var allowEmpty: Bool
    /// In which order the wheels are.
    public var order: DateOrder
    /// The first that there is. Left out: 1 January 1900, or 200 years before `last` if that is earlier. Never by the value.
    public var first: String
    /// The last that there is. Left out: 31 December 2099, or 200 years after `first` if that is later. Never by the value.
    public var last: String
    /// What it begins with without a value, as the app says.
    public var today: String
    /// How many of each wheel are in view.
    public var rows: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// A person turned one of them.
    public var onChange: (@MainActor (_ date: String) -> Void)?
    /// Called once the focus leaves all of it and the day is another than when it came. Also when somebody else gives a whole day. Not when a day is tapped or a wheel rests, as another may follow. on_change is called as before.
    public var onDone: (@MainActor (_ date: String) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A date on three wheels. For who knows it already date_field is quicker, and calendar has a whole month.
    public init(
        label: String = "",
        id: String = "",
        value: String? = "",
        allowEmpty: Bool = false,
        order: DateOrder = .dayMonthYear,
        first: String = "",
        last: String = "",
        today: String = "",
        rows: Int = 3,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ date: String) -> Void)? = nil,
        onDone: (@MainActor (_ date: String) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.allowEmpty = allowEmpty
        self.order = order
        self.first = first
        self.last = last
        self.today = today
        self.rows = rows
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "allow_empty", "order", "first", "last", "today", "rows", "width", "on_change", "on_done", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.string("value") : from.isLeftOut("value") ? "" : nil
        allowEmpty = try from.bool("allow_empty", or: false)
        order = try from.choice("order", or: DateOrder.dayMonthYear)
        first = try from.string("first", or: "")
        last = try from.string("last", or: "")
        today = try from.string("today", or: "")
        rows = try from.int("rows", or: 3)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.allowEmpty == other.allowEmpty
            && one.order == other.order
            && one.first == other.first
            && one.last == other.last
            && one.today == other.today
            && one.rows == other.rows
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A spirit level for one axis, or a round one for two.
public struct LevelOptions: SensorOptions, ControlOptions {
    public static let component = "level"
    /// What it is called.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// How many degrees its right side is higher. The bubble goes there. Null, or left out: it isn't known.
    public var x: Double?
    /// The same for its upper side, away from who looks at it. Only with two_axes. Null, or left out: it isn't known.
    public var y: Double?
    /// Whether it is a round one for both. Otherwise only x counts.
    public var twoAxes: Bool
    /// So many degrees still count as level, in all directions.
    public var within: Double
    /// How many degrees bring the bubble to the edge, where it stays if there are more.
    public var range: Double
    /// How exact degrees are written.
    public var step: Double
    /// Pixels across. 0 is 240 on a screen of 466 pixels, and 300 with one axis.
    public var size: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// A person says that it lies flat now, whatever it says. With it there is a button for that. What was taken away is for the app to remember.
    public var onZero: (@MainActor () -> Void)?
    /// How old what it shows is, in seconds, as the app says. It is written below, by its largest unit: 2 minutes ago. Nothing else follows from it. Null: it isn't written.
    public var age: Int?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A spirit level for one axis, or a round one for two.
    public init(
        label: String = "",
        id: String = "",
        x: Double? = nil,
        y: Double? = nil,
        twoAxes: Bool = false,
        within: Double = 0.5,
        range: Double = 10,
        step: Double = 0.1,
        size: Int = 0,
        width: ArxWidth = .fill,
        onZero: (@MainActor () -> Void)? = nil,
        age: Int? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.x = x
        self.y = y
        self.twoAxes = twoAxes
        self.within = within
        self.range = range
        self.step = step
        self.size = size
        self.width = width
        self.onZero = onZero
        self.age = age
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "x", "y", "two_axes", "within", "range", "step", "size", "width", "on_zero", "age", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        x = try from.given("x") ? from.number("x") : nil
        y = try from.given("y") ? from.number("y") : nil
        twoAxes = try from.bool("two_axes", or: false)
        within = try from.number("within", or: 0.5)
        range = try from.number("range", or: 10)
        step = try from.number("step", or: 0.1)
        size = try from.int("size", or: 0)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_zero") { onZero = { from.send("on_zero", []) } } else { onZero = nil }
        age = try from.given("age") ? from.int("age") : nil
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.x == other.x
            && one.y == other.y
            && one.twoAxes == other.twoAxes
            && one.within == other.within
            && one.range == other.range
            && one.step == other.step
            && one.size == other.size
            && one.width == other.width
            && (one.onZero == nil) == (other.onZero == nil)
            && one.age == other.age
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// An artificial horizon: how something is pitched and rolled.
public struct AttitudeOptions: SensorOptions {
    public static let component = "attitude"
    /// What it is called.
    public var label: String
    /// How many degrees its front is higher, from -90 to 90. Null, or left out: it isn't known.
    public var pitch: Double?
    /// How many degrees its right side is lower, from -180 to 180. Sky, ground, the edge between them and the lines of pitch turn the other way together: rolled to the right, their right ends are higher. cases/drawn.json has it. Null, or left out: it isn't known.
    public var roll: Double?
    /// How exact degrees are written.
    public var step: Double
    /// Pixels across. 0 is 240 on a screen of 466 pixels, and as much smaller as the screen is.
    public var size: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// How old what it shows is, in seconds, as the app says. It is written below, by its largest unit: 2 minutes ago. Nothing else follows from it. Null: it isn't written.
    public var age: Int?

    /// An artificial horizon: how something is pitched and rolled.
    public init(
        label: String = "",
        pitch: Double? = nil,
        roll: Double? = nil,
        step: Double = 1,
        size: Int = 0,
        width: ArxWidth = .fill,
        age: Int? = nil
    ) {
        self.label = label
        self.pitch = pitch
        self.roll = roll
        self.step = step
        self.size = size
        self.width = width
        self.age = age
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "pitch", "roll", "step", "size", "width", "age"])
        label = try from.string("label", or: "")
        pitch = try from.given("pitch") ? from.number("pitch") : nil
        roll = try from.given("roll") ? from.number("roll") : nil
        step = try from.number("step", or: 1)
        size = try from.int("size", or: 0)
        width = try from.width("width", or: .fill)
        age = try from.given("age") ? from.int("age") : nil
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.pitch == other.pitch
            && one.roll == other.roll
            && one.step == other.step
            && one.size == other.size
            && one.width == other.width
            && one.age == other.age
    }
}

/// Where something points, and where it should.
public struct CompassOptions: SensorOptions, ControlOptions {
    public static let component = "compass"
    /// What it is called.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// Degrees clockwise from north, from 0 to 360. Whether that is the magnetic one or the true one is for the app to say. Null, or left out: it isn't known.
    public var heading: Double?
    /// Where it should point, in the same degrees. Null: nowhere.
    public var target: Double?
    /// How many points of the compass have a name: 4, 8 or 16. cases/motion.json has which degrees belong to which.
    public var points: Int
    /// North stays up and a needle turns. Otherwise the rose turns, and up is where it points.
    public var fixed: Bool
    /// Pixels across. 0 is 240 on a screen of 466 pixels, and as much smaller as the screen is.
    public var size: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// A person wants it calibrated. With it there is a button for that, which has to be held, as what it knew is gone then.
    public var onCalibrate: (@MainActor () -> Void)?
    /// How old what it shows is, in seconds, as the app says. It is written below, by its largest unit: 2 minutes ago. Nothing else follows from it. Null: it isn't written.
    public var age: Int?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Where something points, and where it should.
    public init(
        label: String = "",
        id: String = "",
        heading: Double? = nil,
        target: Double? = nil,
        points: Int = 8,
        fixed: Bool = false,
        size: Int = 0,
        width: ArxWidth = .fill,
        onCalibrate: (@MainActor () -> Void)? = nil,
        age: Int? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.heading = heading
        self.target = target
        self.points = points
        self.fixed = fixed
        self.size = size
        self.width = width
        self.onCalibrate = onCalibrate
        self.age = age
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "heading", "target", "points", "fixed", "size", "width", "on_calibrate", "age", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        heading = try from.given("heading") ? from.number("heading") : nil
        target = try from.given("target") ? from.number("target") : nil
        points = try from.int("points", or: 8)
        fixed = try from.bool("fixed", or: false)
        size = try from.int("size", or: 0)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_calibrate") { onCalibrate = { from.send("on_calibrate", []) } } else { onCalibrate = nil }
        age = try from.given("age") ? from.int("age") : nil
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.heading == other.heading
            && one.target == other.target
            && one.points == other.points
            && one.fixed == other.fixed
            && one.size == other.size
            && one.width == other.width
            && (one.onCalibrate == nil) == (other.onCalibrate == nil)
            && one.age == other.age
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// Three values as bars to both sides of zero: an accelerometer, a gyroscope or a magnetometer.
public struct AxesOptions: SensorOptions, ControlOptions {
    public static let component = "axes"
    /// What it is called.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// What it is: in m/s², °/s or µT.
    public var kind: AxesKind
    /// In the first unit of its kind. Null, or left out: it isn't known.
    public var x: Double?
    /// The same.
    public var y: Double?
    /// The same.
    public var z: Double?
    /// The id of the unit to show, from cases/measures.json: ms2 or g, dps or rads, ut or gauss. Left out: the first.
    public var unit: String
    /// Where a bar ends, in the first unit. 0 is 20 m/s², 250 °/s or 100 µT.
    public var range: Double
    /// How exact values are written, in the unit that is shown. 0 is that of the unit.
    public var step: Double
    /// Whether it says across from its label how much it is in all, whichever way, once all three are known.
    public var magnitude: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// A person says that it doesn't move now, whatever it says. With it there is a button for that.
    public var onZero: (@MainActor () -> Void)?
    /// How old what it shows is, in seconds, as the app says. It is written below, by its largest unit: 2 minutes ago. Nothing else follows from it. Null: it isn't written.
    public var age: Int?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Three values as bars to both sides of zero: an accelerometer, a gyroscope or a magnetometer.
    public init(
        label: String = "",
        id: String = "",
        kind: AxesKind = .acceleration,
        x: Double? = nil,
        y: Double? = nil,
        z: Double? = nil,
        unit: String = "",
        range: Double = 0,
        step: Double = 0,
        magnitude: Bool = true,
        width: ArxWidth = .fill,
        onZero: (@MainActor () -> Void)? = nil,
        age: Int? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.kind = kind
        self.x = x
        self.y = y
        self.z = z
        self.unit = unit
        self.range = range
        self.step = step
        self.magnitude = magnitude
        self.width = width
        self.onZero = onZero
        self.age = age
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "kind", "x", "y", "z", "unit", "range", "step", "magnitude", "width", "on_zero", "age", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        kind = try from.choice("kind", or: AxesKind.acceleration)
        x = try from.given("x") ? from.number("x") : nil
        y = try from.given("y") ? from.number("y") : nil
        z = try from.given("z") ? from.number("z") : nil
        unit = try from.string("unit", or: "")
        range = try from.number("range", or: 0)
        step = try from.number("step", or: 0)
        magnitude = try from.bool("magnitude", or: true)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_zero") { onZero = { from.send("on_zero", []) } } else { onZero = nil }
        age = try from.given("age") ? from.int("age") : nil
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.kind == other.kind
            && one.x == other.x
            && one.y == other.y
            && one.z == other.z
            && one.unit == other.unit
            && one.range == other.range
            && one.step == other.step
            && one.magnitude == other.magnitude
            && one.width == other.width
            && (one.onZero == nil) == (other.onZero == nil)
            && one.age == other.age
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A part of a scale with a word and a colour. What is beyond all of them belongs to the nearest.
public struct Zone: Equatable, Sendable {
    /// Where it begins. This is in it.
    public var from: Double
    /// Where it ends. This isn't in it any more.
    public var to: Double
    /// The id of a word in cases/words.json, or the app's own words if there is none with that id. Empty: nothing is said.
    public var word: String
    /// Its colour.
    public var tone: Tone

    /// A part of a scale with a word and a colour. What is beyond all of them belongs to the nearest.
    public init(
        from: Double = 0,
        to: Double = 0,
        word: String = "",
        tone: Tone = .neutral
    ) {
        self.from = from
        self.to = to
        self.word = word
        self.tone = tone
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["from", "to", "word", "tone"])
        self.from = try from.number("from", or: 0)
        to = try from.number("to", or: 0)
        word = try from.string("word", or: "")
        tone = try from.choice("tone", or: Tone.neutral)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.from == other.from
            && one.to == other.to
            && one.word == other.word
            && one.tone == other.tone
    }
}

/// A temperature, in a tube.
public struct ThermometerOptions: SensorOptions {
    public static let component = "thermometer"
    /// What it is called.
    public var label: String
    /// °C. Null, or left out: it isn't known.
    public var value: Double?
    /// What it is written in.
    public var unit: TemperatureUnit
    /// Where the tube begins, in °C.
    public var min: Double
    /// Where it ends, in °C.
    public var max: Double
    /// How exact it is written, in the unit that is shown. 0 is that of the unit, a tenth.
    public var step: Double
    /// Its colour and a word by the temperature in °C. What counts is the value as it is written, in the unit that is shown. There are none by themselves, as what is too warm depends on what it measures.
    public var zones: [Zone]
    /// How it feels, in °C, if the app says it. cases/air.json has the heat index and the wind chill.
    public var feels: Double?
    /// Its colour if there are no zones.
    public var tone: Tone
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// How old what it shows is, in seconds, as the app says. It is written below, by its largest unit: 2 minutes ago. Nothing else follows from it. Null: it isn't written.
    public var age: Int?

    /// A temperature, in a tube.
    public init(
        label: String = "",
        value: Double? = nil,
        unit: TemperatureUnit = .c,
        min: Double = -20,
        max: Double = 50,
        step: Double = 0,
        zones: [Zone] = [],
        feels: Double? = nil,
        tone: Tone = .danger,
        width: ArxWidth = .fill,
        age: Int? = nil
    ) {
        self.label = label
        self.value = value
        self.unit = unit
        self.min = min
        self.max = max
        self.step = step
        self.zones = zones
        self.feels = feels
        self.tone = tone
        self.width = width
        self.age = age
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "value", "unit", "min", "max", "step", "zones", "feels", "tone", "width", "age"])
        label = try from.string("label", or: "")
        value = try from.given("value") ? from.number("value") : nil
        unit = try from.choice("unit", or: TemperatureUnit.c)
        min = try from.number("min", or: -20)
        max = try from.number("max", or: 50)
        step = try from.number("step", or: 0)
        zones = try from.records("zones", or: []) { try Zone(from: $0) }
        feels = try from.given("feels") ? from.number("feels") : nil
        tone = try from.choice("tone", or: Tone.danger)
        width = try from.width("width", or: .fill)
        age = try from.given("age") ? from.int("age") : nil
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.value == other.value
            && one.unit == other.unit
            && one.min == other.min
            && one.max == other.max
            && one.step == other.step
            && one.zones == other.zones
            && one.feels == other.feels
            && one.tone == other.tone
            && one.width == other.width
            && one.age == other.age
    }
}

/// The humidity of the air, and the dew point if the temperature is known, too.
public struct HygrometerOptions: SensorOptions {
    public static let component = "hygrometer"
    /// What it is called.
    public var label: String
    /// Relative humidity in percent. Null, or left out: it isn't known.
    public var value: Double?
    /// °C. With it, it says the dew point: cases/air.json.
    public var temperature: Double?
    /// Of the dew point.
    public var unit: TemperatureUnit
    /// Its colours and words. The limits follow what the U.S. Environmental Protection Agency says of mould in homes: below 60 percent, and best from 30 to 50. The words are the kit's. Elsewhere others may count.
    public var zones: [Zone]
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// How old what it shows is, in seconds, as the app says. It is written below, by its largest unit: 2 minutes ago. Nothing else follows from it. Null: it isn't written.
    public var age: Int?

    /// The humidity of the air, and the dew point if the temperature is known, too.
    public init(
        label: String = "",
        value: Double? = nil,
        temperature: Double? = nil,
        unit: TemperatureUnit = .c,
        zones: [Zone] = Zone.hygrometer,
        width: ArxWidth = .fill,
        age: Int? = nil
    ) {
        self.label = label
        self.value = value
        self.temperature = temperature
        self.unit = unit
        self.zones = zones
        self.width = width
        self.age = age
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "value", "temperature", "unit", "zones", "width", "age"])
        label = try from.string("label", or: "")
        value = try from.given("value") ? from.number("value") : nil
        temperature = try from.given("temperature") ? from.number("temperature") : nil
        unit = try from.choice("unit", or: TemperatureUnit.c)
        zones = try from.records("zones", or: Zone.hygrometer) { try Zone(from: $0) }
        width = try from.width("width", or: .fill)
        age = try from.given("age") ? from.int("age") : nil
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.value == other.value
            && one.temperature == other.temperature
            && one.unit == other.unit
            && one.zones == other.zones
            && one.width == other.width
            && one.age == other.age
    }
}

/// What a sensor said at some time.
public struct Sample: Equatable, Sendable {
    /// When, in seconds since anything, the same for all.
    public var at: Int
    /// hPa.
    public var value: Double

    /// What a sensor said at some time.
    public init(
        at: Int,
        value: Double
    ) {
        self.at = at
        self.value = value
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["at", "value"])
        at = try from.int("at")
        value = try from.number("value")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.at == other.at
            && one.value == other.value
    }
}

/// The pressure of the air, and how it changes.
public struct BarometerOptions: SensorOptions {
    public static let component = "barometer"
    /// What it is called.
    public var label: String
    /// hPa. Null, or left out: it isn't known.
    public var value: Double?
    /// What it is written in.
    public var unit: PressureUnit
    /// Where its scale begins, in hPa.
    public var min: Double
    /// Where it ends, in hPa.
    public var max: Double
    /// How exact it is written, in the unit that is shown. 0 is that of the unit.
    public var step: Double
    /// What it was before, the oldest first and the last one now. If they go back three hours it says how it changed in that time: cases/measures.json.
    public var samples: [Sample]
    /// The words for that, by the change in hPa to a tenth. They are those of the marine forecasts of the British weather service, which gives no number for steady: here that is less than 0.1. Others draw the lines elsewhere: with the Irish one it is steady up to 0.4.
    public var trends: [Zone]
    /// Pixels across. 0 is 240 on a screen of 466 pixels, and as much smaller as the screen is.
    public var size: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// How old what it shows is, in seconds, as the app says. It is written below, by its largest unit: 2 minutes ago. Nothing else follows from it. Null: it isn't written.
    public var age: Int?

    /// The pressure of the air, and how it changes.
    public init(
        label: String = "",
        value: Double? = nil,
        unit: PressureUnit = .hpa,
        min: Double = 960,
        max: Double = 1060,
        step: Double = 0,
        samples: [Sample] = [],
        trends: [Zone] = Zone.barometer,
        size: Int = 0,
        width: ArxWidth = .fill,
        age: Int? = nil
    ) {
        self.label = label
        self.value = value
        self.unit = unit
        self.min = min
        self.max = max
        self.step = step
        self.samples = samples
        self.trends = trends
        self.size = size
        self.width = width
        self.age = age
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "value", "unit", "min", "max", "step", "samples", "trends", "size", "width", "age"])
        label = try from.string("label", or: "")
        value = try from.given("value") ? from.number("value") : nil
        unit = try from.choice("unit", or: PressureUnit.hpa)
        min = try from.number("min", or: 960)
        max = try from.number("max", or: 1060)
        step = try from.number("step", or: 0)
        samples = try from.records("samples", or: []) { try Sample(from: $0) }
        trends = try from.records("trends", or: Zone.barometer) { try Zone(from: $0) }
        size = try from.int("size", or: 0)
        width = try from.width("width", or: .fill)
        age = try from.given("age") ? from.int("age") : nil
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.value == other.value
            && one.unit == other.unit
            && one.min == other.min
            && one.max == other.max
            && one.step == other.step
            && one.samples == other.samples
            && one.trends == other.trends
            && one.size == other.size
            && one.width == other.width
            && one.age == other.age
    }
}

/// How high something is, by the pressure of the air.
public struct AltimeterOptions: SensorOptions, ControlOptions {
    public static let component = "altimeter"
    /// What it is called.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// hPa, where it is. Null, or left out: it isn't known.
    public var pressure: Double?
    /// hPa at sea level now, from 870 to 1085, which are the kit's own ends. The height follows from both: cases/air.json.
    public var reference: Double
    /// What the height is written in.
    public var unit: LengthUnit
    /// What the pressure at sea level is written in.
    public var referenceUnit: PressureUnit
    /// How exact the height is written, in its unit.
    public var step: Double
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// A person set another pressure at sea level. With it that can be set, and without it it is only written.
    public var onReference: (@MainActor (_ reference: Double) -> Void)?
    /// How old what it shows is, in seconds, as the app says. It is written below, by its largest unit: 2 minutes ago. Nothing else follows from it. Null: it isn't written.
    public var age: Int?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// How high something is, by the pressure of the air.
    public init(
        label: String = "",
        id: String = "",
        pressure: Double? = nil,
        reference: Double = 1013.25,
        unit: LengthUnit = .m,
        referenceUnit: PressureUnit = .hpa,
        step: Double = 1,
        width: ArxWidth = .fill,
        onReference: (@MainActor (_ reference: Double) -> Void)? = nil,
        age: Int? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.pressure = pressure
        self.reference = reference
        self.unit = unit
        self.referenceUnit = referenceUnit
        self.step = step
        self.width = width
        self.onReference = onReference
        self.age = age
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "pressure", "reference", "unit", "reference_unit", "step", "width", "on_reference", "age", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        pressure = try from.given("pressure") ? from.number("pressure") : nil
        reference = try from.number("reference", or: 1013.25)
        unit = try from.choice("unit", or: LengthUnit.m)
        referenceUnit = try from.choice("reference_unit", or: PressureUnit.hpa)
        step = try from.number("step", or: 1)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_reference") { onReference = { a0 in from.send("on_reference", [ArxValue(a0)]) } } else { onReference = nil }
        age = try from.given("age") ? from.int("age") : nil
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.pressure == other.pressure
            && one.reference == other.reference
            && one.unit == other.unit
            && one.referenceUnit == other.referenceUnit
            && one.step == other.step
            && one.width == other.width
            && (one.onReference == nil) == (other.onReference == nil)
            && one.age == other.age
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// How good the air is: carbon dioxide, an index of what evaporates, or particles.
public struct AirQualityOptions: SensorOptions, ControlOptions {
    public static let component = "air_quality"
    /// What it measures. co2: parts per million. voc: Sensirion's index from 1 to 500, where 100 is the average of the last day. particles: up to 2.5 µm, in µg/m³.
    public var kind: AirKind
    /// What it is called. Left out: what it measures.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// In the unit of its kind. Null, or left out: it isn't known.
    public var value: Double?
    /// Its colours and words. Left out they are those of its kind in cases/measures.json. For co2 they follow the guide values of the German environment agency of 2008, for the air as it is at the moment. For particles they follow the guideline of the World Health Organization of 2021 and its first interim target: both are for the mean of 24 hours, so hand in that. For voc there is only its average. None is the air quality index of a country.
    public var zones: [Zone]
    /// Where its scale begins. With the same as max it is 400 to 2600, 0 to 500, or 0 to 100.
    public var min: Double
    /// Where it ends.
    public var max: Double
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// A person says that it is in fresh air now. With it there is a button for that, which has to be held, as what it knew is gone then.
    public var onCalibrate: (@MainActor () -> Void)?
    /// How old what it shows is, in seconds, as the app says. It is written below, by its largest unit: 2 minutes ago. Nothing else follows from it. Null: it isn't written.
    public var age: Int?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// How good the air is: carbon dioxide, an index of what evaporates, or particles.
    public init(
        kind: AirKind = .co2,
        label: String = "",
        id: String = "",
        value: Double? = nil,
        zones: [Zone] = [],
        min: Double = 0,
        max: Double = 0,
        width: ArxWidth = .fill,
        onCalibrate: (@MainActor () -> Void)? = nil,
        age: Int? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.kind = kind
        self.label = label
        self.id = id
        self.value = value
        self.zones = zones
        self.min = min
        self.max = max
        self.width = width
        self.onCalibrate = onCalibrate
        self.age = age
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["kind", "label", "id", "value", "zones", "min", "max", "width", "on_calibrate", "age", "disabled", "hidden", "learning", "why_disabled"])
        kind = try from.choice("kind", or: AirKind.co2)
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.number("value") : nil
        zones = try from.records("zones", or: []) { try Zone(from: $0) }
        min = try from.number("min", or: 0)
        max = try from.number("max", or: 0)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_calibrate") { onCalibrate = { from.send("on_calibrate", []) } } else { onCalibrate = nil }
        age = try from.given("age") ? from.int("age") : nil
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.kind == other.kind
            && one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.zones == other.zones
            && one.min == other.min
            && one.max == other.max
            && one.width == other.width
            && (one.onCalibrate == nil) == (other.onCalibrate == nil)
            && one.age == other.age
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// How bright it is, or how strong the sun burns.
public struct LightLevelOptions: SensorOptions {
    public static let component = "light_level"
    /// lux: illuminance, on a logarithmic scale from 1 to 100000. uv: the global solar UV index, from 0 to 12.
    public var kind: LightKind
    /// What it is called. Left out: what it measures.
    public var label: String
    /// Lux, or the index. Null, or left out: it isn't known.
    public var value: Double?
    /// Its colours and words. Left out they are those of its kind in cases/measures.json: for lux the rough ranges that Microsoft gives for light sensors, for uv the exposure categories of the World Health Organization. The colours are the kit's.
    public var zones: [Zone]
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// How old what it shows is, in seconds, as the app says. It is written below, by its largest unit: 2 minutes ago. Nothing else follows from it. Null: it isn't written.
    public var age: Int?

    /// How bright it is, or how strong the sun burns.
    public init(
        kind: LightKind = .lux,
        label: String = "",
        value: Double? = nil,
        zones: [Zone] = [],
        width: ArxWidth = .fill,
        age: Int? = nil
    ) {
        self.kind = kind
        self.label = label
        self.value = value
        self.zones = zones
        self.width = width
        self.age = age
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["kind", "label", "value", "zones", "width", "age"])
        kind = try from.choice("kind", or: LightKind.lux)
        label = try from.string("label", or: "")
        value = try from.given("value") ? from.number("value") : nil
        zones = try from.records("zones", or: []) { try Zone(from: $0) }
        width = try from.width("width", or: .fill)
        age = try from.given("age") ? from.int("age") : nil
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.kind == other.kind
            && one.label == other.label
            && one.value == other.value
            && one.zones == other.zones
            && one.width == other.width
            && one.age == other.age
    }
}

/// How fast the wind is, and where it comes from.
public struct WindOptions: SensorOptions {
    public static let component = "wind"
    /// What it is called.
    public var label: String
    /// m/s, on average. Null, or left out: it isn't known.
    public var speed: Double?
    /// Degrees clockwise from north: where it comes from, as everybody says it. The arrow goes from there to the middle. Null, or left out: it isn't known.
    public var from: Double?
    /// m/s. Null: it isn't said.
    public var gust: Double?
    /// What speeds are written in.
    public var unit: SpeedUnit
    /// Its colour and a word by the speed in m/s: the Beaufort scale, as in WMO-No. 8, chapter 5, for the wind 10 m above the ground. The colours are the kit's.
    public var zones: [Zone]
    /// How many points of the compass have a name: 4, 8 or 16.
    public var points: Int
    /// Pixels across. 0 is 240 on a screen of 466 pixels, and as much smaller as the screen is.
    public var size: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// How old what it shows is, in seconds, as the app says. It is written below, by its largest unit: 2 minutes ago. Nothing else follows from it. Null: it isn't written.
    public var age: Int?

    /// How fast the wind is, and where it comes from.
    public init(
        label: String = "",
        speed: Double? = nil,
        from: Double? = nil,
        gust: Double? = nil,
        unit: SpeedUnit = .ms,
        zones: [Zone] = Zone.wind,
        points: Int = 8,
        size: Int = 0,
        width: ArxWidth = .fill,
        age: Int? = nil
    ) {
        self.label = label
        self.speed = speed
        self.from = from
        self.gust = gust
        self.unit = unit
        self.zones = zones
        self.points = points
        self.size = size
        self.width = width
        self.age = age
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "speed", "from", "gust", "unit", "zones", "points", "size", "width", "age"])
        label = try from.string("label", or: "")
        speed = try from.given("speed") ? from.number("speed") : nil
        self.from = try from.given("from") ? from.number("from") : nil
        gust = try from.given("gust") ? from.number("gust") : nil
        unit = try from.choice("unit", or: SpeedUnit.ms)
        zones = try from.records("zones", or: Zone.wind) { try Zone(from: $0) }
        points = try from.int("points", or: 8)
        size = try from.int("size", or: 0)
        width = try from.width("width", or: .fill)
        age = try from.given("age") ? from.int("age") : nil
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.speed == other.speed
            && one.from == other.from
            && one.gust == other.gust
            && one.unit == other.unit
            && one.zones == other.zones
            && one.points == other.points
            && one.size == other.size
            && one.width == other.width
            && one.age == other.age
    }
}

/// How full a battery is, whether it is charging, and how long it lasts.
public struct BatteryOptions: SensorOptions {
    public static let component = "battery"
    /// What it is called.
    public var label: String
    /// Percent. Null, or left out: it isn't known.
    public var level: Double?
    /// Whether it is charging: a bolt, and a word.
    public var charging: Bool
    /// Seconds until it is empty, or full while it is charging, as the app says. Null: it isn't said.
    public var left: Int?
    /// Its colour and a word by the percentage. Nobody's standard, only a start.
    public var zones: [Zone]
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// How old what it shows is, in seconds, as the app says. It is written below, by its largest unit: 2 minutes ago. Nothing else follows from it. Null: it isn't written.
    public var age: Int?

    /// How full a battery is, whether it is charging, and how long it lasts.
    public init(
        label: String = "",
        level: Double? = nil,
        charging: Bool = false,
        left: Int? = nil,
        zones: [Zone] = Zone.battery,
        width: ArxWidth = .fill,
        age: Int? = nil
    ) {
        self.label = label
        self.level = level
        self.charging = charging
        self.left = left
        self.zones = zones
        self.width = width
        self.age = age
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "level", "charging", "left", "zones", "width", "age"])
        label = try from.string("label", or: "")
        level = try from.given("level") ? from.number("level") : nil
        charging = try from.bool("charging", or: false)
        left = try from.given("left") ? from.int("left") : nil
        zones = try from.records("zones", or: Zone.battery) { try Zone(from: $0) }
        width = try from.width("width", or: .fill)
        age = try from.given("age") ? from.int("age") : nil
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.level == other.level
            && one.charging == other.charging
            && one.left == other.left
            && one.zones == other.zones
            && one.width == other.width
            && one.age == other.age
    }
}

/// Voltage, current, power and energy.
public struct PowerMeterOptions: SensorOptions, ControlOptions {
    public static let component = "power_meter"
    /// What it is called.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// Which of them it has, and in which order. Left out: voltage, current and power, and energy if that is known.
    public var shows: [PowerPart]
    /// V. Null, or left out: it isn't known.
    public var voltage: Double?
    /// A. Less than 0 if it goes the other way. Null, or left out: it isn't known.
    public var current: Double?
    /// W. It isn't worked out from the other two, as with alternating current it is another number. Null, or left out: it isn't known.
    public var power: Double?
    /// Wh. Null, or left out: it isn't known.
    public var energy: Double?
    /// What the energy is written in.
    public var unit: EnergyUnit
    /// Two beside each other, and larger. Otherwise all are in one row.
    public var block: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// A person wants the energy to count from 0 again. With it there is a button for that, which has to be held.
    public var onReset: (@MainActor () -> Void)?
    /// How old what it shows is, in seconds, as the app says. It is written below, by its largest unit: 2 minutes ago. Nothing else follows from it. Null: it isn't written.
    public var age: Int?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Voltage, current, power and energy.
    public init(
        label: String = "",
        id: String = "",
        shows: [PowerPart] = [],
        voltage: Double? = nil,
        current: Double? = nil,
        power: Double? = nil,
        energy: Double? = nil,
        unit: EnergyUnit = .kwh,
        block: Bool = false,
        width: ArxWidth = .fill,
        onReset: (@MainActor () -> Void)? = nil,
        age: Int? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.shows = shows
        self.voltage = voltage
        self.current = current
        self.power = power
        self.energy = energy
        self.unit = unit
        self.block = block
        self.width = width
        self.onReset = onReset
        self.age = age
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "shows", "voltage", "current", "power", "energy", "unit", "block", "width", "on_reset", "age", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        shows = try from.choices("shows")
        voltage = try from.given("voltage") ? from.number("voltage") : nil
        current = try from.given("current") ? from.number("current") : nil
        power = try from.given("power") ? from.number("power") : nil
        energy = try from.given("energy") ? from.number("energy") : nil
        unit = try from.choice("unit", or: EnergyUnit.kwh)
        block = try from.bool("block", or: false)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_reset") { onReset = { from.send("on_reset", []) } } else { onReset = nil }
        age = try from.given("age") ? from.int("age") : nil
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.shows == other.shows
            && one.voltage == other.voltage
            && one.current == other.current
            && one.power == other.power
            && one.energy == other.energy
            && one.unit == other.unit
            && one.block == other.block
            && one.width == other.width
            && (one.onReset == nil) == (other.onReset == nil)
            && one.age == other.age
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// Where something is, from a satellite receiver.
public struct PositionOptions: SensorOptions {
    public static let component = "position"
    /// What it is called.
    public var label: String
    /// What the receiver says. unknown: nothing yet. none: it is looking for satellites. two: it knows where it is, but not how high. three: that, too.
    public var fix: PlaceFix
    /// How many it uses. Null: it isn't said.
    public var satellites: Int?
    /// Degrees, north more than 0. It counts only with a fix.
    public var latitude: Double
    /// Degrees, east more than 0. It counts only with a fix.
    public var longitude: Double
    /// How degrees are written. decimal: 52.51630°. minutes: 52° 30.978', as on charts. seconds: 52° 30' 58.7", as on maps. cases/places.json.
    public var form: PlaceForm
    /// Metres. Null: it isn't said.
    public var altitude: Double?
    /// What that is written in.
    public var altitudeUnit: LengthUnit
    /// m/s over the ground. Null: it isn't said.
    public var speed: Double?
    /// What that is written in.
    public var speedUnit: SpeedUnit
    /// Degrees clockwise from north: where it goes, which isn't where it points. Null: it isn't said.
    public var course: Double?
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// How old what it shows is, in seconds, as the app says. It is written below, by its largest unit: 2 minutes ago. Nothing else follows from it. Null: it isn't written.
    public var age: Int?

    /// Where something is, from a satellite receiver.
    public init(
        label: String = "",
        fix: PlaceFix = .unknown,
        satellites: Int? = nil,
        latitude: Double = 0,
        longitude: Double = 0,
        form: PlaceForm = .decimal,
        altitude: Double? = nil,
        altitudeUnit: LengthUnit = .m,
        speed: Double? = nil,
        speedUnit: SpeedUnit = .kmh,
        course: Double? = nil,
        width: ArxWidth = .fill,
        age: Int? = nil
    ) {
        self.label = label
        self.fix = fix
        self.satellites = satellites
        self.latitude = latitude
        self.longitude = longitude
        self.form = form
        self.altitude = altitude
        self.altitudeUnit = altitudeUnit
        self.speed = speed
        self.speedUnit = speedUnit
        self.course = course
        self.width = width
        self.age = age
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "fix", "satellites", "latitude", "longitude", "form", "altitude", "altitude_unit", "speed", "speed_unit", "course", "width", "age"])
        label = try from.string("label", or: "")
        fix = try from.choice("fix", or: PlaceFix.unknown)
        satellites = try from.given("satellites") ? from.int("satellites") : nil
        latitude = try from.number("latitude", or: 0)
        longitude = try from.number("longitude", or: 0)
        form = try from.choice("form", or: PlaceForm.decimal)
        altitude = try from.given("altitude") ? from.number("altitude") : nil
        altitudeUnit = try from.choice("altitude_unit", or: LengthUnit.m)
        speed = try from.given("speed") ? from.number("speed") : nil
        speedUnit = try from.choice("speed_unit", or: SpeedUnit.kmh)
        course = try from.given("course") ? from.number("course") : nil
        width = try from.width("width", or: .fill)
        age = try from.given("age") ? from.int("age") : nil
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.fix == other.fix
            && one.satellites == other.satellites
            && one.latitude == other.latitude
            && one.longitude == other.longitude
            && one.form == other.form
            && one.altitude == other.altitude
            && one.altitudeUnit == other.altitudeUnit
            && one.speed == other.speed
            && one.speedUnit == other.speedUnit
            && one.course == other.course
            && one.width == other.width
            && one.age == other.age
    }
}

/// How far something is from a sensor.
public struct DistanceOptions: SensorOptions {
    public static let component = "distance"
    /// What it is called.
    public var label: String
    /// Metres. More than max, or less than min: out of range, which isn't the same as not known. Null, or left out: it isn't known.
    public var value: Double?
    /// The nearest that the sensor can see, in metres.
    public var min: Double
    /// The farthest, in metres.
    public var max: Double
    /// Up to so many metres it is near: it says so, in another colour. Null: never.
    public var nearAt: Double?
    /// What it is written in.
    public var unit: LengthUnit
    /// How exact it is written, in that unit. 0 is that of the unit.
    public var step: Double
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// How old what it shows is, in seconds, as the app says. It is written below, by its largest unit: 2 minutes ago. Nothing else follows from it. Null: it isn't written.
    public var age: Int?

    /// How far something is from a sensor.
    public init(
        label: String = "",
        value: Double? = nil,
        min: Double = 0,
        max: Double = 4,
        nearAt: Double? = nil,
        unit: LengthUnit = .m,
        step: Double = 0,
        width: ArxWidth = .fill,
        age: Int? = nil
    ) {
        self.label = label
        self.value = value
        self.min = min
        self.max = max
        self.nearAt = nearAt
        self.unit = unit
        self.step = step
        self.width = width
        self.age = age
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "value", "min", "max", "near_at", "unit", "step", "width", "age"])
        label = try from.string("label", or: "")
        value = try from.given("value") ? from.number("value") : nil
        min = try from.number("min", or: 0)
        max = try from.number("max", or: 4)
        nearAt = try from.given("near_at") ? from.number("near_at") : nil
        unit = try from.choice("unit", or: LengthUnit.m)
        step = try from.number("step", or: 0)
        width = try from.width("width", or: .fill)
        age = try from.given("age") ? from.int("age") : nil
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.value == other.value
            && one.min == other.min
            && one.max == other.max
            && one.nearAt == other.nearAt
            && one.unit == other.unit
            && one.step == other.step
            && one.width == other.width
            && one.age == other.age
    }
}

/// Whether somebody is there.
public struct PresenceOptions: SensorOptions {
    public static let component = "presence"
    /// What it is called.
    public var label: String
    /// Whether somebody is. Null, or left out: it isn't known.
    public var there: Bool?
    /// Since when that is so, as the app writes a time. Empty: it isn't said.
    public var since: String
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// How old what it shows is, in seconds, as the app says. It is written below, by its largest unit: 2 minutes ago. Nothing else follows from it. Null: it isn't written.
    public var age: Int?

    /// Whether somebody is there.
    public init(
        label: String = "",
        there: Bool? = nil,
        since: String = "",
        width: ArxWidth = .fill,
        age: Int? = nil
    ) {
        self.label = label
        self.there = there
        self.since = since
        self.width = width
        self.age = age
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "there", "since", "width", "age"])
        label = try from.string("label", or: "")
        there = try from.given("there") ? from.bool("there") : nil
        since = try from.string("since", or: "")
        width = try from.width("width", or: .fill)
        age = try from.given("age") ? from.int("age") : nil
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.there == other.there
            && one.since == other.since
            && one.width == other.width
            && one.age == other.age
    }
}

/// A line at the side of a vessel.
public struct TankMark: Equatable, Sendable {
    /// Percent.
    public var at: Double
    /// Beside the line.
    public var label: String

    /// A line at the side of a vessel.
    public init(
        at: Double,
        label: String = ""
    ) {
        self.at = at
        self.label = label
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["at", "label"])
        at = try from.number("at")
        label = try from.string("label", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.at == other.at
            && one.label == other.label
    }
}

/// How full a vessel is.
public struct TankOptions: SensorOptions {
    public static let component = "tank"
    /// What it is called.
    public var label: String
    /// Percent. Null, or left out: it isn't known.
    public var level: Double?
    /// Litres when it is full. 0: only the percentage is written.
    public var capacity: Double
    /// What the amount is written in.
    public var unit: VolumeUnit
    /// Its colour and a word by the percentage. There are none by themselves: water runs out, and waste runs over.
    public var zones: [Zone]
    /// Lines at its side.
    public var marks: [TankMark]
    /// Its colour if there are no zones.
    public var tone: Tone
    /// Of the vessel, in pixels. 0 is 170 on a screen of 466 pixels.
    public var height: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// How old what it shows is, in seconds, as the app says. It is written below, by its largest unit: 2 minutes ago. Nothing else follows from it. Null: it isn't written.
    public var age: Int?

    /// How full a vessel is.
    public init(
        label: String = "",
        level: Double? = nil,
        capacity: Double = 0,
        unit: VolumeUnit = .l,
        zones: [Zone] = [],
        marks: [TankMark] = [],
        tone: Tone = .primary,
        height: Int = 0,
        width: ArxWidth = .fill,
        age: Int? = nil
    ) {
        self.label = label
        self.level = level
        self.capacity = capacity
        self.unit = unit
        self.zones = zones
        self.marks = marks
        self.tone = tone
        self.height = height
        self.width = width
        self.age = age
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "level", "capacity", "unit", "zones", "marks", "tone", "height", "width", "age"])
        label = try from.string("label", or: "")
        level = try from.given("level") ? from.number("level") : nil
        capacity = try from.number("capacity", or: 0)
        unit = try from.choice("unit", or: VolumeUnit.l)
        zones = try from.records("zones", or: []) { try Zone(from: $0) }
        marks = try from.records("marks", or: []) { try TankMark(from: $0) }
        tone = try from.choice("tone", or: Tone.primary)
        height = try from.int("height", or: 0)
        width = try from.width("width", or: .fill)
        age = try from.given("age") ? from.int("age") : nil
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.level == other.level
            && one.capacity == other.capacity
            && one.unit == other.unit
            && one.zones == other.zones
            && one.marks == other.marks
            && one.tone == other.tone
            && one.height == other.height
            && one.width == other.width
            && one.age == other.age
    }
}

/// A weight.
public struct ScaleOptions: SensorOptions, ControlOptions {
    public static let component = "scale"
    /// What it is called.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// Grams, without the tare. Null, or left out: it isn't known.
    public var weight: Double?
    /// Whether it doesn't change any more.
    public var stable: Bool
    /// Grams that were taken away. 0: none.
    public var tare: Double
    /// The most that it can carry, in grams and with the tare. Beyond that there is no weight, only that it is too heavy. 0: it isn't said.
    public var capacity: Double
    /// What weights are written in.
    public var unit: MassUnit
    /// How exact it is written, in that unit. 0 is that of the unit.
    public var step: Double
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// A person says that what is on it now counts as nothing. With it there is a button for that. What was taken away is for the app to remember, and to say as tare.
    public var onTare: (@MainActor () -> Void)?
    /// How old what it shows is, in seconds, as the app says. It is written below, by its largest unit: 2 minutes ago. Nothing else follows from it. Null: it isn't written.
    public var age: Int?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A weight.
    public init(
        label: String = "",
        id: String = "",
        weight: Double? = nil,
        stable: Bool = true,
        tare: Double = 0,
        capacity: Double = 0,
        unit: MassUnit = .g,
        step: Double = 0,
        width: ArxWidth = .fill,
        onTare: (@MainActor () -> Void)? = nil,
        age: Int? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.weight = weight
        self.stable = stable
        self.tare = tare
        self.capacity = capacity
        self.unit = unit
        self.step = step
        self.width = width
        self.onTare = onTare
        self.age = age
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "weight", "stable", "tare", "capacity", "unit", "step", "width", "on_tare", "age", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        weight = try from.given("weight") ? from.number("weight") : nil
        stable = try from.bool("stable", or: true)
        tare = try from.number("tare", or: 0)
        capacity = try from.number("capacity", or: 0)
        unit = try from.choice("unit", or: MassUnit.g)
        step = try from.number("step", or: 0)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_tare") { onTare = { from.send("on_tare", []) } } else { onTare = nil }
        age = try from.given("age") ? from.int("age") : nil
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.weight == other.weight
            && one.stable == other.stable
            && one.tare == other.tare
            && one.capacity == other.capacity
            && one.unit == other.unit
            && one.step == other.step
            && one.width == other.width
            && (one.onTare == nil) == (other.onTare == nil)
            && one.age == other.age
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A pulse, and the oxygen in the blood.
public struct PulseOptions: SensorOptions {
    public static let component = "pulse"
    /// What it is called.
    public var label: String
    /// Whether it is on a finger or a wrist. If it isn't there is nothing to measure, which isn't the same as not known.
    public var worn: Bool
    /// Beats per minute. Null, or left out: it is still measuring.
    public var rate: Double?
    /// Percent. Null: it isn't known.
    public var oxygen: Double?
    /// Whether it can measure that, too. Then there is a place for it before it is known.
    public var withOxygen: Bool
    /// Its colour and a word by the beats. There are none by themselves: the kit has no opinion on anybody's heart.
    public var zones: [Zone]
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// How old what it shows is, in seconds, as the app says. It is written below, by its largest unit: 2 minutes ago. Nothing else follows from it. Null: it isn't written.
    public var age: Int?

    /// A pulse, and the oxygen in the blood.
    public init(
        label: String = "",
        worn: Bool = true,
        rate: Double? = nil,
        oxygen: Double? = nil,
        withOxygen: Bool = false,
        zones: [Zone] = [],
        width: ArxWidth = .fill,
        age: Int? = nil
    ) {
        self.label = label
        self.worn = worn
        self.rate = rate
        self.oxygen = oxygen
        self.withOxygen = withOxygen
        self.zones = zones
        self.width = width
        self.age = age
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "worn", "rate", "oxygen", "with_oxygen", "zones", "width", "age"])
        label = try from.string("label", or: "")
        worn = try from.bool("worn", or: true)
        rate = try from.given("rate") ? from.number("rate") : nil
        oxygen = try from.given("oxygen") ? from.number("oxygen") : nil
        withOxygen = try from.bool("with_oxygen", or: false)
        zones = try from.records("zones", or: []) { try Zone(from: $0) }
        width = try from.width("width", or: .fill)
        age = try from.given("age") ? from.int("age") : nil
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.worn == other.worn
            && one.rate == other.rate
            && one.oxygen == other.oxygen
            && one.withOxygen == other.withOxygen
            && one.zones == other.zones
            && one.width == other.width
            && one.age == other.age
    }
}

/// An IPv4 address, in four parts of 0 to 255.
public struct Ipv4FieldOptions: MaybeEmptyOptions {
    public static let component = "ipv4_field"
    /// Drawn above the box.
    public var label: String
    /// Its id for others. Made from the label if left out, or "address" without one.
    public var id: String
    /// The address it starts with. Left out, it is empty if that is allowed, and 0.0.0.0 otherwise. One of the wrong kind stays and is marked. What isn't an address is left out. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing.
    public var value: String?
    /// There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do.
    public var allowEmpty: Bool
    /// Which addresses are valid. host: what one device can have, so not 0.x.x.x nor 224.0.0.0 and above, and with a prefix up to 30 not its network's first and last address. private: 10.x.x.x, 172.16.x.x to 172.31.x.x and 192.168.x.x.
    public var kind: AddressKind
    /// For the kind host: the prefix length of the network that it is in. -1 if that isn't known.
    public var prefix: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person set another address, also while it isn't valid for its kind.
    public var onChange: (@MainActor (_ text: String, _ valid: Bool) -> Void)?
    /// Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one.
    public var onDone: (@MainActor (_ text: String) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// An IPv4 address, in four parts of 0 to 255.
    public init(
        label: String = "",
        id: String = "",
        value: String? = "",
        allowEmpty: Bool = false,
        kind: AddressKind = .any,
        prefix: Int = -1,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ text: String, _ valid: Bool) -> Void)? = nil,
        onDone: (@MainActor (_ text: String) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.allowEmpty = allowEmpty
        self.kind = kind
        self.prefix = prefix
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "allow_empty", "kind", "prefix", "width", "on_change", "on_done", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.string("value") : from.isLeftOut("value") ? "" : nil
        allowEmpty = try from.bool("allow_empty", or: false)
        kind = try from.choice("kind", or: AddressKind.any)
        prefix = try from.int("prefix", or: -1)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0, a1 in from.send("on_change", [ArxValue(a0), ArxValue(a1)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.allowEmpty == other.allowEmpty
            && one.kind == other.kind
            && one.prefix == other.prefix
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// An IPv6 address, in eight groups of four hex digits.
public struct Ipv6FieldOptions: MaybeEmptyOptions {
    public static let component = "ipv6_field"
    /// Drawn above the box.
    public var label: String
    /// Its id for others. Made from the label if left out, or "address" without one.
    public var id: String
    /// The address it starts with, in any valid way of writing it. What isn't one is left out. The empty text: there is none, if that is allowed or it is `required`. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing.
    public var value: String?
    /// There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do.
    public var allowEmpty: Bool
    /// Turning changes one digit of a group, from the first. A press goes on to the next, and after the fourth lets go. Switched off, turning goes through all 65536 values of a group, and the second press lets go.
    public var byDigit: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person set another address.
    public var onChange: (@MainActor (_ text: String) -> Void)?
    /// Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one.
    public var onDone: (@MainActor (_ text: String) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// An IPv6 address, in eight groups of four hex digits.
    public init(
        label: String = "",
        id: String = "",
        value: String? = "::",
        allowEmpty: Bool = false,
        byDigit: Bool = true,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ text: String) -> Void)? = nil,
        onDone: (@MainActor (_ text: String) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.allowEmpty = allowEmpty
        self.byDigit = byDigit
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "allow_empty", "by_digit", "width", "on_change", "on_done", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.string("value") : from.isLeftOut("value") ? "::" : nil
        allowEmpty = try from.bool("allow_empty", or: false)
        byDigit = try from.bool("by_digit", or: true)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.allowEmpty == other.allowEmpty
            && one.byDigit == other.byDigit
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// The length of a network's prefix, as /24, with the mask that it stands for.
public struct PrefixFieldOptions: MaybeEmptyOptions {
    public static let component = "prefix_field"
    /// Drawn above the box.
    public var label: String
    /// Its id for others. Made from the label if left out, or "prefix" without one.
    public var id: String
    /// Which addresses it is for. v4: 0 to 32. v6: 0 to 128, and without a mask.
    public var family: AddressFamily
    /// The length it starts with. -1 is 24 for v4 and 64 for v6. The empty text: there is none, if that is allowed or it is `required`. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing.
    public var value: FieldNumber?
    /// There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do.
    public var allowEmpty: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person set another length.
    public var onChange: (@MainActor (_ prefix: FieldNumber) -> Void)?
    /// Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one.
    public var onDone: (@MainActor (_ prefix: FieldNumber) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// The length of a network's prefix, as /24, with the mask that it stands for.
    public init(
        label: String = "",
        id: String = "",
        family: AddressFamily = .v4,
        value: FieldNumber? = -1,
        allowEmpty: Bool = false,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ prefix: FieldNumber) -> Void)? = nil,
        onDone: (@MainActor (_ prefix: FieldNumber) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.family = family
        self.value = value
        self.allowEmpty = allowEmpty
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "family", "value", "allow_empty", "width", "on_change", "on_done", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        family = try from.choice("family", or: AddressFamily.v4)
        value = try from.isLeftOut("value") ? -1 : from.numberOrNone("value")
        allowEmpty = try from.bool("allow_empty", or: false)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.family == other.family
            && one.value == other.value
            && one.allowEmpty == other.allowEmpty
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// An IPv4 subnet mask, which can only be one of the 33 valid ones.
public struct MaskFieldOptions: MaybeEmptyOptions {
    public static let component = "mask_field"
    /// Drawn above the box.
    public var label: String
    /// Its id for others. Made from the label if left out, or "mask" without one.
    public var id: String
    /// The mask it starts with. For anything but a mask it is 255.255.255.0. The empty text: there is none, if that is allowed or it is `required`. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing.
    public var value: String?
    /// There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do.
    public var allowEmpty: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person set another mask.
    public var onChange: (@MainActor (_ text: String) -> Void)?
    /// Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one.
    public var onDone: (@MainActor (_ text: String) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// An IPv4 subnet mask, which can only be one of the 33 valid ones.
    public init(
        label: String = "",
        id: String = "",
        value: String? = "255.255.255.0",
        allowEmpty: Bool = false,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ text: String) -> Void)? = nil,
        onDone: (@MainActor (_ text: String) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.allowEmpty = allowEmpty
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "allow_empty", "width", "on_change", "on_done", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.string("value") : from.isLeftOut("value") ? "255.255.255.0" : nil
        allowEmpty = try from.bool("allow_empty", or: false)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.allowEmpty == other.allowEmpty
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// An address of either family with its prefix, as one thing.
public struct CidrFieldOptions: MaybeEmptyOptions {
    public static let component = "cidr_field"
    /// Drawn above the box.
    public var label: String
    /// Its id for others. Made from the label if left out, or "network" without one.
    public var id: String
    /// The address and prefix it starts with. The address may be any in the network, and stays as it is. What isn't one is left out. The empty text: there is none, if that is allowed or it is `required`. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing.
    public var value: String?
    /// There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do.
    public var allowEmpty: Bool
    /// Turning changes one digit of a group, from the first. A press goes on to the next, and after the fourth lets go. Switched off, turning goes through all 65536 values of a group, and the second press lets go.
    public var byDigit: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person set another address or prefix.
    public var onChange: (@MainActor (_ text: String) -> Void)?
    /// Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one.
    public var onDone: (@MainActor (_ text: String) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// An address of either family with its prefix, as one thing.
    public init(
        label: String = "",
        id: String = "",
        value: String? = "192.168.1.0/24",
        allowEmpty: Bool = false,
        byDigit: Bool = true,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ text: String) -> Void)? = nil,
        onDone: (@MainActor (_ text: String) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.allowEmpty = allowEmpty
        self.byDigit = byDigit
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "allow_empty", "by_digit", "width", "on_change", "on_done", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.string("value") : from.isLeftOut("value") ? "192.168.1.0/24" : nil
        allowEmpty = try from.bool("allow_empty", or: false)
        byDigit = try from.bool("by_digit", or: true)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.allowEmpty == other.allowEmpty
            && one.byDigit == other.byDigit
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A port from 1 to 65535, in five digits.
public struct PortFieldOptions: MaybeEmptyOptions {
    public static let component = "port_field"
    /// Drawn above the box.
    public var label: String
    /// Its id for others. Made from the label if left out, or "port" without one.
    public var id: String
    /// The port it starts with. 80 if this isn't one. The empty text: there is none, if that is allowed or it is `required`. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing.
    public var value: FieldNumber?
    /// There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do.
    public var allowEmpty: Bool
    /// 0 is valid too.
    public var allowZero: Bool
    /// Shows which service a well-known port is for.
    public var names: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person set another port.
    public var onChange: (@MainActor (_ port: FieldNumber) -> Void)?
    /// Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one.
    public var onDone: (@MainActor (_ port: FieldNumber) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A port from 1 to 65535, in five digits.
    public init(
        label: String = "",
        id: String = "",
        value: FieldNumber? = 80,
        allowEmpty: Bool = false,
        allowZero: Bool = false,
        names: Bool = false,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ port: FieldNumber) -> Void)? = nil,
        onDone: (@MainActor (_ port: FieldNumber) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.allowEmpty = allowEmpty
        self.allowZero = allowZero
        self.names = names
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "allow_empty", "allow_zero", "names", "width", "on_change", "on_done", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.isLeftOut("value") ? 80 : from.numberOrNone("value")
        allowEmpty = try from.bool("allow_empty", or: false)
        allowZero = try from.bool("allow_zero", or: false)
        names = try from.bool("names", or: false)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.allowEmpty == other.allowEmpty
            && one.allowZero == other.allowZero
            && one.names == other.names
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A MAC address, in six bytes of two hex digits.
public struct MacFieldOptions: MaybeEmptyOptions {
    public static let component = "mac_field"
    /// Drawn above the box.
    public var label: String
    /// Its id for others. Made from the label if left out, or "mac-address" without one.
    public var id: String
    /// The address it starts with, with colons, with hyphens, or without either. What isn't one is left out. The empty text: there is none, if that is allowed or it is `required`. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing.
    public var value: String?
    /// There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do.
    public var allowEmpty: Bool
    /// What it is shown and given with: a colon, a hyphen, or an empty text for nothing.
    public var separator: String
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person set another address.
    public var onChange: (@MainActor (_ text: String) -> Void)?
    /// Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one.
    public var onDone: (@MainActor (_ text: String) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A MAC address, in six bytes of two hex digits.
    public init(
        label: String = "",
        id: String = "",
        value: String? = "00:00:00:00:00:00",
        allowEmpty: Bool = false,
        separator: String = ":",
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ text: String) -> Void)? = nil,
        onDone: (@MainActor (_ text: String) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.allowEmpty = allowEmpty
        self.separator = separator
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "allow_empty", "separator", "width", "on_change", "on_done", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.string("value") : from.isLeftOut("value") ? "00:00:00:00:00:00" : nil
        allowEmpty = try from.bool("allow_empty", or: false)
        separator = try from.string("separator", or: ":")
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.allowEmpty == other.allowEmpty
            && one.separator == other.separator
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A host name or an address of either family, which says what it is.
public struct HostFieldOptions: MaybeEmptyOptions {
    public static let component = "host_field"
    /// Drawn above the box.
    public var label: String
    /// Its id for others. Made from the label if left out, or "host" without one.
    public var id: String
    /// What it starts with. Capitals become small letters. One that isn't valid is kept, and it says so. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing.
    public var value: String?
    /// There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do.
    public var allowEmpty: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person changed it, also while it isn't valid yet.
    public var onChange: (@MainActor (_ text: String, _ valid: Bool) -> Void)?
    /// Called when a person is done with it, and only with a value that will do: with Enter, the keyboard's own key for that or a press on the free place after the last letter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one.
    public var onDone: (@MainActor (_ text: String) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A host name or an address of either family, which says what it is.
    public init(
        label: String = "",
        id: String = "",
        value: String? = "",
        allowEmpty: Bool = false,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ text: String, _ valid: Bool) -> Void)? = nil,
        onDone: (@MainActor (_ text: String) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.allowEmpty = allowEmpty
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "allow_empty", "width", "on_change", "on_done", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.string("value") : from.isLeftOut("value") ? "" : nil
        allowEmpty = try from.bool("allow_empty", or: false)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0, a1 in from.send("on_change", [ArxValue(a0), ArxValue(a1)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.allowEmpty == other.allowEmpty
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// How strong a connection is, in four bars.
public struct SignalOptions: ArxOptions {
    public static let component = "signal"
    /// The strength: -30 is the best, and -90 is none. 0 leaves it to share.
    public var dbm: Int
    /// The strength from 0 to 1.
    public var share: Double
    /// How large it is.
    public var size: ArxSize
    /// For who doesn't see it. Not drawn.
    public var label: String
    /// False: the radio hasn't said it. The bars are empty then, and it says so.
    public var known: Bool
    /// The strength as a number beside the bars, if it was given in dBm.
    public var showsDbm: Bool
    /// dBm where there is no bar any more. That of Wi-Fi. Other radios hear less, such as LoRa.
    public var noneAt: Int
    /// dBm where there couldn't be more bars.
    public var bestAt: Int

    /// How strong a connection is, in four bars.
    public init(
        dbm: Int = 0,
        share: Double = 0,
        size: ArxSize = .medium,
        label: String = "",
        known: Bool = true,
        showsDbm: Bool = false,
        noneAt: Int = -90,
        bestAt: Int = -30
    ) {
        self.dbm = dbm
        self.share = share
        self.size = size
        self.label = label
        self.known = known
        self.showsDbm = showsDbm
        self.noneAt = noneAt
        self.bestAt = bestAt
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["dbm", "share", "size", "label", "known", "shows_dbm", "none_at", "best_at"])
        dbm = try from.int("dbm", or: 0)
        share = try from.number("share", or: 0)
        size = try from.choice("size", or: ArxSize.medium)
        label = try from.string("label", or: "")
        known = try from.bool("known", or: true)
        showsDbm = try from.bool("shows_dbm", or: false)
        noneAt = try from.int("none_at", or: -90)
        bestAt = try from.int("best_at", or: -30)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.dbm == other.dbm
            && one.share == other.share
            && one.size == other.size
            && one.label == other.label
            && one.known == other.known
            && one.showsDbm == other.showsDbm
            && one.noneAt == other.noneAt
            && one.bestAt == other.bestAt
    }
}

/// A Wi-Fi network in a list: its name, its strength, a lock, and whether it is in use.
public struct NetworkRowOptions: ControlOptions {
    public static let component = "network_row"
    /// What it is called, on the screen and to others.
    public var name: String
    /// Its id for others. Made from the name if left out.
    public var id: String
    /// The strength: -30 is the best, and -90 is none. 0 leaves it to share.
    public var dbm: Int
    /// The strength from 0 to 1.
    public var share: Double
    /// Shows a lock.
    public var secured: Bool
    /// Marks it as the one in use, and says so to others in its label.
    public var inUse: Bool
    /// Called when it is pressed.
    public var onPress: (@MainActor () -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A Wi-Fi network in a list: its name, its strength, a lock, and whether it is in use.
    public init(
        name: String = "",
        id: String = "",
        dbm: Int = 0,
        share: Double = 0,
        secured: Bool = false,
        inUse: Bool = false,
        onPress: (@MainActor () -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.name = name
        self.id = id
        self.dbm = dbm
        self.share = share
        self.secured = secured
        self.inUse = inUse
        self.onPress = onPress
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["name", "id", "dbm", "share", "secured", "in_use", "on_press", "disabled", "hidden", "learning", "why_disabled"])
        name = try from.string("name", or: "")
        id = try from.string("id", or: "")
        dbm = try from.int("dbm", or: 0)
        share = try from.number("share", or: 0)
        secured = try from.bool("secured", or: false)
        inUse = try from.bool("in_use", or: false)
        if try from.isGiven("on_press") { onPress = { from.send("on_press", []) } } else { onPress = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.name == other.name
            && one.id == other.id
            && one.dbm == other.dbm
            && one.share == other.share
            && one.secured == other.secured
            && one.inUse == other.inUse
            && (one.onPress == nil) == (other.onPress == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A colour as text, with a swatch of it over chequers so that its alpha channel shows.
public struct ColorFieldOptions: MaybeEmptyOptions {
    public static let component = "color_field"
    /// Drawn above the box.
    public var label: String
    /// Its id for others. Made from the label if left out, or "color" without one.
    public var id: String
    /// The colour it starts with, as #rgb or #rrggbb, also without the # and in capitals. With `alpha` also #rgba and #rrggbbaa. What isn't a colour is left out. The empty text: there is none, if that is allowed or it is `required`. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing.
    public var value: String?
    /// There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do.
    public var allowEmpty: Bool
    /// It has an alpha channel: eight digits instead of six.
    public var alpha: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person set another colour. `text` is what value() gives, in small letters: #3d9bff. `rgba` is 0xRRGGBBAA.
    public var onChange: (@MainActor (_ text: String, _ rgba: Int) -> Void)?
    /// Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one.
    public var onDone: (@MainActor (_ text: String, _ rgba: Int) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A colour as text, with a swatch of it over chequers so that its alpha channel shows.
    public init(
        label: String = "",
        id: String = "",
        value: String? = "#000000",
        allowEmpty: Bool = false,
        alpha: Bool = false,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ text: String, _ rgba: Int) -> Void)? = nil,
        onDone: (@MainActor (_ text: String, _ rgba: Int) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.allowEmpty = allowEmpty
        self.alpha = alpha
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "allow_empty", "alpha", "width", "on_change", "on_done", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.string("value") : from.isLeftOut("value") ? "#000000" : nil
        allowEmpty = try from.bool("allow_empty", or: false)
        alpha = try from.bool("alpha", or: false)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0, a1 in from.send("on_change", [ArxValue(a0), ArxValue(a1)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0, a1 in from.send("on_done", [ArxValue(a0), ArxValue(a1)]) } } else { onDone = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.allowEmpty == other.allowEmpty
            && one.alpha == other.alpha
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// How much of a colour there is, on a track from clear to the colour over chequers.
public struct AlphaSliderOptions: ValueOptions {
    public static let component = "alpha_slider"
    /// Drawn above the track, with the number across from it.
    public var label: String
    /// Its id for others. Made from the label if left out, or "alpha" without one.
    public var id: String
    /// The colour that the track goes to.
    public var color: ArxRGB
    /// Percent. 0 is clear, 100 opaque.
    public var value: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person set another value.
    public var onChange: (@MainActor (_ percent: Int) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// How much of a colour there is, on a track from clear to the colour over chequers.
    public init(
        label: String = "",
        id: String = "",
        color: ArxRGB = 0x000000,
        value: Int = 100,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ percent: Int) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.color = color
        self.value = value
        self.width = width
        self.onChange = onChange
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "color", "value", "width", "on_change", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        color = try from.color("color", or: 0x000000)
        value = try from.int("value", or: 100)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.color == other.color
            && one.value == other.value
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A colour by its parts, each on a track with its number.
public struct ChannelsOptions: ValueOptions, PartsOptions {
    public static let component = "channels"
    /// Drawn above the tracks, with the colour as text across from it.
    public var label: String
    /// Its id for others. Made from the label if left out, or "color" without one.
    public var id: String
    /// The colour it starts with, as #rgb or #rrggbb, also without the # and in capitals. With `alpha` also #rgba and #rrggbbaa.
    public var value: String
    /// Which parts. rgb: red, green and blue, 0 to 255. hsv: hue 0 to 359, saturation and value 0 to 100. hsl: hue 0 to 359, saturation and lightness 0 to 100.
    public var space: ColorSpace
    /// A fourth track, 0 to 100 percent.
    public var alpha: Bool
    /// What a step of the dial adds. 0 is 5 for red, green and blue, 4 degrees for a hue, and 2 percent for the others.
    public var step: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person set another colour. `text` is what value() gives, in small letters: #3d9bff. `rgba` is 0xRRGGBBAA.
    public var onChange: (@MainActor (_ text: String, _ rgba: Int) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String
    /// These parts can't be changed now, while the others can. They are dim, the dial passes them by, and neither a finger nor others change them: `enabled` is false, with the reason. The app can still say what they are. While all of it is disabled so are they, each for its own reason if it has one. Everything that isn't in the list can be changed.
    public var disabledParts: [DisabledPart]
    /// This part has the mark of the dial, by the same word as in disabled_parts. For who has the dial itself and a scene of its own, and only draws with this component. The mark is drawn on any stage, also on one without a dial, and is nothing but drawn: the stage's own focus stays where it is, nothing is held, no value changes, and nobody is told. While a part is marked the component draws no other mark. It goes by the part and not by a place of the dial, as one place can be for two parts: x and y, on and amount. Empty, or a part that isn't there: no mark.
    public var markedPart: String
    /// Who has the dial holds that part, so the mark is that of something that is held.
    public var markedPartHeld: Bool
    /// What the app calls these parts, in place of the kit's own words: where the component writes a name, and for who hears it. A part that isn't in it has the kit's word. Ids don't go by it, and neither does the word in disabled_parts and marked_part. An envelope's stage and an xy_field's target can have a `label` of their own: this goes before it.
    public var partNames: [PartName]

    /// A colour by its parts, each on a track with its number.
    public init(
        label: String = "",
        id: String = "",
        value: String = "#000000",
        space: ColorSpace = .rgb,
        alpha: Bool = false,
        step: Int = 0,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ text: String, _ rgba: Int) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = "",
        disabledParts: [DisabledPart] = [],
        markedPart: String = "",
        markedPartHeld: Bool = false,
        partNames: [PartName] = []
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.space = space
        self.alpha = alpha
        self.step = step
        self.width = width
        self.onChange = onChange
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
        self.disabledParts = disabledParts
        self.markedPart = markedPart
        self.markedPartHeld = markedPartHeld
        self.partNames = partNames
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "space", "alpha", "step", "width", "on_change", "changed", "now", "disabled", "hidden", "learning", "why_disabled", "disabled_parts", "marked_part", "marked_part_held", "part_names"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.string("value", or: "#000000")
        space = try from.choice("space", or: ColorSpace.rgb)
        alpha = try from.bool("alpha", or: false)
        step = try from.int("step", or: 0)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0, a1 in from.send("on_change", [ArxValue(a0), ArxValue(a1)]) } } else { onChange = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
        disabledParts = try from.records("disabled_parts", or: []) { try DisabledPart(from: $0) }
        markedPart = try from.string("marked_part", or: "")
        markedPartHeld = try from.bool("marked_part_held", or: false)
        partNames = try from.records("part_names", or: []) { try PartName(from: $0) }
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.space == other.space
            && one.alpha == other.alpha
            && one.step == other.step
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
            && one.disabledParts == other.disabledParts
            && one.markedPart == other.markedPart
            && one.markedPartHeld == other.markedPartHeld
            && one.partNames == other.partNames
    }
}

/// One colour of a few.
public struct Swatch: Equatable, Sendable {
    /// The colour, as #rgb or #rrggbb, also without the # and in capitals, or with an alpha channel.
    public var color: String
    /// What it is called for others. The colour as text if left out.
    public var name: String

    /// One colour of a few.
    public init(
        color: String,
        name: String = ""
    ) {
        self.color = color
        self.name = name
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["color", "name"])
        color = try from.string("color")
        name = try from.string("name", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.color == other.color
            && one.name == other.name
    }
}

/// A few colours to choose from, and the last ones that were used.
public struct SwatchesOptions: ValueOptions {
    public static let component = "swatches"
    /// Drawn above it.
    public var label: String
    /// Its id for others. Made from the label if left out, or "swatches" without one.
    public var id: String
    /// The colours. What isn't one, or is there already, is left out.
    public var colors: [Swatch]
    /// The colour that is chosen at first. Empty is none. One that isn't among them, or no colour at all: none as well.
    public var value: String
    /// How many of the last colours given to use() are kept, in a row of their own. In memory only.
    public var remember: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person set another colour. `text` is what value() gives, in small letters: #3d9bff. `rgba` is 0xRRGGBBAA.
    public var onChange: (@MainActor (_ text: String, _ rgba: Int) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A few colours to choose from, and the last ones that were used.
    public init(
        label: String = "",
        id: String = "",
        colors: [Swatch] = [],
        value: String = "",
        remember: Int = 0,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ text: String, _ rgba: Int) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.colors = colors
        self.value = value
        self.remember = remember
        self.width = width
        self.onChange = onChange
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "colors", "value", "remember", "width", "on_change", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        colors = try from.records("colors", or: []) { try Swatch(from: $0) }
        value = try from.string("value", or: "")
        remember = try from.int("remember", or: 0)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0, a1 in from.send("on_change", [ArxValue(a0), ArxValue(a1)]) } } else { onChange = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.colors == other.colors
            && one.value == other.value
            && one.remember == other.remember
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A row of a settings page with a colour at its end, which opens a picker in a sheet.
public struct ColorWellOptions: ValueOptions {
    public static let component = "color_well"
    /// Drawn at the start of the row, and as the title of the sheet.
    public var label: String
    /// Its id for others. Made from the label if left out, or "color" without one.
    public var id: String
    /// The colour it starts with, as #rgb or #rrggbb, also without the # and in capitals. With `alpha` also #rgba and #rrggbbaa. The empty text: there is none, if `allow_empty` says that there may be none. Null: nobody knows it. It shows an empty swatch then, with -- in it if nobody knows it.
    public var value: String?
    /// There may be none: the empty text is a value like any other then. At the end of the row is a place that says so at once, by a dial and by a finger, as long as there is something.
    public var allowEmpty: Bool
    /// The picker also sets an alpha channel.
    public var alpha: Bool
    /// How the picker is laid out, as for color_picker.
    public var layout: PickerLayout
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person set another colour. `text` is what value() gives, in small letters: #3d9bff. `rgba` is 0xRRGGBBAA.
    public var onChange: (@MainActor (_ text: String, _ rgba: Int) -> Void)?
    /// Called when its picker closes, however that is, and the colour is another than when it opened. Also when somebody else gives a colour as text. on_change is called for each step before that.
    public var onDone: (@MainActor (_ text: String, _ rgba: Int) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A row of a settings page with a colour at its end, which opens a picker in a sheet.
    public init(
        label: String = "",
        id: String = "",
        value: String? = "#000000",
        allowEmpty: Bool = false,
        alpha: Bool = false,
        layout: PickerLayout = .square,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ text: String, _ rgba: Int) -> Void)? = nil,
        onDone: (@MainActor (_ text: String, _ rgba: Int) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.allowEmpty = allowEmpty
        self.alpha = alpha
        self.layout = layout
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "allow_empty", "alpha", "layout", "width", "on_change", "on_done", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.string("value") : from.isLeftOut("value") ? "#000000" : nil
        allowEmpty = try from.bool("allow_empty", or: false)
        alpha = try from.bool("alpha", or: false)
        layout = try from.choice("layout", or: PickerLayout.square)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0, a1 in from.send("on_change", [ArxValue(a0), ArxValue(a1)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0, a1 in from.send("on_done", [ArxValue(a0), ArxValue(a1)]) } } else { onDone = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.allowEmpty == other.allowEmpty
            && one.alpha == other.alpha
            && one.layout == other.layout
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// Two to eight colours along a line, each with its place.
public struct GradientFieldOptions: FieldOptions {
    public static let component = "gradient_field"
    /// Drawn above it.
    public var label: String
    /// Its id for others. Made from the label if left out, or "gradient" without one.
    public var id: String
    /// What it starts with: "#ff0000 0%, #0000ff 100%", in order. Without any places they are at equal distances. Left out it goes from black to white.
    public var value: String
    /// Its colours can be seen through.
    public var alpha: Bool
    /// How the picker for a colour is laid out.
    public var layout: PickerLayout
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person moved, changed, added or took away one.
    public var onChange: (@MainActor (_ text: String) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Two to eight colours along a line, each with its place.
    public init(
        label: String = "",
        id: String = "",
        value: String = "",
        alpha: Bool = false,
        layout: PickerLayout = .square,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ text: String) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.alpha = alpha
        self.layout = layout
        self.width = width
        self.onChange = onChange
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "alpha", "layout", "width", "on_change", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.string("value", or: "")
        alpha = try from.bool("alpha", or: false)
        layout = try from.choice("layout", or: PickerLayout.square)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.alpha == other.alpha
            && one.layout == other.layout
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// Letters, numbers and signs to type with.
public struct KeyboardOptions: ControlOptions {
    public static let component = "keyboard"
    /// What it is for, for others. It isn't drawn.
    public var label: String
    /// Its id for others. Made from the label if left out, or "keyboard" without one.
    public var id: String
    /// text: letters, numbers and signs. email: the same with @, point and hyphen in place of the space. url: with point, hyphen and slash. number: digits, point and hyphen. hex: 0 to 9 and a to f. digits: 0 to 9.
    public var layout: KeyLayout
    /// What it starts with, if its layout has pages.
    public var page: KeyPage
    /// Others don't get its keys.
    public var secret: Bool
    /// How wide it is: pixels, as wide as the screen has room for (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called with one letter, or with "delete".
    public var onKey: (@MainActor (_ key: String) -> Void)?
    /// Called when a person pressed the key for done.
    public var onDone: (@MainActor () -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Letters, numbers and signs to type with.
    public init(
        label: String = "",
        id: String = "",
        layout: KeyLayout = .text,
        page: KeyPage = .letters,
        secret: Bool = false,
        width: ArxWidth = .natural,
        onKey: (@MainActor (_ key: String) -> Void)? = nil,
        onDone: (@MainActor () -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.layout = layout
        self.page = page
        self.secret = secret
        self.width = width
        self.onKey = onKey
        self.onDone = onDone
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "layout", "page", "secret", "width", "on_key", "on_done", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        layout = try from.choice("layout", or: KeyLayout.text)
        page = try from.choice("page", or: KeyPage.letters)
        secret = try from.bool("secret", or: false)
        width = try from.width("width", or: .natural)
        if try from.isGiven("on_key") { onKey = { a0 in from.send("on_key", [ArxValue(a0)]) } } else { onKey = nil }
        if try from.isGiven("on_done") { onDone = { from.send("on_done", []) } } else { onDone = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.layout == other.layout
            && one.page == other.page
            && one.secret == other.secret
            && one.width == other.width
            && (one.onKey == nil) == (other.onKey == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// Whether a text will do, and if it won't, why.
public struct Verdict: Equatable, Sendable {
    /// It will do.
    public var valid: Bool
    /// Words for a person. Left out, those of the reason.
    public var why: String
    /// The id of the reason, from cases/reasons.json or the app's own. Left out: not_valid.
    public var id: String

    /// Whether a text will do, and if it won't, why.
    public init(
        valid: Bool = true,
        why: String = "",
        id: String = ""
    ) {
        self.valid = valid
        self.why = why
        self.id = id
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["valid", "why", "id"])
        valid = try from.bool("valid", or: true)
        why = try from.string("why", or: "")
        id = try from.string("id", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.valid == other.valid
            && one.why == other.why
            && one.id == other.id
    }
}

/// One line of text.
public struct TextFieldOptions: EmptyByItselfOptions {
    public static let component = "text_field"
    /// Drawn above the box.
    public var label: String
    /// Its id for others. Made from the label if left out, or "text" without one.
    public var id: String
    /// What it starts with. One that isn't valid is kept, and it says so. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing.
    public var value: String?
    /// True: there may be none, and at the end of the box is a place that says so at once, by a dial and by a finger. False: there has to be something, without the mark of `required`. Null: there may be none unless it is `required`, as before, and it has no such place.
    public var allowEmpty: Bool?
    /// Shown while there is nothing in it.
    public var placeholder: String
    /// How many letters there may be. A letter is one code point. 0 is 255.
    public var maxLength: Int
    /// The layout of the keyboard, and what the dial's wheel has. It doesn't say what is valid: that is for `validate`.
    public var kind: KeyLayout
    /// Whether a text will do. Gives back `valid`, and if it isn't, the id of a reason and words for a person, both of which may be left out.
    public var validate: (@MainActor (_ text: String) -> Verdict)?
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called with each letter that a person typed or took away, also while the text isn't valid yet.
    public var onChange: (@MainActor (_ text: String) -> Void)?
    /// Called when a person says that the text is done, and only with a valid one. Not when the focus only goes elsewhere: that begins no search and sends nothing.
    public var onDone: (@MainActor (_ text: String) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// One line of text.
    public init(
        label: String = "",
        id: String = "",
        value: String? = "",
        allowEmpty: Bool? = nil,
        placeholder: String = "",
        maxLength: Int = 0,
        kind: KeyLayout = .text,
        validate: (@MainActor (_ text: String) -> Verdict)? = nil,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ text: String) -> Void)? = nil,
        onDone: (@MainActor (_ text: String) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.allowEmpty = allowEmpty
        self.placeholder = placeholder
        self.maxLength = maxLength
        self.kind = kind
        self.validate = validate
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "allow_empty", "placeholder", "max_length", "kind", "width", "on_change", "on_done", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.string("value") : from.isLeftOut("value") ? "" : nil
        allowEmpty = try from.given("allow_empty") ? from.bool("allow_empty") : nil
        placeholder = try from.string("placeholder", or: "")
        maxLength = try from.int("max_length", or: 0)
        kind = try from.choice("kind", or: KeyLayout.text)
        validate = from.aid.check
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.allowEmpty == other.allowEmpty
            && one.placeholder == other.placeholder
            && one.maxLength == other.maxLength
            && one.kind == other.kind
            && (one.validate == nil) == (other.validate == nil)
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A password: dots, with an eye that shows it.
public struct SecretFieldOptions: EmptyByItselfOptions {
    public static let component = "secret_field"
    /// Drawn above the box.
    public var label: String
    /// Its id for others. Made from the label if left out, or "password" without one.
    public var id: String
    /// What it starts with. One that isn't valid is kept, and it says so. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing.
    public var value: String?
    /// True: there may be none, and at the end of the box is a place that says so at once, by a dial and by a finger. False: there has to be something, without the mark of `required`. Null: there may be none unless it is `required`, as before, and it has no such place.
    public var allowEmpty: Bool?
    /// Shown while there is nothing in it.
    public var placeholder: String
    /// How many letters there may be. A letter is one code point. 0 is 255.
    public var maxLength: Int
    /// The layout of the keyboard, and what the dial's wheel has. It doesn't say what is valid: that is for `validate`.
    public var kind: KeyLayout
    /// Whether a text will do. Gives back `valid`, and if it isn't, the id of a reason and words for a person, both of which may be left out.
    public var validate: (@MainActor (_ text: String) -> Verdict)?
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called with each letter that a person typed or took away, also while the text isn't valid yet.
    public var onChange: (@MainActor (_ text: String) -> Void)?
    /// Called when a person says that the text is done, and only with a valid one. Not when the focus only goes elsewhere: that begins no search and sends nothing.
    public var onDone: (@MainActor (_ text: String) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A password: dots, with an eye that shows it.
    public init(
        label: String = "",
        id: String = "",
        value: String? = "",
        allowEmpty: Bool? = nil,
        placeholder: String = "",
        maxLength: Int = 0,
        kind: KeyLayout = .text,
        validate: (@MainActor (_ text: String) -> Verdict)? = nil,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ text: String) -> Void)? = nil,
        onDone: (@MainActor (_ text: String) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.allowEmpty = allowEmpty
        self.placeholder = placeholder
        self.maxLength = maxLength
        self.kind = kind
        self.validate = validate
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "allow_empty", "placeholder", "max_length", "kind", "width", "on_change", "on_done", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.string("value") : from.isLeftOut("value") ? "" : nil
        allowEmpty = try from.given("allow_empty") ? from.bool("allow_empty") : nil
        placeholder = try from.string("placeholder", or: "")
        maxLength = try from.int("max_length", or: 0)
        kind = try from.choice("kind", or: KeyLayout.text)
        validate = from.aid.check
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.allowEmpty == other.allowEmpty
            && one.placeholder == other.placeholder
            && one.maxLength == other.maxLength
            && one.kind == other.kind
            && (one.validate == nil) == (other.validate == nil)
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A text that is kept elsewhere and never comes here: it says that there is one, and takes a new one in its place.
public struct UnseenFieldOptions: EmptyByItselfOptions {
    public static let component = "unseen_field"
    /// Drawn above the box.
    public var label: String
    /// Its id for others. Made from the label if left out, or "text" without one.
    public var id: String
    /// Whether there is one, where it is kept: the box says "Entered" then. Null: nobody knows, and it shows as --.
    public var entered: Bool?
    /// The app's mark for the one that there is: any text that is another one each time that it is set, also to the same. It is never shown, nobody else is told, and it goes back to the app as `from`. If it is another one than when somebody began to type, "There is another one by now" stands below the box until what they typed is gone.
    public var mark: String
    /// What was typed here, and that the app hasn't taken yet. It is all of a new one and never a part of the one that is there. It stays after on_done, as the app may refuse it: the app empties it once it has it.
    public var value: String
    /// True: there may be none, and at the end of the box is a place that says so at once, by a dial and by a finger. False: there has to be something, without the mark of `required`. Null: there may be none unless it is `required`, as before, and it has no such place.
    public var allowEmpty: Bool?
    /// Shown while there is none.
    public var placeholder: String
    /// How many letters there may be. A letter is one code point. 0 is 255.
    public var maxLength: Int
    /// The layout of the keyboard, and what the dial's wheel has. It doesn't say what is valid: that is for `validate`.
    public var kind: KeyLayout
    /// Whether a text will do. Gives back `valid`, and if it isn't, the id of a reason and words for a person, both of which may be left out.
    public var validate: (@MainActor (_ text: String) -> Verdict)?
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called with each letter that a person typed or took away, with what was typed here so far. It is a new text on its way, and not the value: that is told by on_done.
    public var onChange: (@MainActor (_ text: String) -> Void)?
    /// Called when a person gives a new one, or says that there is to be none: then the text is empty. Only with one that will do, and not when the focus only goes elsewhere. `from` is the mark of the one that was there when they began, so an app can refuse it if that isn't so any more. If they give the same again after that, it is the one that they were told of since. `entered` is whether there is one now, as far as this goes.
    public var onDone: (@MainActor (_ text: String, _ from: String, _ entered: Bool) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A text that is kept elsewhere and never comes here: it says that there is one, and takes a new one in its place.
    public init(
        label: String = "",
        id: String = "",
        entered: Bool? = false,
        mark: String = "",
        value: String = "",
        allowEmpty: Bool? = nil,
        placeholder: String = "",
        maxLength: Int = 0,
        kind: KeyLayout = .text,
        validate: (@MainActor (_ text: String) -> Verdict)? = nil,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ text: String) -> Void)? = nil,
        onDone: (@MainActor (_ text: String, _ from: String, _ entered: Bool) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.entered = entered
        self.mark = mark
        self.value = value
        self.allowEmpty = allowEmpty
        self.placeholder = placeholder
        self.maxLength = maxLength
        self.kind = kind
        self.validate = validate
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "entered", "mark", "value", "allow_empty", "placeholder", "max_length", "kind", "width", "on_change", "on_done", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        entered = try from.given("entered") ? from.bool("entered") : from.isLeftOut("entered") ? false : nil
        mark = try from.string("mark", or: "")
        value = try from.string("value", or: "")
        allowEmpty = try from.given("allow_empty") ? from.bool("allow_empty") : nil
        placeholder = try from.string("placeholder", or: "")
        maxLength = try from.int("max_length", or: 0)
        kind = try from.choice("kind", or: KeyLayout.text)
        validate = from.aid.check
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0, a1, a2 in from.send("on_done", [ArxValue(a0), ArxValue(a1), ArxValue(a2)]) } } else { onDone = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.entered == other.entered
            && one.mark == other.mark
            && one.value == other.value
            && one.allowEmpty == other.allowEmpty
            && one.placeholder == other.placeholder
            && one.maxLength == other.maxLength
            && one.kind == other.kind
            && (one.validate == nil) == (other.validate == nil)
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A text that a list follows while it is typed.
public struct SearchFieldOptions: EmptyByItselfOptions {
    public static let component = "search_field"
    /// Drawn above the box.
    public var label: String
    /// Its id for others. Made from the label if left out, or "search" without one.
    public var id: String
    /// What it starts with. The list follows it at once. One that isn't valid is kept, and it says so. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing.
    public var value: String?
    /// True: there may be none, and at the end of the box is a place that says so at once, by a dial and by a finger. False: there has to be something, without the mark of `required`. Null: there may be none unless it is `required`, as before, and it has no such place.
    public var allowEmpty: Bool?
    /// Shown while there is nothing in it.
    public var placeholder: String
    /// How many letters there may be. A letter is one code point. 0 is 255.
    public var maxLength: Int
    /// The list, which then only shows what has every word of the text in its label or detail. Words are what is between spaces, and a to z are the same in capitals.
    public var list: Component?
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called with each letter that a person typed or took away, also while the text isn't valid yet.
    public var onChange: (@MainActor (_ text: String) -> Void)?
    /// Called when a person says that the text is done, and only with a valid one. Not when the focus only goes elsewhere: that begins no search and sends nothing.
    public var onDone: (@MainActor (_ text: String) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A text that a list follows while it is typed.
    public init(
        label: String = "",
        id: String = "",
        value: String? = "",
        allowEmpty: Bool? = nil,
        placeholder: String = ArxWords.search,
        maxLength: Int = 0,
        list: Component? = nil,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ text: String) -> Void)? = nil,
        onDone: (@MainActor (_ text: String) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.allowEmpty = allowEmpty
        self.placeholder = placeholder
        self.maxLength = maxLength
        self.list = list
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "allow_empty", "placeholder", "max_length", "list", "width", "on_change", "on_done", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.string("value") : from.isLeftOut("value") ? "" : nil
        allowEmpty = try from.given("allow_empty") ? from.bool("allow_empty") : nil
        placeholder = try from.string("placeholder", or: ArxWords.search)
        maxLength = try from.int("max_length", or: 0)
        list = try from.given("list") ? from.component("list") : nil
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.allowEmpty == other.allowEmpty
            && one.placeholder == other.placeholder
            && one.maxLength == other.maxLength
            && one.list === other.list
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A code of so many digits, with a box for each.
public struct CodeFieldOptions: EmptyByItselfOptions {
    public static let component = "code_field"
    /// Drawn above the boxes.
    public var label: String
    /// Its id for others. Made from the label if left out, or "code" without one.
    public var id: String
    /// What it starts with: a code, or half of one as entered() writes it. What can't be in its boxes, or is more than they are, is left out. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing.
    public var value: String?
    /// True: there may be none, and at the end of the box is a place that says so at once, by a dial and by a finger. False: there has to be something, without the mark of `required`. Null: there may be none unless it is `required`, as before, and it has no such place.
    public var allowEmpty: Bool?
    /// How many boxes, from 1 to 12.
    public var digits: Int
    /// Also A to Z, always in capitals.
    public var letters: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called with each box that a person filled or emptied, before on_done. `text` is what entered() gives, and `valid` whether that will do, as is_valid() says: all boxes are full, or none is and there may be none. An app that keeps the value keeps this text.
    public var onChange: (@MainActor (_ text: String, _ valid: Bool) -> Void)?
    /// Called when all boxes are full and a person has filled the last one.
    public var onDone: (@MainActor (_ code: String) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A code of so many digits, with a box for each.
    public init(
        label: String = "",
        id: String = "",
        value: String? = "",
        allowEmpty: Bool? = nil,
        digits: Int = 6,
        letters: Bool = false,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ text: String, _ valid: Bool) -> Void)? = nil,
        onDone: (@MainActor (_ code: String) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.allowEmpty = allowEmpty
        self.digits = digits
        self.letters = letters
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "allow_empty", "digits", "letters", "width", "on_change", "on_done", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.given("value") ? from.string("value") : from.isLeftOut("value") ? "" : nil
        allowEmpty = try from.given("allow_empty") ? from.bool("allow_empty") : nil
        digits = try from.int("digits", or: 6)
        letters = try from.bool("letters", or: false)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0, a1 in from.send("on_change", [ArxValue(a0), ArxValue(a1)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.allowEmpty == other.allowEmpty
            && one.digits == other.digits
            && one.letters == other.letters
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// Bytes in hex, always the same number of them.
public struct HexFieldOptions: MaybeEmptyOptions {
    public static let component = "hex_field"
    /// Drawn above the box.
    public var label: String
    /// Its id for others. Made from the label if left out, or "bytes" without one.
    public var id: String
    /// How many, from 1 to 32.
    public var bytes: Int
    /// What it starts with: two digits for each byte. A colon, a hyphen or a space may be between bytes, the same everywhere and at equal distances. Zeros if left out. What isn't valid is left out. The empty text: there is none, if that is allowed or it is `required`. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing.
    public var value: String?
    /// There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do.
    public var allowEmpty: Bool
    /// What is written between bytes: a colon, a hyphen, a space, or nothing. In C++ a character, or 0.
    public var separator: String
    /// How many bytes are between two separators.
    public var group: Int
    /// Turning changes one digit of a byte. A press goes on to the second, and the next one lets go. Switched off, turning goes through all 256 values, and the next press lets go.
    public var byDigit: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person set other bytes.
    public var onChange: (@MainActor (_ text: String) -> Void)?
    /// Called when a person is done with it, and only with a value that will do: with Enter, with the kit's own key for it, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one.
    public var onDone: (@MainActor (_ text: String) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Bytes in hex, always the same number of them.
    public init(
        label: String = "",
        id: String = "",
        bytes: Int = 4,
        value: String? = "",
        allowEmpty: Bool = false,
        separator: String = "",
        group: Int = 1,
        byDigit: Bool = true,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ text: String) -> Void)? = nil,
        onDone: (@MainActor (_ text: String) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.bytes = bytes
        self.value = value
        self.allowEmpty = allowEmpty
        self.separator = separator
        self.group = group
        self.byDigit = byDigit
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "bytes", "value", "allow_empty", "separator", "group", "by_digit", "width", "on_change", "on_done", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        bytes = try from.int("bytes", or: 4)
        value = try from.given("value") ? from.string("value") : from.isLeftOut("value") ? "" : nil
        allowEmpty = try from.bool("allow_empty", or: false)
        separator = try from.string("separator", or: "")
        group = try from.int("group", or: 1)
        byDigit = try from.bool("by_digit", or: true)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.bytes == other.bytes
            && one.value == other.value
            && one.allowEmpty == other.allowEmpty
            && one.separator == other.separator
            && one.group == other.group
            && one.byDigit == other.byDigit
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A button that has to be held until its ring is full.
public struct HoldToConfirmOptions: ControlOptions {
    public static let component = "hold_to_confirm"
    /// What it is called, on the screen and to others.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// In the middle of the ring. A check if left out.
    public var icon: ArxIcon?
    /// Its colour.
    public var tone: Tone
    /// How long it has to be held, in milliseconds.
    public var ms: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called once, as soon as the ring is full.
    public var onConfirm: (@MainActor () -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A button that has to be held until its ring is full.
    public init(
        label: String = "",
        id: String = "",
        icon: ArxIcon? = nil,
        tone: Tone = .danger,
        ms: Int = 1500,
        width: ArxWidth = .fill,
        onConfirm: (@MainActor () -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.icon = icon
        self.tone = tone
        self.ms = ms
        self.width = width
        self.onConfirm = onConfirm
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "icon", "tone", "ms", "width", "on_confirm", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        icon = try from.icon("icon")
        tone = try from.choice("tone", or: Tone.danger)
        ms = try from.int("ms", or: 1500)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_confirm") { onConfirm = { from.send("on_confirm", []) } } else { onConfirm = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.icon == other.icon
            && one.tone == other.tone
            && one.ms == other.ms
            && one.width == other.width
            && (one.onConfirm == nil) == (other.onConfirm == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A handle that has to go all the way across. Its end confirms.
public struct SlideToConfirmOptions: ControlOptions {
    public static let component = "slide_to_confirm"
    /// What it is called, on the screen and to others.
    public var label: String
    /// Its id for others. Made from the label if left out.
    public var id: String
    /// On the handle. An arrow if left out.
    public var icon: ArxIcon?
    /// Its colour.
    public var tone: Tone
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when its handle reaches the end.
    public var onConfirm: (@MainActor () -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A handle that has to go all the way across. Its end confirms.
    public init(
        label: String = "",
        id: String = "",
        icon: ArxIcon? = nil,
        tone: Tone = .danger,
        width: ArxWidth = .fill,
        onConfirm: (@MainActor () -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.icon = icon
        self.tone = tone
        self.width = width
        self.onConfirm = onConfirm
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "icon", "tone", "width", "on_confirm", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        icon = try from.icon("icon")
        tone = try from.choice("tone", or: Tone.danger)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_confirm") { onConfirm = { from.send("on_confirm", []) } } else { onConfirm = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.icon == other.icon
            && one.tone == other.tone
            && one.width == other.width
            && (one.onConfirm == nil) == (other.onConfirm == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A text with a button that does nothing before the text was scrolled to its end.
public struct ReadFirstOptions: ControlOptions {
    public static let component = "read_first"
    /// Over the text. It stays where it is.
    public var title: String
    /// What has to be read.
    public var text: String
    /// Its id for others. Made from the title if left out, or else from what the button says.
    public var id: String
    /// What the button says. It is also what the action is called.
    public var button: String
    /// The colour of the button.
    public var tone: Tone
    /// How high the box with the text may be, in pixels. 0 is a third of the screen.
    public var height: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when the button was pressed after the text was read.
    public var onConfirm: (@MainActor () -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A text with a button that does nothing before the text was scrolled to its end.
    public init(
        title: String = "",
        text: String = "",
        id: String = "",
        button: String = "",
        tone: Tone = .primary,
        height: Int = 0,
        width: ArxWidth = .fill,
        onConfirm: (@MainActor () -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.title = title
        self.text = text
        self.id = id
        self.button = button
        self.tone = tone
        self.height = height
        self.width = width
        self.onConfirm = onConfirm
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["title", "text", "id", "button", "tone", "height", "width", "on_confirm", "disabled", "hidden", "learning", "why_disabled"])
        title = try from.string("title", or: "")
        text = try from.string("text", or: "")
        id = try from.string("id", or: "")
        button = try from.string("button", or: "")
        tone = try from.choice("tone", or: Tone.primary)
        height = try from.int("height", or: 0)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_confirm") { onConfirm = { from.send("on_confirm", []) } } else { onConfirm = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.title == other.title
            && one.text == other.text
            && one.id == other.id
            && one.button == other.button
            && one.tone == other.tone
            && one.height == other.height
            && one.width == other.width
            && (one.onConfirm == nil) == (other.onConfirm == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// One stage of an envelope, such as its attack.
public struct EnvelopeStage: Equatable, Sendable {
    /// Its id. Made from the label if left out. attack, hold, decay, sustain and release have their names in words.json.
    public var id: String
    /// What it is called. Left out: the word for its id.
    public var label: String
    /// How long it takes, in ms. Null: it lasts as long as the note is held.
    public var time: Double?
    /// Where it ends, from 0 to 1. Null: at the level of the next stage that has one, as a decay ends at the sustain.
    public var level: Double?
    /// Its level can't be set: an attack always ends at 1, and a release at 0.
    public var fixed: Bool
    /// How it gets there. 0 is straight, up to 1 is quick at first and then slower, and down to -1 the other way: cases/shapes.json.
    public var curve: Double
    /// What its time is put back to.
    public var defaultTime: Double?
    /// What its level is put back to.
    public var defaultLevel: Double?
    /// How long it is as a share of its longest, from 0 to 1, where nobody knows the ms. It goes before `time`. Null: it says a time, or lasts.
    public var place: Double?
    /// How many whole steps `place` has. 0: 200.
    public var steps: Int
    /// What its place is put back to.
    public var defaultPlace: Double?
    /// How many whole steps its level has. 0: it goes by hundredths, and has no scale.
    public var levelSteps: Int
    /// Asked what to write in place of its time, or its place. Null: the kit writes that itself.
    public var timeSays: (@MainActor (_ value: Double) -> String)?
    /// The same for its level.
    public var levelSays: (@MainActor (_ value: Double) -> String)?

    /// One stage of an envelope, such as its attack.
    public init(
        id: String = "",
        label: String = "",
        time: Double? = nil,
        level: Double? = nil,
        fixed: Bool = false,
        curve: Double = 0,
        defaultTime: Double? = nil,
        defaultLevel: Double? = nil,
        place: Double? = nil,
        steps: Int = 0,
        defaultPlace: Double? = nil,
        levelSteps: Int = 0,
        timeSays: (@MainActor (_ value: Double) -> String)? = nil,
        levelSays: (@MainActor (_ value: Double) -> String)? = nil
    ) {
        self.id = id
        self.label = label
        self.time = time
        self.level = level
        self.fixed = fixed
        self.curve = curve
        self.defaultTime = defaultTime
        self.defaultLevel = defaultLevel
        self.place = place
        self.steps = steps
        self.defaultPlace = defaultPlace
        self.levelSteps = levelSteps
        self.timeSays = timeSays
        self.levelSays = levelSays
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["id", "label", "time", "level", "fixed", "curve", "default_time", "default_level", "place", "steps", "default_place", "level_steps", "time_says", "level_says"])
        id = try from.string("id", or: "")
        label = try from.string("label", or: "")
        time = try from.given("time") ? from.number("time") : nil
        level = try from.given("level") ? from.number("level") : nil
        fixed = try from.bool("fixed", or: false)
        curve = try from.number("curve", or: 0)
        defaultTime = try from.given("default_time") ? from.number("default_time") : nil
        defaultLevel = try from.given("default_level") ? from.number("default_level") : nil
        place = try from.given("place") ? from.number("place") : nil
        steps = try from.int("steps", or: 0)
        defaultPlace = try from.given("default_place") ? from.number("default_place") : nil
        levelSteps = try from.int("level_steps", or: 0)
        timeSays = try from.says("time_says")
        levelSays = try from.says("level_says")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.id == other.id
            && one.label == other.label
            && one.time == other.time
            && one.level == other.level
            && one.fixed == other.fixed
            && one.curve == other.curve
            && one.defaultTime == other.defaultTime
            && one.defaultLevel == other.defaultLevel
            && one.place == other.place
            && one.steps == other.steps
            && one.defaultPlace == other.defaultPlace
            && one.levelSteps == other.levelSteps
            && (one.timeSays == nil) == (other.timeSays == nil)
            && (one.levelSays == nil) == (other.levelSays == nil)
    }
}

/// How a sound begins, lasts and ends, as a shape with something to take hold of at each stage.
public struct EnvelopeOptions: ValueOptions, PartsOptions {
    public static let component = "envelope"
    /// Above it, across from the stage that somebody is on.
    public var label: String
    /// Its id for others. Made from the label if left out, or "envelope" without one.
    public var id: String
    /// From the first on. Left out: an attack of 10 ms, a decay of 200 ms, a sustain of 0.7 and a release of 300 ms. Any other row of stages will do, such as an attack and a decay, or one with a hold.
    public var stages: [EnvelopeStage]
    /// The shortest time that a stage can take, in ms.
    public var shortest: Double
    /// The longest one. Between the two ten times as long is as far everywhere.
    public var longest: Double
    /// How many whole steps a time has: cases/scales.json.
    public var steps: Int
    /// Times that matter, in ms. The dial stops on one.
    public var marks: [RangeMark]
    /// How each stage bends can be set, too.
    public var curves: Bool
    /// Its colour.
    public var tone: Tone
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Of the picture, in pixels. 0 is 150 on a screen of 466 pixels, and as much smaller as the screen is.
    public var height: Int
    /// A person changed one.
    public var onChange: (@MainActor (_ stage: String, _ part: String, _ value: Double) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String
    /// These parts can't be changed now, while the others can. They are dim, the dial passes them by, and neither a finger nor others change them: `enabled` is false, with the reason. The app can still say what they are. While all of it is disabled so are they, each for its own reason if it has one. Everything that isn't in the list can be changed.
    public var disabledParts: [DisabledPart]
    /// This part has the mark of the dial, by the same word as in disabled_parts. For who has the dial itself and a scene of its own, and only draws with this component. The mark is drawn on any stage, also on one without a dial, and is nothing but drawn: the stage's own focus stays where it is, nothing is held, no value changes, and nobody is told. While a part is marked the component draws no other mark. It goes by the part and not by a place of the dial, as one place can be for two parts: x and y, on and amount. Empty, or a part that isn't there: no mark.
    public var markedPart: String
    /// Who has the dial holds that part, so the mark is that of something that is held.
    public var markedPartHeld: Bool
    /// What the app calls these parts, in place of the kit's own words: where the component writes a name, and for who hears it. A part that isn't in it has the kit's word. Ids don't go by it, and neither does the word in disabled_parts and marked_part. An envelope's stage and an xy_field's target can have a `label` of their own: this goes before it.
    public var partNames: [PartName]

    /// How a sound begins, lasts and ends, as a shape with something to take hold of at each stage.
    public init(
        label: String = "",
        id: String = "",
        stages: [EnvelopeStage] = [],
        shortest: Double = 1,
        longest: Double = 10000,
        steps: Int = 200,
        marks: [RangeMark] = [],
        curves: Bool = false,
        tone: Tone = .primary,
        width: ArxWidth = .fill,
        height: Int = 0,
        onChange: (@MainActor (_ stage: String, _ part: String, _ value: Double) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = "",
        disabledParts: [DisabledPart] = [],
        markedPart: String = "",
        markedPartHeld: Bool = false,
        partNames: [PartName] = []
    ) {
        self.label = label
        self.id = id
        self.stages = stages
        self.shortest = shortest
        self.longest = longest
        self.steps = steps
        self.marks = marks
        self.curves = curves
        self.tone = tone
        self.width = width
        self.height = height
        self.onChange = onChange
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
        self.disabledParts = disabledParts
        self.markedPart = markedPart
        self.markedPartHeld = markedPartHeld
        self.partNames = partNames
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "stages", "shortest", "longest", "steps", "marks", "curves", "tone", "width", "height", "on_change", "changed", "now", "disabled", "hidden", "learning", "why_disabled", "disabled_parts", "marked_part", "marked_part_held", "part_names"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        stages = try from.records("stages", or: []) { try EnvelopeStage(from: $0) }
        shortest = try from.number("shortest", or: 1)
        longest = try from.number("longest", or: 10000)
        steps = try from.int("steps", or: 200)
        marks = try from.records("marks", or: []) { try RangeMark(from: $0) }
        curves = try from.bool("curves", or: false)
        tone = try from.choice("tone", or: Tone.primary)
        width = try from.width("width", or: .fill)
        height = try from.int("height", or: 0)
        if try from.isGiven("on_change") { onChange = { a0, a1, a2 in from.send("on_change", [ArxValue(a0), ArxValue(a1), ArxValue(a2)]) } } else { onChange = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
        disabledParts = try from.records("disabled_parts", or: []) { try DisabledPart(from: $0) }
        markedPart = try from.string("marked_part", or: "")
        markedPartHeld = try from.bool("marked_part_held", or: false)
        partNames = try from.records("part_names", or: []) { try PartName(from: $0) }
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.stages == other.stages
            && one.shortest == other.shortest
            && one.longest == other.longest
            && one.steps == other.steps
            && one.marks == other.marks
            && one.curves == other.curves
            && one.tone == other.tone
            && one.width == other.width
            && one.height == other.height
            && (one.onChange == nil) == (other.onChange == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
            && one.disabledParts == other.disabledParts
            && one.markedPart == other.markedPart
            && one.markedPartHeld == other.markedPartHeld
            && one.partNames == other.partNames
    }
}

/// A sound, or the shape of an oscillator, with marks that can be moved.
public struct WaveformOptions: ValueOptions {
    public static let component = "waveform"
    /// Above it, across from the mark that somebody is on.
    public var label: String
    /// Its id for others. Made from the label if left out, or "waveform" without one.
    public var id: String
    /// From -1 to 1, as many as there are. The lowest and the highest of each column are drawn, so no peak is lost.
    public var samples: [Double]
    /// Or one of these, for an oscillator or an LFO. Samples come first.
    public var shape: WaveShape
    /// How many turns of that shape show.
    public var turns: Double
    /// How long all of it is, in `unit`. Its marks go from 0 to this.
    public var length: Double
    /// How far one step moves a mark, and how exact it is written.
    public var step: Double
    /// Written after the place of a mark.
    public var unit: String
    /// Where it begins to play. Null: it has no such mark, as with the next three.
    public var start: Double?
    /// Where it ends.
    public var end: Double?
    /// Where what repeats begins.
    public var loopFrom: Double?
    /// Where that ends.
    public var loopTo: Double?
    /// Where it is now, as the app says. Null: it isn't shown.
    public var playhead: Double?
    /// How many times closer it is than all of it.
    public var zoom: Double
    /// Where what shows begins, in `unit`. While a mark is held it stays in view.
    public var view: Double
    /// Its colour.
    public var tone: Tone
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Of the picture, in pixels. 0 is 150 on a screen of 466 pixels, and as much smaller as the screen is.
    public var height: Int
    /// A person moved a mark.
    public var onChange: (@MainActor (_ mark: String, _ value: Double) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A sound, or the shape of an oscillator, with marks that can be moved.
    public init(
        label: String = "",
        id: String = "",
        samples: [Double] = [],
        shape: WaveShape = .none,
        turns: Double = 1,
        length: Double = 100,
        step: Double = 1,
        unit: String = "%",
        start: Double? = nil,
        end: Double? = nil,
        loopFrom: Double? = nil,
        loopTo: Double? = nil,
        playhead: Double? = nil,
        zoom: Double = 1,
        view: Double = 0,
        tone: Tone = .primary,
        width: ArxWidth = .fill,
        height: Int = 0,
        onChange: (@MainActor (_ mark: String, _ value: Double) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.samples = samples
        self.shape = shape
        self.turns = turns
        self.length = length
        self.step = step
        self.unit = unit
        self.start = start
        self.end = end
        self.loopFrom = loopFrom
        self.loopTo = loopTo
        self.playhead = playhead
        self.zoom = zoom
        self.view = view
        self.tone = tone
        self.width = width
        self.height = height
        self.onChange = onChange
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "samples", "shape", "turns", "length", "step", "unit", "start", "end", "loop_from", "loop_to", "playhead", "zoom", "view", "tone", "width", "height", "on_change", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        samples = try from.numbers("samples", or: [])
        shape = try from.choice("shape", or: WaveShape.none)
        turns = try from.number("turns", or: 1)
        length = try from.number("length", or: 100)
        step = try from.number("step", or: 1)
        unit = try from.string("unit", or: "%")
        start = try from.given("start") ? from.number("start") : nil
        end = try from.given("end") ? from.number("end") : nil
        loopFrom = try from.given("loop_from") ? from.number("loop_from") : nil
        loopTo = try from.given("loop_to") ? from.number("loop_to") : nil
        playhead = try from.given("playhead") ? from.number("playhead") : nil
        zoom = try from.number("zoom", or: 1)
        view = try from.number("view", or: 0)
        tone = try from.choice("tone", or: Tone.primary)
        width = try from.width("width", or: .fill)
        height = try from.int("height", or: 0)
        if try from.isGiven("on_change") { onChange = { a0, a1 in from.send("on_change", [ArxValue(a0), ArxValue(a1)]) } } else { onChange = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.samples == other.samples
            && one.shape == other.shape
            && one.turns == other.turns
            && one.length == other.length
            && one.step == other.step
            && one.unit == other.unit
            && one.start == other.start
            && one.end == other.end
            && one.loopFrom == other.loopFrom
            && one.loopTo == other.loopTo
            && one.playhead == other.playhead
            && one.zoom == other.zoom
            && one.view == other.view
            && one.tone == other.tone
            && one.width == other.width
            && one.height == other.height
            && (one.onChange == nil) == (other.onChange == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// What a signal looks like right now.
public struct ScopeOptions: ArxOptions {
    public static let component = "scope"
    /// Above it.
    public var label: String
    /// What there is to see. It keeps nothing of what was before.
    public var samples: [Double]
    /// Below this it is at the lower edge.
    public var min: Double
    /// Above this it is at the upper edge.
    public var max: Double
    /// It begins where it first rises through this value, so that the picture stands still. Null: with the first sample.
    public var trigger: Double?
    /// How exact values are said.
    public var step: Double
    /// Said after a value.
    public var unit: String
    /// Its colour.
    public var tone: Tone
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Of the picture, in pixels. 0 is 150 on a screen of 466 pixels, and as much smaller as the screen is.
    public var height: Int

    /// What a signal looks like right now.
    public init(
        label: String = "",
        samples: [Double] = [],
        min: Double = -1,
        max: Double = 1,
        trigger: Double? = nil,
        step: Double = 0.01,
        unit: String = "",
        tone: Tone = .primary,
        width: ArxWidth = .fill,
        height: Int = 0
    ) {
        self.label = label
        self.samples = samples
        self.min = min
        self.max = max
        self.trigger = trigger
        self.step = step
        self.unit = unit
        self.tone = tone
        self.width = width
        self.height = height
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "samples", "min", "max", "trigger", "step", "unit", "tone", "width", "height"])
        label = try from.string("label", or: "")
        samples = try from.numbers("samples", or: [])
        min = try from.number("min", or: -1)
        max = try from.number("max", or: 1)
        trigger = try from.given("trigger") ? from.number("trigger") : nil
        step = try from.number("step", or: 0.01)
        unit = try from.string("unit", or: "")
        tone = try from.choice("tone", or: Tone.primary)
        width = try from.width("width", or: .fill)
        height = try from.int("height", or: 0)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.samples == other.samples
            && one.min == other.min
            && one.max == other.max
            && one.trigger == other.trigger
            && one.step == other.step
            && one.unit == other.unit
            && one.tone == other.tone
            && one.width == other.width
            && one.height == other.height
    }
}

/// How loud each frequency is right now.
public struct SpectrumOptions: ArxOptions {
    public static let component = "spectrum"
    /// Above it.
    public var label: String
    /// In dB, from the lowest frequency to the highest.
    public var levels: [Double]
    /// As many, held for as long as the app likes: a thin line.
    public var peaks: [Double]
    /// The frequency of the first level, in Hz.
    public var low: Double
    /// That of the last one.
    public var high: Double
    /// The levels are as many Hz from each other, as a Fourier transform has them. Otherwise as many times. It is drawn the second way in any case: cases/shapes.json, `spectra`.
    public var even: Bool
    /// The lower edge, in dB.
    public var min: Double
    /// The upper edge.
    public var max: Double
    /// How exact a level is said.
    public var step: Double
    /// Its colour.
    public var tone: Tone
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Of the picture, in pixels. 0 is 150 on a screen of 466 pixels, and as much smaller as the screen is.
    public var height: Int

    /// How loud each frequency is right now.
    public init(
        label: String = "",
        levels: [Double] = [],
        peaks: [Double] = [],
        low: Double = 20,
        high: Double = 20000,
        even: Bool = false,
        min: Double = -90,
        max: Double = 0,
        step: Double = 1,
        tone: Tone = .primary,
        width: ArxWidth = .fill,
        height: Int = 0
    ) {
        self.label = label
        self.levels = levels
        self.peaks = peaks
        self.low = low
        self.high = high
        self.even = even
        self.min = min
        self.max = max
        self.step = step
        self.tone = tone
        self.width = width
        self.height = height
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "levels", "peaks", "low", "high", "even", "min", "max", "step", "tone", "width", "height"])
        label = try from.string("label", or: "")
        levels = try from.numbers("levels", or: [])
        peaks = try from.numbers("peaks", or: [])
        low = try from.number("low", or: 20)
        high = try from.number("high", or: 20000)
        even = try from.bool("even", or: false)
        min = try from.number("min", or: -90)
        max = try from.number("max", or: 0)
        step = try from.number("step", or: 1)
        tone = try from.choice("tone", or: Tone.primary)
        width = try from.width("width", or: .fill)
        height = try from.int("height", or: 0)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.levels == other.levels
            && one.peaks == other.peaks
            && one.low == other.low
            && one.high == other.high
            && one.even == other.even
            && one.min == other.min
            && one.max == other.max
            && one.step == other.step
            && one.tone == other.tone
            && one.width == other.width
            && one.height == other.height
    }
}

/// The keys of a piano, to play with.
public struct KeysOptions: ControlOptions {
    public static let component = "keys"
    /// Above them, across from the octave.
    public var label: String
    /// Its id for others. Made from the label if left out, or "keys" without one.
    public var id: String
    /// The lowest, by its number in MIDI. A black one gets the white one below it.
    public var from: Int
    /// The highest. A black one gets the white one above it.
    public var to: Int
    /// By how many octaves they are moved.
    public var octave: Int
    /// How far down they can be moved.
    public var leastOctave: Int
    /// How far up. If it is the same as least_octave they can't be moved.
    public var mostOctave: Int
    /// How hard a key is played, from 1 to 127.
    public var velocity: Int
    /// A finger further down on a key plays it louder, from 1 to 127. A dial always plays with `velocity`.
    public var byPlace: Bool
    /// Notes that sound, as the app says: played somewhere else, or by a sequencer.
    public var held: [Int]
    /// Notes from 0, which is C, to 11 that have a dot in every octave: those of a scale. scale_chooser gives them.
    public var highlight: [Int]
    /// Which keys have their name on them.
    public var names: KeyNames
    /// What note 60 is called. Makers differ: c3 with Ableton Live, Logic Pro and Cubase, c4 in scientific pitch notation.
    public var middleC: MiddleC
    /// Db in place of C#.
    public var flats: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Of the keys, in pixels. 0 is 170 on a screen of 466 pixels, and as much smaller as the screen is.
    public var height: Int
    /// Called at once when a key goes down, and when it comes up. Each that began ends, also if the keys are deleted meanwhile.
    public var onNote: (@MainActor (_ note: Int, _ velocity: Int, _ on: Bool) -> Void)?
    /// A person or another program moved them.
    public var onOctave: (@MainActor (_ octave: Int) -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// The keys of a piano, to play with.
    public init(
        label: String = "",
        id: String = "",
        from: Int = 48,
        to: Int = 72,
        octave: Int = 0,
        leastOctave: Int = -3,
        mostOctave: Int = 3,
        velocity: Int = 100,
        byPlace: Bool = false,
        held: [Int] = [],
        highlight: [Int] = [],
        names: KeyNames = .c,
        middleC: MiddleC = .c3,
        flats: Bool = false,
        width: ArxWidth = .fill,
        height: Int = 0,
        onNote: (@MainActor (_ note: Int, _ velocity: Int, _ on: Bool) -> Void)? = nil,
        onOctave: (@MainActor (_ octave: Int) -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.from = from
        self.to = to
        self.octave = octave
        self.leastOctave = leastOctave
        self.mostOctave = mostOctave
        self.velocity = velocity
        self.byPlace = byPlace
        self.held = held
        self.highlight = highlight
        self.names = names
        self.middleC = middleC
        self.flats = flats
        self.width = width
        self.height = height
        self.onNote = onNote
        self.onOctave = onOctave
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "from", "to", "octave", "least_octave", "most_octave", "velocity", "by_place", "held", "highlight", "names", "middle_c", "flats", "width", "height", "on_note", "on_octave", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        self.from = try from.int("from", or: 48)
        to = try from.int("to", or: 72)
        octave = try from.int("octave", or: 0)
        leastOctave = try from.int("least_octave", or: -3)
        mostOctave = try from.int("most_octave", or: 3)
        velocity = try from.int("velocity", or: 100)
        byPlace = try from.bool("by_place", or: false)
        held = try from.ints("held", or: [])
        highlight = try from.ints("highlight", or: [])
        names = try from.choice("names", or: KeyNames.c)
        middleC = try from.choice("middle_c", or: MiddleC.c3)
        flats = try from.bool("flats", or: false)
        width = try from.width("width", or: .fill)
        height = try from.int("height", or: 0)
        if try from.isGiven("on_note") { onNote = { a0, a1, a2 in from.send("on_note", [ArxValue(a0), ArxValue(a1), ArxValue(a2)]) } } else { onNote = nil }
        if try from.isGiven("on_octave") { onOctave = { a0 in from.send("on_octave", [ArxValue(a0)]) } } else { onOctave = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.from == other.from
            && one.to == other.to
            && one.octave == other.octave
            && one.leastOctave == other.leastOctave
            && one.mostOctave == other.mostOctave
            && one.velocity == other.velocity
            && one.byPlace == other.byPlace
            && one.held == other.held
            && one.highlight == other.highlight
            && one.names == other.names
            && one.middleC == other.middleC
            && one.flats == other.flats
            && one.width == other.width
            && one.height == other.height
            && (one.onNote == nil) == (other.onNote == nil)
            && (one.onOctave == nil) == (other.onOctave == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// What one step of a pattern has.
public struct SequencerStep: Equatable, Sendable {
    /// The id of its row. Empty with one row that has no name.
    public var row: String
    /// Which one, from 1.
    public var step: Int
    /// Whether it is on.
    public var on: Bool
    /// How much, from 0 to 1. Only with `amounts`.
    public var amount: Double

    /// What one step of a pattern has.
    public init(
        row: String = "",
        step: Int = 1,
        on: Bool = true,
        amount: Double = 1
    ) {
        self.row = row
        self.step = step
        self.on = on
        self.amount = amount
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["row", "step", "on", "amount"])
        row = try from.string("row", or: "")
        step = try from.int("step", or: 1)
        on = try from.bool("on", or: true)
        amount = try from.number("amount", or: 1)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.row == other.row
            && one.step == other.step
            && one.on == other.on
            && one.amount == other.amount
    }
}

/// Steps of a pattern, on or off, one row for each sound.
public struct StepSequencerOptions: ValueOptions {
    public static let component = "step_sequencer"
    /// Above it. While a step has the dial its name stands there.
    public var label: String
    /// Its id for others. Made from the label if left out, or "steps" without one.
    public var id: String
    /// One for each sound. Left out: one row without a name.
    public var rows: [Choice]
    /// How many there are, at most 64.
    public var steps: Int
    /// How many of them are played. The others are pale. 0: all.
    public var length: Int
    /// So many stand together.
    public var group: Int
    /// Those that are on, or keep an amount.
    public var on: [SequencerStep]
    /// Each has an amount, such as how loud it is.
    public var amounts: Bool
    /// The step that plays now, from 1, as the app says. 0: none.
    public var playhead: Int
    /// The colour of its light.
    public var tone: Tone
    /// Pixels between two steps beside each other. -1 is 5 on a screen of 466 pixels, and as much smaller as the screen is.
    public var gap: Int
    /// Pixels from one row to the next. -1: as `gap`.
    public var rowGap: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// A person or another program switched one.
    public var onChange: (@MainActor (_ row: String, _ step: Int, _ on: Bool) -> Void)?
    /// Its amount was changed.
    public var onAmount: (@MainActor (_ row: String, _ step: Int, _ amount: Double) -> Void)?
    /// How many are played can be set, and was.
    public var onLength: (@MainActor (_ length: Int) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Steps of a pattern, on or off, one row for each sound.
    public init(
        label: String = "",
        id: String = "",
        rows: [Choice] = [],
        steps: Int = 16,
        length: Int = 0,
        group: Int = 4,
        on: [SequencerStep] = [],
        amounts: Bool = false,
        playhead: Int = 0,
        tone: Tone = .primary,
        gap: Int = -1,
        rowGap: Int = -1,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ row: String, _ step: Int, _ on: Bool) -> Void)? = nil,
        onAmount: (@MainActor (_ row: String, _ step: Int, _ amount: Double) -> Void)? = nil,
        onLength: (@MainActor (_ length: Int) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.rows = rows
        self.steps = steps
        self.length = length
        self.group = group
        self.on = on
        self.amounts = amounts
        self.playhead = playhead
        self.tone = tone
        self.gap = gap
        self.rowGap = rowGap
        self.width = width
        self.onChange = onChange
        self.onAmount = onAmount
        self.onLength = onLength
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "rows", "steps", "length", "group", "on", "amounts", "playhead", "tone", "gap", "row_gap", "width", "on_change", "on_amount", "on_length", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        rows = try from.records("rows", or: []) { try Choice(from: $0) }
        steps = try from.int("steps", or: 16)
        length = try from.int("length", or: 0)
        group = try from.int("group", or: 4)
        on = try from.records("on", or: []) { try SequencerStep(from: $0) }
        amounts = try from.bool("amounts", or: false)
        playhead = try from.int("playhead", or: 0)
        tone = try from.choice("tone", or: Tone.primary)
        gap = try from.int("gap", or: -1)
        rowGap = try from.int("row_gap", or: -1)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0, a1, a2 in from.send("on_change", [ArxValue(a0), ArxValue(a1), ArxValue(a2)]) } } else { onChange = nil }
        if try from.isGiven("on_amount") { onAmount = { a0, a1, a2 in from.send("on_amount", [ArxValue(a0), ArxValue(a1), ArxValue(a2)]) } } else { onAmount = nil }
        if try from.isGiven("on_length") { onLength = { a0 in from.send("on_length", [ArxValue(a0)]) } } else { onLength = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.rows == other.rows
            && one.steps == other.steps
            && one.length == other.length
            && one.group == other.group
            && one.on == other.on
            && one.amounts == other.amounts
            && one.playhead == other.playhead
            && one.tone == other.tone
            && one.gap == other.gap
            && one.rowGap == other.rowGap
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onAmount == nil) == (other.onAmount == nil)
            && (one.onLength == nil) == (other.onLength == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// One note of a piano roll.
public struct RollNote: Equatable, Sendable {
    /// Its id. Left out: note-1 and so on.
    public var id: String
    /// Its number in MIDI.
    public var note: Int
    /// Where it begins, in quarters from the beginning.
    public var at: Double
    /// How long it is, in quarters.
    public var length: Double
    /// From 1 to 127. How strong its colour is.
    public var velocity: Int

    /// One note of a piano roll.
    public init(
        id: String = "",
        note: Int = 60,
        at: Double = 0,
        length: Double = 1,
        velocity: Int = 100
    ) {
        self.id = id
        self.note = note
        self.at = at
        self.length = length
        self.velocity = velocity
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["id", "note", "at", "length", "velocity"])
        id = try from.string("id", or: "")
        note = try from.int("note", or: 60)
        at = try from.number("at", or: 0)
        length = try from.number("length", or: 1)
        velocity = try from.int("velocity", or: 100)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.id == other.id
            && one.note == other.note
            && one.at == other.at
            && one.length == other.length
            && one.velocity == other.velocity
    }
}

/// All that a hand did to notes until it let go of them.
public struct RollEdit: Equatable, Sendable {
    /// Of all notes that are other ones, new or gone.
    public var ids: [String]
    /// As they were. Those that are new aren't here.
    public var before: [RollNote]
    /// As they are. Those that are gone aren't here.
    public var after: [RollNote]

    /// All that a hand did to notes until it let go of them.
    public init(
        ids: [String] = [],
        before: [RollNote] = [],
        after: [RollNote] = []
    ) {
        self.ids = ids
        self.before = before
        self.after = after
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["ids", "before", "after"])
        ids = try from.strings("ids", or: [])
        before = try from.records("before", or: []) { try RollNote(from: $0) }
        after = try from.records("after", or: []) { try RollNote(from: $0) }
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.ids == other.ids
            && one.before == other.before
            && one.after == other.after
    }
}

/// An editor for notes over time: to add, move, lengthen, split and take away, one or several at once.
public struct PianoRollOptions: ValueOptions {
    public static let component = "piano_roll"
    /// Above it.
    public var label: String
    /// Its id for others. Made from the label if left out, or "roll" without one.
    public var id: String
    /// In any order.
    public var notes: [RollNote]
    /// The lowest note that there can be.
    public var from: Int
    /// The highest.
    public var to: Int
    /// How long all of it is, in quarters.
    public var length: Double
    /// Quarters in a bar.
    public var bar: Int
    /// The division that a hand goes by, in quarters: 0.25 for sixteenths, 0.3333333 for triplets of eighths. One step of the dial. A note that is shorter, or begins between two, stays so.
    public var snap: Double
    /// Notes from 0, which is C, to 11 whose rows are lighter: those of a scale. Left out: those of the white keys.
    public var highlight: [Int]
    /// Where it plays now, in quarters, as the app says. Null: it isn't shown.
    public var playhead: Double?
    /// Where what is played again and again begins, in quarters, as the app says. Null: it isn't shown.
    public var loopFrom: Double?
    /// Where it ends.
    public var loopTo: Double?
    /// How many times closer it is in time, from 1, all of it, to 16.
    public var zoom: Double
    /// Where what shows begins, in quarters.
    public var view: Double
    /// The same as zoom for how high notes are.
    public var zoomNotes: Double
    /// The lowest note that shows. Below `from`: that one.
    public var viewNotes: Int
    /// The ids of the notes that are changed together.
    public var selected: [String]
    /// A lane below with a bar for each note: how hard it is played. A finger pulls it, and the dial comes to it after the length.
    public var velocities: Bool
    /// An editor for many notes: buttons below to select several, to split, to remove, and to come closer in time and in pitch. To others there are actions that name notes in place of the ranges of each.
    public var tools: Bool
    /// What note 60 is called. Makers differ: c3 with Ableton Live, Logic Pro and Cubase, c4 in scientific pitch notation.
    public var middleC: MiddleC
    /// Db in place of C#.
    public var flats: Bool
    /// The colour of the notes.
    public var tone: Tone
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Of the notes, without the lane and the buttons, in pixels. 0 is 230 on a screen of 466 pixels, and as much smaller as the screen is.
    public var height: Int
    /// A person or another program changed them. Also in the middle of a drag.
    public var onChange: (@MainActor (_ notes: [RollNote]) -> Void)?
    /// The same once, when the hand lets go: all that was done meanwhile, to however many notes, is one edit. To undo it an app puts back what was before, by the ids.
    public var onEdit: (@MainActor (_ edit: RollEdit) -> Void)?
    /// A person selected others.
    public var onSelect: (@MainActor (_ ids: [String]) -> Void)?
    /// A person or another program came closer, or went elsewhere. So does the dial, to show the note that it is on.
    public var onView: (@MainActor (_ zoom: Double, _ view: Double, _ zoomNotes: Double, _ viewNotes: Int) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// An editor for notes over time: to add, move, lengthen, split and take away, one or several at once.
    public init(
        label: String = "",
        id: String = "",
        notes: [RollNote] = [],
        from: Int = 48,
        to: Int = 72,
        length: Double = 8,
        bar: Int = 4,
        snap: Double = 0.25,
        highlight: [Int] = [],
        playhead: Double? = nil,
        loopFrom: Double? = nil,
        loopTo: Double? = nil,
        zoom: Double = 1,
        view: Double = 0,
        zoomNotes: Double = 1,
        viewNotes: Int = 0,
        selected: [String] = [],
        velocities: Bool = false,
        tools: Bool = false,
        middleC: MiddleC = .c3,
        flats: Bool = false,
        tone: Tone = .primary,
        width: ArxWidth = .fill,
        height: Int = 0,
        onChange: (@MainActor (_ notes: [RollNote]) -> Void)? = nil,
        onEdit: (@MainActor (_ edit: RollEdit) -> Void)? = nil,
        onSelect: (@MainActor (_ ids: [String]) -> Void)? = nil,
        onView: (@MainActor (_ zoom: Double, _ view: Double, _ zoomNotes: Double, _ viewNotes: Int) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.notes = notes
        self.from = from
        self.to = to
        self.length = length
        self.bar = bar
        self.snap = snap
        self.highlight = highlight
        self.playhead = playhead
        self.loopFrom = loopFrom
        self.loopTo = loopTo
        self.zoom = zoom
        self.view = view
        self.zoomNotes = zoomNotes
        self.viewNotes = viewNotes
        self.selected = selected
        self.velocities = velocities
        self.tools = tools
        self.middleC = middleC
        self.flats = flats
        self.tone = tone
        self.width = width
        self.height = height
        self.onChange = onChange
        self.onEdit = onEdit
        self.onSelect = onSelect
        self.onView = onView
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "notes", "from", "to", "length", "bar", "snap", "highlight", "playhead", "loop_from", "loop_to", "zoom", "view", "zoom_notes", "view_notes", "selected", "velocities", "tools", "middle_c", "flats", "tone", "width", "height", "on_change", "on_edit", "on_select", "on_view", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        notes = try from.records("notes", or: []) { try RollNote(from: $0) }
        self.from = try from.int("from", or: 48)
        to = try from.int("to", or: 72)
        length = try from.number("length", or: 8)
        bar = try from.int("bar", or: 4)
        snap = try from.number("snap", or: 0.25)
        highlight = try from.ints("highlight", or: [])
        playhead = try from.given("playhead") ? from.number("playhead") : nil
        loopFrom = try from.given("loop_from") ? from.number("loop_from") : nil
        loopTo = try from.given("loop_to") ? from.number("loop_to") : nil
        zoom = try from.number("zoom", or: 1)
        view = try from.number("view", or: 0)
        zoomNotes = try from.number("zoom_notes", or: 1)
        viewNotes = try from.int("view_notes", or: 0)
        selected = try from.strings("selected", or: [])
        velocities = try from.bool("velocities", or: false)
        tools = try from.bool("tools", or: false)
        middleC = try from.choice("middle_c", or: MiddleC.c3)
        flats = try from.bool("flats", or: false)
        tone = try from.choice("tone", or: Tone.primary)
        width = try from.width("width", or: .fill)
        height = try from.int("height", or: 0)
        if try from.isGiven("on_change") { onChange = { a0 in from.send("on_change", [ArxValue(a0)]) } } else { onChange = nil }
        if try from.isGiven("on_edit") { onEdit = { a0 in from.send("on_edit", [ArxValue(a0)]) } } else { onEdit = nil }
        if try from.isGiven("on_select") { onSelect = { a0 in from.send("on_select", [ArxValue(a0)]) } } else { onSelect = nil }
        if try from.isGiven("on_view") { onView = { a0, a1, a2, a3 in from.send("on_view", [ArxValue(a0), ArxValue(a1), ArxValue(a2), ArxValue(a3)]) } } else { onView = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.notes == other.notes
            && one.from == other.from
            && one.to == other.to
            && one.length == other.length
            && one.bar == other.bar
            && one.snap == other.snap
            && one.highlight == other.highlight
            && one.playhead == other.playhead
            && one.loopFrom == other.loopFrom
            && one.loopTo == other.loopTo
            && one.zoom == other.zoom
            && one.view == other.view
            && one.zoomNotes == other.zoomNotes
            && one.viewNotes == other.viewNotes
            && one.selected == other.selected
            && one.velocities == other.velocities
            && one.tools == other.tools
            && one.middleC == other.middleC
            && one.flats == other.flats
            && one.tone == other.tone
            && one.width == other.width
            && one.height == other.height
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onEdit == nil) == (other.onEdit == nil)
            && (one.onSelect == nil) == (other.onSelect == nil)
            && (one.onView == nil) == (other.onView == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// One clip, by its track and its scene.
public struct Clip: Equatable, Sendable {
    /// The id of its track.
    public var track: String
    /// The id of its scene.
    public var scene: String
    /// What it is called.
    public var name: String
    /// What it does.
    public var state: ClipState
    /// A colour of its own in place of the tone.
    public var color: ArxRGB?

    /// One clip, by its track and its scene.
    public init(
        track: String = "",
        scene: String = "",
        name: String = "",
        state: ClipState = .stopped,
        color: ArxRGB? = nil
    ) {
        self.track = track
        self.scene = scene
        self.name = name
        self.state = state
        self.color = color
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["track", "scene", "name", "state", "color"])
        track = try from.string("track", or: "")
        scene = try from.string("scene", or: "")
        name = try from.string("name", or: "")
        state = try from.choice("state", or: ClipState.stopped)
        color = try from.given("color") ? from.color("color") : nil
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.track == other.track
            && one.scene == other.scene
            && one.name == other.name
            && one.state == other.state
            && one.color == other.color
    }
}

/// Clips by track and scene, to play live.
public struct ClipGridOptions: ControlOptions {
    public static let component = "clip_grid"
    /// Above it, across from the state of the clip that somebody is on.
    public var label: String
    /// Its id for others. Made from the label if left out, or "clips" without one.
    public var id: String
    /// The columns.
    public var tracks: [Choice]
    /// The rows.
    public var scenes: [Choice]
    /// What there is. A place that isn't named is empty.
    public var clips: [Clip]
    /// An empty place can be pressed, too.
    public var canRecord: Bool
    /// The colour of clips without one of their own.
    public var tone: Tone
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// A person or another program asks that one plays, or stops. What shows changes when the app says so.
    public var onClip: (@MainActor (_ track: String, _ scene: String, _ on: Bool) -> Void)?
    /// All of a scene is to play. Adds a button for each.
    public var onScene: (@MainActor (_ scene: String) -> Void)?
    /// All of a track is to stop. Adds a button for each.
    public var onStop: (@MainActor (_ track: String) -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Clips by track and scene, to play live.
    public init(
        label: String = "",
        id: String = "",
        tracks: [Choice] = [],
        scenes: [Choice] = [],
        clips: [Clip] = [],
        canRecord: Bool = false,
        tone: Tone = .primary,
        width: ArxWidth = .fill,
        onClip: (@MainActor (_ track: String, _ scene: String, _ on: Bool) -> Void)? = nil,
        onScene: (@MainActor (_ scene: String) -> Void)? = nil,
        onStop: (@MainActor (_ track: String) -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.tracks = tracks
        self.scenes = scenes
        self.clips = clips
        self.canRecord = canRecord
        self.tone = tone
        self.width = width
        self.onClip = onClip
        self.onScene = onScene
        self.onStop = onStop
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "tracks", "scenes", "clips", "can_record", "tone", "width", "on_clip", "on_scene", "on_stop", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        tracks = try from.records("tracks", or: []) { try Choice(from: $0) }
        scenes = try from.records("scenes", or: []) { try Choice(from: $0) }
        clips = try from.records("clips", or: []) { try Clip(from: $0) }
        canRecord = try from.bool("can_record", or: false)
        tone = try from.choice("tone", or: Tone.primary)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_clip") { onClip = { a0, a1, a2 in from.send("on_clip", [ArxValue(a0), ArxValue(a1), ArxValue(a2)]) } } else { onClip = nil }
        if try from.isGiven("on_scene") { onScene = { a0 in from.send("on_scene", [ArxValue(a0)]) } } else { onScene = nil }
        if try from.isGiven("on_stop") { onStop = { a0 in from.send("on_stop", [ArxValue(a0)]) } } else { onStop = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.tracks == other.tracks
            && one.scenes == other.scenes
            && one.clips == other.clips
            && one.canRecord == other.canRecord
            && one.tone == other.tone
            && one.width == other.width
            && (one.onClip == nil) == (other.onClip == nil)
            && (one.onScene == nil) == (other.onScene == nil)
            && (one.onStop == nil) == (other.onStop == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A root and a mode, and the notes that they have.
public struct ScaleChooserOptions: ValueOptions {
    public static let component = "scale_chooser"
    /// Above it.
    public var label: String
    /// Its id for others. Made from the label if left out, or "scale" without one.
    public var id: String
    /// From 0, which is C, to 11.
    public var root: Int
    /// The id of the mode: cases/music.json, `modes`.
    public var mode: String
    /// The ids of those to choose from. Left out: all 14.
    public var modes: [String]
    /// Db in place of C#.
    public var flats: Bool
    /// How many of each wheel are in view.
    public var rows: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// A person or another program chose another one.
    public var onChange: (@MainActor (_ root: Int, _ mode: String) -> Void)?
    /// Called once the focus leaves all of it and the scale is another than when it came. Also when somebody else gives both at once. Not when a wheel rests, as another may follow. on_change is called as before.
    public var onDone: (@MainActor (_ root: Int, _ mode: String) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A root and a mode, and the notes that they have.
    public init(
        label: String = "",
        id: String = "",
        root: Int = 0,
        mode: String = "major",
        modes: [String] = [],
        flats: Bool = false,
        rows: Int = 3,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ root: Int, _ mode: String) -> Void)? = nil,
        onDone: (@MainActor (_ root: Int, _ mode: String) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.root = root
        self.mode = mode
        self.modes = modes
        self.flats = flats
        self.rows = rows
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "root", "mode", "modes", "flats", "rows", "width", "on_change", "on_done", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        root = try from.int("root", or: 0)
        mode = try from.string("mode", or: "major")
        modes = try from.strings("modes", or: [])
        flats = try from.bool("flats", or: false)
        rows = try from.int("rows", or: 3)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0, a1 in from.send("on_change", [ArxValue(a0), ArxValue(a1)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0, a1 in from.send("on_done", [ArxValue(a0), ArxValue(a1)]) } } else { onDone = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.root == other.root
            && one.mode == other.mode
            && one.modes == other.modes
            && one.flats == other.flats
            && one.rows == other.rows
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// One note that comes down on the keys.
public struct LaneNote: Equatable, Sendable {
    /// Its id. Left out: note-1 and so on.
    public var id: String
    /// Its number in MIDI.
    public var note: Int
    /// When it begins, in quarters, or in whatever `time` is.
    public var at: Double
    /// How long it is.
    public var length: Double
    /// Which hand is to play it: a letter on it, and left_tone for the left one.
    public var hand: LaneHand
    /// What became of it, as the app says. due: it is to be played now. hit and missed: it was, or wasn't.
    public var state: LaneState
    /// A colour of its own in place of the tone. Null: the tone.
    public var color: ArxRGB?

    /// One note that comes down on the keys.
    public init(
        id: String = "",
        note: Int = 60,
        at: Double = 0,
        length: Double = 1,
        hand: LaneHand = .none,
        state: LaneState = .waiting,
        color: ArxRGB? = nil
    ) {
        self.id = id
        self.note = note
        self.at = at
        self.length = length
        self.hand = hand
        self.state = state
        self.color = color
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["id", "note", "at", "length", "hand", "state", "color"])
        id = try from.string("id", or: "")
        note = try from.int("note", or: 60)
        at = try from.number("at", or: 0)
        length = try from.number("length", or: 1)
        hand = try from.choice("hand", or: LaneHand.none)
        state = try from.choice("state", or: LaneState.waiting)
        color = try from.given("color") ? from.color("color") : nil
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.id == other.id
            && one.note == other.note
            && one.at == other.at
            && one.length == other.length
            && one.hand == other.hand
            && one.state == other.state
            && one.color == other.color
    }
}

/// Notes that come down on the keys below, a lane for each key, as those who learn a piece see it.
public struct NoteLanesOptions: ArxOptions {
    public static let component = "note_lanes"
    /// Above it.
    public var label: String
    /// In any order.
    public var notes: [LaneNote]
    /// The lowest, as that of the keys below.
    public var from: Int
    /// The highest, as theirs.
    public var to: Int
    /// By how many octaves they are moved, as those are.
    public var octave: Int
    /// Now, as the app says. What is played now is at the lower edge.
    public var time: Double
    /// How much time is above that.
    public var shows: Double
    /// A line for each so many. 0: none.
    public var bar: Int
    /// What note 60 is called. Makers differ: c3 with Ableton Live, Logic Pro and Cubase, c4 in scientific pitch notation.
    public var middleC: MiddleC
    /// Db in place of C#.
    public var flats: Bool
    /// The colour of the notes.
    public var tone: Tone
    /// The colour of those for the left hand.
    public var leftTone: Tone
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// In pixels, without the label. 0 is 230 on a screen of 466 pixels, and as much smaller as the screen is.
    public var height: Int

    /// Notes that come down on the keys below, a lane for each key, as those who learn a piece see it.
    public init(
        label: String = "",
        notes: [LaneNote] = [],
        from: Int = 48,
        to: Int = 72,
        octave: Int = 0,
        time: Double = 0,
        shows: Double = 4,
        bar: Int = 4,
        middleC: MiddleC = .c3,
        flats: Bool = false,
        tone: Tone = .primary,
        leftTone: Tone = .success,
        width: ArxWidth = .fill,
        height: Int = 0
    ) {
        self.label = label
        self.notes = notes
        self.from = from
        self.to = to
        self.octave = octave
        self.time = time
        self.shows = shows
        self.bar = bar
        self.middleC = middleC
        self.flats = flats
        self.tone = tone
        self.leftTone = leftTone
        self.width = width
        self.height = height
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "notes", "from", "to", "octave", "time", "shows", "bar", "middle_c", "flats", "tone", "left_tone", "width", "height"])
        label = try from.string("label", or: "")
        notes = try from.records("notes", or: []) { try LaneNote(from: $0) }
        self.from = try from.int("from", or: 48)
        to = try from.int("to", or: 72)
        octave = try from.int("octave", or: 0)
        time = try from.number("time", or: 0)
        shows = try from.number("shows", or: 4)
        bar = try from.int("bar", or: 4)
        middleC = try from.choice("middle_c", or: MiddleC.c3)
        flats = try from.bool("flats", or: false)
        tone = try from.choice("tone", or: Tone.primary)
        leftTone = try from.choice("left_tone", or: Tone.success)
        width = try from.width("width", or: .fill)
        height = try from.int("height", or: 0)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.notes == other.notes
            && one.from == other.from
            && one.to == other.to
            && one.octave == other.octave
            && one.time == other.time
            && one.shows == other.shows
            && one.bar == other.bar
            && one.middleC == other.middleC
            && one.flats == other.flats
            && one.tone == other.tone
            && one.leftTone == other.leftTone
            && one.width == other.width
            && one.height == other.height
    }
}

/// What one finger plays on keys that bend.
public struct MPENote: Equatable, Sendable {
    /// As the platform calls it, until it is gone. Below 0 are the kit's own: -1 is the one finger of a platform that has only one, and -2 the dial.
    public var finger: Int
    /// The one that it began as, and it stays that.
    public var note: Int
    /// Of the zone's members, from 1. 0: it has none.
    public var channel: Int
    /// From 1 to 127.
    public var velocity: Int
    /// Semitones from the note, by how far it slid to the side.
    public var bend: Double
    /// Up and down the key, from 0 to 1.
    public var slide: Double
    /// From 0 to 1. Null: the hardware doesn't say, and that isn't 0.
    public var pressure: Double?
    /// At its end how fast the finger went up, from 0 to 127. 64 where nobody measures that.
    public var lift: Int

    /// What one finger plays on keys that bend.
    public init(
        finger: Int = 0,
        note: Int = 60,
        channel: Int = 0,
        velocity: Int = 100,
        bend: Double = 0,
        slide: Double = 0,
        pressure: Double? = nil,
        lift: Int = 64
    ) {
        self.finger = finger
        self.note = note
        self.channel = channel
        self.velocity = velocity
        self.bend = bend
        self.slide = slide
        self.pressure = pressure
        self.lift = lift
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["finger", "note", "channel", "velocity", "bend", "slide", "pressure", "lift"])
        finger = try from.int("finger", or: 0)
        note = try from.int("note", or: 60)
        channel = try from.int("channel", or: 0)
        velocity = try from.int("velocity", or: 100)
        bend = try from.number("bend", or: 0)
        slide = try from.number("slide", or: 0)
        pressure = try from.given("pressure") ? from.number("pressure") : nil
        lift = try from.int("lift", or: 64)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.finger == other.finger
            && one.note == other.note
            && one.channel == other.channel
            && one.velocity == other.velocity
            && one.bend == other.bend
            && one.slide == other.slide
            && one.pressure == other.pressure
            && one.lift == other.lift
    }
}

/// One surface with the shapes of keys, on which each finger is a note that bends, slides and is pressed by itself.
public struct MpeKeysOptions: ControlOptions {
    public static let component = "mpe_keys"
    /// Above it, across from the octave.
    public var label: String
    /// Its id for others. Made from the label if left out, or "keys" without one.
    public var id: String
    /// The lowest, by its number in MIDI. A black one gets the white one below it.
    public var from: Int
    /// The highest. A black one gets the white one above it.
    public var to: Int
    /// By how many octaves they are moved.
    public var octave: Int
    /// How far down they can be moved.
    public var leastOctave: Int
    /// How far up. If it is the same as least_octave they can't be moved.
    public var mostOctave: Int
    /// Semitones that a note bends at most, up to 96. The receiver has to have the same: `set_bend_range` in cases/music.json.
    public var bendRange: Int
    /// Where a finger comes down is the middle of its slide, wherever on the key that is. Otherwise the slide is where it is on the key.
    public var relativeSlide: Bool
    /// How many channels the notes have, from 1 to 15.
    public var members: Int
    /// They are those of the upper zone, below channel 16. Otherwise of the lower one, above channel 1.
    public var upper: Bool
    /// For who doesn't measure it, and for the dial.
    public var velocity: Int
    /// Notes that sound, as the app says: played somewhere else, or by a sequencer.
    public var held: [Int]
    /// Notes from 0, which is C, to 11 that have a dot in every octave: those of a scale. scale_chooser gives them.
    public var highlight: [Int]
    /// Which keys have their name on them.
    public var names: KeyNames
    /// What note 60 is called. Makers differ: c3 with Ableton Live, Logic Pro and Cubase, c4 in scientific pitch notation.
    public var middleC: MiddleC
    /// Db in place of C#.
    public var flats: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Of the surface, in pixels. 0 is 200 on a screen of 466 pixels, and as much smaller as the screen is.
    public var height: Int
    /// A finger came down, and is a note.
    public var onStart: (@MainActor (_ note: MPENote) -> Void)?
    /// Its bend, its slide or its pressure is another one.
    public var onMove: (@MainActor (_ note: MPENote) -> Void)?
    /// It is over. Once for each that began, whatever happens meanwhile, also if the keys are deleted.
    public var onEnd: (@MainActor (_ note: MPENote) -> Void)?
    /// A person or another program moved them.
    public var onOctave: (@MainActor (_ octave: Int) -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// One surface with the shapes of keys, on which each finger is a note that bends, slides and is pressed by itself.
    public init(
        label: String = "",
        id: String = "",
        from: Int = 48,
        to: Int = 72,
        octave: Int = 0,
        leastOctave: Int = -3,
        mostOctave: Int = 3,
        bendRange: Int = 48,
        relativeSlide: Bool = false,
        members: Int = 15,
        upper: Bool = false,
        velocity: Int = 100,
        held: [Int] = [],
        highlight: [Int] = [],
        names: KeyNames = .c,
        middleC: MiddleC = .c3,
        flats: Bool = false,
        width: ArxWidth = .fill,
        height: Int = 0,
        onStart: (@MainActor (_ note: MPENote) -> Void)? = nil,
        onMove: (@MainActor (_ note: MPENote) -> Void)? = nil,
        onEnd: (@MainActor (_ note: MPENote) -> Void)? = nil,
        onOctave: (@MainActor (_ octave: Int) -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.from = from
        self.to = to
        self.octave = octave
        self.leastOctave = leastOctave
        self.mostOctave = mostOctave
        self.bendRange = bendRange
        self.relativeSlide = relativeSlide
        self.members = members
        self.upper = upper
        self.velocity = velocity
        self.held = held
        self.highlight = highlight
        self.names = names
        self.middleC = middleC
        self.flats = flats
        self.width = width
        self.height = height
        self.onStart = onStart
        self.onMove = onMove
        self.onEnd = onEnd
        self.onOctave = onOctave
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "from", "to", "octave", "least_octave", "most_octave", "bend_range", "relative_slide", "members", "upper", "velocity", "held", "highlight", "names", "middle_c", "flats", "width", "height", "on_start", "on_move", "on_end", "on_octave", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        self.from = try from.int("from", or: 48)
        to = try from.int("to", or: 72)
        octave = try from.int("octave", or: 0)
        leastOctave = try from.int("least_octave", or: -3)
        mostOctave = try from.int("most_octave", or: 3)
        bendRange = try from.int("bend_range", or: 48)
        relativeSlide = try from.bool("relative_slide", or: false)
        members = try from.int("members", or: 15)
        upper = try from.bool("upper", or: false)
        velocity = try from.int("velocity", or: 100)
        held = try from.ints("held", or: [])
        highlight = try from.ints("highlight", or: [])
        names = try from.choice("names", or: KeyNames.c)
        middleC = try from.choice("middle_c", or: MiddleC.c3)
        flats = try from.bool("flats", or: false)
        width = try from.width("width", or: .fill)
        height = try from.int("height", or: 0)
        if try from.isGiven("on_start") { onStart = { a0 in from.send("on_start", [ArxValue(a0)]) } } else { onStart = nil }
        if try from.isGiven("on_move") { onMove = { a0 in from.send("on_move", [ArxValue(a0)]) } } else { onMove = nil }
        if try from.isGiven("on_end") { onEnd = { a0 in from.send("on_end", [ArxValue(a0)]) } } else { onEnd = nil }
        if try from.isGiven("on_octave") { onOctave = { a0 in from.send("on_octave", [ArxValue(a0)]) } } else { onOctave = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.from == other.from
            && one.to == other.to
            && one.octave == other.octave
            && one.leastOctave == other.leastOctave
            && one.mostOctave == other.mostOctave
            && one.bendRange == other.bendRange
            && one.relativeSlide == other.relativeSlide
            && one.members == other.members
            && one.upper == other.upper
            && one.velocity == other.velocity
            && one.held == other.held
            && one.highlight == other.highlight
            && one.names == other.names
            && one.middleC == other.middleC
            && one.flats == other.flats
            && one.width == other.width
            && one.height == other.height
            && (one.onStart == nil) == (other.onStart == nil)
            && (one.onMove == nil) == (other.onMove == nil)
            && (one.onEnd == nil) == (other.onEnd == nil)
            && (one.onOctave == nil) == (other.onOctave == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// Something that an axis of a field can be for.
public struct XyTarget: Equatable, Sendable {
    /// Its id. Made from the label if left out.
    public var id: String
    /// What it is called.
    public var label: String
    /// What it is now.
    public var value: Double
    /// The lowest value.
    public var min: Double
    /// The highest.
    public var max: Double
    /// How far one step goes.
    public var step: Double
    /// Written after the value.
    public var unit: String
    /// Values that matter, each on a step. They are drawn, and others get them. The dial stops on one: it takes one more step in the same direction to go on.
    public var marks: [RangeMark]
    /// As that of a slider.
    public var scale: RangeScale?
    /// How many whole steps the scale has. 0: 200.
    public var steps: Int
    /// What it is put back to, and where a spring goes. Others get it.
    public var defaultValue: Double?
    /// Asked what to write in place of its value, on whichever axis it is. Null: the number and its unit.
    public var says: (@MainActor (_ value: Double) -> String)?

    /// Something that an axis of a field can be for.
    public init(
        id: String = "",
        label: String = "",
        value: Double = 0,
        min: Double = 0,
        max: Double = 100,
        step: Double = 1,
        unit: String = "",
        marks: [RangeMark] = [],
        scale: RangeScale? = nil,
        steps: Int = 0,
        defaultValue: Double? = nil,
        says: (@MainActor (_ value: Double) -> String)? = nil
    ) {
        self.id = id
        self.label = label
        self.value = value
        self.min = min
        self.max = max
        self.step = step
        self.unit = unit
        self.marks = marks
        self.scale = scale
        self.steps = steps
        self.defaultValue = defaultValue
        self.says = says
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["id", "label", "value", "min", "max", "step", "unit", "marks", "scale", "steps", "default_value", "says"])
        id = try from.string("id", or: "")
        label = try from.string("label", or: "")
        value = try from.number("value", or: 0)
        min = try from.number("min", or: 0)
        max = try from.number("max", or: 100)
        step = try from.number("step", or: 1)
        unit = try from.string("unit", or: "")
        marks = try from.records("marks", or: []) { try RangeMark(from: $0) }
        scale = try from.given("scale") ? from.scale("scale") : nil
        steps = try from.int("steps", or: 0)
        defaultValue = try from.given("default_value") ? from.number("default_value") : nil
        says = try from.says("says")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.id == other.id
            && one.label == other.label
            && one.value == other.value
            && one.min == other.min
            && one.max == other.max
            && one.step == other.step
            && one.unit == other.unit
            && one.marks == other.marks
            && one.scale == other.scale
            && one.steps == other.steps
            && one.defaultValue == other.defaultValue
            && (one.says == nil) == (other.says == nil)
    }
}

/// A field with a puck that moves two things at once, and below it what those are.
public struct XyFieldOptions: ValueOptions, PartsOptions {
    public static let component = "xy_field"
    /// Above it, across from both values.
    public var label: String
    /// Its id for others. Made from the label if left out, or "xy" without one.
    public var id: String
    /// What there is to choose from, each with its value.
    public var targets: [XyTarget]
    /// The id of the one that is to the right. Left out: the first.
    public var x: String
    /// The id of the one that is up. Left out: the first that isn't x.
    public var y: String
    /// Two choosers below it. Off: only the app says what the axes are for.
    public var canChoose: Bool
    /// Both go back to their defaults, or else to 0 or the lowest value, when a hand lets go.
    public var sprung: Bool
    /// How high the field is in pixels, and how wide at most with a natural width. 0 is 240 on a screen of 466 pixels, and as much smaller as the screen is.
    public var size: Int
    /// The colour of the notes.
    public var tone: Tone
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// A person or another program moved it. Once for each axis that moved.
    public var onChange: (@MainActor (_ target: String, _ value: Double) -> Void)?
    /// The axes are for others now. No value changed.
    public var onChoose: (@MainActor (_ x: String, _ y: String) -> Void)?
    /// What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String
    /// These parts can't be changed now, while the others can. They are dim, the dial passes them by, and neither a finger nor others change them: `enabled` is false, with the reason. The app can still say what they are. While all of it is disabled so are they, each for its own reason if it has one. Everything that isn't in the list can be changed.
    public var disabledParts: [DisabledPart]
    /// This part has the mark of the dial, by the same word as in disabled_parts. For who has the dial itself and a scene of its own, and only draws with this component. The mark is drawn on any stage, also on one without a dial, and is nothing but drawn: the stage's own focus stays where it is, nothing is held, no value changes, and nobody is told. While a part is marked the component draws no other mark. It goes by the part and not by a place of the dial, as one place can be for two parts: x and y, on and amount. Empty, or a part that isn't there: no mark.
    public var markedPart: String
    /// Who has the dial holds that part, so the mark is that of something that is held.
    public var markedPartHeld: Bool
    /// What the app calls these parts, in place of the kit's own words: where the component writes a name, and for who hears it. A part that isn't in it has the kit's word. Ids don't go by it, and neither does the word in disabled_parts and marked_part. An envelope's stage and an xy_field's target can have a `label` of their own: this goes before it.
    public var partNames: [PartName]

    /// A field with a puck that moves two things at once, and below it what those are.
    public init(
        label: String = "",
        id: String = "",
        targets: [XyTarget] = [],
        x: String = "",
        y: String = "",
        canChoose: Bool = true,
        sprung: Bool = false,
        size: Int = 0,
        tone: Tone = .primary,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ target: String, _ value: Double) -> Void)? = nil,
        onChoose: (@MainActor (_ x: String, _ y: String) -> Void)? = nil,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = "",
        disabledParts: [DisabledPart] = [],
        markedPart: String = "",
        markedPartHeld: Bool = false,
        partNames: [PartName] = []
    ) {
        self.label = label
        self.id = id
        self.targets = targets
        self.x = x
        self.y = y
        self.canChoose = canChoose
        self.sprung = sprung
        self.size = size
        self.tone = tone
        self.width = width
        self.onChange = onChange
        self.onChoose = onChoose
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
        self.disabledParts = disabledParts
        self.markedPart = markedPart
        self.markedPartHeld = markedPartHeld
        self.partNames = partNames
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "targets", "x", "y", "can_choose", "sprung", "size", "tone", "width", "on_change", "on_choose", "changed", "now", "disabled", "hidden", "learning", "why_disabled", "disabled_parts", "marked_part", "marked_part_held", "part_names"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        targets = try from.records("targets", or: []) { try XyTarget(from: $0) }
        x = try from.string("x", or: "")
        y = try from.string("y", or: "")
        canChoose = try from.bool("can_choose", or: true)
        sprung = try from.bool("sprung", or: false)
        size = try from.int("size", or: 0)
        tone = try from.choice("tone", or: Tone.primary)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0, a1 in from.send("on_change", [ArxValue(a0), ArxValue(a1)]) } } else { onChange = nil }
        if try from.isGiven("on_choose") { onChoose = { a0, a1 in from.send("on_choose", [ArxValue(a0), ArxValue(a1)]) } } else { onChoose = nil }
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
        disabledParts = try from.records("disabled_parts", or: []) { try DisabledPart(from: $0) }
        markedPart = try from.string("marked_part", or: "")
        markedPartHeld = try from.bool("marked_part_held", or: false)
        partNames = try from.records("part_names", or: []) { try PartName(from: $0) }
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.targets == other.targets
            && one.x == other.x
            && one.y == other.y
            && one.canChoose == other.canChoose
            && one.sprung == other.sprung
            && one.size == other.size
            && one.tone == other.tone
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onChoose == nil) == (other.onChoose == nil)
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
            && one.disabledParts == other.disabledParts
            && one.markedPart == other.markedPart
            && one.markedPartHeld == other.markedPartHeld
            && one.partNames == other.partNames
    }
}

/// One pad of a surface.
public struct SurfacePad: Equatable, Sendable {
    /// Its id. Made from the label, or pad-1 and so on.
    public var id: String
    /// On it.
    public var label: String
    /// It is lit, as the app says. Pressing one changes nothing about it.
    public var lit: Bool
    /// A colour of its own in place of the tone. Null: the tone.
    public var color: ArxRGB?
    /// What it plays, for the app: a touch says it again. Its name is written if there is no label. -1: none.
    public var note: Int

    /// One pad of a surface.
    public init(
        id: String = "",
        label: String = "",
        lit: Bool = false,
        color: ArxRGB? = nil,
        note: Int = -1
    ) {
        self.id = id
        self.label = label
        self.lit = lit
        self.color = color
        self.note = note
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["id", "label", "lit", "color", "note"])
        id = try from.string("id", or: "")
        label = try from.string("label", or: "")
        lit = try from.bool("lit", or: false)
        color = try from.given("color") ? from.color("color") : nil
        note = try from.int("note", or: -1)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.id == other.id
            && one.label == other.label
            && one.lit == other.lit
            && one.color == other.color
            && one.note == other.note
    }
}

/// One fader of a surface.
public struct SurfaceFader: Equatable, Sendable {
    /// Its id. Made from the label, or fader-1 and so on.
    public var id: String
    /// At its lower end.
    public var label: String
    /// From 0 to 1.
    public var value: Double
    /// A colour of its own in place of the tone. Null: the tone.
    public var color: ArxRGB?

    /// One fader of a surface.
    public init(
        id: String = "",
        label: String = "",
        value: Double = 0,
        color: ArxRGB? = nil
    ) {
        self.id = id
        self.label = label
        self.value = value
        self.color = color
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["id", "label", "value", "color"])
        id = try from.string("id", or: "")
        label = try from.string("label", or: "")
        value = try from.number("value", or: 0)
        color = try from.given("color") ? from.color("color") : nil
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.id == other.id
            && one.label == other.label
            && one.value == other.value
            && one.color == other.color
    }
}

/// One finger on a surface.
public struct SurfaceTouch: Equatable, Sendable {
    /// As the platform calls it. Below 0 are the kit's own: -1 is the one finger of a platform that has only one, and -2 the dial.
    public var finger: Int
    /// The id of the pad or the fader that it came down on, and it stays that. Empty: none.
    public var on: String
    /// Of that pad.
    public var note: Int
    /// From 0 to 1, to the right. On a pad it is where on that, and else where on the surface.
    public var x: Double
    /// The same, up.
    public var y: Double
    /// From 0 to 1. Null: the hardware doesn't say.
    public var pressure: Double?
    /// At its beginning how hard it came down, and at its end how fast it went up. Null: nobody measured it.
    public var speed: Double?

    /// One finger on a surface.
    public init(
        finger: Int = 0,
        on: String = "",
        note: Int = -1,
        x: Double = 0,
        y: Double = 0,
        pressure: Double? = nil,
        speed: Double? = nil
    ) {
        self.finger = finger
        self.on = on
        self.note = note
        self.x = x
        self.y = y
        self.pressure = pressure
        self.speed = speed
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["finger", "on", "note", "x", "y", "pressure", "speed"])
        finger = try from.int("finger", or: 0)
        on = try from.string("on", or: "")
        note = try from.int("note", or: -1)
        x = try from.number("x", or: 0)
        y = try from.number("y", or: 0)
        pressure = try from.given("pressure") ? from.number("pressure") : nil
        speed = try from.given("speed") ? from.number("speed") : nil
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.finger == other.finger
            && one.on == other.on
            && one.note == other.note
            && one.x == other.x
            && one.y == other.y
            && one.pressure == other.pressure
            && one.speed == other.speed
    }
}

/// A surface for several fingers that knows how hard each presses, with pads, faders, drums or nothing drawn on it.
public struct XyzSurfaceOptions: ControlOptions {
    public static let component = "xyz_surface"
    /// Above it.
    public var label: String
    /// Its id for others. Made from the label if left out, or "surface" without one.
    public var id: String
    /// What is on it. pads: rows and columns of them, which light. faders: beside each other. drums: eight places as large as they matter. free: nothing.
    public var mode: SurfaceMode
    /// Those that others may choose from. Left out: only the one that it is in.
    public var modes: [SurfaceMode]
    /// Row by row, from the top. With drums those that differ from the kit's, by their ids: crash, tom_high, tom_low, ride, hat, snare, hat_open and kick. Left out: as many as there are places.
    public var pads: [SurfacePad]
    /// Of the pads.
    public var columns: Int
    /// The same.
    public var rows: Int
    /// Left out: four.
    public var faders: [SurfaceFader]
    /// What note 60 is called. Makers differ: c3 with Ableton Live, Logic Pro and Cubase, c4 in scientific pitch notation.
    public var middleC: MiddleC
    /// Db in place of C#.
    public var flats: Bool
    /// The colour of the notes.
    public var tone: Tone
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// In pixels, without the label. 0 is 300 on a screen of 466 pixels, and as much smaller as the screen is.
    public var height: Int
    /// A finger came down.
    public var onStart: (@MainActor (_ touch: SurfaceTouch) -> Void)?
    /// It is somewhere else, or presses harder or less.
    public var onMove: (@MainActor (_ touch: SurfaceTouch) -> Void)?
    /// It is over. Once for each that began, whatever happens meanwhile, also if the surface is deleted.
    public var onEnd: (@MainActor (_ touch: SurfaceTouch) -> Void)?
    /// A fader is somewhere else, by a finger, the dial or another program.
    public var onFader: (@MainActor (_ fader: String, _ value: Double) -> Void)?
    /// Another program chose this mode.
    public var onMode: (@MainActor (_ mode: SurfaceMode) -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A surface for several fingers that knows how hard each presses, with pads, faders, drums or nothing drawn on it.
    public init(
        label: String = "",
        id: String = "",
        mode: SurfaceMode = .pads,
        modes: [SurfaceMode] = [],
        pads: [SurfacePad] = [],
        columns: Int = 4,
        rows: Int = 4,
        faders: [SurfaceFader] = [],
        middleC: MiddleC = .c3,
        flats: Bool = false,
        tone: Tone = .primary,
        width: ArxWidth = .fill,
        height: Int = 0,
        onStart: (@MainActor (_ touch: SurfaceTouch) -> Void)? = nil,
        onMove: (@MainActor (_ touch: SurfaceTouch) -> Void)? = nil,
        onEnd: (@MainActor (_ touch: SurfaceTouch) -> Void)? = nil,
        onFader: (@MainActor (_ fader: String, _ value: Double) -> Void)? = nil,
        onMode: (@MainActor (_ mode: SurfaceMode) -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.mode = mode
        self.modes = modes
        self.pads = pads
        self.columns = columns
        self.rows = rows
        self.faders = faders
        self.middleC = middleC
        self.flats = flats
        self.tone = tone
        self.width = width
        self.height = height
        self.onStart = onStart
        self.onMove = onMove
        self.onEnd = onEnd
        self.onFader = onFader
        self.onMode = onMode
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "mode", "modes", "pads", "columns", "rows", "faders", "middle_c", "flats", "tone", "width", "height", "on_start", "on_move", "on_end", "on_fader", "on_mode", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        mode = try from.choice("mode", or: SurfaceMode.pads)
        modes = try from.choices("modes")
        pads = try from.records("pads", or: []) { try SurfacePad(from: $0) }
        columns = try from.int("columns", or: 4)
        rows = try from.int("rows", or: 4)
        faders = try from.records("faders", or: []) { try SurfaceFader(from: $0) }
        middleC = try from.choice("middle_c", or: MiddleC.c3)
        flats = try from.bool("flats", or: false)
        tone = try from.choice("tone", or: Tone.primary)
        width = try from.width("width", or: .fill)
        height = try from.int("height", or: 0)
        if try from.isGiven("on_start") { onStart = { a0 in from.send("on_start", [ArxValue(a0)]) } } else { onStart = nil }
        if try from.isGiven("on_move") { onMove = { a0 in from.send("on_move", [ArxValue(a0)]) } } else { onMove = nil }
        if try from.isGiven("on_end") { onEnd = { a0 in from.send("on_end", [ArxValue(a0)]) } } else { onEnd = nil }
        if try from.isGiven("on_fader") { onFader = { a0, a1 in from.send("on_fader", [ArxValue(a0), ArxValue(a1)]) } } else { onFader = nil }
        if try from.isGiven("on_mode") { onMode = { a0 in from.send("on_mode", [ArxValue(a0)]) } } else { onMode = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.mode == other.mode
            && one.modes == other.modes
            && one.pads == other.pads
            && one.columns == other.columns
            && one.rows == other.rows
            && one.faders == other.faders
            && one.middleC == other.middleC
            && one.flats == other.flats
            && one.tone == other.tone
            && one.width == other.width
            && one.height == other.height
            && (one.onStart == nil) == (other.onStart == nil)
            && (one.onMove == nil) == (other.onMove == nil)
            && (one.onEnd == nil) == (other.onEnd == nil)
            && (one.onFader == nil) == (other.onFader == nil)
            && (one.onMode == nil) == (other.onMode == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// One channel of a mixer: a fader, a pan, switches and a meter. Several in a row are the mixer.
public struct MixerStripOptions: ControlOptions, PartsOptions {
    public static let component = "mixer_strip"
    /// Above it.
    public var label: String
    /// Its id for others. Made from the label if left out, or "strip" without one.
    public var id: String
    /// In dB. Null: nobody knows it, as with the `value` of a fader.
    public var level: Double?
    /// From when on the fader in the hand, of which control_at() says where it stands, has the level. pickup: once it reaches the value or goes past it, and until then the way there shows. jump: as soon as a hand has moved it 0.02 of its way, and the value goes to where it is. scaled: as soon as that too, and the value goes by a share of the way that is left. While nobody knows the value it is always jump. README.md, "How a control in the hand takes hold".
    public var takesHold: TakesHold
    /// The level has to be reached first, also by the controls of others, as with `must_reach` of a fader.
    public var mustReach: Bool
    /// The lowest level.
    public var min: Double
    /// The highest.
    public var max: Double
    /// What is written after the level, and told to others, as it is given: dBFS. Empty: nothing. Null: dB. The scale and its mark at 0 are those of dB; for another one there are level_steps and level_says, and with level_steps nothing is written after it.
    public var levelUnit: String?
    /// The level is no dB but a place on an even way from `min` to `max`, with so many whole steps. Then it has no unit, no mark at 0 and nothing to be put back to, and without `level_says` it is written in percent. The meter beside it goes the same way, in `tone`. 0: it is in dB.
    public var levelSteps: Int
    /// From `pan_min`, all to the left, to `pan_max`.
    public var pan: Double
    /// All to the left.
    public var panMin: Double
    /// All to the right.
    public var panMax: Double
    /// How far one step of the pan goes, and how exact it is written: 0.30L.
    public var panStep: Double
    /// Where the middle of the pan is, kept between its ends. It is written as C, the dial stops there, what is lit begins there, and it is put back to that.
    public var panMiddle: Double
    /// It is silent.
    public var mute: Bool
    /// Only this one, and others with solo, is heard.
    public var solo: Bool
    /// It is what will be recorded.
    public var arm: Bool
    /// How loud it is now, as stereo_meter has it. Without this and `right` there is no meter.
    public var left: Double?
    /// The same of the other side.
    public var right: Double?
    /// The highest of late.
    public var peakLeft: Double?
    /// The same of the other side.
    public var peakRight: Double?
    /// It was too loud.
    public var clipLeft: Bool
    /// The same of the other side.
    public var clipRight: Bool
    /// The colour of its fader.
    public var tone: Tone
    /// Of the way of its fader, in pixels. 0 is 180 on a screen of 466 pixels, and as much smaller as the screen is.
    public var length: Int
    /// A person moved the fader.
    public var onLevel: (@MainActor (_ level: Double) -> Void)?
    /// Adds the pan.
    public var onPan: (@MainActor (_ pan: Double) -> Void)?
    /// Adds the switch M.
    public var onMute: (@MainActor (_ on: Bool) -> Void)?
    /// Adds the switch S.
    public var onSolo: (@MainActor (_ on: Bool) -> Void)?
    /// Adds the switch R.
    public var onArm: (@MainActor (_ on: Bool) -> Void)?
    /// Asked what to write in place of the level. Null: dB.
    public var levelSays: (@MainActor (_ value: Double) -> String)?
    /// Asked what to write in place of the pan. Null: 20L, C and 20R.
    public var panSays: (@MainActor (_ value: Double) -> String)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String
    /// These parts can't be changed now, while the others can. They are dim, the dial passes them by, and neither a finger nor others change them: `enabled` is false, with the reason. The app can still say what they are. While all of it is disabled so are they, each for its own reason if it has one. Everything that isn't in the list can be changed.
    public var disabledParts: [DisabledPart]
    /// This part has the mark of the dial, by the same word as in disabled_parts. For who has the dial itself and a scene of its own, and only draws with this component. The mark is drawn on any stage, also on one without a dial, and is nothing but drawn: the stage's own focus stays where it is, nothing is held, no value changes, and nobody is told. While a part is marked the component draws no other mark. It goes by the part and not by a place of the dial, as one place can be for two parts: x and y, on and amount. Empty, or a part that isn't there: no mark.
    public var markedPart: String
    /// Who has the dial holds that part, so the mark is that of something that is held.
    public var markedPartHeld: Bool
    /// What the app calls these parts, in place of the kit's own words: where the component writes a name, and for who hears it. A part that isn't in it has the kit's word. Ids don't go by it, and neither does the word in disabled_parts and marked_part. An envelope's stage and an xy_field's target can have a `label` of their own: this goes before it.
    public var partNames: [PartName]

    /// One channel of a mixer: a fader, a pan, switches and a meter. Several in a row are the mixer.
    public init(
        label: String = "",
        id: String = "",
        level: Double? = 0,
        takesHold: TakesHold = .pickup,
        mustReach: Bool = false,
        min: Double = -60,
        max: Double = 6,
        levelUnit: String? = nil,
        levelSteps: Int = 0,
        pan: Double = 0,
        panMin: Double = -50,
        panMax: Double = 50,
        panStep: Double = 1,
        panMiddle: Double = 0,
        mute: Bool = false,
        solo: Bool = false,
        arm: Bool = false,
        left: Double? = nil,
        right: Double? = nil,
        peakLeft: Double? = nil,
        peakRight: Double? = nil,
        clipLeft: Bool = false,
        clipRight: Bool = false,
        tone: Tone = .primary,
        length: Int = 0,
        onLevel: (@MainActor (_ level: Double) -> Void)? = nil,
        onPan: (@MainActor (_ pan: Double) -> Void)? = nil,
        onMute: (@MainActor (_ on: Bool) -> Void)? = nil,
        onSolo: (@MainActor (_ on: Bool) -> Void)? = nil,
        onArm: (@MainActor (_ on: Bool) -> Void)? = nil,
        levelSays: (@MainActor (_ value: Double) -> String)? = nil,
        panSays: (@MainActor (_ value: Double) -> String)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = "",
        disabledParts: [DisabledPart] = [],
        markedPart: String = "",
        markedPartHeld: Bool = false,
        partNames: [PartName] = []
    ) {
        self.label = label
        self.id = id
        self.level = level
        self.takesHold = takesHold
        self.mustReach = mustReach
        self.min = min
        self.max = max
        self.levelUnit = levelUnit
        self.levelSteps = levelSteps
        self.pan = pan
        self.panMin = panMin
        self.panMax = panMax
        self.panStep = panStep
        self.panMiddle = panMiddle
        self.mute = mute
        self.solo = solo
        self.arm = arm
        self.left = left
        self.right = right
        self.peakLeft = peakLeft
        self.peakRight = peakRight
        self.clipLeft = clipLeft
        self.clipRight = clipRight
        self.tone = tone
        self.length = length
        self.onLevel = onLevel
        self.onPan = onPan
        self.onMute = onMute
        self.onSolo = onSolo
        self.onArm = onArm
        self.levelSays = levelSays
        self.panSays = panSays
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
        self.disabledParts = disabledParts
        self.markedPart = markedPart
        self.markedPartHeld = markedPartHeld
        self.partNames = partNames
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "level", "takes_hold", "must_reach", "min", "max", "level_unit", "level_steps", "pan", "pan_min", "pan_max", "pan_step", "pan_middle", "mute", "solo", "arm", "left", "right", "peak_left", "peak_right", "clip_left", "clip_right", "tone", "length", "on_level", "on_pan", "on_mute", "on_solo", "on_arm", "level_says", "pan_says", "disabled", "hidden", "learning", "why_disabled", "disabled_parts", "marked_part", "marked_part_held", "part_names"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        level = try from.given("level") ? from.number("level") : from.isLeftOut("level") ? 0 : nil
        takesHold = try from.choice("takes_hold", or: TakesHold.pickup)
        mustReach = try from.bool("must_reach", or: false)
        min = try from.number("min", or: -60)
        max = try from.number("max", or: 6)
        levelUnit = try from.given("level_unit") ? from.string("level_unit") : nil
        levelSteps = try from.int("level_steps", or: 0)
        pan = try from.number("pan", or: 0)
        panMin = try from.number("pan_min", or: -50)
        panMax = try from.number("pan_max", or: 50)
        panStep = try from.number("pan_step", or: 1)
        panMiddle = try from.number("pan_middle", or: 0)
        mute = try from.bool("mute", or: false)
        solo = try from.bool("solo", or: false)
        arm = try from.bool("arm", or: false)
        left = try from.given("left") ? from.number("left") : nil
        right = try from.given("right") ? from.number("right") : nil
        peakLeft = try from.given("peak_left") ? from.number("peak_left") : nil
        peakRight = try from.given("peak_right") ? from.number("peak_right") : nil
        clipLeft = try from.bool("clip_left", or: false)
        clipRight = try from.bool("clip_right", or: false)
        tone = try from.choice("tone", or: Tone.primary)
        length = try from.int("length", or: 0)
        if try from.isGiven("on_level") { onLevel = { a0 in from.send("on_level", [ArxValue(a0)]) } } else { onLevel = nil }
        if try from.isGiven("on_pan") { onPan = { a0 in from.send("on_pan", [ArxValue(a0)]) } } else { onPan = nil }
        if try from.isGiven("on_mute") { onMute = { a0 in from.send("on_mute", [ArxValue(a0)]) } } else { onMute = nil }
        if try from.isGiven("on_solo") { onSolo = { a0 in from.send("on_solo", [ArxValue(a0)]) } } else { onSolo = nil }
        if try from.isGiven("on_arm") { onArm = { a0 in from.send("on_arm", [ArxValue(a0)]) } } else { onArm = nil }
        levelSays = try from.says("level_says")
        panSays = try from.says("pan_says")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
        disabledParts = try from.records("disabled_parts", or: []) { try DisabledPart(from: $0) }
        markedPart = try from.string("marked_part", or: "")
        markedPartHeld = try from.bool("marked_part_held", or: false)
        partNames = try from.records("part_names", or: []) { try PartName(from: $0) }
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.level == other.level
            && one.takesHold == other.takesHold
            && one.mustReach == other.mustReach
            && one.min == other.min
            && one.max == other.max
            && one.levelUnit == other.levelUnit
            && one.levelSteps == other.levelSteps
            && one.pan == other.pan
            && one.panMin == other.panMin
            && one.panMax == other.panMax
            && one.panStep == other.panStep
            && one.panMiddle == other.panMiddle
            && one.mute == other.mute
            && one.solo == other.solo
            && one.arm == other.arm
            && one.left == other.left
            && one.right == other.right
            && one.peakLeft == other.peakLeft
            && one.peakRight == other.peakRight
            && one.clipLeft == other.clipLeft
            && one.clipRight == other.clipRight
            && one.tone == other.tone
            && one.length == other.length
            && (one.onLevel == nil) == (other.onLevel == nil)
            && (one.onPan == nil) == (other.onPan == nil)
            && (one.onMute == nil) == (other.onMute == nil)
            && (one.onSolo == nil) == (other.onSolo == nil)
            && (one.onArm == nil) == (other.onArm == nil)
            && (one.levelSays == nil) == (other.levelSays == nil)
            && (one.panSays == nil) == (other.panSays == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
            && one.disabledParts == other.disabledParts
            && one.markedPart == other.markedPart
            && one.markedPartHeld == other.markedPartHeld
            && one.partNames == other.partNames
    }
}

/// How loud both sides are, in dB, with their peaks and with marks for too loud.
public struct StereoMeterOptions: ControlOptions {
    public static let component = "stereo_meter"
    /// Above it, or below it if it stands.
    public var label: String
    /// Its id for others. Made from the label if left out, or "meter" without one.
    public var id: String
    /// How loud it is now. Null: not known.
    public var left: Double?
    /// The same of the other side. Null: there is one bar, if `left` is there.
    public var right: Double?
    /// The highest of late, held for as long as the app likes: it keeps nothing.
    public var peakLeft: Double?
    /// The same of the other side.
    public var peakRight: Double?
    /// It was too loud: a mark, until the app says otherwise.
    public var clipLeft: Bool
    /// The same of the other side.
    public var clipRight: Bool
    /// Where its scale begins.
    public var min: Double
    /// Where it ends.
    public var max: Double
    /// How exact a level is written.
    public var step: Double
    /// Written after it.
    public var unit: String
    /// Left out: with more room near 0 dB than far below, straight between -60, -30, -10, 0 and 6 dB at 0, 0.2, 0.55, 0.8 and 1, cut to min and max.
    public var scale: RangeScale?
    /// Its colour, by where the level is. Left out: success up to -12, warning up to -3, and danger above.
    public var bands: [Band]
    /// It goes from the highest value down: how much a compressor takes away. Its colour is `tone` then, and it has no marks for too loud.
    public var hangs: Bool
    /// Its colour if it hangs.
    public var tone: Tone
    /// It stands. Otherwise it lies, from the left.
    public var upright: Bool
    /// Numbers beside it.
    public var ruler: Bool
    /// From -1, where both sides cancel each other, to 1, where they are the same. Null: it isn't shown.
    public var correlation: Double?
    /// How high its bars are if it stands, in pixels. 0 is 240 on a screen of 466 pixels, and as much smaller as the screen is.
    public var length: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Adds a button that puts out the marks for too loud. It asks, and the app does it.
    public var onClear: (@MainActor () -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// How loud both sides are, in dB, with their peaks and with marks for too loud.
    public init(
        label: String = "",
        id: String = "",
        left: Double? = nil,
        right: Double? = nil,
        peakLeft: Double? = nil,
        peakRight: Double? = nil,
        clipLeft: Bool = false,
        clipRight: Bool = false,
        min: Double = -60,
        max: Double = 6,
        step: Double = 1,
        unit: String = "dB",
        scale: RangeScale? = nil,
        bands: [Band] = [],
        hangs: Bool = false,
        tone: Tone = .warning,
        upright: Bool = false,
        ruler: Bool = true,
        correlation: Double? = nil,
        length: Int = 0,
        width: ArxWidth = .fill,
        onClear: (@MainActor () -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.left = left
        self.right = right
        self.peakLeft = peakLeft
        self.peakRight = peakRight
        self.clipLeft = clipLeft
        self.clipRight = clipRight
        self.min = min
        self.max = max
        self.step = step
        self.unit = unit
        self.scale = scale
        self.bands = bands
        self.hangs = hangs
        self.tone = tone
        self.upright = upright
        self.ruler = ruler
        self.correlation = correlation
        self.length = length
        self.width = width
        self.onClear = onClear
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "left", "right", "peak_left", "peak_right", "clip_left", "clip_right", "min", "max", "step", "unit", "scale", "bands", "hangs", "tone", "upright", "ruler", "correlation", "length", "width", "on_clear", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        left = try from.given("left") ? from.number("left") : nil
        right = try from.given("right") ? from.number("right") : nil
        peakLeft = try from.given("peak_left") ? from.number("peak_left") : nil
        peakRight = try from.given("peak_right") ? from.number("peak_right") : nil
        clipLeft = try from.bool("clip_left", or: false)
        clipRight = try from.bool("clip_right", or: false)
        min = try from.number("min", or: -60)
        max = try from.number("max", or: 6)
        step = try from.number("step", or: 1)
        unit = try from.string("unit", or: "dB")
        scale = try from.given("scale") ? from.scale("scale") : nil
        bands = try from.records("bands", or: []) { try Band(from: $0) }
        hangs = try from.bool("hangs", or: false)
        tone = try from.choice("tone", or: Tone.warning)
        upright = try from.bool("upright", or: false)
        ruler = try from.bool("ruler", or: true)
        correlation = try from.given("correlation") ? from.number("correlation") : nil
        length = try from.int("length", or: 0)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_clear") { onClear = { from.send("on_clear", []) } } else { onClear = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.left == other.left
            && one.right == other.right
            && one.peakLeft == other.peakLeft
            && one.peakRight == other.peakRight
            && one.clipLeft == other.clipLeft
            && one.clipRight == other.clipRight
            && one.min == other.min
            && one.max == other.max
            && one.step == other.step
            && one.unit == other.unit
            && one.scale == other.scale
            && one.bands == other.bands
            && one.hangs == other.hangs
            && one.tone == other.tone
            && one.upright == other.upright
            && one.ruler == other.ruler
            && one.correlation == other.correlation
            && one.length == other.length
            && one.width == other.width
            && (one.onClear == nil) == (other.onClear == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// A note by its name and its octave. C#3 and 61 are the same value.
public struct NoteFieldOptions: MaybeEmptyOptions {
    public static let component = "note_field"
    /// Drawn above the box, across from the number of the note.
    public var label: String
    /// Its id for others. Made from the label if left out, or "note" without one.
    public var id: String
    /// The number of the note, from 0 to 127. The empty text: there is none, if that is allowed or it is `required`. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing.
    public var value: FieldNumber?
    /// There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do.
    public var allowEmpty: Bool
    /// The lowest that will do.
    public var min: Int
    /// The highest.
    public var max: Int
    /// What note 60 is called. Makers differ: c3 with Ableton Live, Logic Pro and Cubase, c4 in scientific pitch notation.
    public var middleC: MiddleC
    /// Db in place of C#.
    public var flats: Bool
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// Called when a person changed it.
    public var onChange: (@MainActor (_ note: FieldNumber, _ valid: Bool) -> Void)?
    /// Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one.
    public var onDone: (@MainActor (_ note: FieldNumber) -> Void)?
    /// It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form.
    public var required: Bool
    /// What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out.
    public var changed: Bool
    /// What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others.
    public var now: String
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A note by its name and its octave. C#3 and 61 are the same value.
    public init(
        label: String = "",
        id: String = "",
        value: FieldNumber? = 60,
        allowEmpty: Bool = false,
        min: Int = 0,
        max: Int = 127,
        middleC: MiddleC = .c3,
        flats: Bool = false,
        width: ArxWidth = .fill,
        onChange: (@MainActor (_ note: FieldNumber, _ valid: Bool) -> Void)? = nil,
        onDone: (@MainActor (_ note: FieldNumber) -> Void)? = nil,
        required: Bool = false,
        changed: Bool = false,
        now: String = "",
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.value = value
        self.allowEmpty = allowEmpty
        self.min = min
        self.max = max
        self.middleC = middleC
        self.flats = flats
        self.width = width
        self.onChange = onChange
        self.onDone = onDone
        self.required = required
        self.changed = changed
        self.now = now
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "value", "allow_empty", "min", "max", "middle_c", "flats", "width", "on_change", "on_done", "required", "changed", "now", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        value = try from.isLeftOut("value") ? 60 : from.numberOrNone("value")
        allowEmpty = try from.bool("allow_empty", or: false)
        min = try from.int("min", or: 0)
        max = try from.int("max", or: 127)
        middleC = try from.choice("middle_c", or: MiddleC.c3)
        flats = try from.bool("flats", or: false)
        width = try from.width("width", or: .fill)
        if try from.isGiven("on_change") { onChange = { a0, a1 in from.send("on_change", [ArxValue(a0), ArxValue(a1)]) } } else { onChange = nil }
        if try from.isGiven("on_done") { onDone = { a0 in from.send("on_done", [ArxValue(a0)]) } } else { onDone = nil }
        required = try from.bool("required", or: false)
        changed = try from.bool("changed", or: false)
        now = try from.string("now", or: "")
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.value == other.value
            && one.allowEmpty == other.allowEmpty
            && one.min == other.min
            && one.max == other.max
            && one.middleC == other.middleC
            && one.flats == other.flats
            && one.width == other.width
            && (one.onChange == nil) == (other.onChange == nil)
            && (one.onDone == nil) == (other.onDone == nil)
            && one.required == other.required
            && one.changed == other.changed
            && one.now == other.now
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// One message that came in by MIDI.
public struct MIDIEvent: Equatable, Sendable {
    /// What it is.
    public var kind: MIDIEventKind
    /// From 1 to 16. 0: it is for all of them.
    public var channel: Int
    /// The note, the controller, or the program from 0.
    public var number: Int
    /// The velocity, pressure or value, or a bend from -8192 to 8191. Of a sysex how many bytes it has.
    public var value: Int
    /// When it came, in the words of the app.
    public var at: String
    /// Where from, in the words of the app.
    public var port: String

    /// One message that came in by MIDI.
    public init(
        kind: MIDIEventKind = .other,
        channel: Int = 0,
        number: Int = 0,
        value: Int = 0,
        at: String = "",
        port: String = ""
    ) {
        self.kind = kind
        self.channel = channel
        self.number = number
        self.value = value
        self.at = at
        self.port = port
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["kind", "channel", "number", "value", "at", "port"])
        kind = try from.choice("kind", or: MIDIEventKind.other)
        channel = try from.int("channel", or: 0)
        number = try from.int("number", or: 0)
        value = try from.int("value", or: 0)
        at = try from.string("at", or: "")
        port = try from.string("port", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.kind == other.kind
            && one.channel == other.channel
            && one.number == other.number
            && one.value == other.value
            && one.at == other.at
            && one.port == other.port
    }
}

/// What came in by MIDI, line by line: a log_view that is handed messages and not words.
public struct MidiMonitorOptions: ControlOptions {
    public static let component = "midi_monitor"
    /// Above it.
    public var label: String
    /// Its id for others. Made from the label if left out, or "log" without one.
    public var id: String
    /// What is there already, the oldest first.
    public var events: [MIDIEvent]
    /// What note 60 is called. Makers differ: c3 with Ableton Live, Logic Pro and Cubase, c4 in scientific pitch notation.
    public var middleC: MiddleC
    /// How many lines are in view.
    public var rows: Int
    /// How many it keeps. The oldest go.
    public var most: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// What came in by MIDI, line by line: a log_view that is handed messages and not words.
    public init(
        label: String = "",
        id: String = "",
        events: [MIDIEvent] = [],
        middleC: MiddleC = .c3,
        rows: Int = 6,
        most: Int = 500,
        width: ArxWidth = .fill,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.events = events
        self.middleC = middleC
        self.rows = rows
        self.most = most
        self.width = width
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "events", "middle_c", "rows", "most", "width", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        events = try from.records("events", or: []) { try MIDIEvent(from: $0) }
        middleC = try from.choice("middle_c", or: MiddleC.c3)
        rows = try from.int("rows", or: 6)
        most = try from.int("most", or: 500)
        width = try from.width("width", or: .fill)
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.events == other.events
            && one.middleC == other.middleC
            && one.rows == other.rows
            && one.most == other.most
            && one.width == other.width
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// Previous, play or pause, and next, and what a sequencer has: stop, record, loop, metronome, tempo and position.
public struct TransportOptions: ControlOptions, PartsOptions {
    public static let component = "transport"
    /// The start of its ids for others.
    public var id: String
    /// Whether something is playing at first.
    public var playing: Bool
    /// Adds the button for the one before.
    public var onPrevious: (@MainActor () -> Void)?
    /// Adds the button for the next one.
    public var onNext: (@MainActor () -> Void)?
    /// Called when a person started or stopped it, with what it is now.
    public var onPlay: (@MainActor (_ playing: Bool) -> Void)?
    /// Adds a button to stop, which isn't the same as a pause.
    public var onStop: (@MainActor () -> Void)?
    /// Whether it records.
    public var record: Bool
    /// Whether it repeats what is between the ends of the loop.
    public var loop: Bool
    /// Whether one can be heard.
    public var metronome: Bool
    /// Adds the switch for it.
    public var onRecord: (@MainActor (_ on: Bool) -> Void)?
    /// Adds the switch for it.
    public var onLoop: (@MainActor (_ on: Bool) -> Void)?
    /// Adds the switch for it.
    public var onMetronome: (@MainActor (_ on: Bool) -> Void)?
    /// Quarters in a minute. Null: it says none.
    public var tempo: Double?
    /// The slowest tempo that can be set. Without `tempo_says` it is 1 at least, whatever is said here, as from one quarter to the next nothing comes at 0. With them the number is the app's own, and may begin anywhere.
    public var slowest: Double
    /// The fastest one.
    public var fastest: Double
    /// How far a step goes, and how exact the tempo is written.
    public var tempoStep: Double
    /// The tempo can be set. Without it it only shows.
    public var onTempo: (@MainActor (_ tempo: Double) -> Void)?
    /// What is written after the tempo, and told to others, as it is given: BPM. Empty: nothing. Null: the kit's own word, bpm. The number is quarters in a minute in any case; for another one there is tempo_says, and with that nothing is written after it.
    public var tempoUnit: String?
    /// Asked what to write in place of the tempo, with its unit. The number is the app's own then: it has no unit, and how long it took to come to the position isn't worked out from it. Tapping still counts in bpm, so leave `clock` out if it is something else. Null: the tempo in bpm.
    public var tempoSays: (@MainActor (_ value: Double) -> String)?
    /// Gives milliseconds from wherever it likes. With it and on_tempo there is a button to tap the tempo, and each tap has the time that this says. A platform that knows when a finger came down takes that.
    public var clock: (@MainActor () -> Int)?
    /// Where it is, in ticks, as the app says each time. It is shown as bars, beats and ticks, and with a tempo as the time that takes. Before 0 it counts in. Null: it isn't shown.
    public var position: Int?
    /// Ticks in a quarter.
    public var resolution: Int
    /// Beats in a bar: 6 for 6/8.
    public var beats: Int
    /// Which part of a whole note a beat is: 8 for 6/8.
    public var beatUnit: Int
    /// Where the loop begins, in ticks. Only with loop_to.
    public var loopFrom: Int?
    /// Where it ends.
    public var loopTo: Int?
    /// No loop ends after this, in ticks. 0 is 256 bars.
    public var length: Int
    /// The ends of the loop can be set, from beat to beat, and at least one beat apart. Without it they only show.
    public var onLoopEnds: (@MainActor (_ from: Int, _ to: Int) -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String
    /// These parts can't be changed now, while the others can. They are dim, the dial passes them by, and neither a finger nor others change them: `enabled` is false, with the reason. The app can still say what they are. While all of it is disabled so are they, each for its own reason if it has one. Everything that isn't in the list can be changed.
    public var disabledParts: [DisabledPart]
    /// This part has the mark of the dial, by the same word as in disabled_parts. For who has the dial itself and a scene of its own, and only draws with this component. The mark is drawn on any stage, also on one without a dial, and is nothing but drawn: the stage's own focus stays where it is, nothing is held, no value changes, and nobody is told. While a part is marked the component draws no other mark. It goes by the part and not by a place of the dial, as one place can be for two parts: x and y, on and amount. Empty, or a part that isn't there: no mark.
    public var markedPart: String
    /// Who has the dial holds that part, so the mark is that of something that is held.
    public var markedPartHeld: Bool
    /// What the app calls these parts, in place of the kit's own words: where the component writes a name, and for who hears it. A part that isn't in it has the kit's word. Ids don't go by it, and neither does the word in disabled_parts and marked_part. An envelope's stage and an xy_field's target can have a `label` of their own: this goes before it.
    public var partNames: [PartName]

    /// Previous, play or pause, and next, and what a sequencer has: stop, record, loop, metronome, tempo and position.
    public init(
        id: String = "player",
        playing: Bool = false,
        onPrevious: (@MainActor () -> Void)? = nil,
        onNext: (@MainActor () -> Void)? = nil,
        onPlay: (@MainActor (_ playing: Bool) -> Void)? = nil,
        onStop: (@MainActor () -> Void)? = nil,
        record: Bool = false,
        loop: Bool = false,
        metronome: Bool = false,
        onRecord: (@MainActor (_ on: Bool) -> Void)? = nil,
        onLoop: (@MainActor (_ on: Bool) -> Void)? = nil,
        onMetronome: (@MainActor (_ on: Bool) -> Void)? = nil,
        tempo: Double? = nil,
        slowest: Double = 20,
        fastest: Double = 300,
        tempoStep: Double = 1,
        onTempo: (@MainActor (_ tempo: Double) -> Void)? = nil,
        tempoUnit: String? = nil,
        tempoSays: (@MainActor (_ value: Double) -> String)? = nil,
        clock: (@MainActor () -> Int)? = nil,
        position: Int? = nil,
        resolution: Int = 480,
        beats: Int = 4,
        beatUnit: Int = 4,
        loopFrom: Int? = nil,
        loopTo: Int? = nil,
        length: Int = 0,
        onLoopEnds: (@MainActor (_ from: Int, _ to: Int) -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = "",
        disabledParts: [DisabledPart] = [],
        markedPart: String = "",
        markedPartHeld: Bool = false,
        partNames: [PartName] = []
    ) {
        self.id = id
        self.playing = playing
        self.onPrevious = onPrevious
        self.onNext = onNext
        self.onPlay = onPlay
        self.onStop = onStop
        self.record = record
        self.loop = loop
        self.metronome = metronome
        self.onRecord = onRecord
        self.onLoop = onLoop
        self.onMetronome = onMetronome
        self.tempo = tempo
        self.slowest = slowest
        self.fastest = fastest
        self.tempoStep = tempoStep
        self.onTempo = onTempo
        self.tempoUnit = tempoUnit
        self.tempoSays = tempoSays
        self.clock = clock
        self.position = position
        self.resolution = resolution
        self.beats = beats
        self.beatUnit = beatUnit
        self.loopFrom = loopFrom
        self.loopTo = loopTo
        self.length = length
        self.onLoopEnds = onLoopEnds
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
        self.disabledParts = disabledParts
        self.markedPart = markedPart
        self.markedPartHeld = markedPartHeld
        self.partNames = partNames
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["id", "playing", "on_previous", "on_next", "on_play", "on_stop", "record", "loop", "metronome", "on_record", "on_loop", "on_metronome", "tempo", "slowest", "fastest", "tempo_step", "on_tempo", "tempo_unit", "tempo_says", "at", "position", "resolution", "beats", "beat_unit", "loop_from", "loop_to", "length", "on_loop_ends", "disabled", "hidden", "learning", "why_disabled", "disabled_parts", "marked_part", "marked_part_held", "part_names"])
        id = try from.string("id", or: "player")
        playing = try from.bool("playing", or: false)
        if try from.isGiven("on_previous") { onPrevious = { from.send("on_previous", []) } } else { onPrevious = nil }
        if try from.isGiven("on_next") { onNext = { from.send("on_next", []) } } else { onNext = nil }
        if try from.isGiven("on_play") { onPlay = { a0 in from.send("on_play", [ArxValue(a0)]) } } else { onPlay = nil }
        if try from.isGiven("on_stop") { onStop = { from.send("on_stop", []) } } else { onStop = nil }
        record = try from.bool("record", or: false)
        loop = try from.bool("loop", or: false)
        metronome = try from.bool("metronome", or: false)
        if try from.isGiven("on_record") { onRecord = { a0 in from.send("on_record", [ArxValue(a0)]) } } else { onRecord = nil }
        if try from.isGiven("on_loop") { onLoop = { a0 in from.send("on_loop", [ArxValue(a0)]) } } else { onLoop = nil }
        if try from.isGiven("on_metronome") { onMetronome = { a0 in from.send("on_metronome", [ArxValue(a0)]) } } else { onMetronome = nil }
        tempo = try from.given("tempo") ? from.number("tempo") : nil
        slowest = try from.number("slowest", or: 20)
        fastest = try from.number("fastest", or: 300)
        tempoStep = try from.number("tempo_step", or: 1)
        if try from.isGiven("on_tempo") { onTempo = { a0 in from.send("on_tempo", [ArxValue(a0)]) } } else { onTempo = nil }
        tempoUnit = try from.given("tempo_unit") ? from.string("tempo_unit") : nil
        tempoSays = try from.says("tempo_says")
        clock = try from.clock("at")
        position = try from.given("position") ? from.int("position") : nil
        resolution = try from.int("resolution", or: 480)
        beats = try from.int("beats", or: 4)
        beatUnit = try from.int("beat_unit", or: 4)
        loopFrom = try from.given("loop_from") ? from.int("loop_from") : nil
        loopTo = try from.given("loop_to") ? from.int("loop_to") : nil
        length = try from.int("length", or: 0)
        if try from.isGiven("on_loop_ends") { onLoopEnds = { a0, a1 in from.send("on_loop_ends", [ArxValue(a0), ArxValue(a1)]) } } else { onLoopEnds = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
        disabledParts = try from.records("disabled_parts", or: []) { try DisabledPart(from: $0) }
        markedPart = try from.string("marked_part", or: "")
        markedPartHeld = try from.bool("marked_part_held", or: false)
        partNames = try from.records("part_names", or: []) { try PartName(from: $0) }
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.id == other.id
            && one.playing == other.playing
            && (one.onPrevious == nil) == (other.onPrevious == nil)
            && (one.onNext == nil) == (other.onNext == nil)
            && (one.onPlay == nil) == (other.onPlay == nil)
            && (one.onStop == nil) == (other.onStop == nil)
            && one.record == other.record
            && one.loop == other.loop
            && one.metronome == other.metronome
            && (one.onRecord == nil) == (other.onRecord == nil)
            && (one.onLoop == nil) == (other.onLoop == nil)
            && (one.onMetronome == nil) == (other.onMetronome == nil)
            && one.tempo == other.tempo
            && one.slowest == other.slowest
            && one.fastest == other.fastest
            && one.tempoStep == other.tempoStep
            && (one.onTempo == nil) == (other.onTempo == nil)
            && one.tempoUnit == other.tempoUnit
            && (one.tempoSays == nil) == (other.tempoSays == nil)
            && (one.clock == nil) == (other.clock == nil)
            && one.position == other.position
            && one.resolution == other.resolution
            && one.beats == other.beats
            && one.beatUnit == other.beatUnit
            && one.loopFrom == other.loopFrom
            && one.loopTo == other.loopTo
            && one.length == other.length
            && (one.onLoopEnds == nil) == (other.onLoopEnds == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
            && one.disabledParts == other.disabledParts
            && one.markedPart == other.markedPart
            && one.markedPartHeld == other.markedPartHeld
            && one.partNames == other.partNames
    }
}

/// A whole screen: the picture, what is playing, the buttons, and the position around the edge.
public struct NowPlayingOptions: ControlOptions {
    public static let component = "now_playing"
    /// What is playing.
    public var title: String
    /// Who plays it.
    public var artist: String
    /// Its cover. It isn't copied, so it has to stay where it is.
    public var picture: ArxPicture?
    /// How long it is. 0 is without a position, such as for radio.
    public var seconds: Double
    /// Where it is, in seconds. Beyond the end it is the end.
    public var at: Double
    /// Called when a person went to another position. Without it the position is only shown.
    public var onSeek: (@MainActor (_ at: Double) -> Void)?
    /// Its buttons.
    public var transport: TransportOptions
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// A whole screen: the picture, what is playing, the buttons, and the position around the edge.
    public init(
        title: String = "",
        artist: String = "",
        picture: ArxPicture? = nil,
        seconds: Double = 0,
        at: Double = 0,
        onSeek: (@MainActor (_ at: Double) -> Void)? = nil,
        transport: TransportOptions = .init(),
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.title = title
        self.artist = artist
        self.picture = picture
        self.seconds = seconds
        self.at = at
        self.onSeek = onSeek
        self.transport = transport
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["title", "artist", "picture", "seconds", "at", "on_seek", "transport", "disabled", "hidden", "learning", "why_disabled"])
        title = try from.string("title", or: "")
        artist = try from.string("artist", or: "")
        picture = try from.picture("picture")
        seconds = try from.number("seconds", or: 0)
        at = try from.number("at", or: 0)
        if try from.isGiven("on_seek") { onSeek = { a0 in from.send("on_seek", [ArxValue(a0)]) } } else { onSeek = nil }
        transport = try TransportOptions(from: from.options("transport"))
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.title == other.title
            && one.artist == other.artist
            && one.picture == other.picture
            && one.seconds == other.seconds
            && one.at == other.at
            && (one.onSeek == nil) == (other.onSeek == nil)
            && one.transport == other.transport
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// One playing card, drawn from shapes.
public struct PlayingCardOptions: ControlOptions {
    public static let component = "playing_card"
    /// Which one: "QH", "10S", "JOKER" or "JOKER-RED". cases/cards.json has all. Nothing that there is, or empty while it lies face up: a place for one. Empty and face down: a card that nobody was told of, with its back up.
    public var card: String
    /// Before its name, to others: "Trump". It isn't drawn.
    public var label: String
    /// Its id for others. Made from the label if left out, or "card" without one.
    public var id: String
    /// It can be seen. Otherwise nobody hears which one it is, either.
    public var faceUp: Bool
    /// How wide a card is, in pixels. It is 7 to 5 high. 0 is 110 on a screen of 466 pixels, and as much smaller as the screen is.
    public var size: Int
    /// It was pressed. Only then the dial comes to it, and others are offered it.
    public var onPress: (@MainActor () -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// One playing card, drawn from shapes.
    public init(
        card: String = "",
        label: String = "",
        id: String = "",
        faceUp: Bool = true,
        size: Int = 0,
        onPress: (@MainActor () -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.card = card
        self.label = label
        self.id = id
        self.faceUp = faceUp
        self.size = size
        self.onPress = onPress
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["card", "label", "id", "face_up", "size", "on_press", "disabled", "hidden", "learning", "why_disabled"])
        card = try from.string("card", or: "")
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        faceUp = try from.bool("face_up", or: true)
        size = try from.int("size", or: 0)
        if try from.isGiven("on_press") { onPress = { from.send("on_press", []) } } else { onPress = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.card == other.card
            && one.label == other.label
            && one.id == other.id
            && one.faceUp == other.faceUp
            && one.size == other.size
            && (one.onPress == nil) == (other.onPress == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// One card that somebody holds.
public struct HandCard: Equatable, Sendable {
    /// Its id. Left out: card-1 and so on, which says nothing about it, and which it keeps while the same card is there. Those that lie face down, or did before, all get new ones as soon as they lie in another order, as an id that went along would say where each of them is.
    public var id: String
    /// Which one: "QH", "10S", "JOKER". cases/cards.json has all.
    public var card: String
    /// It can be seen.
    public var faceUp: Bool

    /// One card that somebody holds.
    public init(
        id: String = "",
        card: String = "",
        faceUp: Bool = true
    ) {
        self.id = id
        self.card = card
        self.faceUp = faceUp
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["id", "card", "face_up"])
        id = try from.string("id", or: "")
        card = try from.string("card", or: "")
        faceUp = try from.bool("face_up", or: true)
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.id == other.id
            && one.card == other.card
            && one.faceUp == other.faceUp
    }
}

/// The cards that somebody holds, as a fan or in a row, to play from or to pick.
public struct CardHandOptions: ControlOptions {
    public static let component = "card_hand"
    /// Above them, across from the one that the dial is on.
    public var label: String
    /// Its id for others. Made from the label if left out, or "hand" without one.
    public var id: String
    /// From left to right.
    public var cards: [HandCard]
    /// Each turned a little. Off: a row, over each other as far as that takes. A tiny screen always has a row.
    public var fan: Bool
    /// A press picks a card or puts it back, and nothing is played.
    public var picks: Bool
    /// The ids of those that are picked. They stand out.
    public var picked: [String]
    /// So many can be picked at once. With 1 one goes for the other. 0: as many as there are.
    public var most: Int
    /// How wide a card is, in pixels. It is 7 to 5 high. 0 is 110 on a screen of 466 pixels, and as much smaller as the screen is.
    public var size: Int
    /// How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill).
    public var width: ArxWidth
    /// A finger that comes down beside the cards isn't for it, but for what is behind, as if nothing were there. For who puts it into a scene of its own, over something else that takes fingers. What a finger began on stays with it wherever it goes. The dial, keys and others don't notice.
    public var letsThrough: Bool
    /// This one is to be played. What becomes of it the app says, by other cards.
    public var onPlay: (@MainActor (_ id: String) -> Void)?
    /// All that are picked now, from left to right.
    public var onPick: (@MainActor (_ ids: [String]) -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// The cards that somebody holds, as a fan or in a row, to play from or to pick.
    public init(
        label: String = "",
        id: String = "",
        cards: [HandCard] = [],
        fan: Bool = true,
        picks: Bool = false,
        picked: [String] = [],
        most: Int = 0,
        size: Int = 0,
        width: ArxWidth = .fill,
        letsThrough: Bool = false,
        onPlay: (@MainActor (_ id: String) -> Void)? = nil,
        onPick: (@MainActor (_ ids: [String]) -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.cards = cards
        self.fan = fan
        self.picks = picks
        self.picked = picked
        self.most = most
        self.size = size
        self.width = width
        self.letsThrough = letsThrough
        self.onPlay = onPlay
        self.onPick = onPick
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "cards", "fan", "picks", "picked", "most", "size", "width", "lets_through", "on_play", "on_pick", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        cards = try from.records("cards", or: []) { try HandCard(from: $0) }
        fan = try from.bool("fan", or: true)
        picks = try from.bool("picks", or: false)
        picked = try from.strings("picked", or: [])
        most = try from.int("most", or: 0)
        size = try from.int("size", or: 0)
        width = try from.width("width", or: .fill)
        letsThrough = try from.bool("lets_through", or: false)
        if try from.isGiven("on_play") { onPlay = { a0 in from.send("on_play", [ArxValue(a0)]) } } else { onPlay = nil }
        if try from.isGiven("on_pick") { onPick = { a0 in from.send("on_pick", [ArxValue(a0)]) } } else { onPick = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.cards == other.cards
            && one.fan == other.fan
            && one.picks == other.picks
            && one.picked == other.picked
            && one.most == other.most
            && one.size == other.size
            && one.width == other.width
            && one.letsThrough == other.letsThrough
            && (one.onPlay == nil) == (other.onPlay == nil)
            && (one.onPick == nil) == (other.onPick == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}

/// Cards on top of each other: the one on top, and how many there are.
public struct CardPileOptions: ControlOptions {
    public static let component = "card_pile"
    /// Below it.
    public var label: String
    /// Its id for others. Made from the label if left out, or "pile" without one.
    public var id: String
    /// How many there are. 0: a place for some.
    public var count: Int
    /// The one on top, as the card of playing_card. Nobody hears of it while it is face down.
    public var top: String
    /// The one on top can be seen.
    public var faceUp: Bool
    /// The number is written below it. Others get it anyway.
    public var showsCount: Bool
    /// How wide a card is, in pixels. It is 7 to 5 high. 0 is 110 on a screen of 466 pixels, and as much smaller as the screen is.
    public var size: Int
    /// It was pressed: to draw one, or to lay one there. An empty one can be pressed, too.
    public var onPress: (@MainActor () -> Void)?
    /// It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go.
    public var disabled: Bool
    /// It takes no room, isn't offered, and the dial passes it by. If it was held it lets go.
    public var hidden: Bool
    /// It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself.
    public var learning: Bool
    /// Why, in words for a person. Others get it with the affordance; it isn't drawn.
    public var whyDisabled: String

    /// Cards on top of each other: the one on top, and how many there are.
    public init(
        label: String = "",
        id: String = "",
        count: Int = 0,
        top: String = "",
        faceUp: Bool = false,
        showsCount: Bool = true,
        size: Int = 0,
        onPress: (@MainActor () -> Void)? = nil,
        disabled: Bool = false,
        hidden: Bool = false,
        learning: Bool = false,
        whyDisabled: String = ""
    ) {
        self.label = label
        self.id = id
        self.count = count
        self.top = top
        self.faceUp = faceUp
        self.showsCount = showsCount
        self.size = size
        self.onPress = onPress
        self.disabled = disabled
        self.hidden = hidden
        self.learning = learning
        self.whyDisabled = whyDisabled
    }

    /// Reads it from data. What isn't there has its default, and what isn't known is an error.
    @MainActor public init(from: OptionReader) throws {
        try from.expect(["label", "id", "count", "top", "face_up", "shows_count", "size", "on_press", "disabled", "hidden", "learning", "why_disabled"])
        label = try from.string("label", or: "")
        id = try from.string("id", or: "")
        count = try from.int("count", or: 0)
        top = try from.string("top", or: "")
        faceUp = try from.bool("face_up", or: false)
        showsCount = try from.bool("shows_count", or: true)
        size = try from.int("size", or: 0)
        if try from.isGiven("on_press") { onPress = { from.send("on_press", []) } } else { onPress = nil }
        disabled = try from.bool("disabled", or: false)
        hidden = try from.bool("hidden", or: false)
        learning = try from.bool("learning", or: false)
        whyDisabled = try from.string("why_disabled", or: "")
    }

    /// Callbacks can't be compared: they are the same if both are there or both are not.
    public static func == (one: Self, other: Self) -> Bool {
        one.label == other.label
            && one.id == other.id
            && one.count == other.count
            && one.top == other.top
            && one.faceUp == other.faceUp
            && one.showsCount == other.showsCount
            && one.size == other.size
            && (one.onPress == nil) == (other.onPress == nil)
            && one.disabled == other.disabled
            && one.hidden == other.hidden
            && one.learning == other.learning
            && one.whyDisabled == other.whyDisabled
    }
}
