import ArxenalMath
import SwiftUI

// How loud both sides are, and one channel of a mixer

/// The model of how loud both sides are, in dB. What it shows is the app's, the peaks and the marks for too loud as well: it keeps nothing.
@MainActor @Observable public final class StereoMeterModel: OptionsComponent<StereoMeterOptions> {
    /// What one of its bars shows.
    struct Side: Hashable {
        var word: String
        /// How loud it is now. Nothing if nobody knows.
        var now: Double?
        /// The mark for the highest of late, if it says anything beside that.
        var peak: Double?
        var isClipped: Bool
    }

    /// Makes one.
    public init(_ options: StereoMeterOptions = StereoMeterOptions()) { super.init(options, id: options.id, label: options.label, width: options.width) }
    override var unnamed: String { "meter" }
    override func given(_ new: StereoMeterOptions, before old: StereoMeterOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
    }

    /// How loud it is now, and the highest of late.
    public func set(_ left: Double?, _ right: Double?, peakLeft: Double? = nil, peakRight: Double? = nil) {
        (options.left, options.right, options.peakLeft, options.peakRight) = (left, right, peakLeft, peakRight)
    }
    /// It was too loud, or that was seen.
    public func setClip(left: Bool, right: Bool) { (options.clipLeft, options.clipRight) = (left, right) }
    /// From -1, where both sides cancel each other, to 1, where they are the same.
    public func setCorrelation(_ correlation: Double?) { options.correlation = correlation }

    /// Where a level is.
    var way: Way { Way(min: options.min, max: options.max, step: options.step, scale: options.scale ?? FittedScale.levels(min: options.min, max: options.max)) }
    /// One if only the left one is known.
    var sides: [Side] {
        func known(_ value: Double?) -> Double? { value.flatMap { $0.isFinite ? $0 : nil } }
        func side(_ word: String, _ level: Double?, _ highest: Double?, _ clip: Bool) -> Side {
            let now = known(level), peak = known(highest)
            return Side(word: word, now: now, peak: now.flatMap { now in peak.flatMap { (options.hangs ? $0 < now : $0 > now) ? $0 : nil } }, isClipped: clip)
        }
        let first = side(ArxWords.sideLeft, options.left, options.peakLeft, options.clipLeft)
        return known(options.right) == nil && first.now != nil ? [first] : [first, side(ArxWords.sideRight, options.right, options.peakRight, options.clipRight)]
    }
    /// What is lit of a bar, in shares of it. If it hangs that goes from the top down.
    func lit(_ side: Side) -> ClosedRange<Double> {
        let at = side.now.map(way.share) ?? (options.hangs ? 1 : 0)
        return options.hangs ? at...1 : 0...at
    }
    private static let bands = [Band(to: -12, tone: .success), Band(to: -3, tone: .warning), Band(to: 1000, tone: .danger)]
    func tone(at value: Double) -> Tone {
        let all = options.bands.isEmpty ? Self.bands : options.bands
        return options.hangs ? options.tone : (all.first { value <= $0.to } ?? all.last)?.tone ?? options.tone
    }
    var hasLamps: Bool { options.clipLeft || options.clipRight || !options.hangs && options.onClear != nil || alwaysHasLamps }
    /// It is part of a strip, where the lamps are there also while they are out.
    @ObservationIgnored var alwaysHasLamps = false
    /// How long it is as a part of that, if nobody says.
    @ObservationIgnored var shortSize: PartSize?

    private func words(_ value: Double?) -> String { value.map { Words.number($0, step: options.step, unit: options.unit) } ?? ArxWords.notKnown }
    /// Across from its label: the one that matters more.
    var loudest: String {
        let all = sides.compactMap(\.now)
        return (options.hangs ? all.min() : all.max()).map { words($0) } ?? unknownText
    }
    var correlation: Double? { options.correlation.flatMap { $0.isFinite ? clamp(-1, $0, 1) : nil } }

