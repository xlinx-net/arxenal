#if os(macOS)
import AppKit
import SwiftUI
import Testing
@testable import Arxenal

/// Draws every component in every skin into a directory, to look at next to the pictures of the LVGL kit:
///
///     ARXENAL_PICTURES=/some/directory swift test --filter PictureTests
@MainActor @Suite("Pictures", .enabled(if: ProcessInfo.processInfo.environment["ARXENAL_PICTURES"] != nil)) struct PictureTests {
    @Test func everyComponentInEverySkin() async throws {
        let environment = ProcessInfo.processInfo.environment
        let directory = URL(filePath: environment["ARXENAL_PICTURES"] ?? "")
        let only = environment["ARXENAL_ONLY"]?.split(separator: ",").map(String.init)
        let sizes: [(name: String, size: CGSize, shape: ScreenShape)] = [
            ("phone", CGSize(width: 390, height: Double(environment["ARXENAL_HIGH"] ?? "") ?? 480), .rectangle), ("round", CGSize(width: 340, height: 340), .round),
            ("watch", CGSize(width: 198, height: 242), .rectangle), ("tiny", CGSize(width: 126, height: 64), .rectangle),
            ("tinyround", CGSize(width: 100, height: 100), .round)
        ]
        for name in ["form", "synth", "own_words", "own_scene"] + Specimen.groups.flatMap(\.components) where only?.contains(name) != false {
            for screen in sizes where environment["ARXENAL_SCREEN"].map({ $0 == screen.name }) ?? true {
                for skin in Skin.all {
                    let shown = Shown(size: screen.size, shape: screen.shape, skin: skin) { Specimen(name) }
                    try await shown.use(name)
                    try shown.picture().write(to: directory.appending(path: "\(name).\(screen.name).\(skin.id).png"))
                }
            }
        }
    }
}

/// What an app would show to somebody who wants to see them all.
@MainActor @Suite struct GalleryTests {
    @Test func theGalleryHasEveryComponent() async throws {
        #expect(Specimen.groups.flatMap(\.components).sorted() == Factory.names.sorted())
        let host = NSHostingView(rootView: Gallery().frame(width: 390, height: 700).transaction { $0.disablesAnimations = true })
        host.frame = CGRect(x: 0, y: 0, width: 390, height: 700)
        let window = UnseenWindow(host)
        for _ in 0..<8 {
            host.layoutSubtreeIfNeeded()
            try await Task.sleep(for: .milliseconds(15))
        }
        let image = try #require(host.bitmapImageRepForCachingDisplay(in: host.bounds))
        host.cacheDisplay(in: host.bounds, to: image)
        if let directory = ProcessInfo.processInfo.environment["ARXENAL_PICTURES"] {
            try image.representation(using: .png, properties: [:])?.write(to: URL(filePath: directory).appending(path: "gallery.png"))
        }
    }
}

/// The synthesizer of the gallery is the page of the catalogue, but written as an app writes it.
@MainActor @Suite struct SynthTests {
    @Test func itOffersWhatTheCatalogueSays() async throws {
        let page = try #require(try Catalogue.pages().first { $0["name"] == "synth" }), wanted = try #require(page["affordances"]?["affordances"]?.list)
        let shown = Shown(size: CGSize(width: 466, height: 900)) { Specimen("synth") }
        try await shown.until("it is there") { shown.stage.component("keys") != nil }
        let ours = try #require(shown.stage.registry.document(.init(app: "synth", title: "Synth"))["affordances"]?.list)
        #expect(ours.map { $0["id"]?.text } == wanted.map { $0["id"]?.text })
        for (one, other) in zip(ours, wanted) { #expect(json(one) == json(other)) }
        // What belongs together is
        #expect(shown.stage.registry.operate("osc-1-shape", .set(1)) == .done)
        try await shown.until("the picture follows the dial") { (shown.stage.component("osc-1-wave") as? WaveformModel)?.options.shape == .triangle }
        #expect(shown.stage.registry.operate("scale", .invoke(option: "C lydian")) == .done)
        try await shown.until("the keys show the scale") { (shown.stage.component("keys") as? KeysModel)?.options.highlight.sorted() == [0, 2, 4, 6, 7, 9, 11] }
    }
}

/// A stage that is really drawn, in a window that nobody sees.
@MainActor final class Shown {
    let stage: Stage
    let window: UnseenWindow
    private let host: NSView

