import ArxenalMath
import SwiftUI

/// The model of what starts, stops and records, and what a sequencer has besides: a loop, a metronome, a tempo and a position. It keeps no time: between two positions that the app
/// says nothing moves.
@MainActor @Observable public final class TransportModel: PartedModel<TransportOptions> {
    /// Its buttons, switches and numbers, in the order of the dial.
    enum Role: String {
        case previous, play, next, stop, record, loop, metronome, tempo, tap
        case loopFrom = "loop-from"
        case loopTo = "loop-to"
        /// Where each is: the buttons of a player, what is switched, the tempo, and the ends of the loop.
        static let rows: [[Role]] = [[.previous, .play, .next], [.stop, .record, .loop, .metronome], [.tempo, .tap], [.loopFrom, .loopTo]]
    }
    @ObservationIgnored private var taps = TempoTaps()
    /// What it has now, whoever changed it: the options are what the app gave.
    private struct Has: Equatable {
        var playing = false, record = false, loop = false, metronome = false
        var tempo: Double?
        var from: Int?, to: Int?
        init(_ options: TransportOptions) {
            (playing, record, loop, metronome) = (options.playing, options.record, options.loop, options.metronome)
            (tempo, from, to) = (options.tempo, options.loopFrom, options.loopTo)
        }
    }
    private var has: Has

    /// Makes a transport.
    public init(_ options: TransportOptions = TransportOptions()) {
        has = Has(options)
        super.init(options, id: options.id, label: "")
        build()
    }
    override var unnamed: String { "player" }

    /// The slowest that there is. Quarters in a minute are 1 at least, as at 0 nothing ever comes. With the app's words the number is its own, and may begin anywhere.
    private var slowest: Double { options.slowest.isFinite && (!isInBpm || options.slowest >= 1) ? options.slowest : 1 }
    private var fastest: Double { max(slowest, options.fastest.isFinite ? options.fastest : slowest) }
    /// So it is 1 from now on if the words are taken away, and nobody is told.
    private func kept(_ has: Has) -> Has {
        var has = has
        if isInBpm, let tempo = has.tempo, tempo < 1 { has.tempo = 1 }
        return has
    }

    /// Only what is given is there, but for play.
    private func build() {
        has = kept(has)
        var all: [Piece] = []
        func press(_ role: Role, _ isThere: Bool, forOthers: Bool = true) { if isThere { all.append(Piece(ending: "-" + role.rawValue, kind: .action, isForOthers: forOthers)) } }
        func flip(_ role: Role, _ isThere: Bool, _ on: Bool) { if isThere { all.append(Piece(ending: "-" + role.rawValue, kind: .toggle(on))) } }
        press(.previous, options.onPrevious != nil)
        all.append(Piece(ending: "-play", kind: .toggle(has.playing), isPrimary: true))
        press(.next, options.onNext != nil)
        press(.stop, options.onStop != nil)
        flip(.record, options.onRecord != nil, has.record)
        flip(.loop, options.onLoop != nil, has.loop)
        flip(.metronome, options.onMetronome != nil, has.metronome)
        if let tempo, options.onTempo != nil {
            all.append(Piece(ending: "-tempo", kind: .range(Way(min: slowest, max: fastest, step: options.tempoStep), tempo), unit: unit))
            press(.tap, options.clock != nil, forOthers: false)         // By the time a tap is here from somewhere else it is another moment
        }
        if let ends = loopEnds, options.onLoopEnds != nil {
            let way = Way(min: 0, max: Double(ends.most), step: Double(beat))
            all.append(Piece(ending: "-loop-from", kind: .range(way, Double(ends.from))))
            all.append(Piece(ending: "-loop-to", kind: .range(way, Double(ends.to))))
        }
        set(all)
    }

    private var beat: Int { max(1, Meter(beats: options.beats, unit: options.beatUnit).ticksInBeat(resolution: options.resolution)) }
    /// The ends of its loop, in ticks and at least one beat apart.
    private var loopEnds: (from: Int, to: Int, most: Int)? {
        guard let from = has.from, let to = has.to else { return nil }
        let beat = beat, most = max(2 * beat, options.length > 0 ? options.length : 256 * max(1, options.beats) * beat), first = clamp(0, from, most - beat)
        return (first, clamp(first + beat, to, most), most)
    }

