import Foundation
import ArxenalMath
import SwiftUI

// What is played with several fingers, each with how hard it presses if the hardware says that, and notes that fall on keys. What is played goes straight to the app, and none of it through
// the registry. None of these keeps time

/// From 0 to 1. What isn't a number isn't known, which isn't 0.
private func share(_ value: Double?) -> Double? { value.flatMap { $0.isFinite ? clamp(0, $0, 1) : nil } }

// MARK: - Notes that fall on keys

/// The model of notes that come down on the keys below, a lane for each key. It lines up with ``ArxKeys`` because both are given the same `from`, `to` and `octave`, and the same width: neither
/// measures the other. Which notes are due and which were hit the app says, as it hears what is played.
@MainActor @Observable public final class NoteLanesModel: OptionsComponent<NoteLanesOptions> {
    /// What it has, in the order in which they were given.
    public private(set) var notes: [LaneNote] = []
    /// Now, as the app says.
    public private(set) var time: Double

    /// Makes it.
    public init(_ options: NoteLanesOptions = NoteLanesOptions()) {
        time = options.time.isFinite ? options.time : 0
        super.init(options, id: "", label: options.label, width: options.width)
        notes = Self.read(options.notes)
    }
    override var unnamed: String { "lanes" }

    private static func read(_ given: [LaneNote]) -> [LaneNote] {
        var count = 0
        let ids = Words.unique(given.map { one in
            if one.id.isEmpty { count += 1 }
            return one.id.isEmpty ? "note-\(count)" : one.id
        })
        return zip(given, ids).map { one, id in
            var one = one
            (one.id, one.at, one.length) = (id, one.at.isFinite ? one.at : 0, one.length.isFinite ? max(0, one.length) : 0)
            return one
        }
    }

    override func given(_ new: NoteLanesOptions, before old: NoteLanesOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.notes != old.notes { notes = Self.read(new.notes) }
        if new.time != old.time { setTime(new.time) }
    }

    /// Others.
    public func setNotes(_ notes: [LaneNote]) {
        self.notes = Self.read(notes)
        changed()
    }
    /// What is played now is at the lower edge.
    public func setTime(_ time: Double) { if time.isFinite, time != self.time { self.time = time } }
    /// What became of one note. False if there is none with this id.
    @discardableResult public func setState(_ id: String, _ state: LaneState) -> Bool {
        guard let at = notes.firstIndex(where: { $0.id == id }) else { return false }
        notes[at].state = state
        return true
    }
    /// By how many octaves the keys are moved. Call it when that of the keys changes.
    public func setOctave(_ octave: Int) { options.octave = clamp(-10, octave, 10) }

    /// Where the lanes lie.
    var keybed: Keybed { Keybed(from: options.from, to: options.to) }
    /// How much time is above now.
    var shows: Double { options.shows.isFinite && options.shows > 0 ? options.shows : 4 }
    /// The key that it falls on, on the keybed as that lies there.
    func key(of one: LaneNote) -> Int { one.note - 12 * options.octave }
    /// What is seen of it, in shares: from the lower edge, which is now, up. Nothing if it isn't in view.
    func span(of one: LaneNote) -> (left: Double, width: Double, from: Double, to: Double)? {
        let key = key(of: one), from = clamp(0, (one.at - time) / shows, 1), to = clamp(0, (one.at + one.length - time) / shows, 1)
        guard key >= keybed.from, key <= keybed.to, to > from else { return nil }
        let lane = keybed.span(key)
        return (lane.left, lane.width, from, to)
    }
    /// Where a line for each bar is.
    var bars: [Double] {
        guard options.bar > 0 else { return [] }
        let bar = Double(options.bar), first = (time / bar).rounded(.up)
        return (0..<64).map { ((first + Double($0)) * bar - time) / shows }.filter { $0 <= 1 }
    }

    private func name(_ one: LaneNote) -> String {
        let note = NoteWords.name(one.note, options.middleC, flats: options.flats)
        return one.hand == .none ? note : one.hand == .left ? ArxWords.handLeft(note: note) : ArxWords.handRight(note: note)
    }
    /// With as few digits as say it.
    private static func short(_ value: Double) -> String {
        let step = [1, 0.1].first { abs(Measures.rounded(value, to: $0) - value) < 0.005 } ?? 0.01
        return Words.number(value, step: step)
    }

    /// What is due, and what comes after now. Those that begin together are one.
    override public var reads: String {
        let due = notes.filter { $0.state == .due }.map(name), waiting = notes.filter { $0.state == .waiting && $0.at > time }, when = waiting.map(\.at).min()
        let next = waiting.filter { $0.at == when }.map(name)
        let says = ArxWords.joined([due.isEmpty ? "" : ArxWords.lanesNow(notes: ArxWords.joined(due)), when.map { ArxWords.lanesThen(notes: ArxWords.joined(next), n: Self.short($0 - time)) } ?? ArxWords.lanesOver])
        return ArxWords.labelAndValue(label: label.isEmpty ? ArxWords.lanes : label, value: says)
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(NoteLanesFace(model: self)) }
}

// MARK: - Keys that bend

/// The model of one surface with the shapes of keys, on which each finger is a note that bends to the side, slides up and down, and is pressed, by itself. Where a finger comes down its bend is
/// 0, and from three semitones on the middle of a key is exactly that note. `MPE` in `ArxenalMath` has what an app sends of it.
///
/// Any number of fingers come by ``fingerDown(_:)``, ``fingerMove(_:)`` and ``fingerUp(_:speed:)``. The view hands on those that the system tells of. An app that knows more, such as from a
/// surface of its own, calls them itself.
@MainActor @Observable public final class MpeKeysModel: PartedModel<MpeKeysOptions> {
    struct Down {
        var key: Int
        /// Where it came down, and where it is: across, and up.
        var began, now: CGPoint
        var note: MPENote
    }
    /// The one that came first at the front.
    private(set) var down: [Down] = []
    @ObservationIgnored private var channels: MPE.Channels
    private var fixed = 0

