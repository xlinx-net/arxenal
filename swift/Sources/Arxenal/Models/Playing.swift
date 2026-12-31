import ArxenalMath
import SwiftUI

// What is played: keys, steps of a pattern, clips, and a root with a mode. No component keeps time: where something plays the app says

enum NoteWords {
    private static let sharps = ["c", "c_sharp", "d", "d_sharp", "e", "f", "f_sharp", "g", "g_sharp", "a", "a_sharp", "b"]
    private static let flats = ["c", "d_flat", "d", "e_flat", "e", "f", "g_flat", "g", "a_flat", "a", "b_flat", "b"]

    /// The name of a note as people read it, which can be translated, without its octave.
    static func pitch(_ note: Int, flats: Bool = false) -> String { ArxWords.words("note_" + (flats ? Self.flats : sharps)[Notes.inOctave(note)]) }
    /// With it.
    static func name(_ note: Int, _ middle: MiddleC, flats: Bool = false) -> String {
        ArxWords.noteName(note: pitch(note, flats: flats), octave: String(Notes.octave(of: note, middle: middle)))
    }
    /// Whether these have it, in whichever octave.
    static func has(_ notes: [Int], _ note: Int) -> Bool { notes.contains { Notes.inOctave($0) == Notes.inOctave(note) } }
}

/// The model of the keys of a piano. A note goes straight to the app when it begins and when it ends, and never through the registry: that is for what is so, and a note is an
/// event. Each one that began ends exactly once, and as the note that it was.
@MainActor @Observable public final class KeysModel: PartedModel<KeysOptions> {
    /// What plays one: a finger, or the dial and a key, which are none.
    private struct Hand {
        var finger: Int?
        var key: Int
        var note: Int
    }
    /// The last one at the end.
    private var hands: [Hand] = []

    /// Makes them.
    public init(_ options: KeysOptions = KeysOptions()) {
        super.init(options, id: options.id, label: options.label, width: options.width)
        build(options.octave)
    }
    override var unnamed: String { "keys" }

    override func given(_ new: KeysOptions, before old: KeysOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.octave != old.octave || new.leastOctave != old.leastOctave || new.mostOctave != old.mostOctave { build(new.octave != old.octave ? new.octave : said) }
    }
    override var standing: [Double] { [Double(octave)] }
    override func agree(with options: KeysOptions, on names: Set<String>) { if names.contains("octave") { setOctave(options.octave) } }

    /// Where the app or a person has moved them, also beyond the ends that there are now.
    @ObservationIgnored private var said = 0
    private func build(_ octave: Int) {
        said = octave
        let least = options.leastOctave, most = options.mostOctave
        guard most > least else {
            (fixed, _) = (clamp(least, octave, max(least, most)), set([]))
            return
        }
        set([Piece(ending: "-octave", kind: .range(Way(min: Double(least), max: Double(most)), Double(clamp(least, octave, most))), standard: least <= 0 && most >= 0 ? 0 : nil)])
    }
    private var fixed = 0

    /// By how many octaves they are moved.
    public var octave: Int { pieces.first?.value.map(whole) ?? fixed }
    /// Moves them. A note that sounds goes on, and ends as the one that it was. Doesn't call `onOctave`.
    public func setOctave(_ octave: Int) { if canMove { build(octave) } }
    /// Notes that sound, as the app says.
    public func setHeld(_ notes: [Int]) { options.held = notes }
    /// Notes that have a dot in every octave.
    public func setHighlight(_ notes: [Int]) { options.highlight = notes }

    var canMove: Bool { !pieces.isEmpty }
    /// Where they lie.
    var keybed: Keybed { Keybed(from: options.from, to: options.to) }
    var count: Int { keybed.count }