    override func given(_ new: TransportOptions, before old: TransportOptions) {
        // What a person changed stays until the app gives another
        if new.playing != old.playing { has.playing = new.playing }
        if new.record != old.record { has.record = new.record }
        if new.loop != old.loop { has.loop = new.loop }
        if new.metronome != old.metronome { has.metronome = new.metronome }
        if new.tempo != old.tempo { take(tempo: new.tempo) }
        if new.loopFrom != old.loopFrom { has.from = new.loopFrom }
        if new.loopTo != old.loopTo { has.to = new.loopTo }
        build()
    }
    override var standing: [Double] { pieces.map { $0.value ?? ($0.isOn ? 1 : 0) } }
    override func agree(with options: TransportOptions, on names: Set<String>) {
        say {
            if names.contains("playing") || names.contains("transport") { $0.playing = options.playing }
            if names.contains("record") { $0.record = options.record }
            if names.contains("loop") { $0.loop = options.loop }
            if names.contains("metronome") { $0.metronome = options.metronome }
            if names.contains("tempo") { $0.tempo = options.tempo.map { $0.isFinite ? $0 : has.tempo ?? $0 } }
            if names.contains("loop_from") { $0.from = options.loopFrom }
            if names.contains("loop_to") { $0.to = options.loopTo }
        }
    }
    private func take(tempo: Double?) { if tempo?.isFinite != false { has.tempo = tempo } }

    /// From code, or the app.
    private func say(_ change: (inout Has) -> Void) {
        var new = has
        change(&new)
        new = kept(new)
        guard new != has else { return }
        has = new
        build()
        changed()
    }

    /// Whether something is playing.
    public var isPlaying: Bool { has.playing }
    /// Whether it records.
    public var isRecording: Bool { has.record }
    /// Whether it repeats.
    public var isLooping: Bool { has.loop }
    /// Whether a metronome can be heard.
    public var hasMetronome: Bool { has.metronome }
    /// Says from code whether something is playing. Doesn't call `onPlay`.
    public func setPlaying(_ playing: Bool) { say { $0.playing = playing } }
    /// Whether it records.
    public func setRecord(_ on: Bool) { say { $0.record = on } }
    /// Whether it repeats.
    public func setLoop(_ on: Bool) { say { $0.loop = on } }
    /// Whether a metronome can be heard.
    public func setMetronome(_ on: Bool) { say { $0.metronome = on } }
    /// Another tempo. Doesn't call `onTempo`. What isn't a number changes nothing.
    public func setTempo(_ tempo: Double) { if has.tempo != nil, tempo.isFinite { say { $0.tempo = tempo } } }
    /// The tempo, if it says one.
    public var tempo: Double? { has.tempo.flatMap { $0.isFinite ? clamp(slowest, $0, fastest) : nil } }
    /// Other words for the tempo, with its unit. Words are for the value that they name, so it doesn't matter whether they are said before it or after it. Nothing: it is in bpm.
    public func setTempoSays(_ says: (@MainActor (Double) -> String)?) {
        (options.tempoSays, calls.tempoSays) = (says, says)
        build()
        saysAnew()
    }
    /// With words of the app's the number may be a place on a scale that only the app knows. It has no unit then, and no time comes of it.
    private var isInBpm: Bool { options.tempoSays == nil }
    /// What stands after the tempo: what the app gives, as it gives it, or else a word of the kit.
    private var unit: String { isInBpm ? options.tempoUnit ?? ArxWords.bpm : "" }
    private var tempi: ClosedRange<Double> { slowest...fastest }
    override func own(_ piece: Int) -> String? { role(piece) == .tempo ? pieces[there: piece]?.value.flatMap { ask(calls.tempoSays, $0, ends: tempi) } : nil }
    /// A tap sets the tempo, so it can't be used either if that can't.
    func isDim(_ piece: Int) -> Bool { !can(piece) || isIdleTap(piece) }
    /// It has no name and no reason of its own, as it is another way to set the same: so the dial passes it by with that.
    private func isIdleTap(_ piece: Int) -> Bool { role(piece) == .tap && index("-tempo").map { !can($0) } == true }
    override func canUse(_ stop: Int) -> Bool { super.canUse(stop) && !(places.indices.contains(stop) && places[stop].contains(where: isIdleTap)) }

    /// Where it is, in ticks.
    public func setPosition(_ ticks: Int?) { options.position = ticks }
    /// The ends of the loop, in ticks.
    public func setLoopEnds(from: Int, to: Int) { if loopEnds != nil { say { ($0.from, $0.to) = (from, to) } } }

