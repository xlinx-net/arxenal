import Foundation
import ArxenalMath
import SwiftUI

/// The model of an editor for notes over time: to add, move, lengthen, split and take away, one or several at once. A press takes a note: turning moves it, after the next press it changes
/// how high it is, after the one after that how long, and with `velocities` then how hard. Shortened to nothing it is gone once it is let go of, and comes back until then.
///
/// What a hand does until it lets go is one edit, to however many notes: `onEdit` has what was before and what is after, by the notes' ids, which is all that an undo needs.
@MainActor @Observable public final class PianoRollModel: OptionsComponent<PianoRollOptions> {
    private enum Part: String, CaseIterable {
        case at, pitch, length, velocity
        var ending: String { "-" + rawValue }
        var word: String { self == .at ? ArxWords.partAt : self == .pitch ? ArxWords.partPitch : self == .length ? ArxWords.partLength : ArxWords.partVelocity }
    }
    /// The buttons below it, in their order.
    enum Tool: Int, CaseIterable { case several, split, remove, closer, closerNotes }
    /// What is done to a note, or to several at once. `start` moves the beginning alone.
    private struct Shift {
        var at = 0.0, start = 0.0, length = 0.0
        var note = 0, velocity = 0
    }

    /// All of them, also one that is nothing for as long as a hand has it.
    private(set) var all: [RollNote] = []
    /// They as the app or a person said them last, also what lies beyond the ends that there are now: with others it counts again.
    @ObservationIgnored private var said: [RollNote] = []
    /// Those that were said to be selected, also one that isn't there now: it is selected again if it comes back.
    @ObservationIgnored private var wanted: [String] = []
    /// The ids of those that are changed together.
    public private(set) var selected: [String] = []
    /// While several are selected a press selects a note or leaves it, and takes none.
    private(set) var isSelecting = false
    /// How many times closer it is in time than all of it.
    public private(set) var zoom = 1.0
    /// Where what shows begins, in quarters.
    public private(set) var view = 0.0
    /// How many times closer it is in how high notes are.
    public private(set) var zoomNotes = 1.0
    /// The lowest note that shows.
    public private(set) var viewNotes = 0
    @ObservationIgnored private var meant = (zoom: 1.0, view: 0.0, zoomNotes: 1.0, viewNotes: 0)
    /// How many got a number of ours until now, and the names of those that the app says without one, in their order.
    @ObservationIgnored private var named = 0
    @ObservationIgnored private var nameless: [String] = []
    /// Which of its values the dial changes.
    private var part = 0
    /// How often a person changed anything, so that a view whose app doesn't follow puts it back.
    private var edits = 0
    /// As they were when this edit began. Nothing while there is none.
    @ObservationIgnored private var before: [RollNote]?

    /// Makes one.
    public init(_ options: PianoRollOptions = PianoRollOptions()) {
        super.init(options, id: options.id, label: options.label, width: options.width)
        said = called(options.notes)
        all = read(said)
        wanted = options.selected
        selected = there(wanted)
        look(zoom: options.zoom, view: options.view, zoomNotes: options.zoomNotes, viewNotes: options.viewNotes)
    }
    override var unnamed: String { "roll" }

    override func given(_ new: PianoRollOptions, before old: PianoRollOptions) {
        relabel(new.label, before: old.label)
        rewidth(new.width, before: old.width)
        if new.notes != old.notes { setNotes(new.notes) } else if new.from != old.from || new.to != old.to || new.length != old.length || new.snap != old.snap { arrange(read(said)) }
        if new.selected != old.selected { select(new.selected) }
        if new.zoom != old.zoom || new.view != old.view || new.zoomNotes != old.zoomNotes || new.viewNotes != old.viewNotes {
            say(zoom: new.zoom != old.zoom ? new.zoom : nil, view: new.view != old.view ? new.view : nil, zoomNotes: new.zoomNotes != old.zoomNotes ? new.zoomNotes : nil, viewNotes: new.viewNotes != old.viewNotes ? new.viewNotes : nil)
        } else {
            lookAgain()            // It may be shorter by now, or longer again
        }
        if !new.tools { isSelecting = false }
    }
    override var standing: [Double] { [Double(edits)] }
    override func agree(with options: PianoRollOptions, on names: Set<String>) {
        if names.contains("notes") { setNotes(options.notes) }
        if names.contains("selected") { select(options.selected) }
        if !names.isDisjoint(with: ["zoom", "view", "zoom_notes", "view_notes"]) {
            say(zoom: names.contains("zoom") ? options.zoom : nil, view: names.contains("view") ? options.view : nil, zoomNotes: names.contains("zoom_notes") ? options.zoomNotes : nil,
                viewNotes: names.contains("view_notes") ? options.viewNotes : nil)
        }
    }

    var lowest: Int { clamp(0, options.from, Notes.count - 1) }
    var highest: Int { clamp(lowest, options.to, Notes.count - 1) }
    var snap: Double { options.snap > 0 && options.snap.isFinite ? options.snap : 0.25 }
    /// How long all of it is, in quarters.
    var length: Double { max(snap, options.length.isFinite ? options.length : snap) }

