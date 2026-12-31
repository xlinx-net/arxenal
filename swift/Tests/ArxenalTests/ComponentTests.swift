import Testing
@testable import Arxenal

/// How each component behaves: by its model, by the dial, and as others use it.
@MainActor @Suite struct ComponentTests {
    let stage = Stage()
    let heard = Heard()

    private func use(_ id: String, _ operation: ArxOperation) -> Outcome { stage.registry.operate(id, operation) }
    private var offered: [Affordance] { stage.registry.list() }
    private func one(_ id: String) -> Affordance? { offered.first { $0.id == id } }

    // MARK: Buttons and switches

    @Test func button() {
        let save = stage.add(ButtonModel(ButtonOptions(label: "Save", primary: true, onPress: { [heard] in heard("save") })))
        #expect(use("save", .invoke()) == .done && heard.all == ["save"] && one("save")?.primary == true)
        save.setLoading(true)
        #expect(one("save")?.enabled == false && use("save", .invoke()) == .noEffect && save.stops == 1)
        save.setLoading(false)
        save.onPress { [heard] in heard("other") }
        stage.tap(save)
        #expect(heard.all == ["save", "other"])
    }

    @Test func iconButton() {
        let like = stage.add(IconButtonModel(IconButtonOptions(icon: .heart, label: "Like it", onPress: { [heard] in heard("like") })))
        #expect(like.id == "like-it" && one("like-it")?.label == "Like it")
        stage.tap(like)
        #expect(heard.all == ["like"])
    }

    @Test func toggles() {
        let wifi = stage.add(ToggleModel(ToggleOptions(label: "Wi-Fi", onChange: { [heard] in heard($0) })))
        let box = stage.add(CheckboxModel(CheckboxOptions(label: "Flour", on: true, onChange: { [heard] in heard($0) })))
        let chip = stage.add(ChipModel(ChipOptions(label: "Vegan", onChange: { [heard] in heard($0) })))
        wifi.setOn(true)
        #expect(heard.all.isEmpty && one("wi-fi")?.on == true)
        #expect(use("wi-fi", .set(1)) == .done && heard.all.isEmpty)       // It is already
        #expect(use("wi-fi", .set(0)) == .done && use("flour", .flip(on: false)) == .done && use("vegan", .flip(on: true)) == .done)
        #expect(!wifi.isOn && !box.isOn && chip.isOn && heard.all == ["false", "false", "true"])
        #expect(use("vegan", .invoke()) == .unsupported)
    }

    @Test func choices() {
        let period = stage.add(SegmentedModel(SegmentedOptions(label: "Period", choices: ["Day", "Week"], onChange: { [heard] in heard($0) })))
        let units = stage.add(RadioModel(RadioOptions(label: "Units", choices: ["Metric", "Imperial"], chosen: 7, onChange: { [heard] in heard($0) })))
        #expect(period.chosen == 0 && units.chosen == -1 && one("units")?.focused == nil)
        stage.turn(2)
        #expect(stage.focused === period && stage.focusedStop == 0)
        stage.turn(1)
        stage.press()
        #expect(period.chosen == 1 && heard.all == ["1"])
        stage.press()                               // Also when it was chosen already
        #expect(heard.all == ["1", "1"])
        #expect(use("units", .select(option: "imperial")) == .done && units.chosen == 1)
        #expect(use("units", .select(option: "none")) == .unknownOption && use("units", .focus(9)) == .badArguments)
        #expect(use("units", .move(-1)) == .done && stage.focused === units && stage.focusedStop == 0 && units.chosen == 1)
        #expect(use("units", .select()) == .done && units.chosen == 0)
        period.choose(-1)
        #expect(period.chosen == -1)
    }

    // MARK: Values

    @Test func ranges() {
        let slider = stage.add(SliderModel(SliderOptions(label: "Heat", value: 20, min: 5, max: 30, step: 0.5, unit: "\u{B0}", onChange: { [heard] in heard($0) })))
        slider.setValue(99)
        #expect(slider.value == 30 && heard.all.isEmpty && slider.words(21.5) == "21.5\u{B0}")
        #expect(use("heat", .nudge(1)) == .noEffect && use("heat", .set(20.3)) == .done)
        #expect(slider.value == 20.5 && heard.all == ["20.5"])
        slider.setValue(20.3)                       // Code can leave the steps
        #expect(slider.value == 20.3)
        slider.setRange(min: 0, max: 10, step: 1)
        #expect(slider.value == 10)
        let number = NumberModel(NumberOptions(value: 0.1, max: 1, step: 0.1))
        number.nudge(2)
        #expect(number.value == 0.3 && number.words(5) == "5.0")
        let balance = SliderModel(SliderOptions(value: -5, min: -10, max: 10))
        #expect(balance.filled == 0.25...0.5)       // From the middle
    }