    /// Makes them.
    public init(_ options: MpeKeysOptions = MpeKeysOptions()) {
        channels = Self.channels(options)
        super.init(options, id: options.id, label: options.label, width: options.width)
        build(options.octave)
    }
    override var unnamed: String { "keys" }

    private static func channels(_ options: MpeKeysOptions) -> MPE.Channels {
        MPE.Channels(options.upper ? MPE.Zones(lower: 0, upper: options.members).members(.upper) : MPE.Zones(lower: options.members).members(.lower))
    }

    override func given(_ new: MpeKeysOptions, before old: MpeKeysOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.members != old.members || new.upper != old.upper { channels = Self.channels(new) }
        if new.octave != old.octave || new.leastOctave != old.leastOctave || new.mostOctave != old.mostOctave { build(new.octave != old.octave ? new.octave : said) }
    }
    override var standing: [Double] { [Double(octave)] }
    override func agree(with options: MpeKeysOptions, on names: Set<String>) { if names.contains("octave") { setOctave(options.octave) } }

    /// Where the app or a person has moved them, also beyond the ends that there are now.
    @ObservationIgnored private var said = 0
    private func build(_ octave: Int) {
        said = octave
        let least = options.leastOctave, most = options.mostOctave
        guard most > least else {
            fixed = least
            return set([])
        }
        set([Piece(ending: "-octave", kind: .range(Way(min: Double(least), max: Double(most)), Double(clamp(least, octave, most))), standard: least <= 0 && most >= 0 ? 0 : nil)])
    }

    /// By how many octaves they are moved.
    public var octave: Int { pieces.first?.value.map(whole) ?? fixed }
    /// Moves them. What sounds goes on as it is. Doesn't call `onOctave`.
    public func setOctave(_ octave: Int) { if canMove { build(octave) } }
    /// Notes that sound, as the app says.
    public func setHeld(_ notes: [Int]) { options.held = notes }
    /// Notes that have a dot in every octave.
    public func setHighlight(_ notes: [Int]) { options.highlight = notes }

    var canMove: Bool { !pieces.isEmpty }
    var keybed: Keybed { Keybed(from: options.from, to: options.to) }
    override func name(of piece: Int) -> String { ArxWords.labelAndPart(label: label.isEmpty ? ArxWords.keys : label, part: ArxWords.partOctave) }
    override func says(_ value: Double, for piece: Int) -> String { reach(whole(value)) }
    private func reach(_ octave: Int) -> String {
        func end(_ note: Int) -> String { NoteWords.name(clamp(0, note + 12 * octave, Notes.count - 1), options.middleC, flats: options.flats) }
        return ArxWords.lowToHigh(low: end(keybed.from), high: end(keybed.to))
    }
    override func changed(_ piece: Int) {
        said = octave
        calls.onOctave?(octave)
    }
    /// The octave, one further.
    func move(by octaves: Int) { tapHolds { self.byHand { self.put(0, Double(self.octave + octaves)) } } }

    // MARK: Fingers

    /// What a key of the board plays now.
    func note(of key: Int) -> Int { key + 12 * octave }
    /// Beyond the notes that there are a key is pale, and silent.
    func isThere(_ key: Int) -> Bool { (0..<Notes.count).contains(note(of: key)) }
    func isDown(_ key: Int) -> Bool { let note = note(of: key); return options.held.contains(note) || down.contains { $0.note.note == note } }

    /// What fingers play, the one that came first at the front.
    public var sounding: [MPENote] { down.map(\.note) }
    private func index(_ finger: Int) -> Int? { down.firstIndex { $0.note.finger == finger } }
    private var range: Double { Double(clamp(0, options.bendRange, MPE.mostBend)) }

    /// A finger came down there, and is a note.
    public func fingerDown(_ finger: SurfaceFinger) {
        fingerUp(finger.id)             // It went up somewhere, and nobody said so
        guard stage?.reaches(self) == true, index(finger.id) == nil, let key = keybed.note(at: finger.x, finger.y), isThere(key) else { return }
        let place = CGPoint(x: finger.x, y: finger.y), note = note(of: key)
        let one = MPENote(finger: finger.id, note: note, channel: channels.take(note), velocity: share(finger.speed).map { max(1, MPE.seven($0)) } ?? clamp(1, options.velocity, 127), bend: 0,
                          slide: MPE.slide(began: finger.y, at: finger.y, relative: options.relativeSlide), pressure: share(finger.pressure))
        down.append(Down(key: key, began: place, now: place, note: one))
        if finger.id != SurfaceFinger.dial { stage?.keepDown(self, true) }         // So that what opens over them ends it
        calls.onStart?(one)
    }

    /// It is somewhere else, or presses harder or less. All of it is said anew each time.
    public func fingerMove(_ finger: SurfaceFinger) {
        guard let at = index(finger.id), finger.x.isFinite, finger.y.isFinite, stage?.reaches(self) == true else { return }
        let was = down[at]
        down[at].now = CGPoint(x: clamp(0, finger.x, 1), y: clamp(0, finger.y, 1))
        down[at].note.bend = clamp(-range, MPE.bend(on: keybed, note: was.key, began: was.began.x, at: finger.x), range)
        down[at].note.slide = MPE.slide(began: was.began.y, at: finger.y, relative: options.relativeSlide)
        down[at].note.pressure = share(finger.pressure)
        if down[at].note != was.note { calls.onMove?(down[at].note) }
    }