    /// Both sides, their peaks, and what was too loud.
    override public var reads: String {
        let sides = sides, all = sides.map { side in
            let says = words(side.now)
            // To hear it, only what is louder than now is one
            return ArxWords.joined([sides.count == 1 ? says : ArxWords.nameAndValue(name: side.word, value: says),
                                    side.peak.flatMap { peak in side.now.map { peak > $0 ? ArxWords.peak(peak: words(peak)) : "" } } ?? "", side.isClipped ? ArxWords.clipped : ""])
        }
        let alike = correlation.map { ArxWords.nameAndValue(name: ArxWords.correlation, value: Words.number($0, step: 0.1)) } ?? ""
        return ArxWords.labelAndValue(label: label.isEmpty ? ArxWords.meter : label, value: ArxWords.joined(all + [alike]))
    }

    var clearName: String { ArxWords.labelAndPart(label: label.isEmpty ? ArxWords.meter : label, part: ArxWords.partClear) }
    override var endings: [String] { ["", "-clear"] }
    override var stops: Int { options.onClear == nil ? 0 : 1 }
    /// It asks, and the app does it.
    override func activate(_ stop: Int) { calls.onClear?() }
    /// The button that puts out the marks for too loud, if there is one.
    override public var affordances: [Affordance] {
        guard options.onClear != nil else { return [] }
        var one = about(.action)
        one.id += "-clear"
        one.label = clearName
        return [one]
    }
    /// Asks for that.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome { pressed(operation) }
    override func view(_ content: AnyView?) -> AnyView { AnyView(StereoMeterFace(model: self)) }
}

/// A small switch with a letter on it, as a mixer has them.
@MainActor @Observable final class LetterModel: Component {
    private(set) var isOn: Bool
    private(set) var letter: String
    let tone: Tone
    let told: @MainActor (Bool) -> Void

    init(id: String, label: String, letter: String, tone: Tone, isOn: Bool, told: @escaping @MainActor (Bool) -> Void) {
        (self.isOn, self.letter, self.tone, self.told) = (isOn, letter, tone, told)
        super.init(id: id, label: label)
    }

    func setOn(_ on: Bool) {
        guard on != isOn else { return }
        isOn = on
        changed()
    }
    func setLetter(_ letter: String) { if letter != self.letter { self.letter = letter } }
    private func flip() {
        setOn(!isOn)
        if !isGone { told(isOn) }
    }
    override var stops: Int { 1 }
    override func activate(_ stop: Int) { flip() }
    override var affordances: [Affordance] {
        var one = about(.toggle)
        one.on = isOn
        return [one]
    }
    override func operate(_ id: String, _ operation: ArxOperation) -> Outcome { operation.switches(isOn) { flip() } }
    override func view(_ content: AnyView?) -> AnyView { AnyView(LetterFace(model: self)) }
}

extension MixerStripOptions {
    /// The way of its pan.
    var pans: Way { Way(min: panMin, max: panMax, step: panStep) }
    /// Its middle, between its ends.
    var middle: Double { pans.kept(panMiddle, or: pans.min) }
    /// The level is no dB but a place.
    var isPlace: Bool { levelSteps > 0 }
}

/// The model of one channel of a mixer: a fader, a pan, switches and a meter. Its parts are components, each with an id of its own, and what solo does to the others is for the app.
@MainActor @Observable public final class MixerStripModel: OptionsComponent<MixerStripOptions> {
    enum Switch: String, CaseIterable {
        case mute, solo, arm
        var tone: Tone { self == .mute ? .warning : self == .solo ? .primary : .danger }
        var letter: String { ArxWords.words(rawValue + "_letter") }
    }
    /// Its fader.
    let fader: FaderModel
    private(set) var dial: DialModel?
    private(set) var switches: [Switch: LetterModel] = [:]
    let meter: StereoMeterModel

    /// Makes one.
    public init(_ options: MixerStripOptions = MixerStripOptions()) {
        fader = FaderModel()
        meter = StereoMeterModel()
        meter.alwaysHasLamps = true
        // Shorter than one of its own: the web kit's, as the catalogue has none
        (fader.shortSize, meter.shortSize) = (PartSize(pixels: 180, tiny: 26, andCapitals: false), PartSize(pixels: 180, tiny: 26, andCapitals: false))
        super.init(options, id: options.id, label: options.label)
        fader.take(faderOptions(options, level: options.level.flatMap { $0.isFinite ? $0 : nil }))         // What isn't a number from the start isn't known
        meter.take(meterOptions(options))
        build(options)
    }
    override var unnamed: String { "strip" }