    private func index(_ id: String) -> Int? { all.firstIndex { $0.id == id } }
    private func isThere(_ ids: [String]) -> Bool { !ids.isEmpty && ids.allSatisfy { index($0) != nil } }
    /// Those of these that there are, each once.
    private func there(_ ids: [String]) -> [String] {
        var seen: Set<String> = []
        return ids.filter { index($0) != nil && seen.insert($0).inserted }
    }
    func isSelected(_ id: String) -> Bool { selected.contains(id) }

    /// How short it can be: as it is, or a step of the grid.
    private func shortest(_ one: RollNote) -> Double { one.length.isFinite && one.length > 0 ? min(one.length, snap) : snap }
    private func fit(_ one: RollNote, mayBeNothing: Bool = false) -> RollNote {
        // One that is shorter than the grid stays so: the grid says how far a hand goes, and not what a note is
        let least = shortest(one), at = clamp(0, one.at.isFinite ? one.at : 0, max(0, length - least))
        return RollNote(id: one.id, note: clamp(lowest, one.note, highest), at: at,
                        length: clamp(mayBeNothing ? 0 : min(least, length - at), one.length.isFinite ? one.length : least, length - at), velocity: clamp(1, one.velocity, 127))
    }
    /// One that only got longer begins where it did, and is as long as there is room for it. Without any more room it stays what it was.
    private func stays(_ one: RollNote, _ was: RollNote) -> RollNote {
        guard one.at == was.at, one.length > was.length else { return one }
        var one = one
        one.length = max(was.length, min(one.length, length - one.at))
        return one
    }
    /// Those that the app says without an id have the one that they got the first time, as it says them anew each time.
    private func called(_ given: [RollNote]) -> [RollNote] {
        let taken = Set(given.map(\.id) + all.map(\.id))
        var said: Set<String> = [], at = 0
        return given.map { one in
            if !one.id.isEmpty, said.insert(one.id).inserted { return one }
            while nameless.count <= at {
                named += 1
                if !taken.contains("note-\(named)") { nameless.append("note-\(named)") }
            }
            var other = one
            other.id = nameless[at]
            at += 1
            return other
        }
    }
    /// From the first on, and from the lowest where several begin together. Each has an id, and no two the same.
    private func read(_ given: [RollNote]) -> [RollNote] {
        let taken = Set(given.map(\.id))
        var seen: Set<String> = []
        return Self.ordered(given.map { one in
            var one = fit(one)
            if one.id.isEmpty || seen.contains(one.id) {
                repeat {
                    named += 1
                    one.id = "note-\(named)"
                } while taken.contains(one.id) || seen.contains(one.id)
            }
            seen.insert(one.id)
            return one
        })
    }
    private static func ordered(_ notes: [RollNote]) -> [RollNote] {
        notes.enumerated().sorted { ($0.element.at, $0.element.note, $0.offset) < ($1.element.at, $1.element.note, $1.offset) }.map(\.element)
    }

    /// Others in the place of these. The dial stays on its note, by the id, and on its button.
    private func arrange(_ new: [RollNote]) {
        guard new != all else { return }
        let before = all.map(\.id)
        all = new
        selected = there(wanted)
        if before != new.map(\.id) {
            stage?.stops(of: self) { at in at >= before.count ? new.count + at - before.count : before.indices.contains(at) ? new.firstIndex { $0.id == before[at] } : nil }
        }
        changed()
    }

    /// What it has, from the first on.
    public var notes: [RollNote] { Self.ordered(all.filter { $0.length > 0 }) }
    /// Others. The dial stays on its note, by the id. Doesn't call `onChange`. In the middle of a drag it is how the edit begins, unless it only says again what `onChange` told.
    public func setNotes(_ notes: [RollNote]) {
        guard !waits(0, { [weak self] in self?.setNotes(notes) }) else { return }           // The notes are one thing, and a finger is changing them
        let told = self.notes
        said = called(notes)
        var next = read(said)
        let isOther = next != told
        // The app says it without the one that is nothing just now, but that can come back until it is let go of
        if let held, all[held].length == 0, !notes.contains(where: { $0.id == all[held].id }) { next.insert(all[held], at: min(held, next.count)) }
        arrange(next)
        if before != nil, isOther { before = all }
    }
    /// Where it plays now, in quarters, as the app says.
    public func setPlayhead(_ at: Double?) { options.playhead = at }
    /// Where what is played again and again begins and ends, in quarters, as the app says.
    public func setLoop(from: Double?, to: Double?) { (options.loopFrom, options.loopTo) = (from, to) }
    /// The division that a hand goes by. Notes that are there stay where they are, and as long as they are, also those that are shorter.
    public func setSnap(_ snap: Double) {
        let snap = snap > 0 && snap.isFinite ? snap : 0.25
        guard snap != options.snap else { return }
        options.snap = snap
        lookAgain()            // All of it is a step long at least
        changed()
    }

    /// Others are changed together. Doesn't call `onSelect`.
    public func select(_ ids: [String]) {
        wanted = ids
        let ids = there(ids)
        guard ids != selected else { return }
        selected = ids
        changed()
    }
    /// The same by a person.
    private func pick(_ ids: [String]) {
        let was = selected
        select(ids)
        guard selected != was else { return }
        edits += 1
        if !isGone { calls.onSelect?(selected) }
    }