    init(size: CGSize, shape: ScreenShape = .rectangle, skin: Skin = .graphite, @ViewBuilder content: () -> some View) {
        stage = Stage(skin: skin)
        // Nothing moves in a window that isn't on a screen, so it has to be there at once
        host = NSHostingView(rootView: StageView(stage, shape: shape, content: content)
            .frame(width: size.width, height: size.height)
            .transaction { $0.disablesAnimations = true }
            // The test says whether motion is reduced, and not the computer that it runs on: a machine that has it
            // switched on would hold the words still, and what moves could never be tested there
            .environment(\._accessibilityReduceMotion, false))
        host.frame = CGRect(origin: .zero, size: size)
        window = UnseenWindow(host)
        host.layoutSubtreeIfNeeded()
    }

    /// Waits until something is so, and draws in between.
    func until(_ what: String, _ so: () -> Bool) async throws {
        for _ in 0..<400 {
            if so() { return }
            host.layoutSubtreeIfNeeded()
            try await Task.sleep(for: .milliseconds(5))
        }
        Issue.record("It never came that \(what). It has \(stage.registry.list().map(\.id))")
    }

    /// Lets what moves come to rest, for a picture.
    func settle() async throws {
        for _ in 0..<8 {
            host.layoutSubtreeIfNeeded()
            try await Task.sleep(for: .milliseconds(15))
        }
    }