    @Test func rating() {
        let stars = stage.add(RatingModel(RatingOptions(value: 3, onChange: { [heard] in heard($0) })))
        #expect(stars.id == "rating")
        stars.tapped(star: 4)
        stars.tapped(star: 4)
        #expect(stars.value == 3 && heard.all == ["4", "3"])
    }

    @Test func rangeSlider() {
        let comfort = stage.add(RangeSliderModel(RangeSliderOptions(label: "Comfort", low: 19, high: 23, min: 10, max: 30, onChange: { [heard] in heard("\($0) \($1)") })))
        stage.add(ButtonModel(ButtonOptions(label: "Save")))
        stage.turn(1)
        stage.press()
        stage.turn(9)                               // Never past the other
        #expect(comfort.low == 23 && stage.isHeld)
        stage.turn(-3)
        stage.press()
        stage.turn(2)
        #expect(comfort.low == 20 && comfort.high == 25 && stage.isHeld)
        stage.press()
        #expect(!stage.isHeld && heard.all == ["23.0 23.0", "20.0 23.0", "20.0 25.0"])
        #expect(one("comfort-low")?.max == 25 && one("comfort-high")?.min == 20)
        #expect(use("comfort-high", .set(12)) == .done && comfort.high == 20)
    }

    @Test func whatIsOnlyShownOffersNothing() {
        let progress = stage.add(ProgressModel(ProgressOptions(label: "Copying"))), ring = stage.add(ProgressRingModel())
        let gauge = stage.add(GaugeModel(GaugeOptions(label: "Pressure", max: 4))), spark = stage.add(SparklineModel(SparklineOptions(values: [1, 2, 3])))
        let stat = stage.add(StatModel(StatOptions(label: "Steps", value: "1"))), steps = stage.add(StepsModel(StepsOptions(steps: ["A", "B"])))
        for one in [SpinnerModel(), SkeletonModel(SkeletonOptions(shape: .line)), BadgeModel(), AvatarModel(), DividerModel(), TextModel(), EmptyModel(),
                    SectionModel(SectionOptions(label: "Home")), TimelineModel(TimelineOptions(moments: [])), TableModel(), DotsModel(DotsOptions(count: 3))] as [Component] {
            stage.add(one)
        }
        progress.set(3)
        ring.set(-1)
        gauge.set(9)
        spark.push(4)
        stat.set("2", change: "+1")
        steps.set(9)
        #expect(progress.value == 1 && ring.value == 0 && gauge.value == 9 && spark.options.values == [2, 3, 4] && stat.options.change == "+1" && steps.now == 2)
        #expect(offered.isEmpty && stage.reachable.isEmpty)
        #expect(Words.percent(0.255) == "26%" && Words.number(-0.001, step: 0.1) == "0.0" && Words.number(3, step: 1, unit: "min") == "3 min")
        #expect(Words.initials("Ada Byron King") == "AB" && Words.initials("") == "")
    }

    // MARK: Showing things

    @Test func cardsAndRows() {
        let card = stage.add(CardModel(CardOptions(title: "Living room")))
        let light = card.add(ToggleModel(ToggleOptions(label: "Lights")))
        #expect(offered.map(\.id) == ["lights"] && light.parent === card)
        stage.add(CardModel(CardOptions(title: "Whole", onPress: { [heard] in heard("card") })))
        let row = stage.add(RowModel(RowOptions(label: "Wi-Fi", onPress: { [heard] in heard("row") })))
        let check = stage.add(RowModel(RowOptions(label: "Night", trailing: .check, onPress: { [heard] in heard("no") }, onChange: { [heard] in heard($0) })))
        #expect(use("whole", .invoke()) == .done && use("wi-fi", .invoke()) == .done && use("wi-fi", .flip(on: true)) == .unsupported)
        #expect(use("night", .set(1)) == .done && use("night", .invoke()) == .unsupported && check.isOn)
        #expect(heard.all == ["card", "row", "true"] && row.isFollowed && !check.isFollowed)
        #expect(stage.add(RowModel(RowOptions(label: "Address"))).stops == 0)
        #expect(stage.add(CardModel()).id == "card")
        card.setHidden(true)
        #expect(one("lights") == nil && !light.isOffered)
    }