    // MARK: What is done to them

    private func beginEdit() { if before == nil { before = all } }
    /// The hand let go: the app hears of all of it as one.
    private func endEdit() {
        guard let was = before else { return }
        before = nil
        var edit = RollEdit()
        for one in was {
            let now = index(one.id).map { all[$0] }
            guard now != one else { continue }
            edit.ids.append(one.id)
            edit.before.append(one)
            if let now { edit.after.append(now) }
        }
        for one in all where !was.contains(where: { $0.id == one.id }) {
            edit.ids.append(one.id)
            edit.after.append(one)
        }
        if !edit.ids.isEmpty, !isGone { calls.onEdit?(edit) }
    }

    private func tell() {
        edits += 1
        outdated()
        said = notes
        if !isGone { calls.onChange?(notes) }
    }

    @discardableResult private func put(_ index: Int, _ wanted: RollNote, mayBeNothing: Bool) -> Bool {
        guard all.indices.contains(index) else { return false }
        let next = fit(stays(wanted, all[index]), mayBeNothing: mayBeNothing)
        guard next != all[index] else { return false }
        all[index] = next
        changed()
        tell()
        return true
    }

    /// It, and those that are selected with it.
    private func with(_ id: String) -> [String] { isSelected(id) ? selected : [id] }

    /// The same for several, from how they were. They keep their distances: they go as far as the first of them can.
    private func shift(_ ids: [String], from: [RollNote], by: Shift) {
        let these = from.filter { ids.contains($0.id) }
        guard let earliest = these.map(\.at).min(), let room = these.map({ length - $0.at - min($0.length, length) }).min(), let low = these.map(\.note).min(), let high = these.map(\.note).max() else { return }
        let at = clamp(-earliest, by.at, max(0, room)), start = max(-earliest, by.start), pitch = clamp(min(0, lowest - low), by.note, max(0, highest - high))
        func exact(_ number: Double) -> Double { (number * 1e6).rounded() / 1e6 }        // 0.1 and 0.2 are 0.3
        var isOther = false
        for was in these {
            guard let index = index(was.id) else { continue }
            let first = min(start, was.length)          // Its beginning goes no further than its end
            let to = fit(stays(RollNote(id: was.id, note: was.note + pitch, at: exact(was.at + at + first), length: exact(was.length - first + by.length), velocity: was.velocity + by.velocity), all[index]), mayBeNothing: true)
            if to != all[index] { (all[index], isOther) = (to, true) }
        }
        guard isOther else { return }
        changed()
        tell()
    }

    /// After the last one, or after those that are selected, as high and as long as the last of them.
    private var next: RollNote {
        guard let last = all.last(where: { isSelected($0.id) }) ?? all.last else { return fit(RollNote(note: 60, at: 0, length: 1, velocity: 100)) }
        let at = last.at + last.length
        return fit(RollNote(note: last.note, at: at >= length - snap / 2 ? 0 : at, length: last.length, velocity: last.velocity))
    }
    /// Gives the id of the new one.
    private func add(_ one: RollNote) -> String? {
        let before = Set(all.map(\.id))
        var new = one
        new.id = ""
        arrange(read(all + [new]))
        return all.first { !before.contains($0.id) }?.id
    }
    /// What is done to it before it is let go of belongs to the same edit.
    private func addAndHold(_ one: RollNote) {
        beginEdit()
        let id = add(one)
        isSelecting = false
        if let id { hold(id) }
        tell()
        if !isHeld { endEdit() }
    }
    private func hold(_ id: String) { if let at = index(id) { stage?.focus(self, stop: at, hold: true) } }

    /// Takes them away, as a person does it. False, and nothing done, if one of them isn't there.
    @discardableResult public func removeNotes(_ ids: [String]) -> Bool {
        guard isThere(ids) else { return false }
        beginEdit()
        arrange(all.filter { !ids.contains($0.id) })
        tell()
        endEdit()
        return true
    }

    /// Cuts these notes there, in quarters, or each in its middle. What is too short stays whole. The first part keeps the id. As a person does it, so it calls back. False if one of them
    /// isn't there.
    @discardableResult public func split(_ ids: [String], at: Double? = nil) -> Bool {
        guard isThere(ids) else { return false }
        var next = all, more: [RollNote] = []
        for index in next.indices where ids.contains(next[index].id) {
            let one = next[index], end = one.at + one.length
            var cut = at.flatMap { $0.isFinite ? $0 : nil } ?? Measures.rounded(one.at + one.length / 2, to: snap)
            if cut <= one.at, at == nil { cut += snap }
            guard cut - one.at >= snap * 0.999, end - cut >= snap * 0.999 else { continue }
            next[index].length = cut - one.at
            more.append(RollNote(note: one.note, at: cut, length: end - cut, velocity: one.velocity))
        }
        guard !more.isEmpty else { return true }        // Nothing was long enough
        beginEdit()
        arrange(read(next + more))
        tell()
        endEdit()
        return true
    }

    // MARK: The dial

