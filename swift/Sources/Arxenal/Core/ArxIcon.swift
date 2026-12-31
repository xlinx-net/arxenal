import SwiftUI

/// An icon by the name it has in the kit on every platform. On Apple's it is drawn as an SF Symbol.
public struct ArxIcon: Hashable, Sendable {
    /// Its name in the kit, or that of the symbol if it isn't one of the kit's.
    public let name: String
    /// The SF Symbol that is drawn.
    public let symbol: String

    init(_ name: String, _ symbol: String) {
        self.name = name
        self.symbol = symbol
    }

    /// Any other SF Symbol.
    public init(systemName: String) {
        self.init(systemName, systemName)
    }

    /// One of the kit's icons by its name, or nothing if there is none.
    public init?(named name: String) {
        guard let found = Self.all.first(where: { $0.name == name }) else { return nil }
        self = found
    }

    /// The icon for: play.
    public static let play = Self("play", "play.fill")
    /// The icon for: pause.
    public static let pause = Self("pause", "pause.fill")
    /// The icon for: stop.
    public static let stop = Self("stop", "stop.fill")
    /// The icon for: next.
    public static let next = Self("next", "forward.end.fill")
    /// The icon for: previous.
    public static let previous = Self("previous", "backward.end.fill")
    /// The icon for: plus.
    public static let plus = Self("plus", "plus")
    /// The icon for: minus.
    public static let minus = Self("minus", "minus")
    /// The icon for: check.
    public static let check = Self("check", "checkmark")
    /// The icon for: cross.
    public static let cross = Self("cross", "xmark")
    /// The icon for: chevron right.
    public static let chevronRight = Self("chevron_right", "chevron.right")
    /// The icon for: chevron left.
    public static let chevronLeft = Self("chevron_left", "chevron.left")
    /// The icon for: chevron down.
    public static let chevronDown = Self("chevron_down", "chevron.down")
    /// The icon for: chevron up.
    public static let chevronUp = Self("chevron_up", "chevron.up")
    /// The icon for: arrow left.
    public static let arrowLeft = Self("arrow_left", "arrow.left")
    /// The icon for: arrow right.
    public static let arrowRight = Self("arrow_right", "arrow.right")
    /// The icon for: menu.
    public static let menu = Self("menu", "line.3.horizontal")
    /// The icon for: more.
    public static let more = Self("more", "ellipsis")
    /// The icon for: search.
    public static let search = Self("search", "magnifyingglass")
    /// The icon for: heart.
    public static let heart = Self("heart", "heart")
    /// The icon for: star.
    public static let star = Self("star", "star")
    /// The icon for: sun.
    public static let sun = Self("sun", "sun.max")
    /// The icon for: moon.
    public static let moon = Self("moon", "moon")
    /// The icon for: bulb.
    public static let bulb = Self("bulb", "lightbulb")
    /// The icon for: lock.
    public static let lock = Self("lock", "lock")
    /// The icon for: bell.
    public static let bell = Self("bell", "bell")
    /// The icon for: mic.
    public static let mic = Self("mic", "mic")
    /// The icon for: speaker.
    public static let speaker = Self("speaker", "speaker.wave.2")
    /// The icon for: mute.
    public static let mute = Self("mute", "speaker.slash")
    /// The icon for: clock.
    public static let clock = Self("clock", "clock")
    /// The icon for: calendar.
    public static let calendar = Self("calendar", "calendar")
    /// The icon for: wifi.
    public static let wifi = Self("wifi", "wifi")
    /// The icon for: battery.
    public static let battery = Self("battery", "battery.50percent")
    /// The icon for: drop.
    public static let drop = Self("drop", "drop")
    /// The icon for: flame.
    public static let flame = Self("flame", "flame")
    /// The icon for: home.
    public static let home = Self("home", "house")
    /// The icon for: person.
    public static let person = Self("person", "person")
    /// The icon for: music.
    public static let music = Self("music", "music.note")
    /// The icon for: settings.
    public static let settings = Self("settings", "slider.horizontal.3")
    /// The icon for: trash.
    public static let trash = Self("trash", "trash")
    /// The icon for: info.
    public static let info = Self("info", "info.circle")
    /// The icon for: warning.
    public static let warning = Self("warning", "exclamationmark.triangle")
    /// The icon for: power.
    public static let power = Self("power", "power")
    /// The icon for: refresh.
    public static let refresh = Self("refresh", "arrow.clockwise")
    /// The icon for: grid.
    public static let grid = Self("grid", "square.grid.2x2")
    /// The icon for: edit.
    public static let edit = Self("edit", "pencil")
    /// The icon for: share.
    public static let share = Self("share", "square.and.arrow.up")
    /// The icon for: backspace.
    public static let backspace = Self("backspace", "delete.left")
    /// The icon for: repeat.
    public static let `repeat` = Self("repeat", "repeat")
    /// The icon for: shuffle.
    public static let shuffle = Self("shuffle", "shuffle")
    /// The icon for: snow.
    public static let snow = Self("snow", "snowflake")
    /// The icon for: eye.
    public static let eye = Self("eye", "eye")
    /// The icon for: bolt.
    public static let bolt = Self("bolt", "bolt.fill")
    /// The icon for: record.
    public static let record = Self("record", "record.circle")
    /// The icon for: metronome.
    public static let metronome = Self("metronome", "metronome")
    /// The icon for: split.
    public static let split = Self("split", "square.split.2x1")
    /// The icon for: several.
    public static let several = Self("several", "checkmark.rectangle.stack")

    /// All icons of the kit.
    public static let all: [ArxIcon] = [
        play, pause, stop, next, previous, plus, minus, check, cross, chevronRight, chevronLeft, chevronDown, chevronUp,
        arrowLeft, arrowRight, menu, more, search, heart, star, sun, moon, bulb, lock, bell, mic, speaker, mute, clock,
        calendar, wifi, battery, drop, flame, home, person, music, settings, trash, info, warning, power, refresh, grid,
        edit, share, backspace, `repeat`, shuffle, snow, eye, bolt, record, metronome, split, several
    ]

    /// What fits a tone, for alerts and toasts.
    static func of(_ tone: Tone) -> ArxIcon {
        switch tone {
        case .success: check
        case .warning, .danger: warning
        default: info
        }
    }
}