    private func heard(_ part: String) -> String { heardName(part, or: ArxWords.words("part_" + part)) }
    /// What others call it: "Drums, pan".
    private func called(_ part: String) -> String { ArxWords.labelAndPart(label: label.isEmpty ? ArxWords.strip : label, part: heard(part)) }
    private func letter(_ one: Switch) -> String { letter(of: one.rawValue, or: one.letter) }
    override func partsRenamed() {
        fader.setLabel(called("level"))
        dial?.setLabel(called("pan"))
        for (one, part) in switches {
            part.setLabel(called(one.rawValue))
            part.setLetter(letter(one))
        }
    }
    /// The app's words for the level, or percent of its way if it is a place. In dB the number is written.
    private func levelWords(_ options: MixerStripOptions) -> (@MainActor (Double) -> String)? {
        if options.levelSays != nil { return { [weak self] in self?.calls.levelSays?($0) ?? "" } }
        guard options.isPlace else { return nil }
        let way = Way(min: options.min, max: options.max, scale: .even, steps: options.levelSteps)
        return { Words.place(way.share(of: $0), steps: options.levelSteps) }
    }
    /// What stands after the level: what the app gives, as it gives it, or else dB. A place has none.
    private func levelUnit(_ options: MixerStripOptions) -> String { options.isPlace ? "" : options.levelUnit ?? "dB" }
    private func panWords(_ options: MixerStripOptions) -> @MainActor (Double) -> String {
        if options.panSays != nil { return { [weak self] in self?.calls.panSays?($0) ?? "" } }
        let middle = options.middle, step = options.pans.step
        return { Self.words(pan: $0, middle: middle, step: step) }
    }
    private func dialOptions(_ options: MixerStripOptions, pan: Double) -> DialOptions {
        let way = options.pans
        return DialOptions(label: called("pan"), value: pan, min: way.min, max: way.max, step: way.step, showsLabel: false, endless: true, fillFrom: options.middle,
                           onChange: { [weak self] in if let self, !isGone { calls.onPan?($0) } }, marks: [RangeMark(value: options.middle)], defaultValue: options.middle, says: panWords(options),
                           onlySays: options.panSays != nil)
    }
    private func faderOptions(_ options: MixerStripOptions, level: Double?) -> FaderOptions {
        guard !options.isPlace else {           // Nothing on it is about dB
            return FaderOptions(label: called("level"), value: level, min: options.min, max: options.max, length: options.length, showsValue: false, showsLabel: false, tone: options.tone, fill: .start,
                                takesHold: options.takesHold, onChange: { [weak self] in if let self, !isGone { calls.onLevel?($0) } }, scale: .even, steps: options.levelSteps, says: levelWords(options),
                                onlySays: options.levelSays != nil, mustReach: options.mustReach)
        }
        return FaderOptions(label: called("level"), value: level, min: options.min, max: options.max, step: 0.1, unit: levelUnit(options), length: options.length, showsValue: false, showsLabel: false, tone: options.tone, takesHold: options.takesHold,
                     onChange: { [weak self] in if let self, !isGone { calls.onLevel?($0) } }, marks: [RangeMark(value: 0)], scale: FittedScale.levels(min: options.min, max: options.max), defaultValue: 0,
                     says: levelWords(options), onlySays: options.levelSays != nil, mustReach: options.mustReach)
    }
    private func meterOptions(_ options: MixerStripOptions) -> StereoMeterOptions {
        var one = StereoMeterOptions(left: options.left, right: options.right, peakLeft: options.peakLeft, peakRight: options.peakRight, clipLeft: options.clipLeft, clipRight: options.clipRight,
                                     min: options.min, max: options.max, unit: levelUnit(options), upright: true, ruler: false, length: options.length)
        if options.isPlace {            // It goes the same way, and nobody knows from where on it is too loud
            (one.step, one.scale, one.bands) = ((options.max - options.min) / Double(options.levelSteps), .even, [Band(to: options.max, tone: options.tone)])
        }
        return one
    }
    private func isGiven(_ one: Switch, _ options: MixerStripOptions) -> Bool { (one == .mute ? options.onMute : one == .solo ? options.onSolo : options.onArm) != nil }
    private func isOn(_ one: Switch, _ options: MixerStripOptions) -> Bool { one == .mute ? options.mute : one == .solo ? options.solo : options.arm }