    /// Of a button below it, if those are there.
    func stop(of tool: Tool) -> Int { all.count + 1 + tool.rawValue }
    private var tool: Tool? { stage.flatMap { $0.focused === self && options.tools ? Tool(rawValue: $0.focusedStop - all.count - 1) : nil } }

    override var stops: Int { all.count + 1 + (options.tools ? Tool.allCases.count : 0) }
    override var holds: Bool {
        guard let stage, stage.focused === self else { return !all.isEmpty && !isSelecting }
        return stage.focusedStop < all.count ? !isSelecting : tool == .closer || tool == .closerNotes
    }
    override var growsUpward: Bool { true }
    /// The one that is held.
    private var held: Int? { isHeld ? stage.flatMap { all.indices.contains($0.focusedStop) ? $0.focusedStop : nil } : nil }
    override func taken() {
        part = 0
        guard let stage, all.indices.contains(stage.focusedStop) else { return }
        beginEdit()
        if options.tools, !isSelected(all[stage.focusedStop].id) { pick([all[stage.focusedStop].id]) }
    }
    override var hasSeveralParts: Bool { stage.map { $0.focused === self && $0.focusedStop < all.count } ?? false }
    override func nextPart() -> Bool {
        guard held != nil else { return false }
        part += 1
        return part < (options.velocities ? 4 : 3)
    }
    override func stopReached(_ stop: Int) { show(note: stop) }

    override func activate(_ stop: Int) {
        if all.indices.contains(stop) {         // It selects several
            let id = all[stop].id
            return pick(isSelected(id) ? selected.filter { $0 != id } : selected + [id])
        }
        if stop == all.count { return addAndHold(next) }
        switch Tool(rawValue: stop - all.count - 1) {
        case .several: isSelecting.toggle()
        case .split:
            // Where it plays, if that is in one of them
            let here = options.playhead.flatMap { head in all.contains { isSelected($0.id) && head > $0.at && head < $0.at + $0.length } ? Measures.rounded(head, to: snap) : nil }
            split(selected, at: here)
        case .remove: removeNotes(selected)
        default: break
        }
    }

    override func turned(_ steps: Int) {
        let steps = clamp(-1000, steps, 1000)
        if let tool { return closer(tool == .closerNotes, by: steps) }
        guard let held else { return }
        let now = all[held], ids = with(now.id), part = Part.allCases[clamp(0, part, 3)]
        guard ids.count > 1 else {
            var one = now
            change(&one, part, by: steps)
            put(held, one, mayBeNothing: true)
            if let stage, stage.focused === self { show(note: stage.focusedStop) }
            return
        }
        var by = Shift()
        switch part {
        case .at: by.at = Conversion.stepped(now.at, step: snap, by: steps) - now.at
        case .pitch: by.note = steps
        case .length: by.length = Conversion.stepped(now.length, step: snap, by: steps) - now.length
        case .velocity: by.velocity = steps
        }
        shift(ids, from: all, by: by)
    }
    private func change(_ one: inout RollNote, _ part: Part, by steps: Int) {
        switch part {
        case .at: one.at = Conversion.stepped(one.at, step: snap, by: steps)
        case .pitch: one.note += clamp(-Notes.count, steps, Notes.count)
        case .length: one.length = Conversion.stepped(one.length, step: snap, by: steps)
        case .velocity: one.velocity += clamp(-127, steps, 127)
        }
    }
    /// What is nothing by now is gone, and the others are in their order again. Then the app hears of all of it as one.
    override func released() {
        arrange(read(all.filter { $0.length > 0 }))
        endEdit()
    }

    // MARK: What shows

    /// How close it can be.
    static let closer = Way(min: 1, max: 16, step: 0.1, scale: .log, steps: 8)
    /// How much of it shows, in quarters.
    var shown: Double { length / zoom }
    /// How many notes show below each other.
    var rows: Int { clamp(1, whole(Double(highest - lowest + 1) / zoomNotes), highest - lowest + 1) }

    /// The number of what shows among what a finger can have. The notes are 0.
    private static let seen = 1
    /// The app says it. What is seen is a part of its own: while a finger moves that, this waits, and what the app says of the notes doesn't.
    private func say(zoom: Double?, view: Double?, zoomNotes: Double?, viewNotes: Int?) {
        guard !waits(Self.seen, { [weak self] in self?.say(zoom: zoom, view: view, zoomNotes: zoomNotes, viewNotes: viewNotes) }) else { return }
        look(zoom: zoom ?? meant.zoom, view: view ?? meant.view, zoomNotes: zoomNotes ?? meant.zoomNotes, viewNotes: viewNotes ?? meant.viewNotes)
    }
    /// What was said of that last, by the app or a person, also as far as there is no room for it now.
    private func lookAgain() { look(zoom: meant.zoom, view: meant.view, zoomNotes: meant.zoomNotes, viewNotes: meant.viewNotes) }
    private func look(zoom: Double, view: Double, zoomNotes: Double, viewNotes: Int) {
        meant = (zoom.isFinite ? zoom : self.zoom, view.isFinite ? view : 0, zoomNotes.isFinite ? zoomNotes : self.zoomNotes, viewNotes)
        let close = clamp(1, zoom.isFinite ? zoom : self.zoom, Self.closer.max), closeNotes = clamp(1, zoomNotes.isFinite ? zoomNotes : self.zoomNotes, Self.closer.max)
        let all = highest - lowest + 1, rows = clamp(1, whole(Double(all) / closeNotes), all)
        let next = (close, clamp(0, view.isFinite ? view : 0, max(0, length - length / close)), closeNotes, clamp(lowest, viewNotes, highest - rows + 1))
        guard next != (self.zoom, self.view, self.zoomNotes, self.viewNotes) else { return }
        (self.zoom, self.view, self.zoomNotes, self.viewNotes) = next
        changed()
    }
    /// How close it is and what shows, as the options. Doesn't call `onView`. While a finger moves what shows it waits until that is up.
    public func setView(zoom: Double, view: Double, zoomNotes: Double, viewNotes: Int) { say(zoom: zoom, view: view, zoomNotes: zoomNotes, viewNotes: viewNotes) }