    override func name(of piece: Int) -> String { ArxWords.labelAndPart(label: label.isEmpty ? ArxWords.keys : label, part: ArxWords.partOctave) }
    override func says(_ value: Double, for piece: Int) -> String { reach(whole(value)) }
    /// From which note to which they go.
    private func reach(_ octave: Int) -> String {
        func end(_ note: Int) -> String { NoteWords.name(clamp(0, note + 12 * octave, Notes.count - 1), options.middleC, flats: options.flats) }
        return ArxWords.lowToHigh(low: end(keybed.from), high: end(keybed.to))
    }
    var reachWords: String { reach(octave) }
    override func changed(_ piece: Int) {
        said = octave
        calls.onOctave?(octave)
    }

    // MARK: The keys

    func note(of key: Int) -> Int { keybed.from + key + 12 * octave }
    /// Beyond the notes that there are a key is pale, and silent.
    func isThere(_ key: Int) -> Bool { (0..<count).contains(key) && (0..<Notes.count).contains(note(of: key)) }

    /// Where a key is, in shares of all of them. A black one is over the edge between two white ones.
    func box(_ key: Int) -> (left: Double, width: Double, isBlack: Bool) {
        let keybed = keybed, span = keybed.span(keybed.from + key)
        return (span.left, span.width, Notes.isBlack(keybed.from + key))
    }
    /// How far down the black ones go.
    static let blackHeight = Keybed.black
    /// The one at a point, in shares, and how far down on it. The black ones are over the others.
    func key(at x: Double, _ y: Double) -> (key: Int, down: Double)? {
        let keybed = keybed
        guard let note = keybed.note(at: x, 1 - y) else { return nil }
        return (note - keybed.from, Notes.isBlack(note) ? y / Self.blackHeight : y)
    }

    /// The note that a hand plays here.
    public var sounding: Int? { hands.last?.note }
    func isDown(_ key: Int) -> Bool { hands.contains { $0.key == key } || options.held.contains(note(of: key)) }

    private func strike(_ finger: Int?, _ key: Int, _ velocity: Int? = nil) {
        lift(finger)
        guard isThere(key) else { return }
        let note = note(of: key)
        hands.append(Hand(finger: finger, key: key, note: note))
        if finger != nil { stage?.keepDown(self, true) }        // So that what opens over them ends it
        calls.onNote?(note, clamp(1, velocity ?? options.velocity, 127), true)
    }

    /// The one that began, whatever the octave is by now. Also if the keys are being taken away: nobody else would end it.
    private func lift(_ finger: Int?) {
        guard let at = hands.firstIndex(where: { $0.finger == finger }) else { return }
        let hand = hands.remove(at: at)
        if finger != nil, !hands.contains(where: { $0.finger != nil }) { stage?.keepDown(self, false) }
        calls.onNote?(hand.note, 0, false)
    }

    /// Any number that whoever sees the fingers gives them. The place is in shares of all keys.
    func fingerCame(_ finger: Int, at x: Double, _ y: Double) {
        guard stage?.reaches(self) == true, let on = key(at: x, y) else { return }
        strike(finger, on.key, velocity(on.down))
    }
    /// A slide to the next key ends the one and begins the other. Beside the keys the last one goes on.
    func fingerMoved(_ finger: Int, to x: Double, _ y: Double) {
        guard let hand = hands.first(where: { $0.finger == finger }), let on = key(at: x, y), on.key != hand.key else { return }
        strike(finger, on.key, velocity(on.down))
    }
    /// The dial is there then.
    func fingerWent(_ finger: Int, meant: Bool) {
        guard let hand = hands.first(where: { $0.finger == finger }) else { return }
        lift(finger)
        if meant, let stage, stage.reaches(self) { stage.focus(self, stop: places.count + hand.key) }
    }
    private func velocity(_ down: Double) -> Int? { options.byPlace ? clamp(1, 1 + Int(clamp(0, down, 1) * 126), 127) : nil }

    override func interrupted() {
        while let hand = hands.last {
            let before = hands.count
            lift(hand.finger)
            guard hands.count < before else { return }
        }
    }

    // MARK: The dial

