import ArxenalMath
import SwiftUI

/// What the gallery shows of what music and sound need.
struct SoundSample: View {
    @Environment(\.arxTheme) private var theme
    let name: String

    var body: some View {
        switch name {
        case "fader", "cell", "cell_grid": values
        case "envelope", "waveform", "scope", "spectrum": shapes
        case "mixer_strip", "stereo_meter", "transport": mixing
        default: playing
        }
    }

    @ViewBuilder private var values: some View {
        switch name {
        case "fader":
            ArxFlow(gap: 28) {
                ArxFader(FaderOptions(label: "Main", value: -6, min: -60, max: 6, step: 0.1, unit: "dB", ruler: true, marks: [RangeMark(value: 0, word: "0")], scale: FittedScale.levels(min: -60, max: 6), defaultValue: 0))
                ArxFader(FaderOptions(label: "Bend", value: 0, min: -2, max: 2, step: 0.01, unit: "st", tone: .success, fill: .zero, sprung: true))
                ArxFader(FaderOptions(label: "Send", value: 70, unit: "%", tone: .neutral, pickup: 25))
            }
        case "cell":
            ArxFlow {
                ArxCell(CellOptions(label: "Kick", on: true, amount: 0.8))
                ArxCell(CellOptions(label: "Snare", amount: 0.4, tone: .warning))
                ArxCell(CellOptions(label: "Pan", on: true, amount: -0.5, twoSided: true, tone: .success))
                ArxCell(CellOptions(label: "Off"))
                ArxCell(CellOptions(label: "Verse", width: theme.tiny ? .natural : .points(120), height: theme.tiny ? 0 : 56, momentary: true, onPress: {}))
            }
        default:
            ArxCellGrid(CellGridOptions(label: "Matrix", rows: ["LFO", "Env", "Wheel"], columns: ["Pitch", "Cut", "Pan"],
                                        cells: [GridCell(row: "lfo", column: "pitch", on: true, amount: 0.1), GridCell(row: "env", column: "cut", on: true, amount: 0.7), GridCell(row: "wheel", column: "cut", amount: -0.4)], twoSided: true))
        }
    }

    private static let wave = (0..<600).map { index in
        let at = Double(index) / 600
        return sin(at * 180) * exp(-3 * at) * (0.7 + 0.3 * sin(at * 37))
    }

    private static func falling(from top: Double, by each: Double, swing: Double) -> [Double] {
        (0..<64).map { index in
            let at = Double(index)
            return top - at * each + swing * sin(at / 3)
        }
    }

    @ViewBuilder private var shapes: some View {
        switch name {
        case "envelope":
            ArxEnvelope(EnvelopeOptions(label: "Loudness", stages: .adsr))
            ArxEnvelope(EnvelopeOptions(label: "Filter", stages: [EnvelopeStage(id: "attack", time: 60, level: 1, fixed: true, curve: 0.6), EnvelopeStage(id: "decay", time: 900, level: 0, fixed: true, curve: 0.6)], curves: true, tone: .success))
        case "waveform":
            ArxWaveform(WaveformOptions(label: "Sample", samples: Self.wave, start: 4, end: 90, loopFrom: 30, loopTo: 70, playhead: 42))
            ArxWaveform(shape: .saw, turns: 2, tone: .warning, height: 80)
        case "scope": ArxScope(label: "Out", samples: WaveShape.sine.samples(400, turns: 3.4), trigger: 0)
        default: ArxSpectrum(label: "Out", levels: Self.falling(from: -14, by: 0.9, swing: 9), peaks: Self.falling(from: -7, by: 0.8, swing: 6))
        }
    }