    /// It is gone, or was taken away. `speed` is how fast it went up, if somebody measured that. Also if the keys are being taken away: nobody else would end it.
    public func fingerUp(_ finger: Int, speed: Double? = nil) {
        guard let at = index(finger) else { return }
        var note = down.remove(at: at).note
        note.lift = share(speed).map(MPE.seven) ?? MPE.middle
        channels.giveBack(note.channel, note.note)
        if finger != SurfaceFinger.dial, !down.contains(where: { $0.note.finger != SurfaceFinger.dial }) { stage?.keepDown(self, false) }
        calls.onEnd?(note)
    }
    /// A finger of the view went. The dial is there then, if it was meant.
    func lifted(_ finger: Int, meant: Bool) {
        guard let at = index(finger) else { return }
        let key = down[at].key
        fingerUp(finger)
        if meant, let stage, stage.reaches(self) { stage.focus(self, stop: places.count + key - keybed.from) }
    }

    override func interrupted() { for one in sounding { fingerUp(one.finger) } }

    // MARK: The dial

    /// The octave first, and then each key from the lowest.
    override var stops: Int { places.count + keybed.count }
    private var isOnKey: Bool { stage.map { $0.focused === self && $0.focusedStop >= places.count } ?? false }
    override var hearsBothEnds: Bool { isOnKey }
    override var turnsWhileDown: Bool { index(SurfaceFinger.dial) != nil }
    override var holds: Bool { !isOnKey && canMove }

    private func strike(_ stop: Int) {
        let key = keybed.from + stop - places.count
        fingerDown(SurfaceFinger(id: SurfaceFinger.dial, x: keybed.middle(key), y: Notes.isBlack(key) ? 0.7 : 0.2))
    }
    override func pushed(_ down: Bool) {
        fingerUp(SurfaceFinger.dial)
        if down, isOnKey, let stage { strike(stage.focusedStop) }
    }
    override func activate(_ stop: Int) {
        guard stop >= places.count else { return }
        strike(stop)
        fingerUp(SurfaceFinger.dial)
    }
    /// While the dial is down on a key, turning bends that.
    override func turned(_ steps: Int) {
        guard let at = index(SurfaceFinger.dial) else { return super.turned(steps) }
        let was = down[at], bend = clamp(-range, Measures.rounded(was.note.bend + Double(clamp(-1000, steps, 1000)) * MPE.dialed, to: MPE.dialed), range)
        guard bend != was.note.bend else { return }
        let to = Double(was.key) + bend, low = Int(to.rounded(.down))       // Where that is, to draw it there
        down[at].note.bend = bend
        down[at].now.x = clamp(0, keybed.middle(low) + (to - Double(low)) * (keybed.middle(low + 1) - keybed.middle(low)), 1)
        calls.onMove?(down[at].note)
    }

    /// From which note to which they go, and what sounds, with how far that is bent.
    override public var reads: String {
        let held = Set(options.held).filter { (0..<Notes.count).contains($0) }.sorted().map { NoteWords.name($0, options.middleC, flats: options.flats) }
        let played = down.map { one in
            let name = NoteWords.name(one.note.note, options.middleC, flats: options.flats), bend = Measures.rounded(one.note.bend, to: 0.1)
            return bend == 0 ? name : ArxWords.nameAndValue(name: name, value: (bend > 0 ? "+" : "") + Words.number(bend, step: 0.1))
        }
        let all = held + played
        let says = ArxWords.joined([reach(octave), all.isEmpty ? "" : ArxWords.nameAndValue(name: ArxWords.held, value: ArxWords.joined(all))])
        return ArxWords.labelAndValue(label: label.isEmpty ? ArxWords.keys : label, value: says)
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(MpeKeysFace(model: self)) }
}

// MARK: - A puck for two things

extension XyTarget {
    var way: Way { Way(min: min, max: max, step: step, scale: scale, steps: steps, marks: marks.map(\.wanted)) }
    var name: String { label.isEmpty ? id : label }
}

/// The model of a field with a puck that moves two things at once, and below it what those are. The value is the truth: with another target on an axis the puck goes to where that one is, and
/// nothing is changed by it. Choosing for one axis what the other has swaps the two.
@MainActor @Observable public final class XyFieldModel: PartedModel<XyFieldOptions> {
    /// What there is to choose from, each with its value.
    public private(set) var targets: [XyTarget] = []
    /// What x is for: its id.
    public private(set) var x = ""
    /// What y is for.
    public private(set) var y = ""
    @ObservationIgnored private var choosers: [SelectModel] = []
    /// For a binding: all of them, whenever a person moved one.
    @ObservationIgnored var kept: (@MainActor ([XyTarget]) -> Void)?
    /// The app's words for the value of each, by its id. It hands in new ones each time.
    @ObservationIgnored private var words: [String: @MainActor (Double) -> String] = [:]

    /// Makes one.
    public init(_ options: XyFieldOptions = XyFieldOptions()) {
        super.init(options, id: options.id, label: options.label, width: options.width)
        targets = Self.named(options.targets)
        hear(options.targets)
        (x, y) = (options.x, options.y)
        settle()
        makeChoosers(options)
        build()
    }
    private func makeChoosers(_ options: XyFieldOptions) {
        choosers = options.canChoose ? [false, true].map(chooser) : []
        for one in choosers { one.parent = self }
    }
    override var unnamed: String { "xy" }
    private func hear(_ targets: [XyTarget]) { words = Dictionary(Self.named(targets).compactMap { one in one.says.map { (one.id, $0) } }) { first, _ in first } }
    override func hand(_ new: XyFieldOptions) {
        super.hand(new)
        hear(new.targets)
    }