    /// The same by a person.
    @discardableResult private func see(zoom: Double, view: Double, zoomNotes: Double, viewNotes: Int) -> Bool {
        let was = (self.zoom, self.view, self.zoomNotes, self.viewNotes)
        look(zoom: zoom, view: view, zoomNotes: zoomNotes, viewNotes: viewNotes)
        meant = (self.zoom, self.view, self.zoomNotes, self.viewNotes)
        guard was != (self.zoom, self.view, self.zoomNotes, self.viewNotes) else { return false }
        edits += 1
        outdated(Self.seen)
        if !isGone { calls.onView?(self.zoom, self.view, self.zoomNotes, self.viewNotes) }
        return true
    }

    /// What is in the middle stays there, or the note that was selected.
    private func closer(_ notes: Bool, by steps: Int) {
        let to = Self.closer.moved(notes ? zoomNotes : zoom, by: steps), kept = selected.first.flatMap(index).map { all[$0] }
        if notes {
            let middle = kept?.note ?? viewNotes + rows / 2
            see(zoom: zoom, view: view, zoomNotes: to, viewNotes: middle - whole(Double(highest - lowest + 1) / to / 2))
        } else {
            let middle = kept.map { $0.at + $0.length / 2 } ?? view + shown / 2
            see(zoom: to, view: middle - length / to / 2, zoomNotes: zoomNotes, viewNotes: viewNotes)
        }
    }
    /// Brings one into view.
    private func show(note index: Int) {
        guard all.indices.contains(index) else { return }
        let one = all[index], isOut = one.at < view || one.at + min(one.length, shown / 2) > view + shown
        let from = isOut ? ((one.at - shown / 8) / snap).rounded(.down) * snap : view
        let low = one.note < viewNotes ? one.note : one.note >= viewNotes + rows ? one.note - rows + 1 : viewNotes
        if from != view || low != viewNotes { see(zoom: zoom, view: from, zoomNotes: zoomNotes, viewNotes: low) }
    }

    // MARK: A finger

    /// What it has: a note, one of its ends, its bar below, what lies between two corners, or all that shows.
    enum Grip { case body, start, end, velocity, around, view }
    private struct Hand {
        var grip: Grip
        var id: String
        /// All of them, and what showed, as it was when it came down.
        var before: [RollNote]
        var view: Double
        var low: Int
    }
    @ObservationIgnored private var hand: Hand?

    /// Where a note is, in shares of what shows. It may lie beyond that.
    func box(_ one: RollNote) -> CGRect {
        let rows = Double(rows)
        return CGRect(x: (one.at - view) / shown, y: Double(viewNotes - one.note) / rows + 1 - 1 / rows, width: one.length / shown, height: 1 / rows)
    }
    /// Whether anything of it shows.
    func isInView(_ one: RollNote) -> Bool {
        let box = box(one)
        return box.maxX > 1e-6 && box.minX < 1 - 1e-6 && one.note >= viewNotes && one.note < viewNotes + rows
    }

    /// It begins to drag something. False if there is nothing to drag, so that the page can have it.
    func grab(_ grip: Grip, _ id: String = "") -> Bool {
        guard let stage, stage.reaches(self), !stage.isLost(self), grip != .view || zoom > 1 || zoomNotes > 1 else { return false }
        hand = Hand(grip: grip, id: id, before: all, view: view, low: viewNotes)
        return true
    }
    /// By how many quarters and notes from where it came down, or how far up in the lane.
    func drag(quarters: Double, notes: Int, level: Double = 0) {
        guard let hand, stage?.reaches(self) == true else { return }
        switch hand.grip {
        case .around: return
        case .view:
            handHas(Self.seen)
            see(zoom: zoom, view: hand.view - quarters, zoomNotes: zoomNotes, viewNotes: hand.low - notes)
            return
        default: break
        }
        guard let was = hand.before.first(where: { $0.id == hand.id }), let at = index(hand.id) else { return }
        isSelecting = false                     // Whoever drags one of them wants to move them
        if grip == nil {
            guard drags(at) else { return }
            part = hand.grip == .body ? 0 : hand.grip == .velocity ? 3 : 2
        }
        guard drags(), let at = index(hand.id) else { return }
        fingerHas()
        let far = Measures.rounded(quarters, to: snap)
        var by = Shift()
        switch hand.grip {
        case .start: by.start = far
        case .end: by.length = far
        case .velocity: by.velocity = whole(clamp(1, level * 127, 127)) - was.velocity
        default: (by.at, by.note) = (far, notes)
        }
        let ids = with(hand.id)
        if ids.count < 2, hand.grip == .body {
            var one = was
            (one.at, one.note) = (one.at + by.at, one.note + by.note)
            put(at, one, mayBeNothing: true)
        } else {
            shift(ids, from: hand.before, by: by)
        }
    }
    /// It went. `around` are those that it went around.
    func dropped(meant: Bool, around: [String] = []) {
        let was = hand
        hand = nil
        if was?.grip == .around, meant, !around.isEmpty { return byHand { pick(selected + around.filter { !isSelected($0) }) } }
        dragEnded { if $0, isHeld { stage?.letGo() } }
        handGone(Self.seen)             // What moves the view has no place of the dial
    }
    override func interrupted() { hand = nil }