    @ViewBuilder private var playing: some View {
        switch name {
        case "keys": KeysSample()
        case "step_sequencer":
            ArxStepSequencer(StepSequencerOptions(label: "Beat", rows: ["Kick", "Snare", "Hat"], on: [1, 5, 9, 13].map { SequencerStep(row: "kick", step: $0) } + [5, 13].map { SequencerStep(row: "snare", step: $0) } + [3, 7, 11, 15].map { SequencerStep(row: "hat", step: $0) },
                                                  playhead: 5, onLength: { _ in }))
            ArxStepSequencer(StepSequencerOptions(label: "Accent", steps: 8, on: [SequencerStep(step: 1), SequencerStep(step: 4, amount: 0.5), SequencerStep(step: 7, amount: 0.25)], amounts: true, tone: .success))
        case "piano_roll":
            ArxPianoRoll(PianoRollOptions(label: "Bass", notes: [RollNote(note: 48, at: 0, length: 1), RollNote(note: 55, at: 1.5, length: 0.5, velocity: 60), RollNote(note: 60, at: 3, length: 1.5), RollNote(note: 58, at: 6, length: 2)], playhead: 2.2))
            ArxPianoRoll(PianoRollOptions(label: "Lead", notes: [RollNote(id: "a", note: 60, at: 0, velocity: 90), RollNote(id: "b", note: 63, at: 1, length: 0.5, velocity: 60), RollNote(id: "c", note: 67, at: 1.5, velocity: 120), RollNote(id: "d", note: 65, at: 2.5, length: 0.5, velocity: 70),
                                                                 RollNote(id: "e", note: 70, at: 3), RollNote(id: "f", note: 58, at: 2, velocity: 40)],
                                          length: 8, playhead: 1.8, loopFrom: 1, loopTo: 3, zoom: 2, zoomNotes: 1.5, viewNotes: 56, selected: ["b", "c", "d"], velocities: true, tools: true, height: theme.tiny ? 0 : 150))
        case "clip_grid":
            ArxClipGrid(label: "Set", tracks: ["Drums", "Bass", "Keys"], scenes: ["Intro", "Verse", "Drop"],
                        clips: [Clip(track: "drums", scene: "intro", name: "Break", state: .playing), Clip(track: "bass", scene: "intro", name: "Low", state: .queued), Clip(track: "drums", scene: "verse", name: "Beat"),
                                Clip(track: "keys", scene: "verse", name: "Pad", state: .recording), Clip(track: "bass", scene: "drop", name: "Slide", color: 0xFF9F0A)], onScene: { _ in }, onStop: { _ in })
        case "scale_chooser": ArxScaleChooser(ScaleChooserOptions(label: "Scale", root: 9, mode: "minor"))
        case "note_field":
            ArxNoteField(NoteFieldOptions(label: "Lowest", value: 36))
            ArxNoteField(NoteFieldOptions(label: "Highest", value: 96, max: 84))
        default:
            ArxMidiMonitor(label: "In", events: [
                MIDIEvent(kind: .noteOn, channel: 1, number: 60, value: 96, at: "12:04:05"), MIDIEvent(kind: .control, channel: 1, number: 74, value: 31), MIDIEvent(kind: .noteOff, channel: 1, number: 60),
                MIDIEvent(kind: .bend, channel: 2, value: -512), MIDIEvent(kind: .sysex, value: 12)
            ])
        }
    }

    @ViewBuilder private var mixing: some View {
        switch name {
        case "mixer_strip":
            ArxFlow(gap: 20) {
                ArxMixerStrip(MixerStripOptions(label: "Drums", level: -6, pan: -20, mute: true, left: -9, right: -12, peakLeft: -4, clipLeft: true, onLevel: { _ in }, onPan: { _ in }, onMute: { _ in }, onSolo: { _ in }, onArm: { _ in }))
                ArxMixerStrip(MixerStripOptions(label: "Bass", level: 0, solo: true, left: -14, right: -15, tone: .success, onLevel: { _ in }, onPan: { _ in }, onMute: { _ in }, onSolo: { _ in }, onArm: { _ in }))
            }
        case "stereo_meter":
            ArxStereoMeter(label: "Out", left: -9, right: -11, peakLeft: -4, peakRight: 1, clipRight: true, correlation: 0.7, onClear: {})
            ArxStereoMeter(label: "Compressor", left: -7, min: -24, max: 0, hangs: true)
        default:
            ArxTransport(TransportOptions(playing: true, onPrevious: {}, onNext: {}))
            ArxTransport(TransportOptions(id: "song", onStop: {}, loop: true, onRecord: { _ in }, onLoop: { _ in }, onMetronome: { _ in }, tempo: 124, onTempo: { _ in }, position: 4440, loopFrom: 0, loopTo: 7680, onLoopEnds: { _, _ in }))
        }
    }
}

/// Keys, and what an app hears of them.
private struct KeysSample: View {
    @State private var sounding: Set<Int> = []
    @State private var most = 0

    var body: some View {
        ArxKeys(KeysOptions(label: "Keys", held: [60, 64, 67], highlight: [0, 2, 4, 5, 7, 9, 11], onNote: { note, _, on in
            if on { sounding.insert(note) } else { sounding.remove(note) }
            most = max(most, sounding.count)
        }))
        ArxKeyValues(rows: [KeyValue(label: "Sounding", value: String(sounding.count)), KeyValue(label: "Most at once", value: String(most))])
    }
}

/// A synthesizer: what the catalogue calls `synth`, with everything on it bound to one another where it belongs together.
struct SynthSample: View {
    private struct Oscillator {
        var shape: Double
        var tune: Double
        var level: Double
        var pan: Double
        var wave: WaveShape { [.sine, .triangle, .saw, .square][clamp(0, whole(shape), 3)] }
    }

    @State private var first = Oscillator(shape: 2, tune: 0, level: -6, pan: -15)
    @State private var second = Oscillator(shape: 3, tune: -12, level: -12, pan: 15)
    @State private var root = 9
    @State private var mode = "minor"
    @State private var scale = [9, 11, 0, 2, 4, 5, 7]

