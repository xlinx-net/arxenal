// Written by Scripts/generate.py from the catalogue. Change that and run it again, never this file.

/// The sizes of the catalogue, in pixels of a screen of so many. Those for tiny screens are as they are.
enum Sizes {
    static let designedFor = 466.0
    static let control = Three(small: 48, medium: 64, large: 84)
    static let icon = Three(small: 26, medium: 34, large: 46)
    static let tinyIcon = Three(small: 9, medium: 11, large: 16)
    static let tinyControlBeyondRow = Three(small: -2, medium: 0, large: 6)
    static let gap = 12.0
    static let pad = 22.0
    static let thumb = 36.0
    static let roundColumn = 0.76
    static let tinyBelow = 128.0
    static let focusGap = 3.0
    static let focusWidth = 3.0
    static let focusWidthHeld = 6.0
    static let wordsGap = 14.0
    static let tinyRowShare = 0.25
    static let tinyRowLeast = 12.0
    static let tinyRowMost = 20.0
    static let tinyGap = 3.0
    static let tinyPad = 4.0
    static let tinyThumb = 9.0
    static let tinyBesideColumn = 4.0
    static let tinyWordsGap = 4.0
    static let tinyTrackWidth = 5.0
    static let tinyText = 8.0
    static let tinyCapitals = 7.0
    static let tinyBorder = 1.0
    static let tinyFocusGap = 1.0
    static let tinyFocusWidth = 1.0
    static let tinyFocusWidthHeld = 1.0
    /// A value without spaces goes on in the next line after one of these.
    static let breaksAfter = ":./-,;"
    static let smallText = 20.0
    static let textText = 26.0
    static let titleText = 34.0
    static let displayText = 64.0