    /// It tapped a note.
    func tapped(on id: String) {
        byHand {
            guard let at = index(id) else { return }
            if isSelecting {
                if stage?.focus(self, stop: at) == true { activate(at) }
                return
            }
            if options.tools, isSelected(id), selected.count > 1 { pick([id]) }        // Only this one from now on
            hold(id)
        }
    }
    /// A place beside all of them, where a new one comes. What was held before is done.
    func tapped(at quarters: Double, note: Int) {
        byHand {
            if isSelecting { return pick([]) }
            if isHeld { stage?.letGo() }
            guard stage?.reaches(self) == true else { return }
            var one = next
            (one.at, one.note) = ((quarters / snap + 0.001).rounded(.down) * snap, note)
            addAndHold(fit(one))
        }
    }
    /// One of the two that say how close it is, on the side for less or for more.
    func tapped(_ tool: Tool, by steps: Int) { byHand { if stage?.focus(self, stop: stop(of: tool), hold: true) == true { turned(steps) } } }

    // MARK: For others

    private var called: String { label.isEmpty ? ArxWords.roll : label }
    func words(_ one: RollNote) -> String {
        ArxWords.rollNote(note: NoteWords.name(one.note, options.middleC, flats: options.flats), at: Words.number(one.at + 1, step: snap), length: Words.number(one.length, step: snap))
    }
    private func word(of tool: Tool) -> String {
        switch tool {
        case .several: ArxWords.rollSeveral
        case .split: ArxWords.partSplit
        case .remove: ArxWords.partRemove
        case .closer: ArxWords.partZoom
        case .closerNotes: ArxWords.partZoomNotes
        }
    }
    func name(of tool: Tool) -> String { ArxWords.labelAndPart(label: called, part: word(of: tool)) }
    /// How close it is, in time or in how high notes are.
    func times(_ notes: Bool) -> String { ArxWords.times(n: Self.closer.text(notes ? zoomNotes : zoom)) }

    private var noteParts: [Part] { options.velocities ? Part.allCases : [.at, .pitch, .length] }
    override var isTogether: Bool { true }
    override var endings: [String] {
        ["", "-add", "-remove"] + (options.tools ? ["-split", "-change", "-zoom", "-zoom-notes"] : all.flatMap { one in noteParts.map { "-" + one.id + $0.ending } })
    }

    /// The list of the notes, what adds one and takes one away, and for each of them where it is, how high, how long and how hard. With `tools` there may be hundreds of them, so in place of
    /// those there is what changes notes by their ids, what splits them, and how close it is.
    override public var affordances: [Affordance] {
        var list = about(.list)
        list.label = called
        list.items = all.prefix(ArxCatalogue.Most.list).map { AffordanceItem(id: $0.id, label: words($0), chosen: isSelected($0.id)) }
        (list.total, list.focused) = (all.count, stage.flatMap { $0.focused === self && $0.showsFocus && $0.focusedStop < all.count ? $0.focusedStop : nil })
        func quiet(_ kind: AffordanceKind, _ ending: String, _ label: String) -> Affordance {
            var one = about(kind)
            one.id += ending
            (one.label, one.changed, one.now) = (label, false, "")        // The list says so
            return one
        }
        func action(_ ending: String, _ part: String, ofNotes: Bool = true) -> Affordance {
            var one = quiet(.action, ending, ArxWords.labelAndPart(label: called, part: part))
            guard ofNotes else { return one }
            one.enabled = one.enabled && !all.isEmpty
            if !options.tools { one.chooseFrom = id }       // With tools it is a text of several ids, and the list is there anyway
            return one
        }
        let ranges: [Affordance] = options.tools ? [] : all.flatMap { note in
            noteParts.map { part -> Affordance in
                var one = quiet(.range, "-" + note.id + part.ending, ArxWords.labelAndPart(label: ArxWords.labelAndPart(label: called, part: words(note)), part: part.word))
                switch part {
                case .at: (one.value, one.min, one.max, one.step) = (note.at, 0, length - shortest(note), snap)
                case .pitch:
                    (one.value, one.min, one.max) = (Double(note.note), Double(lowest), Double(highest))
                    one.says = NoteWords.name(note.note, options.middleC, flats: options.flats)
                case .length: (one.value, one.min, one.max, one.step) = (note.length, min(note.length, snap), length - note.at, snap)
                case .velocity: (one.value, one.min, one.max) = (Double(note.velocity), 1, 127)
                }
                return one
            }
        }
        let actions = [action("-add", ArxWords.partAdd, ofNotes: false), action("-remove", ArxWords.partRemove)]
        guard options.tools else { return [list] + ranges + actions }
        let close = [false, true].map { notes -> Affordance in
            var one = quiet(.range, notes ? "-zoom-notes" : "-zoom", name(of: notes ? .closerNotes : .closer))
            one.go(by: Self.closer, at: notes ? zoomNotes : zoom)
            (one.standard, one.standardAt, one.passing) = (1, 0, true)
            return one
        }
        return [list] + actions + [action("-split", ArxWords.partSplit), action("-change", ArxWords.partChange)] + close
    }