    var body: some View {
        ArxPage(title: "Synth") {
            ArxTransport(TransportOptions(id: "song", playing: true, onPlay: { _ in }, onStop: {}, loop: true, onRecord: { _ in }, onLoop: { _ in }, onMetronome: { _ in }, tempo: 112, onTempo: { _ in }, position: 4440, loopFrom: 0,
                                          loopTo: 7680, onLoopEnds: { _, _ in }))
            ArxSection(label: "Oscillators")
            oscillator("Osc 1", "osc-1", $first)
            oscillator("Osc 2", "osc-2", $second)
            ArxSection(label: "Filter")
            ArxSlider(SliderOptions(label: "Cutoff", value: 1200, min: 20, max: 20000, unit: "Hz", onChange: { _ in }, marks: [RangeMark(value: 100, word: "100"), RangeMark(value: 1000, word: "1k"), RangeMark(value: 10000, word: "10k")],
                                    scale: .log, defaultValue: 1000))
            ArxSlider(SliderOptions(label: "Resonance", value: 30, unit: "%", onChange: { _ in }, defaultValue: 0))
            ArxEnvelope(EnvelopeOptions(label: "Filter envelope", stages: stages(5, 400, 0.3, 600), onChange: { _, _, _ in }))
            ArxEnvelope(EnvelopeOptions(label: "Loudness", stages: stages(12, 250, 0.8, 350), tone: .success, onChange: { _, _, _ in }))
            ArxSection(label: "LFO")
            ArxWaveform(label: "LFO", shape: .triangle, turns: 2, playhead: 30, height: 80)
            ArxSlider(SliderOptions(label: "Rate", value: 2, min: 0.1, max: 20, step: 0.1, unit: "Hz", onChange: { _ in }, scale: .log))
            ArxCellGrid(CellGridOptions(label: "Matrix", rows: ["LFO", "Env", "Wheel"], columns: ["Pitch", "Cut", "Pan"],
                                        cells: [GridCell(row: "lfo", column: "pitch", on: true, amount: 0.1), GridCell(row: "env", column: "cut", on: true, amount: 0.7), GridCell(row: "wheel", column: "cut", amount: -0.4)],
                                        twoSided: true, onChange: { _, _, _ in }, onAmount: { _, _, _ in }))
            ArxSection(label: "Mixer")
            ArxFlow(gap: 20) {
                strip("Osc 1", "mix-1", $first, left: -14, right: -18)
                strip("Osc 2", "mix-2", $second, left: -24, right: -20)
            }
            ArxStereoMeter(label: "Out", left: -9, right: -11, peakLeft: -4, peakRight: -6, correlation: 0.8, onClear: {})
            ArxSection(label: "Playing")
            ArxScaleChooser(label: "Scale", root: root, mode: mode, onChange: { root, mode in
                (self.root, self.mode) = (root, mode)
                scale = ScaleMode(rawValue: mode)?.notes(from: root) ?? []
            })
            ArxFader(FaderOptions(label: "Bend", min: -2, max: 2, step: 0.01, unit: "st", length: 140, fill: .zero, sprung: true, onChange: { _ in }, marks: [RangeMark(value: 0)]))
            ArxKeys(label: "Keys", held: [57, 60, 64], highlight: scale, onNote: { _, _, _ in }, onOctave: { _ in })
        }
    }

    private func stages(_ attack: Double, _ decay: Double, _ sustain: Double, _ release: Double) -> [EnvelopeStage] {
        [EnvelopeStage(id: "attack", time: attack, level: 1, fixed: true), EnvelopeStage(id: "decay", time: decay), EnvelopeStage(id: "sustain", level: sustain), EnvelopeStage(id: "release", time: release, level: 0, fixed: true)]
    }

    private func oscillator(_ name: String, _ id: String, _ one: Binding<Oscillator>) -> some View {
        ArxCard(title: name) {
            ArxWaveform(id: id + "-wave", shape: one.wrappedValue.wave, height: 70)
            ArxDial(label: "Shape", id: id + "-shape", value: one.wrappedValue.shape, max: 3, size: 130, endless: true, fill: .none, onChange: { one.wrappedValue.shape = $0 },
                    marks: [0, 1, 2, 3].map { RangeMark(value: $0) }, says: { ["Sine", "Triangle", "Saw", "Square"][clamp(0, whole($0), 3)] })
            ArxSlider(label: "Tune", id: id + "-tune", value: one.wrappedValue.tune, min: -24, max: 24, unit: "st", onChange: { one.wrappedValue.tune = $0 },
                      marks: [RangeMark(value: -12), RangeMark(value: 0, word: "0"), RangeMark(value: 12)], defaultValue: 0)
        }
    }

    private func strip(_ name: String, _ id: String, _ one: Binding<Oscillator>, left: Double, right: Double) -> some View {
        ArxMixerStrip(label: name, id: id, level: one.wrappedValue.level, pan: one.wrappedValue.pan, left: left, right: right, onLevel: { one.wrappedValue.level = $0 }, onPan: { one.wrappedValue.pan = $0 }, onMute: { _ in }, onSolo: { _ in })
    }
}