    /// The octave first, and then each key from the lowest.
    override var stops: Int { places.count + count }
    private var isOnKey: Bool { stage.map { $0.focused === self && $0.focusedStop >= places.count } ?? false }
    override var hearsBothEnds: Bool { isOnKey }
    override var holds: Bool { !isOnKey && canMove }
    override func pushed(_ down: Bool) {
        if down, let stage { strike(nil, stage.focusedStop - places.count) } else { lift(nil) }
    }
    override func activate(_ stop: Int) {
        guard stop >= places.count else { return }
        strike(nil, stop - places.count)
        lift(nil)
    }

    /// The octave, one further.
    func move(by octaves: Int) { tapHolds { self.byHand { self.put(0, Double(self.octave + octaves)) } } }

    /// From which note to which they go, and what sounds.
    override public var reads: String {
        let notes = Set(options.held + hands.map(\.note)).filter { (0..<Notes.count).contains($0) }.sorted().map { NoteWords.name($0, options.middleC, flats: options.flats) }
        let says = ArxWords.joined([reachWords, notes.isEmpty ? "" : ArxWords.nameAndValue(name: ArxWords.held, value: ArxWords.joined(notes))])
        return ArxWords.labelAndValue(label: label.isEmpty ? ArxWords.keys : label, value: says)
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(KeysFace(model: self)) }
}

/// The model of the steps of a pattern, on or off, one row for each sound. With amounts each is a lit pad.
@MainActor @Observable public final class StepSequencerModel: CelledModel<StepSequencerOptions> {
    static let mostSteps = 64
    /// Its rows, each with its id.
    private(set) var rows: [Choice] = []
    private(set) var steps = 1
    private var played = 0
    /// For a binding: what all of them have, whenever a person changed one.
    @ObservationIgnored var kept: (@MainActor ([SequencerStep]) -> Void)?

    /// Makes one.
    public init(_ options: StepSequencerOptions = StepSequencerOptions()) {
        super.init(options, id: options.id, label: options.label, width: options.width)
        played = options.length
        build(options, options.on)
    }
    override var unnamed: String { "steps" }

    private func build(_ options: StepSequencerOptions, _ on: [SequencerStep]) {
        shape(options)
        put(read(on))
    }
    private func shape(_ options: StepSequencerOptions) {
        rows = options.rows.isEmpty ? [Choice(id: "row")] : options.rows.named
        steps = clamp(1, options.steps, Self.mostSteps)
    }
    private func read(_ on: [SequencerStep], amounts: Bool? = nil) -> [CellState] {
        var all = Array(repeating: CellState(), count: rows.count * steps), said: Set<Int> = []
        for one in on {
            guard let row = one.row.isEmpty && rows.count == 1 ? 0 : rows.firstIndex(where: { $0.id == one.row }), (1...steps).contains(one.step) else { continue }
            let at = row * steps + one.step - 1
            guard said.insert(at).inserted else { continue }        // Of two for the same step the first counts
            all[at] = CellState(on: one.on, amount: amounts ?? options.amounts ? fit(one.amount) : 0)
        }
        return all
    }

    override func given(_ new: StepSequencerOptions, before old: StepSequencerOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.length != old.length { setLength(new.length) }
        if new.rows != old.rows || new.steps != old.steps || new.amounts != old.amounts {
            // Each stays what it is, by its row and its number. One that is as the app said is so on the new ones, where it may have its place only now
            let before = states.indices.map(ending), was = read(old.on, amounts: old.amounts), isAnew = new.on != old.on
            let theirs = Dictionary(states.indices.filter { !isAnew && states[$0] != was[$0] }.map { ([rows[$0 / steps].id, String($0 % steps + 1)], states[$0]) }) { $1 }
            shape(new)
            var all = read(new.on)
            for index in all.indices {
                guard var one = theirs[[rows[index / steps].id, String(index % steps + 1)]] else { continue }
                one.amount = !new.amounts ? 0 : old.amounts ? one.amount : 1
                all[index] = one
            }
            let now = (0..<rows.count * steps).map(ending)
            func to(_ index: Int) -> Int? { before.indices.contains(index) ? now.firstIndex(of: before[index]) : index == before.count && options.onLength != nil ? now.count : nil }
            rearrange(all, hands: { $0 < before.count ? to($0) : nil }, dial: to)
        } else if new.on != old.on {
            setOn(new.on)
        }
    }
    override var standing: [Double] { states.flatMap { [$0.on ? 1 : 0, $0.amount] } + [Double(length)] }
    override func agree(with options: StepSequencerOptions, on names: Set<String>) {
        if names.contains("on") { setOn(options.on) }
        if names.contains("length") { setLength(options.length) }
    }