    /// Somebody tapped the tempo at this moment, in milliseconds of whoever calls. From the second tap on it is what comes of them.
    public func tap(at ms: Int) {
        guard let tempo = taps.tap(at: Double(ms)), let index = index("-tempo"), let way = pieces[index].way, canBeUsed else { return }
        put(index, way.fit(tempo))
    }
    /// The moment of the tap itself, and not when a program that was busy heard of it.
    func tapNow() {
        guard let clock = calls.clock, let stage else { return }
        let late = max(stage.clock() - stage.now.at, .zero)
        tap(at: clock() - whole(late / .milliseconds(1)))
    }

    func role(_ piece: Int) -> Role { pieces[there: piece].flatMap { Role(rawValue: String($0.ending.dropFirst())) } ?? .play }
    /// Whether it has more than the buttons of a player.
    var isLarge: Bool { options.position != nil || tempo != nil || loopEnds != nil || pieces.indices.contains { !Role.rows[0].contains(role($0)) } }
    /// Those of a row that are there.
    func row(_ row: Int) -> [Int] { Role.rows[row].compactMap { index("-" + $0.rawValue) } }

    /// Play is a switch to others, so it is always called that. On its button it says what a press does.
    override func name(of piece: Int) -> String { heardName(role(piece).rawValue, or: ArxWords.words(role(piece).rawValue.replacing("-", with: "_"))) }
    func drawnName(_ piece: Int) -> String { role(piece) == .play && isPlaying ? heardName("play", or: ArxWords.pause) : name(of: piece) }
    override func says(_ value: Double, for piece: Int) -> String { role(piece) == .loopFrom || role(piece) == .loopTo ? words(ticks: whole(value), all: false) : "" }
    /// The ends are at least one beat apart.
    override func kept(_ value: Double, for piece: Int) -> Double {
        let beat = Double(beat)
        switch role(piece) {
        case .loopFrom: return min(value, (self.value("-loop-to") ?? .infinity) - beat)
        case .loopTo: return max(value, (self.value("-loop-from") ?? -.infinity) + beat)
        default: return value
        }
    }

    override func pressed(_ piece: Int) {
        switch role(piece) {
        case .previous: calls.onPrevious?()
        case .next: calls.onNext?()
        case .stop: calls.onStop?()
        default: tapNow()
        }
    }
    override func changed(_ piece: Int) {
        let on = pieces[piece].isOn
        switch role(piece) {
        case .play:
            has.playing = on
            calls.onPlay?(on)
        case .record:
            has.record = on
            calls.onRecord?(on)
        case .loop:
            has.loop = on
            calls.onLoop?(on)
        case .metronome:
            has.metronome = on
            calls.onMetronome?(on)
        case .tempo:
            guard let tempo = pieces[piece].value else { return }
            has.tempo = tempo
            calls.onTempo?(tempo)
        case .loopFrom, .loopTo:
            let from = value("-loop-from").map(whole) ?? 0, to = value("-loop-to").map(whole) ?? 0
            (has.from, has.to) = (from, to)
            calls.onLoopEnds?(from, to)
        default: break
        }
    }

    private func words(ticks: Int, all: Bool) -> String { MusicPlace(ticks: ticks, in: Meter(beats: options.beats, unit: options.beatUnit), resolution: options.resolution).text(ticks: all) }
    /// Bars, beats and ticks.
    var placeWords: String { options.position.map { words(ticks: $0, all: true) } ?? "" }
    /// The time that it took to come here, if there is a tempo.
    var timeWords: String { !isInBpm ? "" : options.position.flatMap { ticks in tempo.map { Words.clock(MusicTime.milliseconds(ofTicks: ticks, tempo: $0, resolution: options.resolution) / 1000) } } ?? "" }
    var tempoWords: String { tempo.map { tempo in ask(calls.tempoSays, tempo, ends: tempi) ?? Words.number(tempo, step: options.tempoStep, unit: unit) } ?? "" }
    var loopWords: String { loopEnds.map { ArxWords.lowToHigh(low: words(ticks: $0.from, all: false), high: words(ticks: $0.to, all: false)) } ?? "" }

    /// One step less or more, beside a number.
    func step(_ piece: Int, by steps: Int) {
        if let place = stop(of: piece) { tapHolds(place) { self.changeByHand(piece, by: steps) } }
    }
    func canGo(_ piece: Int, by steps: Int) -> Bool {
        guard let one = pieces[there: piece], let way = one.way, let value = one.value else { return false }
        return kept(way.moved(value, by: steps), for: piece) != value
    }

