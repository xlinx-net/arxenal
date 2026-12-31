import ArxenalMath
import SwiftUI
import Testing
@testable import Arxenal

/// Where the dial stays (310). What the catalogue has as a case isn't here again.
@MainActor @Suite struct WhereTheDialStaysTests {
    private static let texts = ["", "a", "ab", "abc", "abcdef"]

    /// Whatever the app says while somebody is at a field, nobody is taken to its eye or to its place for none.
    private func look<O: LetterOptions>(_ field: LetterFieldModel<O>, eye: Int) {
        let stage = catalogueStage()
        stage.add(field)
        func mark() -> Int { field.placeCount - eye }          // How many places are its letters, with the free one after them
        for before in Self.texts {
            for after in Self.texts {
                field.holdValue(before)
                for stop in 0..<field.stops {
                    field.holdValue(before)
                    stage.focus(field, stop: stop)
                    let was = mark()
                    field.holdValue(after)
                    let now = stage.focusedStop, letters = mark(), here = "\(O.component), \(before) to \(after) on \(stop)"
                    if stop < was { #expect(now == min(stop, letters - 1), "\(here): \(now)") } else if eye == 1, stop == was { #expect(now == letters, "\(here): \(now)") } else {
                        #expect(now == (after.isEmpty ? letters - 1 : letters + eye), "\(here): \(now)")
                    }
                }
            }
        }
    }
    @Test func nobodyIsTakenAnywhere() {
        look(TextFieldModel(TextFieldOptions(label: "Name", allowEmpty: true)), eye: 0)
        look(TextFieldModel(TextFieldOptions(label: "Code")), eye: 0)
        look(SecretFieldModel(SecretFieldOptions(label: "Password", allowEmpty: true)), eye: 1)
        look(SecretFieldModel(SecretFieldOptions(label: "Password")), eye: 1)
        look(HostFieldModel(HostFieldOptions(label: "Host", allowEmpty: true)), eye: 0)
    }

    /// Also under what is open over it.
    @Test func underASheet() {
        let stage = catalogueStage(), name = stage.add(TextFieldModel(TextFieldOptions(label: "Name", value: "abcdef", allowEmpty: true)))
        stage.focus(name, stop: 5)
        let sheet = stage.sheet()
        name.holdValue("a")
        sheet.close()
        #expect(stage.focused === name && stage.focusedStop == 1 && name.nonePlace == 2)
    }

    /// What was just saved isn't taken away by the next press (298).
    @Test func afterItWasTaken() {
        var told: [String] = []
        let stage = catalogueStage(), field = stage.add(UnseenFieldModel(UnseenFieldOptions(label: "Search", entered: true, mark: "a", allowEmpty: true, onDone: { text, _, entered in told.append("\(text) \(entered)") })))
        stage.focus(field, hold: true)
        field.enter("c")
        #expect(stage.enter() && told == ["c true"])
        field.wasTaken(mark: "b")
        #expect(stage.focusedStop == 0 && !field.isOnNone)
        stage.press()
        #expect(field.entered == true && told.count == 1)
    }
}

/// What was asked of the original (311, 312, 314, 316, 317).
@MainActor @Suite(.serialized) struct AskedOfTheOriginalTests {
    /// The part with AM or PM has a name of its own, in the app's language, and its value is one of the two words.
    @Test func theHalfOfTheDay() {
        let field = TimeFieldModel(TimeFieldOptions(label: "Wake", value: "18:45", twelve: true))
        #expect(field.partName(2) == "AM or PM" && field.drawn(open: true).last?.text == "PM" && field.affordances.count == 3)
        ArxWords.translate = { id, _ in id == "part_half" ? "Tageshälfte" : nil }
        defer { ArxWords.translate = nil }
        #expect(field.partName(2) == "Tageshälfte")
    }