    private static func named(_ given: [XyTarget]) -> [XyTarget] {
        zip(given, Words.unique(given.enumerated().map { Words.item(id: $1.id, label: $1.label, $0) })).map { one, id in
            var one = one
            one.id = id
            one.value = one.way.kept(one.value, or: one.way.min)
            return one
        }
    }
    private func target(_ id: String) -> XyTarget? { targets.first { $0.id == id } }
    private func axis(_ second: Bool) -> String { second ? y : x }

    /// An axis whose target is gone is for the first one that is free.
    private func settle() { (x, y) = Self.settled(x, y, targets.map(\.id)) }
    private static func settled(_ x: String, _ y: String, _ ids: [String]) -> (String, String) {
        let x = ids.contains(x) ? x : ids.first { $0 != y } ?? ""
        return (x, ids.contains(y) && y != x ? y : ids.first { $0 != x } ?? "")
    }

    private func chooser(_ second: Bool) -> SelectModel {
        let one = SelectModel(SelectOptions(label: second ? ArxWords.partY : ArxWords.partX, choices: choices, width: .fill, onChange: { [weak self] in self?.picked(second, $0) }))
        return one
    }
    private var choices: [Choice] { targets.map { Choice(id: $0.id, label: called($0)) } }
    /// Never nothing.
    private func called(_ target: XyTarget) -> String { heardName(target.id, or: target.name) }
    override func partsRenamed() { for one in choosers { one.setChoices(choices) } }

    /// Its two ranges are always there, also without anything to be for: a place that comes and goes would move what is after it.
    private func build() {
        set([false, true].map { second in
            let one = target(axis(second)) ?? XyTarget(), way = one.way
            var piece = Piece(ending: second ? "-y" : "-x", kind: .range(way, way.kept(one.value, or: way.min)), unit: one.unit, name: axis(second))
            (piece.isEnabled, piece.isSprung) = (target(axis(second)) != nil, options.sprung)
            piece.standard = one.defaultValue ?? (options.sprung ? way.kept(0, or: way.min) : nil)
            return piece
        }, places: [[0, 1]])
        for (second, one) in zip([false, true], choosers) {
            one.toOthers = label.isEmpty ? "" : ArxWords.labelAndPart(label: label, part: second ? ArxWords.partY : ArxWords.partX)
            one.choose(targets.firstIndex { $0.id == axis(second) } ?? -1)
        }
    }

    override func given(_ new: XyFieldOptions, before old: XyFieldOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        let isSaid = (x, y) == Self.settled(old.x, old.y, targets.map(\.id))
        if new.targets != old.targets {
            // What the app doesn't say anew stays what a person made of it
            let said = Self.named(old.targets)
            put(targets: Self.named(new.targets).map { one in
                var other = one
                if let was = said.first(where: { $0.id == one.id }), was.value == one.value, let now = target(one.id) { other.value = one.way.kept(now.value, or: one.value) } else { other = held(one) }
                return other
            })
        }
        if new.x != old.x || new.y != old.y || isSaid && new.targets != old.targets {
            (x, y) = isSaid ? (new.x, new.y) : (new.x.isEmpty || target(new.x) == nil ? x : new.x, new.y.isEmpty || target(new.y) == nil ? y : new.y)
            settle()
        }
        if new.canChoose != old.canChoose {
            let before = choosers
            makeChoosers(new)
            for gone in before { stage?.release(gone) }
            stage.map { stage in choosers.forEach(stage.adopt) }
        }
        build()
    }
    override var standing: [Double] { targets.map(\.value) + [Double(targets.firstIndex { $0.id == x } ?? -1), Double(targets.firstIndex { $0.id == y } ?? -1)] }
    override func agree(with options: XyFieldOptions, on names: Set<String>) {
        if names.contains("targets") { for one in Self.named(options.targets) { set(one.id, one.value) } }
        choose(x: names.contains("x") && !options.x.isEmpty ? options.x : x, y: names.contains("y") && !options.y.isEmpty ? options.y : y)
    }

    /// What the app says of one. What a finger has stays where that is, and this waits.
    private func held(_ one: XyTarget) -> XyTarget {
        guard let piece = [0, 1].first(where: { axis($0 == 1) == one.id }), let now = target(one.id), waits(piece, { [weak self] in self?.set(one.id, one.value) }) else { return one }
        var one = one
        one.value = one.way.kept(now.value, or: one.value)
        return one
    }

    /// Says what both are for. False, and nothing changed, if there is none of them or they are the same. Doesn't call `onChoose`.
    @discardableResult public func choose(x: String, y: String) -> Bool {
        guard target(x) != nil, target(y) != nil, x != y else { return false }
        guard (x, y) != (self.x, self.y) else { return true }
        (self.x, self.y) = (x, y)
        build()                     // The puck is where these values are
        changed()
        return true
    }
    /// A person chose it, or another program.
    private func picked(_ second: Bool, _ index: Int) {
        guard targets.indices.contains(index), targets[index].id != axis(second) else { return }
        let wanted = targets[index].id, before = axis(second), other = axis(!second) == wanted ? before : axis(!second)
        guard choose(x: second ? other : wanted, y: second ? wanted : other) else { return build() }
        if !isGone { calls.onChoose?(x, y) }
    }