    override var tone: Tone { options.tone }
    override func ending(at index: Int) -> String {
        let row = rows[index / steps], step = index % steps + 1
        return rows.count == 1 && row.label.isEmpty ? "-\(step)" : "-\(row.id)-\(step)"
    }
    override func name(of index: Int) -> String {
        guard states.indices.contains(index) else { return "" }
        let row = rows[index / steps]
        return ArxWords.nameAndValue(name: row.label.isEmpty ? ArxWords.step : row.label, value: String(index % steps + 1))
    }
    /// One that is switched on without any amount gets all of it: it would be on and not be heard.
    override func switched(_ one: inout CellState) { if options.amounts, one.on, one.amount == 0 { one.amount = 1 } }

    /// Those that are on, or keep an amount.
    public var on: [SequencerStep] {
        states.enumerated().compactMap { index, one in
            one.isEmpty ? nil : SequencerStep(row: rows[index / steps].id, step: index % steps + 1, on: one.on, amount: options.amounts ? one.amount : 1)
        }
    }
    /// All of them: one that isn't named is off. Doesn't call back.
    public func setOn(_ on: [SequencerStep]) { put(read(on)) }
    /// The step that plays now, from 1, as the app says. 0 is none.
    public func setPlayhead(_ step: Int) { options.playhead = step }
    /// How many are played.
    public var length: Int { played > 0 ? min(played, steps) : steps }
    /// Says how many are played. Doesn't call `onLength`.
    public func setLength(_ length: Int) {
        guard length != played else { return }
        played = max(0, length)         // Also more than there are steps now, as there may be more of them later
        changed()
    }
    @discardableResult func put(length: Double) -> Bool {
        let to = clamp(1, whole(length), steps)
        guard to != self.length else { return false }
        setLength(to)
        let length = self.length
        if !isGone { calls.onLength?(length) }
        return true
    }

    override func keep() { kept?(on) }
    override func tell(on: Bool, at index: Int) { if states.indices.contains(index) { calls.onChange?(rows[index / steps].id, index % steps + 1, on) } }
    override func tell(amount: Double, at index: Int) { if states.indices.contains(index) { calls.onAmount?(rows[index / steps].id, index % steps + 1, amount) } }

    /// The place of the length, if that can be set.
    var lengthStop: Int? { options.onLength == nil ? nil : states.count }
    override var stops: Int { states.count + (lengthStop == nil ? 0 : 1) }
    private var isOnStep: Bool { stage.map { $0.focused === self && $0.focusedStop < states.count } ?? false }
    override var holds: Bool { stage.map { $0.focused === self && $0.focusedStop == lengthStop } ?? false }
    override var hearsBothEnds: Bool { options.amounts && isOnStep }
    override var turnsWhileDown: Bool { options.amounts && (inHand != nil || isOnStep) }
    override var growsUpward: Bool { super.growsUpward || isHeld }
    override func turned(_ steps: Int) { if inHand != nil { super.turned(steps) } else if isHeld { put(length: Double(length + clamp(-100, steps, 100))) } }

    override var endings: [String] {
        let all = states.indices.map(ending)
        return [""] + all + (options.amounts ? all.map { $0 + form.suffix } : []) + (options.onLength == nil ? [] : ["-length"])
    }
    var lengthName: String { ArxWords.labelAndPart(label: label.isEmpty ? ArxWords.steps : label, part: ArxWords.partLength) }