    @Test func alert() {
        let rain = stage.add(AlertModel(AlertOptions(title: "Rain", canClose: true, onClose: { [heard] in heard("closed") })))
        #expect(one("close-rain")?.label == "Close Rain")
        stage.turn(1)
        stage.press()
        stage.press()                               // It is gone
        #expect(rain.isHidden && heard.all == ["closed"] && offered.isEmpty)
    }

    @Test func breadcrumb() {
        let way = stage.add(BreadcrumbModel(BreadcrumbOptions(label: "Where", path: ["Home", "Music", "Jazz"], onChange: { [heard] in heard($0) })))
        #expect(way.stops == 2 && one("where")?.total == 3)
        #expect(use("where", .select(option: "music")) == .done && heard.all == ["1"])
        #expect(use("where", .focus(2)) == .noEffect && stage.focused == nil)      // Here isn't a place for the dial
    }

    // MARK: Choosing and moving

    @Test func tabs() {
        let tabs = stage.add(TabsModel(TabsOptions(label: "Room", choices: ["Lights", "Heat", "Music"], onChange: { [heard] in heard($0) })))
        stage.turn(1)
        stage.turn(2)
        #expect(tabs.aimed == 2 && tabs.chosen == 0)
        stage.press()
        #expect(tabs.chosen == 2 && heard.all == ["2"])
        tabs.choose(0)
        #expect(tabs.aimed == 0 && heard.all == ["2"])
    }

    @Test func carousel() {
        let rooms = stage.add(CarouselModel(CarouselOptions(label: "Rooms", onChange: { [heard] in heard($0) })))
        let light = rooms.addPage("Kitchen").add(ToggleModel(ToggleOptions(label: "Light"))), fan = rooms.addPage("Attic").add(ToggleModel(ToggleOptions(label: "Fan")))
        #expect(offered.map(\.id) == ["rooms", "light", "fan"] && one("rooms")?.items.map(\.id) == ["kitchen", "attic"])
        #expect(use("rooms", .move(5)) == .done && rooms.now == 1 && heard.all == ["1"])
        stage.turn(to: light)                       // Its page comes with it
        #expect(rooms.now == 0 && heard.all == ["1"])
        #expect(use("rooms", .select(option: "attic")) == .done && use("rooms", .select(option: "page-2")) == .unknownOption)
        #expect(fan.isOffered && rooms.now == 1)
    }

    @Test func list() {
        let songs = stage.add(ListModel(ListOptions(title: "Songs", count: 5000, item: { ListItem(label: "Song \($0)") }, focused: 100, onPick: { [heard] in heard($0) })))
        let now = one("songs")
        #expect(now?.itemsStart == 50 && now?.items.count == 101 && now?.focused == 100 && now?.total == 5000)
        stage.turn(2)
        #expect(songs.now == 102 && stage.isHeld)
        stage.press()
        #expect(heard.all == ["102"] && stage.isHeld)      // It never lets go
        #expect(!stage.back())
        #expect(use("songs", .select(option: "song-7")) == .done && songs.now == 7 && heard.all.last == "7")
        songs.setCount(3)
        #expect(songs.now == 2)
        songs.setCount(0)
        #expect(songs.stops == 0 && use("songs", .select()) == .noEffect)
        #expect(ListModel(items: ["", "A"].map { ListItem(label: $0) }).item(0).id == "item-1")
    }

    @Test func wheel() {
        let wheel = stage.add(WheelModel(WheelOptions(label: "Size", items: ["S", "M", "L"], loops: true, onChange: { [heard] in heard($0) })))
        stage.turn(-1)
        #expect(wheel.chosen == 2 && wheel.turnedTo == -1 && heard.all == ["2"])
        #expect(use("size", .select(option: "m")) == .done && wheel.chosen == 1)
        #expect(use("size", .select()) == .done && use("size", .focus(3)) == .badArguments)
        let fixed = WheelModel(WheelOptions(count: 2, item: { "\($0)" }, chosen: 1))
        fixed.turned(5)
        #expect(fixed.chosen == 1 && fixed.count == 2)
    }