    /// Only what is given is there, but for the fader.
    private func build(_ options: MixerStripOptions) {
        if options.onPan == nil { dial = nil } else if dial == nil {
            dial = DialModel(dialOptions(options, pan: options.pan.isFinite ? options.pan : options.middle))
            dial?.shortSize = Sizes.mixerStripPan
        }
        for one in Switch.allCases {
            if !isGiven(one, options) {
                switches[one] = nil
            } else if switches[one] == nil {
                switches[one] = LetterModel(id: "", label: called(one.rawValue), letter: letter(one), tone: one.tone, isOn: isOn(one, options)) { [weak self] on in
                    guard let self, !isGone else { return }
                    switch one {
                    case .mute: calls.onMute?(on)
                    case .solo: calls.onSolo?(on)
                    case .arm: calls.onArm?(on)
                    }
                }
            }
        }
        for part in parts { part.parent = self }
        partsChanged()
    }

    override func hasPart(_ part: String) -> Bool { component(ofPart: part) != nil }
    override func component(ofPart part: String) -> Component? { part == "level" ? fader : part == "pan" ? dial : Switch(rawValue: part).flatMap { switches[$0] } }
    /// Each of its parts is a component, which says by itself that it can't be used, and why.
    override func partsChanged() {
        for (name, part) in [("level", fader as Component?), ("pan", dial)] + Switch.allCases.map({ ($0.rawValue, switches[$0]) }) {
            let off = off(name)
            part?.setEnabled(off == nil, why: off?.why ?? "")
        }
    }

    /// Other words for the level. Words are for the value that they name, so it doesn't matter whether they are said before it or after it. Nothing: the kit writes its number.
    public func setLevelSays(_ says: (@MainActor (Double) -> String)?) {
        (options.levelSays, calls.levelSays) = (says, says)
        fader.setSays(levelWords(options), only: says != nil)
        saysAnew()
    }
    /// The same for the pan.
    public func setPanSays(_ says: (@MainActor (Double) -> String)?) {
        (options.panSays, calls.panSays) = (says, says)
        dial?.setSays(panWords(options), only: says != nil)
        saysAnew()
    }
    /// What is written of the pan.
    private var panWritten: String { dial?.written ?? "" }
    override func look() {
        super.look()
        fader.look()
        dial?.look()
    }

    override func given(_ new: MixerStripOptions, before old: MixerStripOptions) {
        relabel(new.label, before: old.label)
        // What the app doesn't say anew is no news to its parts: they keep what a person made of it
        fader.take(faderOptions(new, level: new.level != old.level ? new.level : fader.options.value))
        meter.take(meterOptions(new))
        let isOther = (new.onPan == nil) != (old.onPan == nil) || Switch.allCases.contains { isGiven($0, new) != isGiven($0, old) }
        if isOther {
            let before = parts
            build(new)
            for gone in before where !parts.contains(where: { $0 === gone }) { stage?.release(gone) }
            stage.map { stage in parts.forEach(stage.adopt) }
        }
        if !isOther, let dial { dial.take(dialOptions(new, pan: dial.options.value ?? dial.value)) }
        if new.pan != old.pan { say(pan: new.pan) }
        for one in Switch.allCases where isOn(one, new) != isOn(one, old) { switches[one]?.setOn(isOn(one, new)) }
    }
    override var standing: [Double] { (isKnown ? [level] : []) + [pan] + Switch.allCases.map { switches[$0]?.isOn == true ? 1 : 0 } }
    override func agree(with options: MixerStripOptions, on names: Set<String>) {
        if names.contains("level") {
            var one = fader.options
            one.value = options.level
            fader.take(one)
            fader.agree(with: one, on: ["value"])
        }
        if names.contains("pan") { say(pan: options.pan) }
        for one in Switch.allCases where names.contains(one.rawValue) { switches[one]?.setOn(isOn(one, options)) }
    }

    /// What the app's options say of it, which counts again with other ends.
    private func say(pan: Double) {
        guard let dial, pan.isFinite else { return setPan(pan) }
        var one = dial.options
        one.value = pan
        dial.take(one)
        dial.agree(with: one, on: ["value"])
    }

