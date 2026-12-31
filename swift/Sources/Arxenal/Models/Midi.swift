import ArxenalMath
import SwiftUI

// A note by its name, and what came in by MIDI. Nothing in here opens a device: the app does that, and hands in what it hears

/// The model of a note by its name and its octave. C#3 and 61 are the same value.
@MainActor @Observable public final class NoteFieldModel: FieldModel<NoteFieldOptions> {
    private var number = 60

    /// Makes one.
    public init(_ options: NoteFieldOptions = NoteFieldOptions()) {
        super.init(options, what: "note")
        start(options)
    }

    override func value(in options: NoteFieldOptions) -> String? { options.value?.description }
    override func reset() { number = 60 }
    /// What is no note at all leaves what it had.
    override func read(_ text: String) -> Bool { Notes.parse(text, middle: options.middleC).map { number = $0 } != nil }

    /// The number of the note. ``FieldNumber/empty`` while there is none, and nothing while nobody knows it.
    public var value: FieldNumber? { isKnown ? isEmpty ? .empty : .number(number) : nil }
    private var lowest: Int { clamp(0, options.min, Notes.count - 1) }
    private var highest: Int { clamp(lowest, options.max, Notes.count - 1) }
    private func octave(_ note: Int) -> Int { Notes.octave(of: note, middle: options.middleC) }
    private func whyNot(_ note: Int) -> Reason? { note < lowest ? Reason("too_low") : note > highest ? Reason("too_high") : nil }

    /// "C#3", or "Db3". The same in every language. An empty text if there is none.
    public var text: String { hasValue ? Notes.name(number, middle: options.middleC, flats: options.flats) : "" }
    /// Sets it from code. False, and nothing changed, if it isn't one from the lowest to the highest. Doesn't call `onChange`.
    @discardableResult public func setValue(_ note: Int) -> Bool { put(String(note)) }
    /// The same, or that there is none. `nil`: nobody knows it.
    @discardableResult public func setValue(_ note: FieldNumber?) -> Bool { set(note) }

    override func whyItWont() -> Reason? { whyNot(number) }
    override public func whyNot(_ text: String) -> Reason? { text.isEmpty ? noValue : Notes.parse(text, middle: options.middleC).map(whyNot) ?? Reason("not_a_note") }
    override var written: String { String(number) }
    override var said: String { text }
    override func tell() { value.map { calls.onChange?($0, isValid) } }
    override var ends: Bool { true }
    override func tellDone() { value.map { calls.onDone?($0) } }

    override var partCount: Int { 2 }
    override func partName(_ part: Int) -> String { part == 0 ? ArxWords.partPitch : ArxWords.partOctave }
    override func pieces(open: Bool) -> [FieldPiece] {
        guard hasValue else { return [FieldPiece(text: "-", parts: 0..<1, digits: 2), FieldPiece(text: "-", parts: 1..<2, digits: 1)] }
        return [FieldPiece(text: NoteWords.pitch(number, flats: options.flats), parts: 0..<1, digits: 2), FieldPiece(text: String(octave(number)), parts: 1..<2, digits: 1)]
    }
    /// What a part goes through, with the other one as it is.
    private func like(_ part: Int) -> [Int] { (lowest...highest).filter { part == 0 ? octave($0) == octave(number) : Notes.inOctave($0) == Notes.inOctave(number) } }
    override func number(_ part: Int) -> PartNumber? {
        let all = (like(part) + [number]).map { part == 0 ? Notes.inOctave($0) : octave($0) }
        return PartNumber(ending: part == 0 ? "-pitch" : "-octave", name: partName(part), value: part == 0 ? Notes.inOctave(number) : octave(number), min: all.min() ?? 0, max: all.max() ?? 0,
                           says: part == 0 ? NoteWords.pitch(number, flats: options.flats) : "")
    }
    override var endings: [String] { ["", "-pitch", "-octave"] }
    override func change(_ part: Int, by steps: Int, place: Int?) {
        let all = like(part)
        // The app may hold one that is far from all of these
        edit { number = all.isEmpty ? clamp(lowest, number, highest) : all[all.firstIndex(of: number).map { ArxenalMath.turned($0, by: steps, of: all.count) } ?? 0] }
    }

    /// A letter, and then a sharp or a flat, or a digit, which is for the octave.
    override func enter(_ run: String, in part: Int) -> Entered {
        if part == 0 {
            guard !run.contains(where: { $0.isNumber || $0 == "-" }), let pitch = Notes.parse(run + "4", middle: .c4) else { return .refused }
            let to = Notes.note(Notes.inOctave(pitch), octave: octave(number), middle: options.middleC)
            guard (0..<Notes.count).contains(to) else { return .refused }
            edit { number = to }
            return run.count > 1 ? .full : .more
        }
        guard run != "-" else { return .more }
        guard let to = Notes.parse("C" + run, middle: options.middleC), to + Notes.inOctave(number) < Notes.count else { return .refused }
        edit { number = to + Notes.inOctave(number) }
        return .full
    }
    override func goesTo(_ letter: String, from part: Int) -> Int? { letter == " " && part == 0 ? 1 : nil }
    override func empty(_ part: Int) {
        edit { number = clamp(0, Notes.note(part == 0 ? 0 : Notes.inOctave(number), octave: part == 0 ? octave(number) : 0, middle: options.middleC), Notes.count - 1) }
    }
    override var note: String { hasValue ? ArxWords.noteNumber(n: String(number)) : "" }
    override var hasNote: Bool { true }
}

extension MIDIEvent {
    /// In words. Which controller is for what isn't said, as makers use them for other things, too.
    @MainActor func words(_ middle: MiddleC) -> String {
        let isNote = kind == .noteOn || kind == .noteOff || kind == .polyPressure, number = isNote ? NoteWords.name(clamp(0, number, Notes.count - 1), middle) : String(number), value = String(value)
        let says = kind == .sysex ? ArxWords.midiSysex(n: value) : ArxWords.words("midi_" + kind.rawValue, ["number": number, "value": value])
        let all = ArxWords.joined([says, channel > 0 ? ArxWords.midiChannel(channel: String(channel)) : "", port])
        return at.isEmpty ? all : ArxWords.nameAndValue(name: at, value: all)
    }
}

extension MidiMonitorOptions: LogOptions {
    /// What is there already, in words.
    public var written: [String] { MainActor.assumeIsolated { events.map { $0.words(middleC) } } }
}

/// The model of what came in by MIDI, line by line.
@MainActor @Observable public final class MidiMonitorModel: LoggedModel<MidiMonitorOptions> {
    /// Makes one.
    override public init(_ options: MidiMonitorOptions = MidiMonitorOptions()) { super.init(options) }
    /// One more message, as a line in words.
    public func add(_ event: MIDIEvent) { append(event.words(options.middleC)) }
}