    @Test func select() {
        let theme = stage.add(SelectModel(SelectOptions(label: "Theme", choices: ["Slate", "Sand"], onChange: { [heard] in heard($0) })))
        #expect(offered.map(\.id) == ["theme", "theme-options"] && one("theme")?.label == "Theme: Slate")
        stage.turn(1)
        stage.press()
        let list = stage.focused as? ListModel
        #expect(stage.isCovered && stage.isHeld && list?.item(0).chosen == true)
        // The list is its own, so what it covers is still offered
        #expect(offered.map(\.id) == ["theme", "theme-options", "back"] && stage.registry.contexts.last?.owner == "theme")
        stage.turn(1)
        stage.press()
        #expect(theme.chosen == 1 && !stage.isCovered && heard.all == ["1"] && stage.focused === theme)
        #expect(use("theme", .invoke(option: "sand")) == .done && heard.all == ["1"])      // It is already
        #expect(use("theme", .invoke(option: "mud")) == .unknownOption)
        #expect(use("theme", .invoke()) == .done && use("back", .invoke()) == .done && !stage.isCovered)
    }

    @Test func menu() {
        let items = [MenuItem(label: "Share", onPress: { [heard] in heard("share") }), MenuItem(label: "Delete", onPress: { [heard] in heard("delete") }, id: "del")]
        let menu = stage.add(MenuModel(MenuOptions(items: items, radial: true)))
        #expect(menu.id == "more" && !menu.showsWords)
        #expect(use("more", .invoke(option: "del")) == .done && heard.all == ["delete"])
        menu.open()
        stage.turn(1)
        #expect(stage.focused is RadialModel)
        stage.press()
        #expect(heard.all == ["delete", "share"] && !stage.isCovered)
    }

    @Test func radial() {
        let modes = stage.add(RadialModel(RadialOptions(label: "Mode", items: (0..<12).map { ListItem(label: "M\($0)") }, onPick: { [heard] in heard($0) })))
        #expect(modes.stops == 8 && one("mode")?.total == 8)
        stage.turn(1)
        stage.turn(-1)
        #expect(stage.focusedStop == 0)             // It stops at the first and the last
        #expect(use("mode", .select(option: "m3")) == .done && use("mode", .focus(2)) == .done && use("mode", .select()) == .done)
        #expect(heard.all == ["3", "2"])
    }

    @Test func accordion() {
        let page = stage.add(PageModel())
        let first = page.add(AccordionModel(AccordionOptions(label: "First", open: true))), second = page.add(AccordionModel(AccordionOptions(label: "Second", onChange: { [heard] in heard($0) })))
        let inside = second.add(ToggleModel(ToggleOptions(label: "Inside")))
        #expect(!inside.isOffered && one("inside") == nil)
        stage.tap(second)
        #expect(second.isOn && !first.isOn && inside.isOffered && heard.all == ["true"])
        #expect(use("first", .flip(on: true)) == .done && first.isOn && second.isOn)     // Others only open what they asked for
    }

    // MARK: Over other things

    @Test func dialog() {
        stage.add(ButtonModel(ButtonOptions(label: "Behind")))
        let sure = stage.dialog(DialogOptions(title: "Delete it?", buttons: [DialogButton(label: "Keep"), DialogButton(label: "Delete", tone: .danger, onPress: { [heard, stage] in heard("deleted \(stage.isCovered)") })]))
        sure.onClosed { [heard] in heard("closed") }
        #expect(offered.map(\.id) == ["keep", "delete", "back"] && offered.allSatisfy { !$0.primary })
        #expect(stage.focused?.id == "keep")        // Not on what can't be undone
        #expect(use("behind", .invoke()) == .unknown)
        stage.turn(1)
        stage.press()
        #expect(heard.all == ["closed", "deleted false"] && offered.map(\.id) == ["behind"])
        stage.dialog(DialogOptions(buttons: [DialogButton(label: "No"), DialogButton(label: "Yes")]))
        #expect(stage.focused?.id == "yes" && one("yes")?.primary == true)
        #expect(stage.back() && !stage.isCovered)
        stage.dialog(DialogOptions(buttons: [DialogButton(label: "Yes")], canLeave: false))
        #expect(stage.back() && stage.isCovered)          // It is used up, or whoever asks would leave the app behind it
    }