    /// For each step, row by row, its switch and with amounts that. And how many are played, if that can be set.
    override public var affordances: [Affordance] {
        let all = states.indices.flatMap { offer($0, withAmount: options.amounts) }
        guard options.onLength != nil else { return all }
        var one = about(.range)
        one.id += "-length"
        one.label = lengthName
        (one.value, one.min, one.max) = (Double(length), 1, Double(steps))
        return all + [one]
    }
    /// Uses one of them.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        let ending = String(id.dropFirst(self.id.count))
        if ending == "-length", options.onLength != nil {
            switch operation {
            case .nudge(let delta): return put(length: Double(length + delta)) ? .done : .noEffect
            case .set(let value) where value.isFinite:
                put(length: value)
                return .done
            case .set, .go, .write: return .badArguments
            default: return .unsupported
            }
        }
        let isAmount = options.amounts && ending.hasSuffix("-amount"), own = isAmount ? String(ending.dropLast("-amount".count)) : ending
        guard let at = states.indices.first(where: { self.ending(at: $0) == own }) else { return .unknown }
        return operate(at: at, isAmount: isAmount, operation)
    }
    /// Which are on, row by row.
    override public var reads: String {
        let all = rows.indices.map { row in
            let on = (0..<steps).filter { state(row * steps + $0).on }.map { String($0 + 1) }.joined(separator: " ")
            return on.isEmpty || rows[row].label.isEmpty ? on : ArxWords.nameAndValue(name: rows[row].label, value: on)
        }
        let says = ArxWords.joined(all)
        return ArxWords.labelAndValue(label: label.isEmpty ? ArxWords.steps : label, value: says.isEmpty ? ArxWords.allOff : says)
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(StepSequencerFace(model: self)) }
}

// MARK: - Clips

extension ClipState {
    /// It plays, records, or waits for that.
    var runs: Bool { self == .playing || self == .queued || self == .recording }
    var word: String { ArxWords.words("clip_" + rawValue) }
    /// Not only a colour.
    var icon: ArxIcon? { self == .stopped ? .stop : self == .queued ? .clock : self == .playing ? .play : self == .recording ? .record : nil }
}

/// The model of clips by track and scene, to play live. A press only asks: what shows is what the app says.
@MainActor @Observable public final class ClipGridModel: OptionsComponent<ClipGridOptions> {
    /// A clip, the button of a scene, or that of a track.
    struct Place: Hashable {
        var track: String?
        var scene: String?
        var ending = ""
    }
    /// The columns, each with its id.
    public private(set) var tracks: [Choice] = []
    /// The rows, each with its id.
    public private(set) var scenes: [Choice] = []
    /// What it has.
    public private(set) var clips: [Clip]
    private(set) var places: [Place] = []

    /// Makes one.
    public init(_ options: ClipGridOptions = ClipGridOptions()) {
        clips = options.clips
        super.init(options, id: options.id, label: options.label, width: options.width)
        build(options)
    }
    override var unnamed: String { "clips" }

    /// Row by row, each with the button of its scene after it, and then those that stop a track.
    private func build(_ options: ClipGridOptions, tracks: [Choice]? = nil, scenes: [Choice]? = nil) {
        let before = places
        (self.tracks, self.scenes) = ((tracks ?? options.tracks).named, (scenes ?? options.scenes).named)
        var all = self.scenes.flatMap { scene in self.tracks.map { Place(track: $0.id, scene: scene.id) } + (options.onScene == nil ? [] : [Place(scene: scene.id)]) }
        if options.onStop != nil { all += self.tracks.map { Place(track: $0.id) } }
        let names = Words.unique(all.map { one in
            if let track = one.track, let scene = one.scene { "-\(track)-\(scene)" } else if let track = one.track { "-stop-\(track)" } else { "-scene-\(one.scene ?? "")" }
        })
        places = zip(all, names).map { Place(track: $0.track, scene: $0.scene, ending: $1) }
        guard before.map(\.ending) != names, !before.isEmpty || stage != nil else { return }
        let now = places
        stage?.stops(of: self) { at in before.indices.contains(at) ? now.firstIndex { $0.track == before[at].track && $0.scene == before[at].scene } : nil }
    }