    @Test func tagsAndAGradientAreKnown() {
        let tags = TagFieldModel(TagFieldOptions(tags: ["Jazz"])), sky = GradientFieldModel(GradientFieldOptions(value: "#f00, #00f"))
        tags.setUnknown()
        sky.setUnknown()
        sky.clear()
        #expect(tags.isKnown && tags.tags == ["Jazz"] && sky.isKnown && sky.colors.count == 2 && sky.value.hasPrefix("#ff0000"))
        tags.clear()
        #expect(tags.isEmpty && tags.isKnown)
    }

    /// Each part, and of a range the other date stays today.
    @Test func aPartOfADateThatThereIsnt() {
        let stage = catalogueStage(), day = stage.add(DateFieldModel(DateFieldOptions(label: "Day", today: "2027-02-05", allowEmpty: true))), away = stage.add(DateRangeModel(DateRangeOptions(label: "Away", today: "2027-02-05", allowEmpty: true)))
        for (part, value, wanted) in [("day", 7.0, "2027-02-07"), ("day", 31, "2027-02-28"), ("month", 4, "2027-04-05"), ("year", 2030, "2030-02-05")] {
            day.clear()
            #expect(stage.registry.operate("day-\(part)", .set(value)) == .done && day.value == wanted, "\(part) \(value): \(day.value)")
        }
        day.clear()
        #expect(stage.registry.operate("day-day", .set(31)) == .done && stage.registry.operate("day-month", .set(3)) == .done && day.value == "2027-03-31")        // It comes back
        #expect(stage.registry.operate("away-until-day", .set(31)) == .done && away.value == "2027-02-05/2027-02-28")
    }

    /// One reason for the empty text, and `valid` is what `isValid` says.
    @Test func theEmptyText() {
        #expect(ColorFieldModel().whyNot("")?.id == "required" && ColorWellModel().whyNot("")?.id == "required" && ChannelsModel().whyNot("")?.id == "required" && AlphaSliderModel().whyNot("")?.id == "required" && GradientFieldModel().whyNot("")?.id == "required")
        #expect(ColorWellModel(ColorWellOptions(allowEmpty: true)).whyNot("") == nil)
        var told: [Bool] = []
        let code = CodeFieldModel(CodeFieldOptions(value: "4", allowEmpty: true, digits: 1, onChange: { told.append($1) })), stage = catalogueStage()
        stage.add(code)
        stage.focus(code, hold: true)
        code.erase()
        #expect(told == [true] && code.isValid && !code.isFull)
    }

    /// A view that says a colour which isn't there is as one that is made with it. The method changes nothing and says so (315).
    @Test func aColourThatIsntAmongThese() {
        let colors: [Swatch] = [Swatch(color: "#ff0000"), Swatch(color: "#00ff00")], one = SwatchesModel(SwatchesOptions(colors: colors, value: "#ff0000"))
        #expect(!one.choose("#123456") && one.value == "#ff0000")
        one.follow(SwatchesOptions(colors: colors, value: "#123456"))
        #expect(one.value.isEmpty)
    }
}

/// A colour well, a date on wheels and a calendar that can have none, and be unknown (319 to 322).
@MainActor @Suite struct PickersTests {
    @Test func whatTheySay() throws {
        let stage = catalogueStage(), well = stage.add(ColorWellModel(ColorWellOptions(label: "Lamp")))
        #expect(!well.setValue("") && well.value == "#000000" && well.stops == 1)
        well.setUnknown()
        #expect(!well.isKnown && !well.isEmpty && well.value.isEmpty && well.rgba == 0)
        well.setAllowEmpty(true)
        #expect(!well.isKnown && well.stops == 2)
        // Without being allowed it is what it begins with, as one that is made so
        let day = stage.add(DatePickerModel(DatePickerOptions(label: "Day", allowEmpty: true, today: "2027-01-05")))
        #expect(day.isEmpty && day.nonePlace?.isHidden == true && day.date.description == "2027-01-05")
        day.setAllowEmpty(false)
        #expect(day.value == "2027-01-05" && !day.setValue("") && day.nonePlace == nil && stage.component("day-none") == nil)
        let month = stage.add(CalendarModel(CalendarOptions(label: "Trip", date: .empty, today: "2027-02-05")))
        #expect(month.value == "2027-02-05" && !month.set(.empty) && month.isKnown)
        // The place is there from then on, with an id that goes by its own, and disabled with it
        month.setAllowEmpty(true)
        let none = try #require(month.nonePlace)
        #expect(none.id == "trip-none" && none.stage === stage && none.canBeUsed && !none.isHidden)
        month.setEnabled(false)
        #expect(!none.canBeUsed)
    }

