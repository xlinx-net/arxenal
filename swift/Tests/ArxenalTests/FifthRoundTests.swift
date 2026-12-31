import ArxenalMath
import SwiftUI
import Testing
@testable import Arxenal

/// What came with the fifth round, beyond what the catalogue's files try.
@MainActor @Suite struct FifthRoundTests {
    private let heard = Heard()

    // MARK: Not known

    /// Without a value, and with one that isn't a number, nothing says 0.
    @Test func whatNobodyKnowsIsNeverZero() throws {
        let names = try Catalogue.components().filter { $0["also"]?.list?.contains("sensor") == true }.compactMap { $0["name"]?.text }
        #expect(names.count == 19)
        for name in names {
            let bare = try Factory.make(name), says = bare.reads
            // A pulse that isn't there yet is being measured, which its picture says
            #expect(says.contains("not known") && !says.contains("0"), "\(name): \(says)")
        }
        let nan = Double.nan, all: [Component] = [
            LevelModel(LevelOptions(x: nan)), AttitudeModel(AttitudeOptions(pitch: 1, roll: .infinity)), CompassModel(CompassOptions(heading: nan, target: 3)), AxesModel(AxesOptions(x: nan, y: nan, z: nan)),
            ThermometerModel(ThermometerOptions(value: nan, feels: 2)), HygrometerModel(HygrometerOptions(value: nan, temperature: 20)), BarometerModel(BarometerOptions(value: nan)),
            AltimeterModel(AltimeterOptions(pressure: nan)), AirQualityModel(AirQualityOptions(value: nan)), LightLevelModel(LightLevelOptions(value: nan)), WindModel(WindOptions(speed: nan, from: nan)),
            BatteryModel(BatteryOptions(level: nan)), PowerMeterModel(PowerMeterOptions(voltage: nan)), PositionModel(PositionOptions(fix: .unknown)), DistanceModel(DistanceOptions(value: nan)),
            TankModel(TankOptions(level: nan, capacity: 9)), ScaleModel(ScaleOptions(weight: nan)), PulseModel(PulseOptions(rate: nan))
        ]
        for one in all { #expect(one.reads.hasSuffix("not known"), "\(one.catalogueName): \(one.reads)") }
        for case let one as any MeasuredDrawing in all where !(one is AxesModel) { #expect(one.valueText.isEmpty && one.isValueMuted, "\(one.catalogueName)") }
        #expect(PositionModel(PositionOptions(fix: .two, latitude: nan)).place(north: true) == "--")
    }

    /// One value of several may be known and another not.
    @Test func aPartCanBeKnown() {
        #expect(PowerMeterModel(PowerMeterOptions(voltage: 12, current: 0)).reads == "voltage 12.00 V, current 0.00 A, power not known")
        #expect(AxesModel(AxesOptions(x: 0)).reads == "x 0.0 m/s\u{B2}, y not known, z not known" && AxesModel(AxesOptions(x: 0)).magnitude == nil)
        #expect(LevelModel(LevelOptions(x: 1, twoAxes: true)).isKnown == false && LevelModel(LevelOptions(x: 1)).isKnown)
        #expect(PulseModel(PulseOptions(worn: false, rate: 60)).reads == "not on a finger" && PulseModel(PulseOptions(oxygen: 97)).reads == "oxygen 97%")
        #expect(DistanceModel(DistanceOptions(value: 9)).valueText == "> 4.00 m" && DistanceModel(DistanceOptions(value: 0.1, min: 0.2)).valueText == "< 0.20 m")
        #expect(ScaleModel(ScaleOptions(weight: 9, tare: 3, capacity: 10)).reads == "too heavy, tare 3 g")
    }

    // MARK: What moves

    @Test func anAngleTurnsTheShorterWay() {
        let one = CompassModel(CompassOptions(heading: 350))
        #expect(one.at.at == 350 && !one.at.moves)
        one.set(10)
        #expect(one.at.at == 370 && one.at.moves && one.degrees == 10)          // Through north, and not back through south
        one.set(350)
        #expect(one.at.at == 350)
        one.set(nil)
        #expect(!one.at.isKnown && one.reads == "not known")
        one.set(90)
        #expect(one.at.at == 90 && !one.at.moves)           // Nobody knew where it was, so it is there at once
        let roll = AttitudeModel(AttitudeOptions(pitch: 0, roll: 175))
        roll.set(pitch: 0, roll: -175)
        #expect(roll.roll.at == 185 && roll.reads == "rolled left 175\u{B0}")
        let wind = WindModel(WindOptions(speed: 1, from: 5))
        wind.set(speed: 1, from: 355)
        #expect(wind.from.at == -5)
    }

    /// Rolled to the right, the right end of the edge between sky and ground is higher than its left, and so it is parallel to the pitch lines.
    @Test func theHorizonTurnsAsOnePicture() {
        for roll in [14.0, 60, -25] {
            let world = Horizon(pitch: 8, roll: roll, middle: CGPoint(x: 100, y: 100), radius: 99), edge = world.ends(0, half: 50)
            #expect((edge.right.y < edge.left.y) == (roll > 0) && edge.right.x > edge.left.x)       // Down is more
            for degree in [-20.0, -10, 10, 20] {
                let line = world.ends(degree, half: 50)
                #expect(abs((line.right.x - line.left.x) - (edge.right.x - edge.left.x)) < 1e-9 && abs((line.right.y - line.left.y) - (edge.right.y - edge.left.y)) < 1e-9)
            }
            #expect(world.ends(10, half: 0).left.y < world.ends(0, half: 0).left.y)
        }
        #expect(Horizon(pitch: 8, roll: 0, middle: .zero, radius: 40).ends(0, half: 1).left.y == 8)       // With the nose up the edge is below the middle
    }

    @Test func aSmallChangeOfPressureIsWritten() {
        func trend(_ change: Double, _ unit: PressureUnit) -> String {
            BarometerModel(BarometerOptions(value: 1000, unit: unit, samples: [Sample(at: 0, value: 1000 - change), Sample(at: 10800, value: 1000)])).reads
        }
        #expect(trend(2.2, .inhg) == "29.53 inHg, rising, 0.065 inHg in 3 hours" && trend(-0.4, .inhg) == "29.53 inHg, falling slowly, 0.012 inHg in 3 hours")
        #expect(trend(2.2, .kpa) == "100.0 kPa, rising, 0.22 kPa in 3 hours" && trend(2.2, .hpa) == "1000 hPa, rising, 2.2 hPa in 3 hours" && trend(0, .inhg) == "29.53 inHg, steady")
    }

    @Test func withoutMotionItIsThereAtOnce() {
        for skin in Skin.all { #expect(Theme(skin: skin, metrics: Metrics(size: CGSize(width: 390, height: 700), animate: false)).motion(.normal) == nil) }
    }

    // MARK: What the sensor can be told

    @Test func theButtonComesAndGoesWithItsCallback() throws {
        let stage = catalogueStage(), page = stage.add(PageModel()), one = page.add(LevelModel(LevelOptions(label: "Table", x: 1)))
        page.add(ButtonModel(ButtonOptions(label: "Table zero")))           // The name was kept for the part
        #expect(stage.registry.list().map(\.id) == ["table-zero-2"])
        one.take(LevelOptions(label: "Desk", x: 1, onZero: { [heard] in heard("zero") }))
        #expect(stage.registry.list().map(\.id) == ["table-zero", "table-zero-2"] && one.reads.hasPrefix("Desk"))         // Its id stays
        #expect(stage.registry.operate("table-zero", .invoke()) == .done && heard.all == ["zero"])
        one.hand(LevelOptions(label: "Desk", x: 1, onZero: { [heard] in heard("other") }))
        #expect(stage.registry.operate("table-zero", .invoke()) == .done && heard.all == ["zero", "other"])
        one.setEnabled(false, why: "Asleep")
        #expect(stage.registry.operate("table-zero", .invoke()) == .noEffect && stage.registry.list()[0].whyDisabled == "Asleep")
        one.take(LevelOptions(label: "Desk", x: 1))
        #expect(stage.registry.list().map(\.id) == ["table-zero-2"] && one.part == nil)
        one.remove()
        #expect(page.add(LevelModel(LevelOptions(label: "Table", onZero: {}))).id == "table")
    }

    /// The app has the pressure: what it makes of a change is what counts.
    @Test func thePressureAtSeaLevelIsTheApps() throws {
        let stage = catalogueStage(), one = stage.add(AltimeterModel(AltimeterOptions(label: "Height", pressure: 1000, onReference: { [heard] in heard("\($0)") })))
        #expect(stage.registry.operate("height-reference", .set(1020)) == .done && heard.all == ["1020.0"] && one.reference == 1020)
        one.agree(with: AltimeterOptions(reference: 1000), on: ["reference"])
        #expect(one.reference == 1000 && stage.registry.list()[0].value == 1000 && one.altitude == 0 && heard.all.count == 1)
        one.setReference(5000)
        #expect(one.reference == 1085)
        one.take(AltimeterOptions(label: "Height", pressure: 1000, reference: 1000, referenceUnit: .inhg, onReference: { _ in }))
        #expect(stage.registry.list()[0].unit == "inHg" && abs(stage.registry.list()[0].value - 29.53) < 0.005)
    }

    // MARK: An order

    @Test func anOrderByFingerAndByOthers() {
        let stage = catalogueStage(), list = stage.add(ReorderListModel(ReorderListOptions(label: "Way", items: ["A", "B", "C", "D"], onChange: { [heard] in heard($0.joined()) })))
        let from = 0
        list.drag(from, over: 0)
        #expect(heard.all.isEmpty && list.taken == 0 && stage.focusedStop == 0)
        list.drag(from, over: 2)
        #expect(heard.all == ["bcad"] && list.taken == 2 && stage.focusedStop == 2)
        list.drag(from, over: 90)
        list.drop()
        #expect(heard.all.last == "bcda" && list.taken == nil)
        // Late, and for the item that was meant
        #expect(stage.registry.operate("way-up", .invoke(option: "a")) == .done && list.order == ["b", "c", "a", "d"])
        #expect(stage.registry.operate("way-down", .invoke(option: "d")) == .noEffect && stage.registry.operate("way-up", .invoke(option: "e")) == .unknownOption)
        #expect(stage.registry.operate("way", .select(option: "a")) == .unsupported)
        // The app doesn't want it
        list.agree(with: ReorderListOptions(items: ["A", "B", "C", "D"]), on: ["items"])
        #expect(list.order == ["a", "b", "c", "d"])
    }

    // MARK: A pad

    @Test func twoDialsMoveAPadWithoutTheFocus() {
        let stage = catalogueStage(), pad = stage.add(PadModel(PadOptions(label: "Camera", x: 0.5, step: 2, onChange: { [heard] in heard("\($0) \($1)") })))
        stage.add(ButtonModel(ButtonOptions(label: "Next")))
        stage.turn(1)
        stage.turn(1)
        pad.nudge(x: 0, y: 3)
        #expect(heard.all == ["0.5 6.0"] && stage.focused?.id == "next" && !stage.isHeld)       // What nobody touched stays between two steps
        pad.nudge(x: 1, y: 0)
        #expect(pad.x == 2)
        pad.reached(1, 0)
        #expect(pad.x == 100 && pad.y == -100 && pad.place == (1, 0))
        pad.nudge(x: 1, y: -1)
        #expect(heard.all.count == 3)
        pad.reached(.nan, 0.5)
        #expect(pad.x.isFinite)
    }

    // MARK: Days

    @Test func aDatePickerFollowsItsLimits() {
        let stage = catalogueStage(), one = stage.add(DatePickerModel(DatePickerOptions(label: "Day", value: "2026-05-31", onChange: { [heard] in heard($0) })))
        #expect(one.first.year == 1900 && one.last.year == 2099)
        one.take(DatePickerOptions(label: "Day", value: "2026-05-31", first: "2026-06-10", last: "2026-07-05", onChange: { _ in }))
        #expect(one.value == "2026-06-10" && heard.all.isEmpty)
        let year = stage.registry.list().first { $0.id == "day-year" }
        #expect(year?.items.map(\.id) == ["2026"] && year?.total == 1)
        #expect(stage.registry.operate("day-month", .select(option: "9")) == .done && one.value == "2026-07-05")
        one.agree(with: DatePickerOptions(value: "2026-06-11"), on: ["value"])
        #expect(one.value == "2026-06-11" && stage.registry.list().first { $0.id == "day-day" }?.focused == 10)
        // Drawn as numbers, and called by their names all the same
        one.shortenMonths(true)
        let month = one.shown[1].wheel
        #expect(month.short?(0) == "1" && month.item(0) == "January" && stage.registry.list().first { $0.id == "day-month" }?.items[0].label == "January")
    }

    @Test func aClockStandsStill() {
        let one = ClockModel(ClockOptions(label: "Home", time: "23:59:59", twelve: true))
        #expect(one.reads == "Home: 11:59:59 PM" && !one.set("24:00") && one.reads == "Home: not known" && one.digits == "--:--")
    }

    // MARK: A drawer

    @Test func aDrawerThatOpensSomethingElse() {
        let stage = catalogueStage()
        stage.add(ButtonModel(ButtonOptions(label: "Under")))
        stage.drawer(DrawerOptions(title: "House", choices: ["One", "Two"], chosen: 5, onChange: { [heard] in
            heard("\($0) \(stage.isCovered)")
            stage.dialog(DialogOptions(buttons: [DialogButton(label: "Yes")]))
        }, onClosed: { [heard] in heard("closed") }))
        #expect(stage.focused?.id == "drawer-list" && stage.focusedStop == 0 && stage.registry.list().map(\.id) == ["drawer-list", "back"])
        #expect(stage.registry.operate("under", .invoke()) == .unknown)          // What it covers can't be used
        stage.turn(1)
        stage.turn(1)
        stage.press()
        #expect(heard.all == ["closed", "1 false"] && stage.registry.list().map(\.id) == ["yes", "back"])
    }
}

#if os(macOS)
/// What is really drawn: rolled to the right by 30 degrees there is ground at the right of the middle, and sky at the left.
@MainActor @Suite struct HorizonPicture {
    @Test(arguments: [30.0, -30]) func groundIsOnTheRightSide(_ roll: Double) async throws {
        let shown = Shown(size: CGSize(width: 300, height: 300), skin: .ink) { ArxPage(centered: true) { ArxAttitude(label: "Boat", pitch: 0, roll: roll, size: 200) } }
        try await shown.until("it is there") { (shown.stage.component("boat")?.frame?.height ?? 0) > 150 }
        let frame = try #require(shown.stage.component("boat")?.frame), image = try #require(NSBitmapImageRep(data: shown.picture())), scale = Double(image.pixelsWide) / 300
        // Beside the wings, on the height of the middle: with one bit the ground is white and the sky black
        func isGround(_ x: Double) -> Bool { (image.colorAt(x: Int((frame.midX + x) * scale), y: Int((frame.minY + 100) * scale))?.usingColorSpace(.sRGB)?.redComponent ?? 0.5) > 0.5 }
        #expect(isGround(75) == (roll > 0) && isGround(-75) == (roll < 0))
    }
}

/// The same as views, with what an app binds.
@MainActor @Suite struct FifthRoundViews {
    @MainActor @Observable final class State {
        var x = 0.0
        var y = 0.0
        var page = 0
        var chosen = 0
        var reference = 1013.0
        var days = ["monday"]
        var date = "2026-01-31"
        var heading: Double? = 10
        var items: [Choice] = ["A", "A", "B"]
        var drawer = false
    }

    struct All: View {
        @Bindable var state: State
        var body: some View {
            ArxPage {
                ArxPad(label: "Pad", x: $state.x, y: $state.y, size: 80)
                ArxPager(label: "Pages", page: $state.page, count: 4)
                ArxBottomBar(label: "Bar", choices: ["One", "Two"], chosen: $state.chosen)
                ArxAltimeter(label: "Height", pressure: 1000, reference: $state.reference)
                ArxWeekdays(label: "Alarm", days: $state.days)
                ArxDatePicker(label: "Day", value: $state.date)
                ArxReorderList(label: "Order", items: $state.items)
                ArxReorderList(label: "Fixed", items: ["A", "B"])
                ArxCompass(label: "Course", heading: state.heading)
                ArxButton(label: "Open").arxDrawer(isPresented: $state.drawer, DrawerOptions(choices: ["Here", "There"]))
            }
        }
    }

    @Test func theNewOnesAreBound() async throws {
        let state = State(), shown = Shown(size: CGSize(width: 390, height: 700)) { All(state: state) }, all = shown.stage.registry
        func one(_ id: String) -> Affordance? { all.list().first { $0.id == id } }
        try await shown.until("they are there") { one("open") != nil && one("day-day") != nil }
        #expect(all.operate("pad-y", .set(20)) == .done && all.operate("pages", .set(3)) == .done && all.operate("bar", .select(option: "two")) == .done)
        #expect(all.operate("height-reference", .set(1000)) == .done && all.operate("alarm-friday", .flip(on: true)) == .done && all.operate("day-month", .move(1)) == .done)
        #expect(all.operate("order-up", .invoke(option: "a-2")) == .done && all.operate("fixed-up", .invoke(option: "b")) == .done)
        #expect(state.y == 20 && state.page == 2 && state.chosen == 1 && state.reference == 1000 && state.days == ["monday", "friday"] && state.date == "2026-02-28" && state.items.map(\.id) == ["a-2", "a", "b"])
        try await shown.until("what the app didn't take goes back") { one("fixed")?.items.map(\.id) == ["a", "b"] }
        // The app says the date that it was told, and the day that was wanted is still known
        #expect(all.operate("day-month", .move(1)) == .done && state.date == "2026-03-31")
        #expect(one("order")?.items.map(\.id) == ["a-2", "a", "b"])
        state.heading = nil
        try await shown.until("nobody knows it") { shown.stage.component("course")?.reads == "Course: not known" }
        state.drawer = true
        try await shown.until("the drawer is open") { one("drawer-list") != nil }
        #expect(all.operate("drawer-list", .select(option: "there")) == .done && !state.drawer)
        try await shown.until("it is closed") { one("open") != nil }
    }

    /// Nothing is wider than the screen, whether it is large, round or tiny, and nothing stops at not being known.
    @Test func everythingNewFitsEveryScreen() async throws {
        let names = try Catalogue.components().filter { $0["since"] == 5 }.compactMap { $0["name"]?.text }.filter { $0 != "drawer" }
        #expect(names.count == 29)
        for (size, shape) in [(CGSize(width: 390, height: 600), ScreenShape.rectangle), (CGSize(width: 340, height: 340), .round), (CGSize(width: 126, height: 64), .rectangle), (CGSize(width: 100, height: 100), .round)] {
            for name in names {
                let shown = Shown(size: size, shape: shape) { Specimen(name) }
                func parts() -> [Component] { shown.stage.scopes[0].roots.flatMap(\.children).filter { $0.catalogueName == name } }
                try await shown.until("\(name) is there on \(size)") { !parts().isEmpty && parts().allSatisfy { ($0.frame?.width ?? 0) > 0 && ($0.frame?.height ?? 0) > 4 } }
                for one in parts() {
                    let frame = one.frame ?? .infinite
                    #expect(frame.minX >= -1 && frame.maxX <= size.width + 1, "\(name) on \(size): \(frame)")
                }
            }
        }
    }
}
#endif