    @Test func sheetAndPopover() {
        let volume = stage.add(ButtonModel(ButtonOptions(label: "Volume")))
        let sheet = stage.sheet(SheetOptions(title: "Lamp"))
        sheet.content.add(SliderModel(SliderOptions(label: "Brightness")))
        #expect(offered.map(\.id) == ["brightness", "back"] && stage.registry.contexts.map(\.id) == ["main", "sheet"])
        sheet.close()
        let more = stage.popover(PopoverOptions(about: volume))
        more.add(SliderModel(SliderOptions(label: "Kitchen")))
        #expect(stage.registry.contexts.map(\.id) == ["main", "volume-more"] && offered.map(\.id) == ["kitchen", "back"])
        #expect(stage.back() && !stage.isCovered && one("volume") != nil)
    }

    @Test func toastsAndHintsGoAwayByThemselves() async {
        let clock = Clock(), stage = Stage(sleep: { await clock.wait($0) }), save = stage.add(ButtonModel(ButtonOptions(label: "Save")))
        stage.toast(ToastOptions(text: "One"))
        let two = stage.toast(ToastOptions(text: "Two", action: "Undo", onAction: { [heard] in heard("undo") }))
        #expect(stage.notices.count == 1 && stage.registry.list().map(\.id) == ["save", "undo"])
        #expect(stage.registry.operate("undo", .invoke()) == .done && heard.all == ["undo"] && two.stage == nil)
        let hint = stage.hint(HintOptions(about: save, text: "Only here"))
        #expect(hint.id == "hint" && stage.notices.count == 1)
        #expect(await soon { clock.count == 3 })
        clock.ring()
        #expect(await soon { stage.notices.isEmpty })
    }

    // MARK: Codes, times, colours, days