    /// What the app puts back while it is told is what is there, and nobody is done with it.
    @Test func anAppThatWontHaveNone() throws {
        var done = 0, well: ColorWellModel!
        well = ColorWellModel(ColorWellOptions(label: "Wall", value: "#ff0000", allowEmpty: true, onChange: { _, _ in well.setValue("#ff0000") }, onDone: { _, _ in done += 1 }))
        let stage = catalogueStage()
        stage.add(well)
        stage.turn(to: well, stop: 1)
        stage.press()
        #expect(well.value == "#ff0000" && done == 0 && well.stops == 2 && stage.focusedStop == 0)
        var days: CalendarModel!
        days = CalendarModel(CalendarOptions(label: "Day", date: .day(ArxDate(year: 2027, month: 3, day: 4)), allowEmpty: true, onChange: { _ in days.set(ArxDate(year: 2027, month: 3, day: 9)) }, onDone: { _ in done += 1 }))
        stage.add(days)
        stage.turn(to: try #require(days.nonePlace))
        stage.press()
        #expect(days.value == "2027-03-09" && done == 0 && stage.focused === days && days.nonePlace?.isHidden == false)
    }

    /// The years go by the options, and never by the value (321).
    @Test func yearsOfItsOwn() {
        func years(_ options: DatePickerOptions) -> [Int] {
            let one = DatePickerModel(options)
            return [one.first.year, one.last.year]
        }
        #expect(years(DatePickerOptions()) == [1900, 2099] && years(DatePickerOptions(value: "2090-01-01")) == [1900, 2099] && years(DatePickerOptions(value: "1850-01-01")) == [1900, 2099])
        #expect(years(DatePickerOptions(first: "2150-06-01")) == [2150, 2349] && years(DatePickerOptions(last: "1850-06-01")) == [1651, 1850] && years(DatePickerOptions(first: "1800-01-01")) == [1800, 2099])
        #expect(years(DatePickerOptions(last: "0100-01-01")) == [1, 100] && years(DatePickerOptions(first: "9990-01-01")) == [9990, 9999])
        #expect(DatePickerModel(DatePickerOptions(value: "1850-01-01")).value == "1900-01-01" && !DatePickerModel().setValue("2100-01-01"))
    }

    /// Also where nobody knows it: a step by anything does nothing, a finger can't pull it, and who says which one sets it.
    @Test func aWheelThatNobodyKnows() throws {
        var told: [String] = []
        let stage = catalogueStage(), day = stage.add(DatePickerModel(DatePickerOptions(label: "Day", value: nil, today: "2027-01-05", onChange: { told.append($0) }))), wheel = try #require(day.shown.first?.wheel)
        wheel.pulled(by: 2)
        wheel.dropped(meant: true)
        wheel.tapped(rows: 1)
        stage.focus(wheel, hold: true)
        stage.turn(3)
        #expect(told.isEmpty && !day.isKnown && wheel.heard == "not known" && !wheel.showsRows)
        #expect(stage.registry.operate("day-day", .select()) == .unknownOption && stage.registry.operate("day-day", .choose("9")) == .done && told == ["2027-01-09"] && wheel.showsRows)
        // From none it begins with today, and tells also if it comes to the same one
        day.setAllowEmpty(true)
        day.clear()
        told = []
        wheel.pulled(by: 0.2)
        #expect(wheel.showsRows)
        wheel.dropped(meant: true)
        #expect(told == ["2027-01-05"] && day.value == "2027-01-05")
        day.clear()
        wheel.pulled(by: 3)
        wheel.dropped(meant: false)             // Something came between: there is none, as before
        #expect(day.isEmpty && told.count == 1 && !wheel.showsRows)
        stage.tap(wheel)
        wheel.tapped(rows: 1)
        #expect(day.isEmpty)
    }

    /// Far beyond an end it is on that, also by the month. What an app says beyond it is refused.
    @Test func aFirstAndALastDay() {
        var told: [String] = []
        let day = CalendarModel(CalendarOptions(label: "Day", date: .day(ArxDate(year: 2027, month: 3, day: 4)), first: "2027-03-03", last: "2027-04-20", onChange: { told.append($0.description) })), stage = catalogueStage()
        stage.add(day)
        #expect(!day.hasMonth(after: false) && day.hasMonth(after: true) && day.affordances[0].items.count == 29 && day.affordances[0].focused == 1)
        day.go(months: 1)
        #expect(!day.hasMonth(after: true) && day.hasMonth(after: false))
        day.go(months: 1)
        day.go(months: -1)
        #expect(told == ["2027-04-04", "2027-04-20", "2027-03-20"])
        day.turned(-1_000_000)
        #expect(day.value == "2027-03-03" && !day.set(ArxDate(year: 2027, month: 5, day: 1)) && day.value == "2027-03-03")
        // Ends that are others now: what the app said counts again on them
        let said = CalendarModel(CalendarOptions(date: .day(ArxDate(year: 2027, month: 3, day: 4))))
        said.follow(CalendarOptions(date: .day(ArxDate(year: 2027, month: 3, day: 4)), first: "2027-06-01"))
        #expect(said.value == "2027-06-01")
        said.follow(CalendarOptions(date: .day(ArxDate(year: 2027, month: 3, day: 4))))
        #expect(said.value == "2027-03-04")
    }

    /// The picker of a well begins with black, and tells nothing before somebody sets something in it, which can be black.
    @Test func blackOfAWell() throws {
        var told: [String] = []
        let stage = catalogueStage(), well = stage.add(ColorWellModel(ColorWellOptions(label: "Lamp", value: "", allowEmpty: true, onChange: { text, _ in told.append(text) }, onDone: { text, _ in told.append("done \(text)") })))
        well.open()
        let picker = try #require(stage.focused as? ColorPickerModel)
        #expect(picker.color == 0 && told.isEmpty && well.isEmpty)
        stage.turn(3)               // The hue, which black doesn't show
        #expect(told == ["#000000"] && well.value == "#000000")
        while stage.isCovered, stage.back() {}
        #expect(told == ["#000000", "done #000000"])
    }
}

/// A length of time in steps, and when a person is done (323, 328).
@MainActor @Suite struct StepsAndDoneTests {
    @Test func whichStepsThereAre() {
        for step in -5...4000 {
            let isOne = step > 0 && (step < 60 ? 60 % step == 0 && step <= 30 : step % 60 == 0 && step < 3600 && 60 % (step / 60) == 0)
            #expect(LengthForm.isStep(step) == isOne, "\(step)")
        }
    }