    override func given(_ new: ClipGridOptions, before old: ClipGridOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.clips != old.clips { clips = new.clips }
        if new.tracks != old.tracks || new.scenes != old.scenes || (new.onScene == nil) != (old.onScene == nil) || (new.onStop == nil) != (old.onStop == nil) { build(new) }
    }

    /// Others.
    public func setClips(_ clips: [Clip]) {
        self.clips = clips
        changed()
    }
    /// What one does now. False if there is no such place.
    @discardableResult public func setState(track: String, scene: String, _ state: ClipState) -> Bool {
        guard places.contains(where: { $0.track == track && $0.scene == scene }) else { return false }
        if let at = clips.firstIndex(where: { $0.track == track && $0.scene == scene }) { clips[at].state = state } else { clips.append(Clip(track: track, scene: scene, state: state)) }
        changed()
        return true
    }
    /// Others, or the same in another order. Each clip stays what it is, by its ids.
    public func setNames(tracks: [Choice], scenes: [Choice]) {
        build(options, tracks: tracks, scenes: scenes)
        changed()
    }

    func clip(_ track: String, _ scene: String) -> Clip? { clips.first { $0.track == track && $0.scene == scene } }
    func state(_ track: String, _ scene: String) -> ClipState { clip(track, scene)?.state ?? .empty }
    func stop(_ track: String?, _ scene: String?) -> Int? { places.firstIndex { $0.track == track && $0.scene == scene } }

    /// What is empty has nothing to play or to stop, but it may be recorded into.
    private func isUseful(_ place: Place) -> Bool {
        guard let track = place.track, let scene = place.scene else { return true }
        return options.canRecord || state(track, scene) != .empty
    }

    override var stops: Int { places.count }
    /// It only asks.
    override func activate(_ stop: Int) {
        guard places.indices.contains(stop), isUseful(places[stop]) else { return }
        let place = places[stop]
        if let track = place.track, let scene = place.scene { calls.onClip?(track, scene, !state(track, scene).runs) } else if let track = place.track { calls.onStop?(track) } else { calls.onScene?(place.scene ?? "") }
    }

    private func called(_ all: [Choice], _ id: String) -> String { all.first { $0.id == id }.map { $0.label.isEmpty ? id : $0.label } ?? id }
    /// With what is in it, and what that does.
    func name(at stop: Int) -> String {
        guard places.indices.contains(stop) else { return "" }
        let place = places[stop]
        guard let track = place.track else { return ArxWords.sceneNamed(scene: called(scenes, place.scene ?? "")) }
        guard let scene = place.scene else { return ArxWords.stopNamed(track: called(tracks, track)) }
        return ArxWords.labelAndValue(label: ArxWords.labelAndPart(label: called(tracks, track), part: called(scenes, scene)), value: ArxWords.joined([clip(track, scene)?.name ?? "", state(track, scene).word]))
    }
    var aside: String {
        guard let at = markedStop, places.indices.contains(at), let track = places[at].track, let scene = places[at].scene else { return "" }
        return state(track, scene).word
    }

    override var isTogether: Bool { true }
    override var endings: [String] { [""] + places.map(\.ending) }
    /// A switch for each clip, on while it plays, records or waits for that, and the buttons.
    override public var affordances: [Affordance] {
        places.indices.filter { isUseful(places[$0]) }.map { index in
            let place = places[index]
            var one = about(place.track == nil || place.scene == nil ? .action : .toggle)
            one.id += place.ending
            one.label = name(at: index)
            if let track = place.track, let scene = place.scene { one.on = state(track, scene).runs }
            return one
        }
    }
    /// Asks for one of them.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard let at = places.firstIndex(where: { self.id + $0.ending == id }) else { return .unknown }
        guard let track = places[at].track, let scene = places[at].scene else { return pressed(operation, at) }
        return operation.switches(state(track, scene).runs) { activate(at) }
    }
    /// What plays.
    override public var reads: String {
        let all = places.indices.filter { index in places[index].track.map { track in places[index].scene.map { state(track, $0).runs } ?? false } ?? false }.map(name)
        return ArxWords.labelAndValue(label: label.isEmpty ? ArxWords.clips : label, value: all.isEmpty ? ArxWords.nothingPlays : ArxWords.joined(all))
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(ClipGridFace(model: self)) }
}