    private static func number(_ text: String) -> Double? { text.allSatisfy { "0123456789.+-".contains($0) } ? Double(text).flatMap { $0.isFinite ? $0 : nil } : nil }
    private static func pieces(_ text: String, _ between: Character = " ") -> [String] { text.split(separator: between).map(String.init) }

    /// "C#3 1.5 0.5 90": the note, the beat that it begins at, from 1, how many it lasts, and how hard it is.
    private func parse(_ text: String) -> RollNote? {
        let words = text.split(separator: " ", omittingEmptySubsequences: false).map(String.init), most = options.velocities || options.tools ? 4 : 3
        guard (2...most).contains(words.count), let note = Notes.parse(words[0], middle: options.middleC), (lowest...highest).contains(note), let beat = Self.number(words[1]), beat >= 1, beat < length + 1 else { return nil }
        var one = next
        (one.note, one.at) = (note, beat - 1)
        if words.count > 2 {
            guard let long = Self.number(words[2]), long > 0 else { return nil }
            one.length = long
        }
        if words.count > 3 {
            guard let hard = Self.number(words[3]), hard >= 1, hard <= 127 else { return nil }
            one.velocity = whole(hard)
        }
        return one
    }

    /// "note-1 note-4: at +0.5, note -2, length 1, velocity 90". With a sign it is so much more or less, and without one it is that. Where one begins and how high it is can be said that way
    /// for one note only: several would be on top of each other. All notes that are named are changed, or none.
    private func change(_ text: String) -> Outcome {
        guard let colon = text.firstIndex(of: ":") else { return .badArguments }
        let ids = Self.pieces(String(text[..<colon])), parts = Self.pieces(String(text[text.index(after: colon)...]), ",")
        guard !ids.isEmpty else { return .badArguments }
        guard isThere(ids), let first = index(ids[0]).map({ all[$0] }) else { return .unknownOption }
        guard !parts.isEmpty else { return .badArguments }
        var from = all, by = Shift()
        func each(_ change: (inout RollNote) -> Void) { for at in from.indices where ids.contains(from[at].id) { change(&from[at]) } }
        for part in parts {
            let both = Self.pieces(part)
            guard both.count == 2 else { return .badArguments }
            let isMore = both[1].hasPrefix("+") || both[1].hasPrefix("-"), value = Self.number(both[1]), isWhole = value.map { $0 == $0.rounded() && abs($0) <= 127 } ?? false
            guard isMore || ids.count == 1 || both[0] != "at" && both[0] != "note" else { return .badArguments }
            switch both[0] {
            case "at":              // Beats count from 1, as in what is added
                guard let value, isMore || value >= 1 && value < length + 1 else { return .badArguments }
                by.at = isMore ? value : value - 1 - first.at
            case "note":
                if isMore {
                    guard isWhole, let value else { return .badArguments }
                    by.note = Int(value)
                } else {
                    guard let note = Notes.parse(both[1], middle: options.middleC), (lowest...highest).contains(note) else { return .badArguments }
                    by.note = note - first.note
                }
            case "length":
                guard let value, isMore || value > 0 else { return .badArguments }
                if isMore { by.length = value } else {
                    by.length = 0
                    each { $0.length = value }
                }
            case "velocity":
                guard isWhole, let value, isMore || value >= 1 else { return .badArguments }
                if isMore { by.velocity = Int(value) } else {
                    by.velocity = 0
                    each { $0.velocity = Int(value) }
                }
            default: return .badArguments
            }
        }
        beginEdit()
        shift(ids, from: from, by: by)
        if held == nil, all.contains(where: { $0.length <= 0 }) {       // It never removes one
            for at in all.indices where all[at].length <= 0 { all[at] = fit(all[at]) }
            tell()
        }
        settleEdit()
        return .done
    }

    /// What another program did is done, unless a hand has a note meanwhile: then it belongs to that.
    private func settleEdit() { if !isHeld { released() } }