    @Test func keypad() {
        let pad = stage.add(KeypadModel(KeypadOptions(digits: 3, onDone: { [heard] in heard($0) })))
        #expect(pad.stops == 11 && one("keypad")?.label == "Keypad" && one("keypad")?.items.map(\.id).suffix(2) == ["0", "delete"])
        for key in ["1", "2", "delete", "0"] { #expect(use("keypad", .select(option: key)) == .done) }
        #expect(pad.entered == "10" && !stage.registry.json(.init(app: "a")).contains("\"10\""))
        pad.onDone { [heard, weak pad] in heard($0); pad?.wrong() }
        stage.tap(pad, stop: 8)
        #expect(heard.all == ["109"] && pad.entered.isEmpty && pad.isWrong)
        let any = KeypadModel(KeypadOptions(digits: 0, onDone: { [heard] in heard($0) }))
        #expect(any.stops == 12)
        any.activate(0)
        any.activate(9)
        #expect(heard.all.last == "1" && any.entered.isEmpty)
    }

    @Test func timePicker() {
        let wake = stage.add(TimePickerModel(TimePickerOptions(label: "Wake up", hour: 23, minute: 47, step: 5, onChange: { [heard] in heard("\($0):\($1)") })))
        stage.add(ButtonModel(ButtonOptions(label: "Save")))
        #expect(wake.minute == 47 && one("wake-up-minute")?.value == 47 && one("wake-up-minute")?.max == 55)
        stage.turn(1)
        stage.press()
        stage.turn(2)
        stage.press()
        stage.turn(3)
        #expect(wake.hour == 1 && wake.minute == 0 && heard.all == ["1:47", "1:0"])        // Both go around
        stage.press()
        #expect(!stage.isHeld)
        #expect(use("wake-up-minute", .set(59)) == .done && wake.minute == 55 && use("wake-up-hour", .set(24)) == .badArguments)
        #expect(use("wake-up-hour", .nudge(-2)) == .done && wake.hour == 23)
        #expect(TimePickerModel(TimePickerOptions(hour: 13, twelve: true)).words == "1:00 PM")
        let uneven = TimePickerModel(TimePickerOptions(minute: 59, step: 7))
        #expect(uneven.minute < 60)
    }

    @Test func colorPicker() {
        let lamp = stage.add(ColorPickerModel(ColorPickerOptions(label: "Lamp", hue: 358, onChange: { [heard] rgb, _, _, _, _ in heard(rgb) })))
        stage.turn(1)
        #expect(lamp.hue == 2)
        stage.press()
        #expect(lamp.part == .third)
        stage.turn(5)
        #expect(lamp.light == 60)
        #expect(use("lamp-hue", .set(120)) == .done && use("lamp-light", .set(50)) == .done && lamp.color == 0x00FF00 && heard.all.last == "#00FF00")
        #expect(use("lamp-light", .nudge(1)) == .done && lamp.light == 51)
        #expect(ColorPickerModel.color(hue: 0, light: 0) == 0 && ColorPickerModel.color(hue: 0, light: 100) == 0xFFFFFF && ColorPickerModel.color(hue: 240, light: 50) == 0x0000FF)
    }

    @Test func calendar() {
        let days = stage.add(CalendarModel(CalendarOptions(date: .day(ArxDate(year: 2026, month: 12, day: 31)), onChange: { [heard] in heard($0) })))
        stage.turn(1)
        #expect(days.date == ArxDate(year: 2027, month: 1, day: 1) && one("calendar")?.items.first?.id == "2027-01-01")
        #expect(use("calendar", .select(option: "2027-01-31")) == .done)
        days.go(months: 1)
        #expect(days.date == ArxDate(year: 2027, month: 2, day: 28) && heard.all == ["2027-01-01", "2027-01-31", "2027-02-28"])
        #expect(days.before == 0 && ArxDate(year: 2026, month: 12, day: 22).weekday == 2 && ArxDate.days(in: 2, of: 2028) == 29)
        #expect(ArxDate("2026-02-30") == nil && ArxDate("2026-12-22")?.adding(days: -22).description == "2026-11-30")
    }

    // MARK: Music

    @Test func transport() {
        let player = stage.add(TransportModel(TransportOptions(onNext: { [heard] in heard("next") }, onPlay: { [heard] in heard($0) })))
        #expect(offered.map(\.id) == ["player-play", "player-next"] && one("player-play")?.label == "Play")
        stage.tap(player, stop: 0)
        #expect(player.isPlaying && one("player-play")?.label == "Play" && one("player-play")?.on == true && player.drawnName(0) == "Pause" && one("player-play")?.primary == true)
        #expect(use("player-next", .invoke()) == .done && heard.all == ["true", "next"])
    }

    @Test func nowPlaying() {
        let song = stage.add(NowPlayingModel(NowPlayingOptions(title: "Night Drive", seconds: 100, at: 10, onSeek: { [heard] in heard($0) }, transport: TransportOptions(onNext: {}))))
        #expect(offered.map(\.id) == ["player-play", "player-next", "player-position"])
        stage.turn(1)
        #expect(stage.focused === song)
        stage.press()
        stage.turn(2)
        #expect(song.at == 20 && heard.all == ["20.0"])
        stage.press()
        stage.turn(1)
        #expect(stage.focused === song.transport)
        song.setAt(500)
        #expect(song.at == 100 && heard.all == ["20.0"])
        song.setTrack(title: "Radio", artist: "", seconds: 0)
        #expect(song.at == 0 && song.stops == 0 && one("player-position") == nil && Words.clock(185) == "3:05")
    }

    // MARK: From data

    @Test func dataSaysWhatHappened() throws {
        var events: [ArxEvent] = []
        let told: @MainActor (ArxEvent) -> Void = { events.append($0) }
        try Factory.add("slider", ["label": "Level", "on_change": true], to: stage, told: told)
        try Factory.add("menu", ["label": "More", "items": [["label": "Share", "on_press": true]]], to: stage, told: told)
        #expect(use("level", .set(7)) == .done && use("more", .invoke(option: "share")) == .done)
        #expect(events == [ArxEvent(id: "level", component: "slider", event: "on_change", arguments: [7]),
                           ArxEvent(id: "more", component: "menu", event: "items.0.on_press", arguments: [])])
    }

    @Test func dataIsRefusedWithAReason() {
        func error(_ name: String, _ values: [String: ArxValue]) -> FactoryError? {
            do { _ = try Factory.make(name, values); return nil } catch { return error as? FactoryError }
        }
        #expect(error("knob", [:]) == .unknownComponent("knob") && error("dots", [:]) == .missing("count"))
        #expect(error("slider", ["value": "a lot"]) == .wrong("value", expected: "a number"))
        #expect(error("button", ["icon": "nothing"])?.description == "\"icon\" has to be the name of an icon.")
        #expect(error("gauge", ["bands": [["to": 3]]]) == .missing("bands.0.tone") && error("dialog", [:]) == .needsStage("dialog"))
        #expect(error("button", ["width": 0]) != nil && error("calendar", ["date": "2026-13-01"]) != nil && error("dots", ["count": 1.5]) != nil)
    }
}
