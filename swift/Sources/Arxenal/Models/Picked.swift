import ArxenalMath
import SwiftUI

// Pickers of one value that there may be none of, and that nobody may know: a colour well, a date on wheels and a calendar. By the same words as in a field, and with the same state

/// Options of a picker of one value.
public protocol PickedOptions: ValueOptions {
    /// There may be none.
    var allowEmpty: Bool { get }
}

extension ColorWellOptions: PickedOptions {}
extension DatePickerOptions: PickedOptions {}
extension CalendarOptions: PickedOptions {}

/// What pickers of one value share. Three things can be so, as in a field: there is a value, there is none, or nobody knows it. Without `allowEmpty` none of them is ever empty, and the empty text is as nothing said.
@MainActor @Observable public class PickedModel<Options: PickedOptions>: OptionsComponent<Options> {
    /// Whether there is one. What it is has each of them, and while there is none that is what a hand begins with.
    var there = IsThere.one
    /// Whether there may be none, and with that a place that says so at once.
    public private(set) var allowsEmpty: Bool
    /// The place for none of one that has no box where that could be. It is there as long as there may be none, and hidden while there is none.
    private(set) var nonePlace: NonePlaceModel?
    @ObservationIgnored private let begun = Begun()

    override init(_ options: Options, id: String, label: String, width: ArxWidth = .natural) {
        allowsEmpty = options.allowEmpty
        super.init(options, id: id, label: label, width: width)
    }

    /// Whether anybody knows it. If not it shows as --, a step does nothing, and nobody is told that anybody is done with it: that isn't the same as none.
    public var isKnown: Bool { there.isKnown }
    /// There is none, and that is known.
    public var isEmpty: Bool { there.isEmpty }
    /// Nobody knows it any more. That isn't the same as none. Doesn't call back.
    public func setUnknown() { hold(.unknown) }
    /// There is none from now on, if there may be none. Doesn't call back.
    public func clear() { if allowsEmpty { hold(.none) } }
    /// Says whether there may be none. If not, and there was none, it is what a hand would have begun with. Doesn't call back.
    public func setAllowEmpty(_ allow: Bool) {
        guard allow != allowsEmpty else { return }
        allowsEmpty = allow
        if there.isNone, !allow { there = .one }
        show()
    }

    // MARK: What each of them has of its own

    /// The value as text, or that which a hand begins with.
    var written: String { "" }
    /// What a hand begins with is in it. Nobody hears of it.
    func beginAgain() {}
    /// Draws what is so now, and says that something is another.
    func show() {
        showNonePlace()
        changed()
    }
    /// Has a place for none below it, as a component of its own.
    var hasPlaceBelow: Bool { false }
    /// What it is called for who hears it, also without a label.
    var heardName: String { label }
    /// The first place that it has for the dial.
    var firstPlace: Component { self }
    /// The app hears that a person changed it, and that they are done with it.
    func tell() {}
    func tellDone() {}

    // MARK: The same for all

    /// There is something that could be taken away, and there may be none.
    var hasNonePlace: Bool { allowsEmpty && !isEmpty }
    private func hold(_ new: IsThere) {
        guard new != there else { return }
        there = new
        beginAgain()
        show()
    }
    /// Its value to compare it with another one.
    var inIt: String { there.text(written) }
    /// What the app hears.
    var valueText: String { there.hasOne ? written : "" }
    /// All of what `made` has, as if it had been made with these options.
    func make(_ options: Options) {
        allowsEmpty = options.allowEmpty
        show()
    }

    private func showNonePlace() {
        guard hasPlaceBelow else { return }
        if allowsEmpty, nonePlace == nil {
            let place = NonePlaceModel(of: { [weak self] in self?.heardName ?? "" }, press: { [weak self] in self?.noneByHand() })
            place.parent = self
            nonePlace = place
            stage?.adopt(self)
        } else if !allowsEmpty, let place = nonePlace {
            if stage?.focused === place { stage?.focus(firstPlace) }
            nonePlace = nil
            stage?.release(place)
        }
        nonePlace?.setHidden(!hasNonePlace)
    }

    /// A person says that there is none. That is all of a value in one go, so they are done with it as well, and the dial is where another one begins.
    func noneByHand() {
        guard hasNonePlace, canBeUsed, stage?.focus(firstPlace) == true else { return }
        let before = there
        byPerson(clear)
        if there != before { tell() }
        if !isGone, isEmpty { sayDone() }
    }
    /// What changes while this runs is changed by a person, or by somebody in their place.
    func byPerson<T>(_ change: () -> T) -> T { begun.byPerson(change) }

    override func changed() {
        super.changed()
        begun.has(inIt)
    }
    func begins() { begun.at(inIt) }
    /// A person came to it, and went. From one of its parts to the next isn't elsewhere.
    override func cameTo() { begins() }
    override func goneFrom() { doneIfOther() }
    /// Nobody is done with what nobody knows, or with what was taken away under them.
    func doneIfOther() { if canBeUsed, isOffered, isKnown, begun.isOther { sayDone() } }
    func sayDone() {
        begins()
        stage?.appHeard()
        tellDone()
    }

    /// Others gave all of it at once, by `take`: false, and nothing changed, if it can't be that.
    func takeWholly(_ take: () -> Bool) -> Outcome {
        let before = inIt
        guard byPerson(take) else { return .badArguments }
        let said = inIt
        if said != before { tell() }
        if !isGone, inIt == said { sayDone() }          // Else it is what the app answered
        return .done
    }
    /// Its label for others, with what is in it.
    var labelAndValue: String { ArxWords.labelAndValue(label: heardName, value: heardValue) }
    /// "Not set" and "not known" as well.
    var heardValue: String { there.hasOne ? written : there.words }
    /// For ``standing``.
    var standsThere: [Double] { [there.isKnown ? 1 : 0, there.isNone ? 1 : 0] }
}

/// The place for none of a picker that has no box: a cross, and the word. Others say it of the picker, and hear nothing of this.
@MainActor @Observable final class NonePlaceModel: Component {
    @ObservationIgnored private let press: @MainActor () -> Void
    @ObservationIgnored private let of: @MainActor () -> String

    init(of: @escaping @MainActor () -> String, press: @escaping @MainActor () -> Void) {
        (self.of, self.press) = (of, press)
        super.init(id: "", label: "", width: .fill)
    }

    /// For who hears it: "Leaves, None".
    var heard: String { ArxWords.labelAndPart(label: of(), part: ArxWords.none) }
    override var stops: Int { 1 }
    override func activate(_ stop: Int) { press() }
    override func view(_ content: AnyView?) -> AnyView { AnyView(NonePlaceFace(model: self)) }
}