// MARK: - A scale

/// The model of a root and a mode, and the notes that they have.
@MainActor @Observable public final class ScaleChooserModel: OptionsComponent<ScaleChooserOptions> {
    /// From 0, which is C, to 11.
    public private(set) var root: Int
    /// The mode.
    public private(set) var scale: ScaleMode
    private(set) var modes: [ScaleMode]
    @ObservationIgnored private var wheels: [WheelModel] = []
    @ObservationIgnored private let begun = Begun()
    /// The same in every language, and with flats.
    private static let roots = (0..<12).map { Notes.letter($0).lowercased().replacing("#", with: "-sharp") }

    /// Makes one.
    public init(_ options: ScaleChooserOptions = ScaleChooserOptions()) {
        let modes = Self.some(options.modes)
        self.modes = modes
        root = clamp(0, options.root, 11)
        scale = modes.first { $0.rawValue == options.mode } ?? modes.first ?? .major
        super.init(options, id: options.id, label: options.label, width: options.width)
        wheels = [wheel(ArxWords.partRoot, rootNames, Self.roots, root, loops: true) { $0.put($1, $0.scale) },
                  wheel(ArxWords.partMode, modeNames, modes.map(Self.id), modes.firstIndex(of: scale) ?? 0) { if $0.modes.indices.contains($1) { $0.put($0.root, $0.modes[$1]) } }]
    }
    private func wheel(_ part: String, _ items: [String], _ ids: [String], _ chosen: Int, loops: Bool = false, _ put: @escaping @MainActor (ScaleChooserModel, Int) -> Void) -> WheelModel {
        var options = WheelOptions(label: called(part), items: items, ids: ids, chosen: chosen)
        (options.rows, options.loops, options.width) = (self.options.rows, loops, .fill)
        options.onChange = { [weak self] (index: Int) -> Void in if let self { put(self, index) } }
        return WheelModel(options)
    }
    override var unnamed: String { "scale" }

    private static func some(_ ids: [String]) -> [ScaleMode] {
        let all = ScaleMode.allCases.filter { ids.isEmpty || ids.contains($0.rawValue) }
        return all.isEmpty ? [.major] : all
    }
    private static func id(_ mode: ScaleMode) -> String { mode.rawValue.replacing("_", with: "-") }
    private var rootNames: [String] { (0..<12).map { NoteWords.pitch($0, flats: options.flats) } }
    private var modeNames: [String] { modes.map { ArxWords.words("mode_" + $0.rawValue) } }
    private func called(_ part: String) -> String { ArxWords.labelAndPart(label: name, part: part) }
    private var name: String { label.isEmpty ? ArxWords.scaleChooser : label }

    override func given(_ new: ScaleChooserOptions, before old: ScaleChooserOptions) {
        rewidth(new.width, before: old.width)
        if new.label != old.label {
            setLabel(new.label)
            wheels[0].setLabel(called(ArxWords.partRoot))
            wheels[1].setLabel(called(ArxWords.partMode))
        }
        for wheel in wheels where new.rows != old.rows { wheel.options.rows = new.rows }
        if new.flats != old.flats { wheels[0].setItems(rootNames, ids: Self.roots) }
        if new.modes != old.modes {
            modes = Self.some(new.modes)
            if !modes.contains(scale) { scale = modes[0] }
            wheels[1].setItems(modeNames, ids: modes.map(Self.id))
            show()
        }
        if new.root != old.root || new.mode != old.mode { say(root: new.root != old.root ? new.root : root, mode: new.mode != old.mode ? new.mode : mode) }
    }
    override var standing: [Double] { [Double(root), Double(modes.firstIndex(of: scale) ?? 0)] }
    override func agree(with options: ScaleChooserOptions, on names: Set<String>) {
        say(root: names.contains("root") ? options.root : root, mode: names.contains("mode") ? options.mode : mode)
    }
    /// What the app's options say. One that there isn't is what one has that is made with it.
    private func say(root: Int, mode: String) { set(root: clamp(0, root, 11), mode: modes.contains { $0.rawValue == mode } ? mode : modes[0].rawValue) }