    /// In dB, or a place between its ends with `levelSteps`. The lowest one while nobody knows it.
    public var level: Double { fader.value }
    /// Whether anybody knows the level.
    public var isKnown: Bool { fader.isKnown }
    /// From `panMin`, all to the left, to `panMax`.
    public var pan: Double { dial?.value ?? options.pans.kept(options.pan, or: options.middle) }
    /// It is silent.
    public var isMuted: Bool { switches[.mute]?.isOn ?? options.mute }
    /// Only this one, and others with solo, is heard.
    public var isSolo: Bool { switches[.solo]?.isOn ?? options.solo }
    /// It is what will be recorded.
    public var isArmed: Bool { switches[.arm]?.isOn ?? options.arm }
    /// None of these calls back. What isn't a number changes nothing.
    public func setLevel(_ level: Double) { fader.setValue(level) }
    /// Nobody knows the level any more.
    public func setUnknown() { fader.setUnknown() }
    /// From when on the fader in the hand has the level.
    public var takesHold: TakesHold { options.takesHold }
    /// Another way for that. It counts from now on, and not for what a hand did before. What it has it keeps.
    public func setTakesHold(_ how: TakesHold) {
        options.takesHold = how
        fader.setTakesHold(how)
    }
    /// The level has to be reached first, also by the controls of others. It counts from now on, and what a control in the hand has it keeps.
    public func setMustReach(_ must: Bool) {
        options.mustReach = must
        fader.setMustReach(must)
    }
    /// As the option.
    public func setPan(_ pan: Double) { if let dial { dial.setValue(pan) } else if pan.isFinite { options.pan = pan } }
    /// As the option.
    public func setMute(_ on: Bool) { set(.mute, on) }
    /// As the option.
    public func setSolo(_ on: Bool) { set(.solo, on) }
    /// As the option.
    public func setArm(_ on: Bool) { set(.arm, on) }
    private func set(_ one: Switch, _ on: Bool) {
        if let part = switches[one] { return part.setOn(on) }
        switch one {
        case .mute: options.mute = on
        case .solo: options.solo = on
        case .arm: options.arm = on
        }
    }
    /// How loud it is now, and the highest of late.
    public func setMeter(_ left: Double?, _ right: Double?, peakLeft: Double? = nil, peakRight: Double? = nil) {
        (options.left, options.right) = (left, right)
        meter.set(left, right, peakLeft: peakLeft, peakRight: peakRight)
    }
    /// It was too loud, or that was seen.
    public func setClip(left: Bool, right: Bool) { meter.setClip(left: left, right: right) }
    /// Where the fader in the hand stands, if that has no motor. From when on the level follows it, `takesHold` says.
    public func controlAt(_ level: Double?) { fader.controlAt(level) }

    /// How far it is from its middle, as exactly as its step is: "20L", "0.30R", or in the middle "C".
    static func words(pan: Double, middle: Double, step: Double) -> String {
        let by = pan - middle, far = Measures.rounded(abs(by), to: step), text = Words.number(far, step: step)
        return far < step / 2 ? ArxWords.panMiddle : by < 0 ? ArxWords.panLeft(n: text) : ArxWords.panRight(n: text)
    }

    var hasMeter: Bool { options.left != nil || options.right != nil }
    /// From above.
    override var parts: [Component] { [dial as Component?].compactMap(\.self) + Switch.allCases.compactMap { switches[$0] } + [fader, meter] }
    override func ending(of part: Component) -> String? {
        if part === fader { return "-level" }
        if part === meter { return "-meter" }
        if part === dial { return "-pan" }
        return switches.first { $0.value === part }.map { "-" + $0.key.rawValue }
    }
    override var endings: [String] { ["", "-pan", "-mute", "-solo", "-arm", "-level", "-meter"] }
    override var isTogether: Bool { true }

    /// How loud it is set, its pan, and what is switched on.
    override public var reads: String {
        let on = Switch.allCases.filter { switches[$0]?.isOn == true }.map { heard($0.rawValue) }
        let says = ArxWords.joined([fader.spoken, dial == nil ? "" : ArxWords.nameAndValue(name: heard("pan"), value: Words.heard(panWritten))] + on)
        return ArxWords.labelAndValue(label: label.isEmpty ? ArxWords.strip : label, value: says)
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(MixerStripFace(model: self)) }
}