    /// Does what the pictures of the LVGL kit show, such as a slider that is held.
    func use(_ name: String) async throws {
        try await until("the component is there") { !stage.all.isEmpty }
        let sound = ["fader": ("main", 0), "cell_grid": ("matrix", 4), "envelope": ("filter", 1), "waveform": ("sample", 1), "keys": ("keys", 5), "step_sequencer": ("accent", 3), "piano_roll": ("bass", 2),
                     "clip_grid": ("set", 1), "scale_chooser": ("scale-mode", 0), "mixer_strip": ("drums-level", 0), "stereo_meter": ("out", 0), "note_field": ("lowest", 1), "midi_monitor": ("in", 0)]
        if let held = sound[name], let one = stage.component(held.0) {
            stage.turn(to: one, stop: held.1)
            try await settle()
            if !["keys", "clip_grid", "stereo_meter"].contains(name) { stage.press() }
            return try await settle()
        }
        switch name {
        case "mpe_keys":
            guard let keys = stage.component("keybed") as? MpeKeysModel else { return }
            keys.fingerDown(SurfaceFinger(id: 1, x: 0.1, y: 0.3, pressure: 0.9))
            keys.fingerDown(SurfaceFinger(id: 2, x: 0.37, y: 0.3, pressure: 0.4))
            keys.fingerMove(SurfaceFinger(id: 2, x: 0.6, y: 0.45, pressure: 0.4))
            keys.fingerDown(SurfaceFinger(id: 3, x: 0.84, y: 0.2))              // Nobody knows how hard
        case "xyz_surface":
            guard let pads = stage.component("pads") as? XyzSurfaceModel else { return }
            pads.fingerDown(SurfaceFinger(id: 1, x: 0.12, y: 0.75, pressure: 0.8))
            pads.fingerDown(SurfaceFinger(id: 2, x: 0.62, y: 0.25))
        case "xy_field": if let one = stage.component("timbre") { stage.focus(one, hold: true) }
        case "card_hand": if let one = stage.component("hand") { stage.turn(to: one, stop: 2) }
        case "card_pile": if let one = stage.component("stock") { stage.turn(to: one) }
        case "button": stage.turn(to: stage.component("start-the-timer") ?? stage.all[0])
        case "toggle": stage.turn(to: stage.component("night-light") ?? stage.all[0])
        case "radio": stage.turn(to: stage.component("size") ?? stage.all[0], stop: 2)
        case "radial": stage.turn(to: stage.component("mode") ?? stage.all[0], stop: 1)
        case "row": stage.turn(to: stage.component("porch") ?? stage.all[0])
        case "slider", "range_slider", "time_picker":
            if let one = stage.component(["slider": "volume", "range_slider": "comfort"][name] ?? "wake-up") { stage.focus(one, hold: true) }
        case "ipv4_field", "ipv6_field", "cidr_field", "port_field", "mac_field", "hex_field", "code_field", "color_field", "channels", "text_field", "host_field", "color_picker", "secret_field":
            let held = ["ipv4_field": ("address", 2), "ipv6_field": ("address", 5), "cidr_field": ("route", 3), "port_field": ("port", 1), "mac_field": ("device", 2), "hex_field": ("key", 6),
                        "code_field": ("pairing-code", 2), "color_field": ("accent", 2), "channels": ("accent", 1), "text_field": ("room", 3), "host_field": ("broker", 1), "color_picker": (ProcessInfo.processInfo.environment["ARXENAL_ONE"] ?? "accent", 0),
                        "secret_field": ("password", 2)][name]
            if let held, let one = stage.component(held.0) {
                stage.turn(to: one, stop: held.1)
                try await settle()
                stage.press()
            }
        case "date_field", "date_range", "duration_field", "line_chart", "stepper", "slide_to_confirm", "read_first", "gradient_field", "log_view", "code_block":
            let held = ["date_field": ("departure", 1), "date_range": ("away", 3), "duration_field": ("nap", 1), "line_chart": ("outside", 0), "stepper": ("oven", 0), "slide_to_confirm": ("cast-off", 0),
                        "read_first": ("before-you-sail", 0), "gradient_field": ("evening", 2), "log_view": ("engine", 0), "code_block": ("source", 0)][name]
            if let held, let one = stage.component(held.0) {
                stage.turn(to: one, stop: held.1)
                try await settle()
                stage.press()
                if name == "stepper" { stage.press() }
                if name == "slide_to_confirm" { stage.turn(5) }
                if name == "read_first" { stage.turn(1) }
                if name == "log_view" {
                    stage.turn(-1)
                    stage.registry.operate("one-more", .invoke())
                }
            }
        case "hold_to_confirm":
            if let one = stage.component("send-it") { stage.tap(one) }
            if let one = stage.component("delete-the-log") { stage.pushByHand(one) }
            try await Task.sleep(for: .milliseconds(600))
        case "tree": if let one = stage.component("folders") { stage.turn(to: one, stop: 1) }
        case "transfer_list": if let one = stage.component("playlist") { stage.turn(to: one, stop: 1) }
        case "tag_field": if let one = stage.component("genres") { stage.turn(to: one, stop: 1) }
        case "pin_pad":
            if let one = stage.component("front-door") as? PinPadModel {
                one.wrong()
                if ProcessInfo.processInfo.environment["ARXENAL_ONE"] != nil { for stop in [4, 1] { one.activate(stop) } }
            }
        case "swatches": if let one = stage.component("paint") { stage.turn(to: one, stop: 3) }
        case "color_well": if let one = stage.component("accent") { stage.turn(to: one) }
        case "keypad": for key in ["5", "2"] { stage.registry.operate("enter-the-code", .select(option: key)) }
        case "pad", "reorder_list", "pager", "bottom_bar", "weekdays", "date_picker", "altimeter", "compass", "scale":
            let on = ["pad": ("camera", 0), "reorder_list": ("sources", 1), "pager": ("pager", 0), "bottom_bar": ("go-to", 2), "weekdays": ("alarm", 2), "date_picker": ("departure-month", 0),
                      "altimeter": ("height-reference", 0), "compass": ("course-calibrate", 0), "scale": ("flour-tare", 0)][name]
            if let on, let one = stage.component(on.0) {
                stage.turn(to: one, stop: on.1)
                try await settle()
                if one.holds { stage.press() }
            }
        case "dialog", "sheet", "popover", "chooser", "drawer", "toast", "hint":
            let id = ["dialog": "delete", "sheet": "lamp", "popover": "volume", "chooser": "go-to", "drawer": "places", "toast": "archive", "hint": "like"][name] ?? ""
            #expect(stage.registry.operate(id, .invoke()) == .done)
        default: break
        }
        // The sheet that a field or a well opens
        if ProcessInfo.processInfo.environment["ARXENAL_OPEN"] != nil {
            stage.letGo()
            for one in stage.all {
                if let field = one as? TextFieldModel { field.type() } else if let field = one as? SecretFieldModel { field.type() } else if let well = one as? ColorWellModel { well.open() } else if let box = one as? ComboBoxModel { box.open() } else if let field = one as? GradientFieldModel { field.open(2) }
                if stage.isCovered { break }
            }
        }
        try await settle()
    }

    func picture() throws -> Data {
        let image = try #require(host.bitmapImageRepForCachingDisplay(in: host.bounds))
        host.cacheDisplay(in: host.bounds, to: image)
        return try #require(image.representation(using: .png, properties: [:]))
    }
}
#endif