    /// The value of one, whether an axis is for it or not. Nothing if there is none.
    public func value(of target: String) -> Double? { self.target(target)?.value }
    /// Another value. False if there is no such target. Doesn't call `onChange`.
    @discardableResult public func set(_ target: String, _ value: Double) -> Bool {
        guard let at = targets.firstIndex(where: { $0.id == target }) else { return false }
        if let piece = [0, 1].first(where: { axis($0 == 1) == target }), waits(piece, { [weak self] in self?.set(target, value) }) { return true }
        let to = targets[at].way.kept(value, or: targets[at].value)
        guard to != targets[at].value else { return true }
        targets[at].value = to
        build()
        changed()
        return true
    }
    /// Others. An axis whose target is gone is for the first one that is free.
    public func setTargets(_ targets: [XyTarget]) {
        hear(targets)
        put(targets: Self.named(targets).map(held))
        build()
        changed()
    }
    /// Other words for the value of one, on whichever axis it is. Words are for the value that they name, so it doesn't matter whether they are said before it or after it. Nothing: the kit writes its
    /// number. False if there is no such target.
    @discardableResult public func setSays(_ target: String, _ says: (@MainActor (Double) -> String)?) -> Bool {
        guard let at = targets.firstIndex(where: { $0.id == target }) else { return false }
        (words[target], targets[at].says) = (says, says)
        saysAnew()
        return true
    }
    override func own(_ piece: Int) -> String? { pieces[there: piece]?.value.flatMap { ask(words[axis(piece == 1)], $0, ends: pieces[piece].way?.ends) } }

    private func put(targets: [XyTarget]) {
        self.targets = targets
        settle()
        for one in choosers { one.setChoices(choices) }
    }

    override func name(of piece: Int) -> String {
        ArxWords.labelAndPart(label: label.isEmpty ? ArxWords.xyField : label, part: target(axis(piece == 1)).map(called) ?? (piece == 1 ? ArxWords.partY : ArxWords.partX))
    }
    override func changed(_ piece: Int) {
        guard let value = pieces[piece].value, let at = targets.firstIndex(where: { $0.id == axis(piece == 1) }) else { return }
        targets[at].value = value
        kept?(targets.map { target in
            var one = target
            one.says = words[one.id]            // The function that the app gave last
            return one
        })
        if !isGone { calls.onChange?(targets[at].id, value) }
    }

    /// A person at two dials went so many steps with each. Calls `onChange`. The focus stays where it is.
    public func nudge(x: Int, y: Int) {
        for (piece, steps) in [x, y].enumerated() where steps != 0 && !isGone { if let way = pieces[piece].way, let value = pieces[piece].value { put(piece, way.moved(value, by: steps)) } }
    }

    /// Both go back when a hand lets go.
    override func released() {
        super.released()
        guard options.sprung else { return }
        for piece in 0..<2 where !isGone { if let rest = rest(piece) { put(piece, rest) } }
    }
    override var springs: Bool { options.sprung }
    /// It has the mark along the way that it is for, and not around the field.
    override func stop(ofPart part: String) -> Int? { nil }
    /// Where a spring rests.
    func rest(_ piece: Int) -> Double? { pieces[piece].way.flatMap { way in pieces[piece].standard.map { way.kept($0, or: way.min) } } }

    /// Where the puck is, in shares: to the right, and up.
    var place: (x: Double, y: Double) { (share(0), share(1)) }
    private func share(_ piece: Int) -> Double { pieces[piece].way.flatMap { way in pieces[piece].value.map(way.place) } ?? 0 }
    /// A finger is there.
    func reached(_ right: Double, _ up: Double) {
        for (piece, share) in [right, up].enumerated() where !isGone && stage?.reaches(self) == true { if can(piece), let way = pieces[piece].way {
            fingerHas(piece)
            put(piece, way.under(share: share))
        } }
    }

    /// It went.
    func dropped() { dragEnded { if $0, options.sprung, isHeld { stage?.letGo() } } }

    override var parts: [Component] { choosers }
    override var comesFirst: Bool { true }
    override func ending(of part: Component) -> String? { choosers.firstIndex { $0 === part }.map { ["-x-target", "-y-target"][$0] } }

    /// What both are for, and their values.
    override public var reads: String {
        ArxWords.labelAndValue(label: label.isEmpty ? ArxWords.xyField : label, value: ArxWords.joined((0..<2).map { piece in
            let one = target(axis(piece == 1))
            return ArxWords.nameAndValue(name: one.map(called) ?? (piece == 1 ? ArxWords.partY : ArxWords.partX), value: one == nil ? ArxWords.notSet : heard(piece))
        }))
    }
    /// Both values, across from its label. Where only one has words for where it is, it says which one that is.
    var aside: String {
        let x = written(0), y = written(1)
        guard x.isEmpty != y.isEmpty else { return ArxWords.joined([x, y]) }
        let name = target(axis(x.isEmpty)).map { writtenName($0.id, or: $0.name) } ?? ""
        return name.isEmpty ? x + y : ArxWords.nameAndValue(name: name, value: x + y)
    }
    var shown: [SelectModel] { choosers }
    override func view(_ content: AnyView?) -> AnyView { AnyView(XyFieldFace(model: self)) }
}

// MARK: - A surface

/// The model of a surface for several fingers that knows how hard each presses, if the hardware says that, with pads, faders, a drum kit or nothing drawn on it. What is touched is an event for
/// the app. To others there is what is so: its mode, which pads are lit, and where its faders are.
///
/// It is the grid of pads for notes as well: give each pad its `note`, and play `onStart` and `onEnd`.
@MainActor @Observable public final class XyzSurfaceModel: OptionsComponent<XyzSurfaceOptions> {
    /// Where a drum lies, in shares: to the right and down, how wide and how high.
    private struct Drum {
        var id: String, note: Int
        var place: CGRect
    }
    /// The notes are those of General MIDI's percussion on channel 10. Where they lie is the kit's own: what is played most is largest, and nearest to the player.
    private static let drums = [
        Drum(id: "crash", note: 49, place: CGRect(x: 0, y: 0, width: 0.25, height: 0.3)), Drum(id: "tom_high", note: 50, place: CGRect(x: 0.25, y: 0, width: 0.25, height: 0.3)),
        Drum(id: "tom_low", note: 45, place: CGRect(x: 0.5, y: 0, width: 0.25, height: 0.3)), Drum(id: "ride", note: 51, place: CGRect(x: 0.75, y: 0, width: 0.25, height: 0.3)),
        Drum(id: "hat", note: 42, place: CGRect(x: 0, y: 0.3, width: 0.3, height: 0.35)), Drum(id: "snare", note: 38, place: CGRect(x: 0.3, y: 0.3, width: 0.4, height: 0.35)),
        Drum(id: "hat_open", note: 46, place: CGRect(x: 0.7, y: 0.3, width: 0.3, height: 0.35)), Drum(id: "kick", note: 36, place: CGRect(x: 0, y: 0.65, width: 1, height: 0.35))
    ]
    struct Down {
        /// The number of what it came down on, or nothing.
        var place: Int?
        /// Where it is on the surface, across and up.
        var now: CGPoint
        var touch: SurfaceTouch
    }