    @Test func lengthsInSteps() throws {
        let stage = catalogueStage(), nap = stage.add(DurationFieldModel(DurationFieldOptions(label: "Nap", value: 5400, step: 900)))
        let odd = DurationFieldModel(DurationFieldOptions(step: 7)), whole = DurationFieldModel(DurationFieldOptions(seconds: false, step: 15))
        #expect(nap.partCount == 2 && odd.partCount == 3 && whole.partCount == 2 && odd.whyNot("0:00:08") == nil && whole.whyNot("0:01") == nil)
        #expect(nap.whyNot("0:20")?.id == "between_steps" && !nap.setValue(1200) && nap.value == 5400)
        func last() -> Affordance? { stage.registry.list().first { $0.id == "nap-minutes" } }
        #expect(last()?.step == 15 && last()?.max == 45 && last()?.value == 30)
        // One that lies beyond the last step is a value of its range all the same
        nap.holdValue("3540")
        #expect(last()?.max == 59 && last()?.value == 59 && nap.aside == "Between two steps")
        #expect(stage.registry.operate("nap-minutes", .nudge(1)) == .done && nap.value == 0)
        nap.holdValue("3540")
        #expect(stage.registry.operate("nap-minutes", .nudge(-1)) == .done && nap.value == 2700)        // The next one that way
        let seconds = DurationFieldModel(DurationFieldOptions(value: 10, step: 15))
        seconds.change(2, by: 1, place: nil)
        #expect(seconds.value == 15 && seconds.partCount == 3)
    }