    // The parts of components, by component or by what several share
    static let switchWidth = PartSize(pixels: 76, tiny: 17, andCapitals: false)
    static let switchHeight = PartSize(pixels: 42, tiny: 9, andCapitals: false)
    static let markSide = PartSize(pixels: 30, tiny: 9, andCapitals: false)
    static let sliderHead = PartSize(pixels: 42, tiny: 4, andCapitals: true)
    static let faderLength = PartSize(pixels: 240, tiny: 40, andCapitals: false)
    static let faderCapWidth = PartSize(pixels: 56, tiny: 11, andCapitals: false)
    static let faderCapHeight = PartSize(pixels: 28, tiny: 5, andCapitals: false)
    static let cellSide = PartSize(pixels: 84, tiny: 17, andCapitals: false)
    static let cellInAGrid = PartSize(pixels: 64, tiny: 9, andCapitals: false)
    static let cellGap = PartSize(pixels: 8, tiny: 1, andCapitals: false)
    static let ratingStar = PartSize(pixels: 56, tiny: 13, andCapitals: false)
    static let fieldHead = PartSize(pixels: 38, tiny: 4, andCapitals: true)
    static let fieldRow = PartSize(pixels: 42, tiny: 4, andCapitals: true)
    static let fieldBoxIsRowsAnd = PartSize(pixels: 14, tiny: 0, andCapitals: false)
    static let fieldPad = PartSize(pixels: 8, tiny: 0, andCapitals: false)
    static let fieldBesideAPart = PartSize(pixels: 4, tiny: 0, andCapitals: false)
    static let formDot = PartSize(pixels: 10, tiny: 3, andCapitals: false)
    static let formNowLine = PartSize(pixels: 30, tiny: 3, andCapitals: true)
    static let tracksHead = PartSize(pixels: 42, tiny: 4, andCapitals: true)
    static let tracksRow = PartSize(pixels: 52, tiny: 11, andCapitals: false)
    static let tracksHeight = PartSize(pixels: 26, tiny: 7, andCapitals: false)
    static let tracksSide = PartSize(pixels: 12, tiny: 4, andCapitals: false)
    static let tracksHandleRadius = PartSize(pixels: 13, tiny: 2, andCapitals: false)
    static let swatchesHead = PartSize(pixels: 42, tiny: 4, andCapitals: true)
    static let swatchesSide = PartSize(pixels: 48, tiny: 12, andCapitals: false)
    static let swatchesGap = PartSize(pixels: 12, tiny: 2, andCapitals: false)
    static let keyboardKeyHeight = PartSize(pixels: 54, tiny: 10, andCapitals: false)
    static let keyboardKeyHeightRound = PartSize(pixels: 46, tiny: 10, andCapitals: false)
    static let keyboardGap = PartSize(pixels: 5, tiny: 1, andCapitals: false)
    static let keyboardWidthAtMost = PartSize(pixels: 640, tiny: 0, andCapitals: false)
    static let keyboardWidthRound = PartSize(pixels: 392, tiny: 0, andCapitals: false)
    static let keyboardTypedLine = PartSize(pixels: 50, tiny: 13, andCapitals: false)
    static let keyboardTypedHead = PartSize(pixels: 28, tiny: 0, andCapitals: false)
    static let keypadKey = PartSize(pixels: 68, tiny: 11, andCapitals: false)
    static let keypadGap = PartSize(pixels: 10, tiny: 2, andCapitals: false)
    static let keypadHead = PartSize(pixels: 66, tiny: 9, andCapitals: false)
    static let calendarDayWidth = PartSize(pixels: 47, tiny: 17, andCapitals: false)
    static let calendarDayHeight = PartSize(pixels: 41, tiny: 9, andCapitals: false)
    static let calendarHead = PartSize(pixels: 46, tiny: 9, andCapitals: false)
    static let calendarWeekdays = PartSize(pixels: 28, tiny: 0, andCapitals: false)
    static let chartPicture = PartSize(pixels: 150, tiny: 26, andCapitals: false)
    static let levelMeterHeight = PartSize(pixels: 18, tiny: 5, andCapitals: false)
    static let rangeBarHeight = PartSize(pixels: 10, tiny: 3, andCapitals: false)
    static let rangeBarValue = PartSize(pixels: 24, tiny: 7, andCapitals: false)
    static let stepProgressHeight = PartSize(pixels: 12, tiny: 4, andCapitals: false)
    static let stepProgressGap = PartSize(pixels: 6, tiny: 2, andCapitals: false)
    static let linesPad = PartSize(pixels: 16, tiny: 2, andCapitals: false)
    static let sensorsFace = PartSize(pixels: 240, tiny: 46, andCapitals: false)
    static let sensorsVialWidth = PartSize(pixels: 300, tiny: 60, andCapitals: false)
    static let sensorsVialHeight = PartSize(pixels: 60, tiny: 13, andCapitals: false)
    static let sensorsZones = PartSize(pixels: 38, tiny: 9, andCapitals: false)
    static let sensorsZonesLine = PartSize(pixels: 12, tiny: 3, andCapitals: false)
    static let sensorsZonesValue = PartSize(pixels: 26, tiny: 7, andCapitals: false)
    static let sensorsAxisRow = PartSize(pixels: 40, tiny: 11, andCapitals: false)
    static let sensorsBattery = PartSize(pixels: 56, tiny: 11, andCapitals: false)
    static let sensorsVessel = PartSize(pixels: 170, tiny: 40, andCapitals: false)
    static let sensorsDistance = PartSize(pixels: 46, tiny: 11, andCapitals: false)
    static let sharesRing = PartSize(pixels: 200, tiny: 46, andCapitals: false)
    static let sharesBar = PartSize(pixels: 30, tiny: 9, andCapitals: false)
    static let statusDotDot = PartSize(pixels: 14, tiny: 5, andCapitals: false)
    static let padSide = PartSize(pixels: 240, tiny: 44, andCapitals: false)
    static let reorderListRow = PartSize(pixels: 54, tiny: 5, andCapitals: true)
    static let bottomBarHeight = PartSize(pixels: 76, tiny: 13, andCapitals: false)
    static let drawerRow = PartSize(pixels: 62, tiny: 14, andCapitals: false)
    static let keysHeight = PartSize(pixels: 170, tiny: 34, andCapitals: false)
    static let stepSequencerStepHigh = PartSize(pixels: 30, tiny: 7, andCapitals: false)
    static let pianoRollHeight = PartSize(pixels: 230, tiny: 40, andCapitals: false)
    static let pianoRollLane = PartSize(pixels: 60, tiny: 11, andCapitals: false)
    static let pianoRollTools = PartSize(pixels: 48, tiny: 11, andCapitals: false)
    static let noteLanesHeight = PartSize(pixels: 230, tiny: 40, andCapitals: false)
    static let mpeKeysHeight = PartSize(pixels: 200, tiny: 38, andCapitals: false)
    static let xyFieldField = PartSize(pixels: 240, tiny: 44, andCapitals: false)
    static let xyzSurfaceHeight = PartSize(pixels: 300, tiny: 50, andCapitals: false)
    static let cardWidth = PartSize(pixels: 110, tiny: 21, andCapitals: false)
    static let clipGridHeight = PartSize(pixels: 52, tiny: 11, andCapitals: false)
    static let scaleChooserKeys = PartSize(pixels: 44, tiny: 10, andCapitals: false)
    static let mixerStripWidth = PartSize(pixels: 96, tiny: 24, andCapitals: false)
    static let mixerStripSwitch = PartSize(pixels: 30, tiny: 9, andCapitals: false)
    static let mixerStripPan = PartSize(pixels: 84, tiny: 21, andCapitals: false)
    static let stereoMeterBar = PartSize(pixels: 14, tiny: 4, andCapitals: false)
    static let transportLine = PartSize(pixels: 54, tiny: 4, andCapitals: true)
    static let gradientHeight = PartSize(pixels: 26, tiny: 5, andCapitals: false)
    static let gradientHandleRadius = PartSize(pixels: 17, tiny: 4, andCapitals: false)
}

/// What the hand turns.
public enum DialKind: String, CaseIterable, Hashable, Sendable {
    /// Knob. It can be pressed as well.
    case knob
    /// Knob without a switch. It can only be turned.
    case knobWithoutASwitch = "knob_without_a_switch"
    /// Crown. It can only be turned.
    case crown
    /// Bezel. It can only be turned.
    case bezel
    /// Crown or bezel. It can only be turned.
    case crownOrBezel = "crown_or_bezel"
    /// Wheel of a mouse. It can be pressed as well.
    case wheelOfAMouse = "wheel_of_a_mouse"
    /// Arrow keys. It can be pressed as well.
    case arrowKeys = "arrow_keys"
    /// There is nothing to turn, as on a phone: no mark of the dial shows after a finger, and nothing waits for one. Keys have their mark all the same, from the first one on. In the catalogue it is `none`.
    case noDial = "none"

    /// Whether it can't be pressed.
    public var turnsOnly: Bool {
        switch self {
        case .knobWithoutASwitch, .crown, .bezel, .crownOrBezel: true
        case .knob, .wheelOfAMouse, .arrowKeys, .noDial: false
        }
    }
}