    /// What it is.
    public private(set) var mode: SurfaceMode
    private(set) var modes: [SurfaceMode] = []
    /// Those that there are in this mode.
    public private(set) var pads: [SurfacePad] = []
    private(set) var faders: [SurfaceFader] = []
    /// The one that came first at the front.
    private(set) var down: [Down] = []
    /// What is between two of its places, in shares of the surface. Whoever draws it says that.
    @ObservationIgnored var gap = CGSize.zero
    /// For a binding: all faders, whenever a person moved one.
    @ObservationIgnored var kept: (@MainActor ([SurfaceFader]) -> Void)?

    /// Makes one.
    public init(_ options: XyzSurfaceOptions = XyzSurfaceOptions()) {
        mode = options.mode
        super.init(options, id: options.id, label: options.label, width: options.width)
        modes = Self.all(options.modes, with: mode)
        pads = fill(options)
        faders = Self.named(options.faders)
    }
    override var unnamed: String { "surface" }

    private static func all(_ modes: [SurfaceMode], with mode: SurfaceMode) -> [SurfaceMode] { modes.contains(mode) ? modes : [mode] + modes }
    private static func named(_ given: [SurfaceFader]) -> [SurfaceFader] {
        let given = given.isEmpty ? Array(repeating: SurfaceFader(), count: 4) : given
        return zip(given, Words.unique(given.enumerated().map { Words.item(id: $1.id, label: $1.label, $0, "fader") })).map { one, id in
            var one = one
            (one.id, one.value) = (id, share(one.value) ?? 0)
            return one
        }
    }
    private var columns: Int { clamp(1, options.columns, 16) }
    private var rows: Int { clamp(1, options.rows, 16) }

    /// The pads that there are in this mode.
    private func fill(_ options: XyzSurfaceOptions) -> [SurfacePad] {
        switch mode {
        case .drums:
            return Self.drums.map { drum in
                var one = options.pads.first { $0.id == drum.id } ?? SurfacePad(id: drum.id)
                if one.note < 0 { one.note = drum.note }
                if one.label.isEmpty { one.label = ArxWords.words("drum_" + drum.id) }
                return one
            }
        case .pads:
            let count = columns * rows, all = Array(options.pads.prefix(count)) + Array(repeating: SurfacePad(), count: max(0, count - options.pads.count))
            return zip(all, Words.unique(all.enumerated().map { Words.item(id: $1.id, label: $1.label, $0, "pad") })).map { one, id in
                var one = one
                one.id = id
                return one
            }
        case .faders, .free: return []
        }
    }

    override func given(_ new: XyzSurfaceOptions, before old: XyzSurfaceOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.mode != old.mode { setMode(new.mode) }
        modes = Self.all(new.modes, with: mode)
        if new.pads != old.pads || new.columns != old.columns || new.rows != old.rows { refill() }
        if new.faders != old.faders {
            let before = faders, given = Self.named(new.faders)
            // A finger has one by its number, which may be another one's now
            if given.map(\.id) != before.map(\.id) { handsGone() }
            faders = given.enumerated().map { at, one in
                guard waits(at, { [weak self] in self?.setFader(one.id, one.value) }) else { return one }
                var one = one
                one.value = before[at].value
                return one
            }
            if mode == .faders { stage?.stops(of: self) { at in before.indices.contains(at) ? faders.firstIndex { $0.id == before[at].id } : nil } }
        }
    }
    override var standing: [Double] { faders.map(\.value) + [Double(SurfaceMode.allCases.firstIndex(of: mode) ?? 0)] }
    override func agree(with options: XyzSurfaceOptions, on names: Set<String>) {
        if names.contains("mode") { setMode(options.mode) }
        if names.contains("faders") { for one in Self.named(options.faders) { setFader(one.id, one.value) } }
    }

    /// Another one. Every touch ends. Doesn't call `onMode`.
    public func setMode(_ mode: SurfaceMode) {
        guard mode != self.mode else { return }
        interrupted()
        if isHeld { stage?.letGo() }
        self.mode = mode
        modes = Self.all(options.modes, with: mode)
        pads = fill(options)
        stage?.stops(of: self) { _ in nil }
        changed()
    }