    /// Goes to a note, changes some, adds one, splits them or takes them away.
    override public func operate(_ id: String, _ operation: ArxOperation) -> Outcome {
        guard id.hasPrefix(self.id) else { return .unknown }
        let ending = String(id.dropFirst(self.id.count))
        if ending.isEmpty { return choose(operation) }
        if options.tools, ending == "-zoom" || ending == "-zoom-notes" { return closer(ending == "-zoom-notes", operation) }
        if ["-add", "-remove"].contains(ending) || options.tools && ["-split", "-change"].contains(ending) {
            guard case .invoke(let given) = operation else { return .unsupported }
            let text = given ?? ""
            switch ending {
            case "-add":
                guard let one = text.isEmpty ? next : parse(text) else { return .badArguments }
                beginEdit()
                _ = add(one)
                tell()
                settleEdit()
                return .done
            case "-remove":
                let ids = options.tools ? Self.pieces(text) : text.isEmpty ? [] : [text]
                return ids.isEmpty ? .badArguments : removeNotes(ids) ? .done : .unknownOption
            case "-split":
                var ids = Self.pieces(text), at: Double?
                if ids.count > 2, ids[ids.count - 2] == "at" {
                    guard let beat = ids.last.flatMap(Self.number), beat >= 1 else { return .badArguments }
                    at = beat - 1
                    ids.removeLast(2)
                }
                guard !ids.isEmpty else { return .badArguments }
                let before = all.count
                return !split(ids, at: at) ? .unknownOption : all.count == before ? .noEffect : .done
            default: return change(text)
            }
        }
        guard !options.tools else { return .unknown }
        for index in all.indices {
            for part in noteParts where ending == "-" + all[index].id + part.ending { return change(index, part, operation) }
        }
        return .unknown
    }

    private func closer(_ notes: Bool, _ operation: ArxOperation) -> Outcome {
        let now = notes ? zoomNotes : zoom, to: Double
        switch operation {
        case .nudge(let delta):
            to = Self.closer.moved(now, by: delta)
            guard to != now else { return .noEffect }
        case .set, .go, .write:
            guard let asked = operation.asked(on: Self.closer) else { return .badArguments }
            to = asked
        default: return .unsupported
        }
        see(zoom: notes ? zoom : to, view: view, zoomNotes: notes ? to : zoomNotes, viewNotes: viewNotes)
        return .done
    }

    /// Leads to a note. To go there is all that selecting one does.
    private func choose(_ operation: ArxOperation) -> Outcome {
        let now = stage.flatMap { $0.focused === self && $0.focusedStop < all.count ? $0.focusedStop : nil }
        func lead(_ to: Int) -> Outcome {
            guard let stage, stage.onTop(self) else { return .noEffect }
            stage.turn(to: self, stop: to)
            changed()
            return .done
        }
        switch operation {
        case .select(let option):
            guard !all.isEmpty else { return .noEffect }
            guard let to = (option ?? "").isEmpty ? now : index(option ?? "") else { return .unknownOption }
            return lead(to)
        case .move(let delta):
            guard !all.isEmpty else { return .noEffect }
            let to = clamp(0, (now ?? -1) + clamp(-all.count, delta, all.count), all.count - 1)
            return to == now ? .noEffect : lead(to)
        case .focus(let index):
            guard let index, all.indices.contains(index) else { return .badArguments }
            return lead(index)
        default: return .unsupported
        }
    }

    private func change(_ index: Int, _ part: Part, _ operation: ArxOperation) -> Outcome {
        var one = all[index]
        switch operation {
        case .nudge(let delta): change(&one, part, by: delta)
        case .set(let value):
            guard value.isFinite else { return .badArguments }
            switch part {
            case .at: one.at = Measures.rounded(value, to: snap)
            case .pitch: one.note = whole(Measures.rounded(value, to: 1))
            case .length: one.length = Measures.rounded(value, to: snap)
            case .velocity: one.velocity = whole(Measures.rounded(value, to: 1))
            }
        case .go, .write: return .badArguments
        default: return .unsupported
        }
        beginEdit()
        let did = put(index, one, mayBeNothing: false)
        settleEdit()                                    // In their order again
        if case .nudge = operation, !did { return .noEffect }
        return .done
    }

    /// Each of its notes, and which of them are selected.
    override public var reads: String {
        ArxWords.labelAndValue(label: called, value: all.isEmpty ? ArxWords.noPoints : ArxWords.sentences(all.map { ArxWords.joined([words($0), isSelected($0.id) ? ArxWords.rollSelected : ""]) }))
    }
    /// Across from its label.
    var aside: String {
        guard let at = markedStop, all.indices.contains(at) else {
            if selected.count > 1 { return ArxWords.rollNSelected(n: String(selected.count)) }
            return markedStop != nil ? tool.map(word) ?? "" : ""           // A picture alone doesn't say it, and on a tiny screen less than elsewhere
        }
        let one = all[at]
        guard one.length > 0 else { return ArxWords.remove }
        guard looksHeld, part != 1 else { return NoteWords.name(one.note, options.middleC, flats: options.flats) }
        return part == 0 ? ArxWords.rollAt(n: Words.number(one.at + 1, step: snap)) : part == 2 ? ArxWords.rollLength(n: Words.number(one.length, step: snap)) : ArxWords.rollVelocity(n: String(one.velocity))
    }
    /// What a new one would be, for its button.
    var addStop: Int { all.count }
    override func view(_ content: AnyView?) -> AnyView { AnyView(PianoRollFace(model: self)) }
}