    /// The key for it on the kit's keyboard is Enter for bytes, too.
    @Test func bytesOnTheKeyboard() {
        var heard: [String] = []
        let stage = catalogueStage(), key = stage.add(HexFieldModel(HexFieldOptions(label: "Key", bytes: 1, value: "c0", onChange: { heard.append("changed \($0)") }, onDone: { heard.append("done \($0)") })))
        key.openKeys(at: 0)
        #expect(stage.registry.operate("key-keyboard", .select(option: "d")) == .done && stage.registry.operate("key-keyboard", .select(option: "done")) == .done)
        #expect(heard == ["changed d0", "done d0"] && key.value == "d0" && !stage.isCovered)
    }

    /// Half a year isn't one either in a range, and what goes elsewhere leaves what was there.
    @Test func halfAYear() {
        var heard: [String] = []
        let stage = catalogueStage(), away = stage.add(DateRangeModel(DateRangeOptions(label: "Away", value: "2026-12-24/2026-12-31", onDone: { heard.append($0) }))), next = stage.add(ButtonModel(ButtonOptions(label: "Next")))
        stage.focus(away, stop: 5, hold: true)
        away.enter("2")
        #expect(stage.enter() && heard.isEmpty && away.refused?.id == "incomplete" && stage.isHeld)
        stage.turn(to: next)
        #expect(heard.isEmpty && away.value == "2026-12-24/2026-12-31" && away.refused == nil)
    }
}

#if os(macOS)
/// How it looks, what VoiceOver is given, a mouse, and bindings, in a window that nobody sees.
@MainActor @Suite(.serialized) struct SeenPickersTests {
    private struct Kind {
        let name: String
        let make: @MainActor () -> (one: Component, value: () -> Void, none: () -> Void, unknown: () -> Void)
    }
    private static let kinds = [
        Kind(name: "color_well") {
            let one = ColorWellModel(ColorWellOptions(label: "Lamp", value: "#3d9bff", allowEmpty: true))
            return (one, { one.setValue("#3d9bff") }, one.clear, one.setUnknown)
        },
        Kind(name: "date_picker") {
            let one = DatePickerModel(DatePickerOptions(label: "Day", value: "2027-03-31", allowEmpty: true))
            return (one, { one.setValue("2027-03-31") }, one.clear, one.setUnknown)
        },
        Kind(name: "calendar") {
            let day = ArxDate(year: 2027, month: 3, day: 31), one = CalendarModel(CalendarOptions(label: "Day", date: .day(day), allowEmpty: true, today: "2027-03-05"))
            return (one, { one.set(day) }, one.clear, one.setUnknown)
        }
    ]

    /// A value, none, and what nobody knows look different from each other in every skin, and nothing moves from one to the next.
    @Test(arguments: ["color_well", "date_picker", "calendar"]) func threeThings(_ name: String) async throws {
        let kind = try #require(Self.kinds.first { $0.name == name })
        for skin in Skin.all {
            let (one, value, none, unknown) = kind.make(), shown = Shown(size: CGSize(width: 390, height: 480), skin: skin) { ComponentView(one) }
            defer { shown.window.end() }
            try await shown.until("it is there") { one.frame != nil }
            func look() async throws -> (picture: Data, size: CGSize?) {
                try await shown.settle()
                return (try shown.picture(), one.frame?.size)
            }
            let full = try await look()
            none()
            let empty = try await look()
            unknown()
            let lost = try await look()
            value()
            let again = try await look()
            #expect(full.size == empty.size && empty.size == lost.size, "\(name) in \(skin.id)")
            #expect(full.picture != empty.picture && empty.picture != lost.picture && full.picture != lost.picture && again.picture == full.picture, "\(name) in \(skin.id)")
        }
    }