    /// Each touch stays that of its pad, wherever that is by now, and so does the dial.
    private func refill() {
        let before = pads
        pads = fill(options)
        guard hasPads else { return }
        func now(_ at: Int) -> Int? { before.indices.contains(at) ? pads.firstIndex { $0.id == before[at].id } : nil }
        for at in down.indices { down[at].place = down[at].place.flatMap(now) }
        stage?.stops(of: self, moved: now)
        changed()
    }
    /// Others. A touch stays that of its pad, by the id.
    public func setPads(_ pads: [SurfacePad]) {
        options.pads = pads
        refill()
    }
    /// Lights one of them, or not any more. False if there is none.
    @discardableResult public func light(_ pad: String, _ lit: Bool) -> Bool {
        guard let at = pads.firstIndex(where: { $0.id == pad }) else { return false }
        pads[at].lit = lit
        if let said = options.pads.firstIndex(where: { $0.id == pad }) { options.pads[said].lit = lit } else if mode == .pads, options.pads.indices.contains(at) { options.pads[at].lit = lit }
        changed()
        return true
    }
    /// Where a fader is, from 0 to 1. Nothing if there is none.
    public func fader(_ id: String) -> Double? { faders.first { $0.id == id }?.value }
    /// Moves it. False if there is none. Doesn't call `onFader`.
    @discardableResult public func setFader(_ id: String, _ value: Double) -> Bool {
        guard let at = faders.firstIndex(where: { $0.id == id }) else { return false }
        if waits(at, { [weak self] in self?.setFader(id, value) }) { return true }
        guard let value = share(value), value != faders[at].value else { return true }
        faders[at].value = value
        changed()
        return true
    }
    /// From a person or another program.
    @discardableResult private func put(_ at: Int, _ value: Double) -> Bool {
        guard faders.indices.contains(at), let value = share(value), value != faders[at].value else { return false }
        faders[at].value = value
        changed()
        outdated(at)
        kept?(faders)
        if !isGone { calls.onFader?(faders[at].id, value) }
        return true
    }

    var hasPads: Bool { mode == .pads || mode == .drums }
    private var count: Int { hasPads ? pads.count : mode == .faders ? faders.count : 0 }
    func name(of index: Int) -> String {
        if mode == .faders { return faders.indices.contains(index) ? faders[index].label.isEmpty ? ArxWords.faderN(n: String(index + 1)) : faders[index].label : "" }
        guard pads.indices.contains(index) else { return "" }
        let one = pads[index]
        return !one.label.isEmpty ? one.label : (0..<Notes.count).contains(one.note) ? NoteWords.name(one.note, options.middleC, flats: options.flats) : ArxWords.padN(n: String(index + 1))
    }
    func percent(_ index: Int) -> String { faders.indices.contains(index) ? Words.number(faders[index].value * 100, step: 1, unit: "%") : "" }

    /// Where one of its places is, in shares of the surface: to the right and down.
    func box(_ index: Int) -> CGRect {
        let place: CGRect
        if mode == .drums { place = Self.drums[clamp(0, index, Self.drums.count - 1)].place } else {
            let across = mode == .faders ? max(1, faders.count) : columns, below = mode == .faders ? 1 : rows
            place = CGRect(x: Double(index % across) / Double(across), y: Double(index / across) / Double(below), width: 1 / Double(across), height: 1 / Double(below))
        }
        let wide = 1 + gap.width, high = 1 + gap.height
        return CGRect(x: place.minX * wide, y: place.minY * high, width: place.width * wide - gap.width, height: place.height * high - gap.height)
    }

    // MARK: Fingers

    /// What is on it now, the one that came first at the front.
    public var touches: [SurfaceTouch] { down.map(\.touch) }
    private func index(_ finger: Int) -> Int? { down.firstIndex { $0.touch.finger == finger } }

    /// On a pad it is where on that, and else where on the surface.
    private func say(_ one: inout Down) {
        let box = hasPads ? one.place.map(box) ?? CGRect(x: 0, y: 0, width: 1, height: 1) : CGRect(x: 0, y: 0, width: 1, height: 1)
        (one.touch.x, one.touch.y) = (clamp(0, (one.now.x - box.minX) / box.width, 1), clamp(0, (box.maxY - 1 + one.now.y) / box.height, 1))
    }

    /// A finger came down there.
    public func fingerDown(_ finger: SurfaceFinger) {
        fingerUp(finger.id)
        guard stage?.reaches(self) == true, index(finger.id) == nil, (0...1).contains(finger.x), (0...1).contains(finger.y) else { return }
        let place = (0..<count).first { let box = box($0); return finger.x >= box.minX && finger.x <= box.maxX && 1 - finger.y >= box.minY && 1 - finger.y <= box.maxY }
        guard mode == .free || place != nil else { return }         // Between two pads
        var one = Down(place: place, now: CGPoint(x: finger.x, y: finger.y), touch: SurfaceTouch(finger: finger.id, pressure: share(finger.pressure), speed: share(finger.speed)))
        if let place {
            one.touch.on = hasPads ? pads[place].id : faders[place].id
            if hasPads { one.touch.note = pads[place].note }
        }
        say(&one)
        down.append(one)
        if finger.id != SurfaceFinger.dial { stage?.keepDown(self, true) }
        calls.onStart?(one.touch)
        if index(finger.id) != nil { follow(one) }
    }

    /// A fader goes to where the finger is.
    private func follow(_ one: Down) { if mode == .faders, let place = one.place {
        handHas(place)
        put(place, Measures.rounded(clamp(0, one.now.y, 1), to: 0.01))
    } }

    /// It is somewhere else, or presses harder or less. All of it is said anew each time.
    public func fingerMove(_ finger: SurfaceFinger) {
        guard let at = index(finger.id), finger.x.isFinite, finger.y.isFinite, stage?.reaches(self) == true else { return }
        let was = down[at].touch
        down[at].now = CGPoint(x: clamp(0, finger.x, 1), y: clamp(0, finger.y, 1))
        down[at].touch.pressure = share(finger.pressure)
        say(&down[at])
        guard down[at].touch != was else { return }
        let now = down[at]
        calls.onMove?(now.touch)
        if index(finger.id) != nil { follow(now) }
    }