    override var endings: [String] {
        let own = ["-previous", "-play", "-next"]
        return [""] + own + super.endings.filter { !$0.isEmpty && !own.contains($0) }
    }
    /// Where it is, how fast, and the loop. Nothing if it has only buttons.
    override public var reads: String {
        ArxWords.joined([options.position == nil ? "" : ArxWords.nameAndValue(name: ArxWords.position, value: placeWords), timeWords, tempo == nil ? "" : Words.heard(tempoWords),
                         loopWords.isEmpty ? "" : ArxWords.nameAndValue(name: heardName("loop", or: ArxWords.loop), value: loopWords)])
    }
    override func view(_ content: AnyView?) -> AnyView { AnyView(TransportFace(model: self)) }
}

/// The model of a whole screen that says what is playing.
@MainActor @Observable public final class NowPlayingModel: OptionsComponent<NowPlayingOptions> {
    /// Where it is, in seconds.
    public private(set) var at: Double
    /// Where the app said it is, also where that is beyond the end that there is now.
    @ObservationIgnored private var wanted: Double?
    /// Its buttons.
    public let transport: TransportModel

    /// Makes it, with its buttons.
    public init(_ options: NowPlayingOptions = NowPlayingOptions()) {
        at = options.at.isFinite ? clamp(0, options.at, options.seconds.isFinite ? max(0, options.seconds) : 0) : 0
        transport = TransportModel(options.transport)
        super.init(options, id: options.transport.id + "-position", label: ArxWords.position)
        wanted = options.at.isFinite ? options.at : nil
        transport.parent = self
    }

    override func take(_ new: NowPlayingOptions) {
        if new.transport != options.transport { transport.take(new.transport) }
        super.take(new)
    }

    // The functions of the buttons are new, too, though they can't be compared
    override func hand(_ new: NowPlayingOptions) {
        super.hand(new)
        transport.hand(new.transport)
    }

    override var standing: [Double] { [at] + transport.standing }
    override func agree(with options: NowPlayingOptions, on names: Set<String>) {
        if names.contains("at") { setAt(options.at) }
        // Whether it plays is the app's if it hears of it
        if names.contains("transport"), options.transport.onPlay != nil { transport.agree(with: options.transport, on: names) }
    }

    override func given(_ new: NowPlayingOptions, before old: NowPlayingOptions) {
        if new.at != old.at { setAt(new.at) } else if new.seconds != old.seconds {
            let wanted = wanted ?? at
            setAt(wanted)
            self.wanted = wanted
        }
    }

    override var parts: [Component] { [transport] }

    /// Says what is playing now, from its start.
    public func setTrack(title: String, artist: String, seconds: Double, picture: ArxPicture? = nil) {
        options.title = title
        options.artist = artist
        options.seconds = seconds
        options.picture = picture
        at = 0
        changed()
    }

    /// How long it is. Nothing if nobody knows.
    var length: Double { options.seconds.isFinite ? max(0, options.seconds) : 0 }
    private func kept(_ at: Double) -> Double { clamp(0, at.isFinite ? at : self.at, length) }

    /// Says where it is now, in seconds. Doesn't call `onSeek`.
    public func setAt(_ at: Double) {
        guard !waits(0, { [weak self] in self?.setAt(at) }) else { return }          // Who seeks isn't pulled back by what plays meanwhile
        wanted = at.isFinite ? at : nil
        let at = kept(at)
        if at != self.at { self.at = at }
    }

    /// Says whether something is playing. Doesn't call `onPlay`.
    public func setPlaying(_ playing: Bool) { transport.setPlaying(playing) }

    /// True if the app was told, whatever it made of that.
    @discardableResult func put(_ at: Double) -> Bool {
        let at = kept(at)
        guard at != self.at else { return false }
        (self.at, wanted) = (at, nil)
        changed()
        outdated()
        calls.onSeek?(at)
        return true
    }

    var fraction: Double { length > 0 ? clamp(0, at / length, 1) : 0 }

    override var stops: Int { options.onSeek != nil && length > 0 ? 1 : 0 }
    override var holds: Bool { true }
    override var growsUpward: Bool { true }
    override func turned(_ steps: Int) { put(at + Double(steps) * 5) }

    /// A range for the position, if it can be changed.
    override public var affordances: [Affordance] {
        guard stops > 0 else { return [] }
        var one = about(.range)
        (one.value, one.max, one.step, one.unit, one.passing) = (at, length, 5, "s", true)
        return [one]
    }

    /// Goes to another position.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        switch operation {
        case .nudge(let delta):
            return put(at + Double(delta) * 5) ? .done : .noEffect
        case .write: return .badArguments
        case .set(let value):
            guard value.isFinite else { return .badArguments }
            put(value)
        default: return .unsupported
        }
        return .done
    }

    override func view(_ content: AnyView?) -> AnyView { AnyView(NowPlayingFace(model: self)) }
}