    /// The place for none lies in the picker, and is about as large as a day. A finger gets more than that (287).
    @Test func thePlaceIsInThePicker() async throws {
        for kind in Self.kinds {
            let one = kind.make().one, shown = Shown(size: CGSize(width: 390, height: 480)) { ComponentView(one) }
            defer { shown.window.end() }
            func place() -> CGRect? { one is ColorWellModel ? one.stopFrames[1] : (one as? DatePickerModel)?.nonePlace?.stopFrames[0] ?? (one as? CalendarModel)?.nonePlace?.stopFrames[0] }
            try await shown.until("it is there") { one.frame != nil && place() != nil }
            try await shown.settle()
            let box = try #require(place()), all = try #require(one.frame)
            #expect(all.insetBy(dx: -1, dy: -1).contains(box) && box.width >= 30 && box.height >= 28, "\(kind.name): \(box) in \(all)")
        }
    }

    private func heard(_ one: Component, _ here: ([FieldNameTests.Heard]) throws -> Void) async throws {
        await TheKeys.take()
        defer { TheKeys.give() }
        NinthRoundSeenTests.reads(true)
        defer { NinthRoundSeenTests.reads(false) }
        let shown = Shown(size: CGSize(width: 390, height: 480)) { ComponentView(one) }
        defer { shown.window.end() }
        try await shown.until("it is there") { one.frame != nil }
        try await shown.settle()
        try here(FieldNameTests.all(shown.window.contentView))
    }