    /// It is gone, or was taken away. `speed` is how fast it went up, if somebody measured that.
    public func fingerUp(_ finger: Int, speed: Double? = nil) {
        guard let at = index(finger) else { return }
        let was = down.remove(at: at)
        var touch = was.touch
        touch.speed = share(speed)
        if let place = was.place, !down.contains(where: { $0.place == place }) { handGone(place) }
        if finger != SurfaceFinger.dial, !down.contains(where: { $0.touch.finger != SurfaceFinger.dial }) { stage?.keepDown(self, false) }
        calls.onEnd?(touch)
    }
    /// A finger of the view went. The dial is there then, if it was meant.
    func lifted(_ finger: Int, meant: Bool) {
        guard let at = index(finger) else { return }
        let place = down[at].place
        fingerUp(finger)
        if meant, let place, let stage, stage.reaches(self) { stage.focus(self, stop: place, hold: holds) }
    }

    override func interrupted() { for one in touches { fingerUp(one.finger) } }

    // MARK: The dial

    /// One for each pad, or for each fader. A free surface has none.
    override var stops: Int { count }
    override var holds: Bool { mode == .faders }
    override var growsUpward: Bool { mode == .faders }
    override var hearsBothEnds: Bool { hasPads }

    /// In its middle, without a pressure.
    private func touch(_ stop: Int) {
        guard hasPads, stop >= 0, stop < count else { return }
        let box = box(stop)
        fingerDown(SurfaceFinger(id: SurfaceFinger.dial, x: box.midX, y: 1 - box.midY))
    }
    override func pushed(_ down: Bool) {
        fingerUp(SurfaceFinger.dial)
        if down, let stage { touch(stage.focusedStop) }
    }
    override func activate(_ stop: Int) {
        touch(stop)
        fingerUp(SurfaceFinger.dial)
    }
    override func turned(_ steps: Int) {
        if let stage, faders.indices.contains(stage.focusedStop) { put(stage.focusedStop, Conversion.stepped(faders[stage.focusedStop].value, step: 0.01, by: clamp(-1000, steps, 1000))) }
    }
    /// For who can't touch it.
    func changeByHand(_ index: Int, by steps: Int) { byHand { put(index, Conversion.stepped(faders[index].value, step: 0.01, by: steps)) } }

    // MARK: For others

    private var called: String { label.isEmpty ? ArxWords.surface : label }
    override var isTogether: Bool { true }
    override var endings: [String] { ["", "-mode"] + faders.map { "-" + $0.id } }

    /// Its pads, of which others see which are lit and can lead somebody to one, or a range for each fader. And its mode.
    override public var affordances: [Affordance] {
        var all: [Affordance] = []
        if hasPads {
            var one = about(.list)
            one.label = called
            one.items = pads.indices.map { AffordanceItem(id: pads[$0].id, label: name(of: $0), chosen: pads[$0].lit) }
            (one.total, one.focused) = (count, focusedStop)
            all.append(one)
        } else if mode == .faders {
            all += faders.indices.map { index in
                var one = about(.range)
                one.id += "-" + faders[index].id
                one.label = ArxWords.labelAndPart(label: called, part: name(of: index))
                (one.value, one.max, one.step) = (faders[index].value, 1, 0.01)
                return one
            }
        }
        var one = about(.list)
        one.id += "-mode"
        one.label = ArxWords.labelAndPart(label: called, part: ArxWords.partMode)
        one.items = modes.map { AffordanceItem(id: $0.rawValue, label: ArxWords.words("surface_" + $0.rawValue), chosen: $0 == mode) }
        (one.total, one.focused) = (modes.count, modes.firstIndex(of: mode))
        one.sets()
        return all + [one]
    }

    /// Leads to a pad, moves a fader, or chooses a mode. Nobody else can press a pad: that is an event, and they would be late.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        if id == self.id {
            guard hasPads else { return .unknown }
            if case .select = operation { return .unsupported }
            let now = focusedStop
            if case .move(let delta) = operation, let now, clamp(0, now + clamp(-count, delta, count), count - 1) == now { return .noEffect }
            return operateStops(operation, focused: now) { self.pads[$0].id }
        }
        if id == self.id + "-mode" {
            switch operation {
            case .move, .focus: return .noEffect
            case .select(let option):
                guard let to = (option ?? "").isEmpty ? mode : modes.first(where: { $0.rawValue == option }) else { return .unknownOption }
                guard to != mode else { return .done }
                setMode(to)
                if !isGone { calls.onMode?(to) }
                return .done
            default: return .unsupported
            }
        }
        guard mode == .faders, let at = faders.firstIndex(where: { id == self.id + "-" + $0.id }) else { return .unknown }
        switch operation {
        case .nudge(let delta): return put(at, Conversion.stepped(faders[at].value, step: 0.01, by: delta)) ? .done : .noEffect
        case .set(let value) where value.isFinite:
            put(at, Measures.rounded(value, to: 0.01))
            return .done
        case .set, .go, .write: return .badArguments
        default: return .unsupported
        }
    }

    /// What it is, and what is lit or where its faders are.
    override public var reads: String {
        var all = [ArxWords.words("surface_" + mode.rawValue)]
        if mode == .pads { all.append(ArxWords.columnsAndRows(columns: String(columns), rows: String(rows))) }
        let lit = pads.indices.filter { pads[$0].lit }.map(name)
        if !lit.isEmpty { all.append(ArxWords.nameAndValue(name: ArxWords.lit, value: ArxWords.joined(lit))) }
        if mode == .faders { all += faders.indices.map { ArxWords.nameAndValue(name: name(of: $0), value: percent($0)) } }
        return ArxWords.labelAndValue(label: called, value: ArxWords.joined(all))
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(XyzSurfaceFace(model: self)) }
}