    /// The id of the mode.
    public var mode: String { scale.rawValue }
    /// Another one. False if it isn't one to choose. Doesn't call `onChange`.
    @discardableResult public func set(root: Int, mode: String) -> Bool {
        guard (0..<12).contains(root), let scale = modes.first(where: { $0.rawValue == mode }) else { return false }
        guard root != self.root || scale != self.scale else { return true }
        (self.root, self.scale) = (root, scale)
        show()
        return true
    }
    private func show() {
        wheels[0].choose(root)
        wheels[1].choose(modes.firstIndex(of: scale) ?? 0)
        changed()
    }
    private func put(_ root: Int, _ scale: ScaleMode) {
        let before = value
        guard begun.byPerson({ set(root: root, mode: scale.rawValue) }), value != before, !isGone else { return }
        calls.onChange?(self.root, mode)
    }

    override func changed() {
        super.changed()
        begun.has(value)
    }
    /// From one wheel to the other isn't elsewhere, and neither says it by coming to rest.
    override func cameTo() { begun.at(value) }
    override func goneFrom() { if canBeUsed, isOffered, begun.isOther { sayDone() } }
    private func sayDone() {
        begun.at(value)
        stage?.appHeard()
        calls.onDone?(root, mode)
    }

    /// The notes that it has, from 0 to 11: what `highlight` of keys and of a piano roll takes.
    public var notes: [Int] { scale.notes(from: root) }
    /// "C# harmonic_minor". The same in every language.
    public var value: String { Notes.letter(root, flats: options.flats) + " " + mode }

    override var parts: [Component] { wheels }
    override var comesFirst: Bool { true }
    override var isTogether: Bool { true }
    override func ending(of part: Component) -> String? { wheels.firstIndex { $0 === part }.map { ["-root", "-mode"][$0] } }
    override var endings: [String] { ["", "-root", "-mode"] }

    /// The whole of it: it takes both at once, and alone says what a form knows.
    override public var affordances: [Affordance] {
        var one = about(.action)
        one.label = ArxWords.labelAndValue(label: name, value: value)
        return [one]
    }
    /// Takes a text such as "Bb dorian", or leads somebody to the first of its wheels.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        switch operation {
        case .invoke(.none):
            stage?.turn(to: wheels[0])
            return .done
        case .invoke(.some(let text)), .write(let text):
            let words = text.split(separator: " ", maxSplits: 1).map(String.init)
            guard words.count == 2, let note = Notes.parse(words[0] + "3"), Int(words[0]) == nil, let mode = modes.first(where: { $0.rawValue == words[1] }) else { return .badArguments }
            let to = Notes.inOctave(note)
            put(to, mode)
            if !isGone, root == to, scale == mode { sayDone() }        // Else it is what the app answered
            return .done
        case .set, .go: return .badArguments
        default: return .unsupported
        }
    }
    /// What it is called, and its notes from the root on.
    override public var reads: String {
        let all = (0..<12).map { root + $0 }.filter { scale.has($0, root: root) }.map { NoteWords.pitch($0, flats: options.flats) }
        let says = ArxWords.nameAndValue(name: NoteWords.pitch(root, flats: options.flats), value: ArxWords.words("mode_" + mode))
        return ArxWords.labelAndValue(label: name, value: ArxWords.joined([says, ArxWords.joined(all)]))
    }
    var shown: [WheelModel] { wheels }
    override func view(_ content: AnyView?) -> AnyView { AnyView(ScaleChooserFace(model: self)) }
}