    /// Each says "not set" and "not known", and has a button for none while there is something to take away. The value of what can be adjusted isn't in the tree on a Mac, so that is asked of the model.
    @Test func whatIsHeard() async throws {
        func value(_ one: Component) -> String { (one as? ColorWellModel)?.heardValue ?? (one as? DatePickerModel)?.shown[0].wheel.heard ?? (one as? CalendarModel)?.heardValue ?? "" }
        for kind in Self.kinds {
            let (one, _, none, unknown) = kind.make(), place = "\(one.label), None"
            try await heard(one) { all in #expect(all.contains { $0.name == place && $0.role == "AXButton" } && !value(one).hasPrefix("not "), "\(kind.name): \(all)") }
            none()
            try await heard(one) { all in #expect(value(one) == "not set" && !all.contains { $0.name == place }, "\(kind.name): \(all)") }
            if let well = one as? ColorWellModel { try await heard(well) { all in #expect(all.contains { $0.name == "Lamp" && $0.value == "not set" }, "\(all)") } }
            // The word in the last row of a calendar is only seen, as the calendar says it
            if one is CalendarModel { try await heard(one) { all in #expect(!all.contains { $0.value == "None" || $0.role == "AXImage" }, "\(all)") } }
            unknown()
            try await heard(one) { all in #expect(value(one) == "not known" && all.contains { $0.name == place }, "\(kind.name): \(all)") }
        }
        try await heard(TimeFieldModel(TimeFieldOptions(label: "Wake", value: "18:45", twelve: true))) { all in #expect(all.contains { $0.name == "Wake, AM or PM" }, "\(all)") }
    }

    /// The days beyond an end are seen, and a click there does nothing. Where nobody knows the day a click on one says it.
    @Test func aDayByAMouse() async throws {
        await TheKeys.take()
        defer { TheKeys.give() }
        var told: [String] = []
        let one = CalendarModel(CalendarOptions(label: "Day", date: .day(ArxDate(year: 2027, month: 3, day: 4)), allowEmpty: true, first: "2027-03-03", last: "2027-04-20", onChange: { told.append($0 == .empty ? "none" : $0.description) }))
        let shown = Shown(size: CGSize(width: 390, height: 480)) { ComponentView(one) }, mouse = FingerTests()
        defer { shown.window.end() }
        try await shown.until("it is there") { one.frame != nil && one.nonePlace?.stopFrames[0] != nil }
        try await shown.settle()
        func at(_ day: Int) throws -> CGPoint {
            let none = try #require(one.nonePlace?.frame), all = try #require(one.frame), wide = all.width / 7, at = one.before + day - 1          // The place for none is as high as a week
            return CGPoint(x: all.minX + (Double(at % 7) + 0.5) * wide, y: none.midY - Double(5 - at / 7) * none.height)
        }
        try await mouse.click(shown, try at(2))
        #expect(told.isEmpty && one.value == "2027-03-04")
        try await mouse.click(shown, try at(9)) { !told.isEmpty }
        #expect(told == ["2027-03-09"])
        one.setUnknown()
        try await shown.settle()
        try await mouse.click(shown, try at(12)) { told.count == 2 }
        #expect(one.isKnown && one.date.day == 12 && told.count == 2)
        let none = try #require(one.nonePlace?.stopFrames[0])
        try await mouse.click(shown, CGPoint(x: none.midX, y: none.midY)) { told.count == 3 }
        #expect(told.last == "none" && one.isEmpty && shown.stage.focused === one && !shown.stage.isHeld)
    }

    @MainActor @Observable final class Kept {
        var flag: String? = "#ff0000"
        var wall = "#00ff00"
        var leaves: String? = "2027-03-31"
        var booked: FieldDate? = .day(ArxDate(year: 2027, month: 3, day: 4))
        var plain = ArxDate(year: 2027, month: 3, day: 4)
    }
    /// What is bound to a day that is always there hears nothing of none, and a `FieldDate` hears it.
    @Test func bindings() async throws {
        struct Page: View {
            @Bindable var kept: Kept
            var body: some View {
                ArxPage {
                    ArxColorWell(label: "Flag", value: $kept.flag, allowEmpty: true)
                    ArxColorWell(label: "Wall", value: $kept.wall)
                    ArxDatePicker(label: "Leaves", value: $kept.leaves, allowEmpty: true, today: "2027-01-05")
                    ArxCalendar(label: "Booked", date: $kept.booked, allowEmpty: true, today: "2027-02-05")
                    ArxCalendar(label: "Plain", date: $kept.plain)
                }
            }
        }
        let kept = Kept(), shown = Shown(size: CGSize(width: 390, height: 700)) { Page(kept: kept) }
        defer { shown.window.end() }
        let use = shown.stage.registry
        try await shown.until("it is there") { shown.stage.component("plain")?.frame != nil }
        #expect(use.operate("flag", .write("")) == .done && kept.flag?.isEmpty == true && use.operate("wall", .write("")) == .badArguments && kept.wall == "#00ff00")
        #expect(use.operate("leaves", .write("")) == .done && kept.leaves?.isEmpty == true)
        #expect(use.operate("booked", .write("")) == .done && kept.booked == .empty && use.operate("plain", .write("")) == .unsupported)
        #expect(use.operate("plain", .move(1)) == .done && kept.plain.day == 5)
        (kept.flag, kept.leaves, kept.booked) = (nil, nil, nil)
        try await shown.until("nobody knows them") { use.list().filter { $0.label.hasSuffix(": not known") }.count == 3 }
        #expect(use.operate("leaves-day", .choose("9")) == .done && kept.leaves == "2027-01-09" && use.operate("booked", .select(option: "2027-02-09")) == .done && kept.booked == .day(ArxDate(year: 2027, month: 2, day: 9)))
        kept.booked = .empty
        try await shown.until("there is none") { (shown.stage.component("booked") as? CalendarModel)?.isEmpty == true }
    }
}
#endif
