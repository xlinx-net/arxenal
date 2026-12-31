import Testing
@testable import Arxenal

/// Every method of the catalogue, called. A name that isn't here, or that no longer compiles, is found out.
@MainActor @Suite struct MethodTests {
    typealias Calls = [String: @MainActor () -> Void]

    private func used(on stage: Stage) -> [String: Calls] {
        func toggling<O: TogglingOptions>(_ one: TogglingModel<O>, resets: Bool = false) -> Calls {
            let more: Calls = resets ? ["reset": { one.setOn(false); one.reset(); #expect(one.isOn) }] : [:]
            return more.merging(["on": { _ = one.isOn }, "set_on": { one.setOn(true) }, "flip": { one.flip() }, "on_change": { one.onChange { _ in } }]) { $1 }
        }
        func ranged<O: RangedOptions>(_ one: RangedModel<O>) -> Calls {
            ["value": { _ = one.value }, "shown": { _ = one.shown }, "min": { _ = one.min }, "max": { _ = one.max }, "set_value": { one.setValue(1) },
             "set_range": { one.setRange(min: 0, max: 5, step: 1) }, "nudge": { one.nudge(1) }, "on_change": { one.onChange { _ in } }]
        }
        func pressing<O: PressingOptions>(_ one: PressingModel<O>) -> Calls {
            ["on_press": { one.onPress {} }, "set_icon": { one.setIcon(.heart) }, "set_loading": { one.setLoading(true) }, "loading": { _ = one.isLoading }]
        }
        let button = stage.add(ButtonModel(ButtonOptions(label: "About"))), page = stage.add(PageModel()), keypad = KeypadModel(), wheel = WheelModel()
        let badge = BadgeModel(), avatar = AvatarModel(), card = CardModel(), row = RowModel(), section = SectionModel(SectionOptions(label: "A")), text = TextModel()
        let timeline = TimelineModel(TimelineOptions(moments: [])), steps = StepsModel(StepsOptions(steps: ["A"])), table = TableModel(), accordion = AccordionModel()
        let range = RangeSliderModel(), progress = ProgressModel(), ring = ProgressRingModel(), gauge = GaugeModel(), stat = StatModel(), spark = SparklineModel()
        let dots = DotsModel(DotsOptions(count: 2)), carousel = CarouselModel(), list = ListModel(), select = stage.add(SelectModel()), menu = stage.add(MenuModel())
        let time = TimePickerModel(), color = ColorPickerModel(), calendar = CalendarModel(), transport = TransportModel(), playing = NowPlayingModel()
        let alert = AlertModel(), address = Ipv4FieldModel(), long = Ipv6FieldModel(), prefix = PrefixFieldModel(), mask = MaskFieldModel(), network = CidrFieldModel(), port = PortFieldModel()
        let mac = MacFieldModel(), host = stage.add(HostFieldModel()), signal = SignalModel(), networkRow = NetworkRowModel(), colorField = ColorFieldModel(), alpha = AlphaSliderModel()
        let channels = ChannelsModel(), swatches = SwatchesModel(), well = stage.add(ColorWellModel()), keyboard = KeyboardModel(), field = stage.add(TextFieldModel()), secret = stage.add(SecretFieldModel())
        let search = stage.add(SearchFieldModel()), code = CodeFieldModel(), hex = HexFieldModel()
        let sheet = stage.sheet(), popover = stage.popover(PopoverOptions(about: button))
        // One by one: the compiler takes very long over a single literal
        var all: [String: Calls] = [:]
        all["page"] = ["content": { page.add(TextModel()) }, "set_title": { page.setTitle("A") }, "scroll_to": { page.scroll(to: text) },
            "scroll_by": { page.scrollBy(1) }, "scroll_to_top": { page.scrollToTop() }]
        all["button"] = pressing(button)
        all["icon_button"] = pressing(IconButtonModel(IconButtonOptions(icon: .heart, label: "Like", onPress: nil)))
        all["segmented"] = choosing(SegmentedModel(SegmentedOptions(choices: ["A", "B"], resetTo: "b")), resets: true)
        let toggle = ToggleModel(ToggleOptions(resetTo: true))
        all["toggle"] = toggling(toggle, resets: true).merging(["known": { _ = toggle.isKnown }, "set_unknown": { toggle.setUnknown(); #expect(!toggle.isKnown && !toggle.isOn && toggle.reads == "not known"); toggle.setOn(false); #expect(toggle.isKnown) },
            "reads": { _ = toggle.reads }]) { $1 }
        all["checkbox"] = toggling(CheckboxModel(CheckboxOptions(resetTo: true)), resets: true)
        all["radio"] = choosing(RadioModel(RadioOptions(choices: ["A", "B"], resetTo: "b")), resets: true)
        all["chip"] = toggling(ChipModel(ChipOptions(resetTo: true)), resets: true)
        func mayBeUnknown<O: PlainRangedOptions>(_ one: RangedModel<O>) -> Calls {
            ranged(one).merging(["known": { _ = one.isKnown }, "set_unknown": { one.setUnknown(); #expect(!one.isKnown && one.value == one.min && one.reads == "not known"); one.setValue(1); #expect(one.isKnown) },
                                 "set_must_reach": { one.setMustReach(true); #expect(one.mustReach && one.affordances[0].mustReach) }, "reads": { _ = one.reads }]) { $1 }
        }
        all["slider"] = mayBeUnknown(SliderModel())
        let dial = DialModel(DialOptions(endless: true)), fader = FaderModel()
        all["dial"] = mayBeUnknown(dial).merging(["place": { _ = dial.knob }, "control_at": { dial.controlAt(3) }, 
            "takes_hold": { _ = dial.takesHold }, "set_takes_hold": { dial.setTakesHold(.scaled); #expect(dial.takesHold == .scaled) }, "reads": { _ = dial.reads }]) { $1 }
        all["fader"] = mayBeUnknown(fader).merging(["control_at": { fader.controlAt(nil) }, 
            "takes_hold": { _ = fader.takesHold }, "set_takes_hold": { fader.setTakesHold(.jump); #expect(fader.takesHold == .jump) }, "reads": { _ = fader.reads }]) { $1 }
        all["number"] = mayBeUnknown(NumberModel())
        all["rating"] = ranged(RatingModel())
        all["range_slider"] = ["low": { _ = range.low }, "high": { _ = range.high }, "set": { range.set(low: 1, high: 2) },
                               "set_low_says": { range.setLowSays { _ in "a" }; #expect(range.words.hasPrefix("a - ")); range.setLowSays(nil) }, "set_high_says": { range.setHighSays { _ in "" }; range.setHighSays(nil) }, "words": { _ = range.words }]
        all["progress"] = ["set": { progress.set(1) }, "value": { _ = progress.value }]
        all["progress_ring"] = ["set": { ring.set(1) }, "value": { _ = ring.value }, "set_text": { ring.setText("A") }]
        all["gauge"] = ["set": { gauge.set(1) }]
        all["stat"] = ["set": { stat.set("1", change: "2", changeTone: .danger) }, "set_trend": { stat.setTrend(.down) }, "reads": { _ = stat.reads }]
        all["sparkline"] = ["set": { spark.set([1]) }, "push": { spark.push(2) }, "mark": { spark.mark(0) }, "reads": { _ = spark.reads }]
        let reading = ReadingModel(), marquee = MarqueeModel()
        all["reading"] = ["set": { reading.set(3); #expect(reading.value == 3) }, "set_text": { reading.setText("Open"); #expect(reading.text == "Open" && reading.value == nil) }, "set_past": { reading.setPast([1, nil]) },
            "value": { _ = reading.value }, "known": { _ = reading.isKnown }, "text": { _ = reading.text }, "reads": { _ = reading.reads }]
        all["marquee"] = ["set_text": { marquee.setText("A"); #expect(marquee.reads == "A") }, "set_moves": { marquee.setMoves(false); #expect(!marquee.options.moves) }, "is_moving": { #expect(!marquee.isMoving) },
            "gone": { #expect(marquee.gone == 0) }, "reads": { _ = marquee.reads }]
        all["empty"] = ["reads": { _ = EmptyModel().reads }]
        all["badge"] = ["set_text": { badge.setText("A") }]
        all["avatar"] = ["set_picture": { avatar.setPicture(nil) }, "set_dot": { avatar.setDot(true) }]
        all["card"] = ["content": { card.add(TextModel()) }, "set_text": { card.setText("A") }]
        all["row"] = ["set_value": { row.setValue("A") }, "set_detail": { row.setDetail("A") }, "on": { _ = row.isOn }, "set_on": { row.setOn(true) }]
        all["section"] = ["set_value": { section.setValue("A") }]
        all["text"] = ["set_text": { text.setText("A") }, "set_max_lines": { text.setMaxLines(1) }, "lines": { _ = text.lines }]
        all["timeline"] = ["set": { timeline.set([]) }]
        all["steps"] = ["set": { steps.set(1) }, "now": { _ = steps.now }]
        all["breadcrumb"] = choosing(BreadcrumbModel(BreadcrumbOptions(label: "A", path: ["B"])))
        all["table"] = ["set_rows": { table.setRows([]) }]
        all["tabs"] = choosing(TabsModel())
        all["dots"] = ["set": { dots.set(1) }, "set_count": { dots.setCount(3) }]
        all["alert"] = ["set": { alert.set(title: "A", text: "B") }]
        all["carousel"] = ["add_page": { carousel.addPage("A") }, "now": { _ = carousel.now }, "show": { carousel.show(0) }]
        all["list"] = ["set_count": { list.setCount(1) }, "now": { _ = list.now }, "show": { list.show(0) }, "count": { _ = list.count }, "set_item": { list.setItem(nil) }, "show_only": { list.showOnly(nil) }]
        all["wheel"] = ["chosen": { _ = wheel.chosen }, "choose": { wheel.choose(0) }, "set_items": { wheel.setItems(["A", "B"]) }, "set_count": { wheel.setCount(2) }, "reset": { wheel.reset() }]
        all["select"] = ["open": { select.open() }, "chosen": { _ = select.chosen }, "choose": { select.choose(0) }, "set_choices": { select.setChoices(["A", "B"]) }]
        all["menu"] = ["open": { menu.open() }]
        all["radial"] = ["set_items": { RadialModel().setItems([ListItem(label: "A")]) }]
        all["accordion"] = toggling(accordion).merging(["content": { accordion.add(TextModel()) }]) { $1 }
        all["dialog"] = overlay(stage.dialog(DialogOptions()))
        all["sheet"] = overlay(sheet).merging(["content": { _ = sheet.content }]) { $1 }
        all["popover"] = overlay(popover).merging(["content": { _ = popover.content }]) { $1 }
        all["chooser"] = overlay(stage.chooser(ChooserOptions()))
        all["keypad"] = ["entered": { _ = keypad.entered }, "clear": { keypad.clear() }, "on_done": { keypad.onDone { _ in } }, "wrong": { keypad.wrong() }]
        all["time_picker"] = ["hour": { _ = time.hour }, "minute": { _ = time.minute }, "set": { time.set(hour: 1, minute: 2) },
                              "second": { #expect(time.second == nil) }, "set_second": { time.setSecond(75); #expect(time.second == 15 && time.affordances.count == 3); time.setSecond(nil); #expect(time.second == nil && time.affordances.count == 2) }]
        all["color_picker"] = ["color": { _ = color.color }, "hue": { _ = color.hue }, "light": { _ = color.light }, "set": { color.set(hue: 1, light: 2) },
            "saturation": { _ = color.saturation }, "alpha": { _ = color.alpha }, "rgba": { _ = color.rgba }, "set_rgba": { color.setRGBA(0x112233FF) },
            "color_of": { _ = ColorPickerModel.color(hue: 1, light: 2) }]
        /// What pickers of one value have as fields do (319).
        func picked<O: PickedOptions>(_ one: PickedModel<O>) -> Calls {
            ["known": { #expect(one.isKnown) }, "is_empty": { #expect(!one.isEmpty) }, "set_unknown": { one.setUnknown(); #expect(!one.isKnown && !one.isEmpty); one.setAllowEmpty(true); one.clear(); one.setAllowEmpty(false); #expect(one.isKnown) },
             "clear": { one.setAllowEmpty(true); one.clear(); #expect(one.isEmpty); one.setAllowEmpty(false); one.clear(); #expect(!one.isEmpty) }, "set_allow_empty": { one.setAllowEmpty(true); #expect(one.allowsEmpty && !one.isEmpty); one.setAllowEmpty(false) }]
        }
        all["calendar"] = picked(calendar).merging(["date": { _ = calendar.date }, "value": { #expect(calendar.value == calendar.date.description) }, "set": { #expect(calendar.set(ArxDate(year: 2026, month: 1, day: 1)) && !calendar.set(.empty)) }]) { $1 }
        all["transport"] = ["set_tempo_says": { transport.setTempo(100); transport.setTempoSays { _ in "fast" }; #expect(transport.tempo == nil || transport.reads.contains("fast") && !transport.reads.contains("bpm")); transport.setTempoSays(nil) },
                            "set_playing": { transport.setPlaying(true) }, "playing": { _ = transport.isPlaying }, "set_record": { transport.setRecord(true); #expect(transport.isRecording) },
            "set_loop": { transport.setLoop(true); #expect(transport.isLooping) }, "set_metronome": { transport.setMetronome(true); #expect(transport.hasMetronome) },
            "set_tempo": { transport.setTempo(90) }, "tempo": { #expect(transport.tempo == nil) }, "set_position": { transport.setPosition(3) }, "set_loop_ends": { transport.setLoopEnds(from: 0, to: 9) },
            "tap": { transport.tap(at: 5) }, "reads": { _ = transport.reads }]
        all["now_playing"] = ["set_track": { playing.setTrack(title: "A", artist: "B", seconds: 9) }, "set_at": { playing.setAt(3) }, "set_playing": { playing.setPlaying(true) }]
        all["ipv4_field"] = ["value": { _ = address.value }, "set_value": { #expect(address.setValue("1.2.3.4")) }, "clear": { address.clear() }]
        all["ipv6_field"] = ["value": { _ = long.value }, "set_value": { #expect(long.setValue("::1")) }]
        all["prefix_field"] = ["value": { _ = prefix.value }, "set_value": { #expect(prefix.setValue(8)) }, "set_text": { #expect(prefix.setText("/8")) }]
        all["mask_field"] = ["value": { _ = mask.value }, "prefix": { _ = mask.prefix }, "set_value": { #expect(mask.setValue("255.0.0.0")) }]
        all["cidr_field"] = ["value": { _ = network.value }, "set_value": { #expect(network.setValue("::/0")) }, "prefix": { _ = network.prefix }, "network": { _ = network.network },
            "first_host": { _ = network.firstHost }, "last_host": { _ = network.lastHost }, "broadcast": { _ = network.broadcast }, "hosts": { _ = network.hosts }]
        all["port_field"] = ["value": { _ = port.value }, "set_value": { #expect(port.setValue(8)) }, "set_text": { #expect(port.setText("8")) }]
        all["mac_field"] = ["value": { _ = mac.value }, "set_value": { #expect(mac.setValue("001122334455")) }, "is_local": { _ = mac.isLocal }, "is_multicast": { _ = mac.isMulticast }]
        all["host_field"] = ["value": { _ = host.value }, "set_value": { #expect(host.setValue("nas")) }, "kind": { _ = host.kind }, "type": { host.type() }, "typing": { _ = host.typing }, "clear": { host.clear() }]
        all["signal"] = ["set_dbm": { signal.setDbm(-30) }, "set_share": { signal.setShare(1) }, "share": { _ = signal.share }, "bars": { _ = signal.bars }, "set_known": { signal.setKnown(true) }, "reads": { _ = signal.reads }]
        all["network_row"] = ["set_dbm": { networkRow.setDbm(-30) }, "set_share": { networkRow.setShare(1) }, "bars": { _ = networkRow.bars }, "in_use": { _ = networkRow.inUse }, "set_in_use": { networkRow.setInUse(true) }]
        all["color_field"] = ["value": { _ = colorField.value }, "rgba": { _ = colorField.rgba }, "set_value": { #expect(colorField.setValue("#fff")) }]
        all["alpha_slider"] = ["value": { _ = alpha.value }, "set_value": { alpha.setValue(1) }, "set_color": { alpha.setColor(0xFF) }, "why_not": { _ = alpha.whyNot("x") }]
        all["channels"] = ["value": { _ = channels.value }, "rgba": { _ = channels.rgba }, "channel": { _ = channels.channel(0) }, "set_value": { #expect(channels.setValue("#fff")) }, "why_not": { _ = channels.whyNot("x") }]
        all["swatches"] = ["value": { _ = swatches.value }, "chosen": { _ = swatches.chosen }, "choose": { swatches.choose("") }, "use": { swatches.use("#fff") }, "remembered": { _ = swatches.remembered }, "set_colors": { swatches.setColors([Swatch(color: "#000")]) },
            "why_not": { _ = swatches.whyNot("x") }]
        all["color_well"] = picked(well).merging(["value": { _ = well.value }, "rgba": { _ = well.rgba }, "set_value": { #expect(well.setValue("#fff")) }, "open": { well.open() }, "why_not": { _ = well.whyNot("x") }]) { $1 }
        all["keyboard"] = ["layout": { _ = keyboard.layout }, "page": { _ = keyboard.page }, "show": { keyboard.show(.signs) }, "shifted": { _ = keyboard.isShifted }, "caps": { _ = keyboard.hasCaps },
            "set_shift": { keyboard.setShift(true) }]
        func letters<O: LetterOptions>(_ one: LetterFieldModel<O>) -> Calls {
            ["value": { _ = one.value }, "set_value": { #expect(one.setValue("a")) }, "type": { one.type() }, "typing": { _ = one.typing }, "clear": { one.clear() }]
        }
        all["text_field"] = letters(field)
        all["secret_field"] = letters(secret).merging(["shows": { _ = secret.shows }, "show": { secret.show(true) }]) { $1 }
        all["search_field"] = letters(search)
        all["code_field"] = ["value": { _ = code.value }, "is_full": { _ = code.isFull }, "entered": { _ = code.entered }, "set_value": { #expect(code.setValue("123456")) }, "wrong": { code.wrong() }, "clear": { code.clear() }]
        all["hex_field"] = ["value": { _ = hex.value }, "set_value": { #expect(hex.setValue("00000000")) }, "bytes": { _ = hex.bytes }]
        let toast = stage.toast(ToastOptions(text: "A", ms: 0))
        all["toast"] = ["set": { toast.set(ToastOptions(text: "B", ms: 0)); #expect(toast.options.text == "B") }]
        for (name, more) in fourth(on: stage) { all[name] = more }
        return all
    }

    /// Those of the fourth round.
    private func fourth(on stage: Stage) -> [String: Calls] {
        let hold = HoldToConfirmModel(), slide = SlideToConfirmModel(), read = ReadFirstModel(), day = DateFieldModel(DateFieldOptions(allowEmpty: true)), days = DateRangeModel(DateRangeOptions(allowEmpty: true))
        let length = DurationFieldModel(), down = CountdownModel(), up = StopwatchModel(), line = LineChartModel(), bars = BarChartModel(), meter = LevelMeterModel(), range = RangeBarModel()
        let code = QrCodeModel(), log = LogViewModel(), pairs = KeyValuesModel(), block = CodeBlockModel(), badges = BadgeRowModel(), steps = StepProgressModel(), tree = TreeModel()
        let lists = TransferListModel(), tags = TagFieldModel(), combo = ComboBoxModel(), stepper = StepperModel(StepperOptions(units: [ArxUnit(label: "A"), ArxUnit(label: "B", factor: 2)])), pin = PinPadModel(), gradient = GradientFieldModel()
        func counting<O: CountingOptions>(_ one: CountingModel<O>) -> Calls {
            ["start": { one.start() }, "stop": { one.stop() }, "reset": { one.reset() }, "running": { _ = one.isRunning }, "elapsed": { _ = one.elapsed }, "tick": { one.tick() }, "reads": { _ = one.reads }]
        }
        func chart<O: ChartOptions>(_ one: ChartModel<O>) -> Calls {
            ["points": { _ = one.points }, "set_points": { one.setPoints([ChartPoint(label: "A", value: 1)]) }, "point": { _ = one.point }, "show": { one.show(0) }, "reads": { _ = one.reads }]
        }
        var all: [String: Calls] = [:]
        all["hold_to_confirm"] = ["share": { _ = hold.share }, "asks": { #expect(!hold.isAsking) }, "refused": { _ = hold.refused }]
        all["slide_to_confirm"] = ["at": { _ = slide.at }, "asks": { #expect(!slide.isAsking) }, "refused": { _ = slide.refused }]
        all["read_first"] = ["set_text": { read.setText(title: "A", text: "B") }, "is_read": { _ = read.isRead }, "refused": { _ = read.refused }]
        all["date_field"] = ["value": { _ = day.value }, "set_value": { #expect(day.setValue("2026-12-28")) }, "clear": { day.clear(); #expect(day.value.isEmpty) }]
        all["date_range"] = ["value": { _ = days.value }, "set_value": { #expect(days.setValue("2026-12-28/2026-12-29")) }, "clear": { days.clear(); #expect(days.value.isEmpty) }, "days": { _ = days.dayCount }]
        let time = TimeFieldModel(TimeFieldOptions(allowEmpty: true)), unseen = UnseenFieldModel(UnseenFieldOptions(entered: true, mark: "a"))
        all["time_field"] = ["value": { _ = time.value }, "set_value": { #expect(time.setValue("6:45") && time.value == "06:45" && !time.setValue("24:00")) }, "has_seconds": { #expect(!time.hasSeconds) },
                             "clear": { time.clear(); #expect(time.isEmpty) }]
        all["unseen_field"] = ["value": { _ = unseen.value }, "set_value": { #expect(unseen.setValue("cat")) }, "entered": { _ = unseen.entered }, "set_entered": { unseen.setEntered(nil); #expect(unseen.entered == nil) },
                               "set_mark": { unseen.setMark("b") }, "was_taken": { unseen.wasTaken(mark: "c"); #expect(unseen.value.isEmpty && unseen.entered == true) }, "type": { unseen.type() },
                               "typing": { #expect(!unseen.typing) }, "clear": { unseen.clear(); #expect(unseen.entered == false) }]
        all["duration_field"] = ["value": { _ = length.value }, "set_value": { #expect(length.setValue(90) && !length.setValue(-1)) }]
        all["countdown"] = counting(down).merging(["remaining": { _ = down.remaining }, "set_length": { down.setLength(5) }]) { $1 }
        all["stopwatch"] = counting(up)
        all["line_chart"] = chart(line).merging(["set_series": { line.setSeries([ChartSeries(values: [1, nil])]); #expect(line.points.count == 2 && line.series.count == 1); line.setSeries([]) }]) { $1 }
        all["bar_chart"] = chart(bars)
        all["level_meter"] = ["set": { meter.set(1, peak: 2) }, "value": { _ = meter.value }, "reads": { _ = meter.reads }]
        all["range_bar"] = ["set": { range.set(1) }, "value": { _ = range.value }, "is_inside": { _ = range.isInside }, "reads": { _ = range.reads }]
        all["qr_code"] = ["set_text": { #expect(code.setText("A") && !code.setText(String(repeating: "a", count: 272))) }, "fits": { _ = code.fits }, "code": { _ = code.code }, "reads": { _ = code.reads }]
        all["log_view"] = ["add": { log.add("A") }, "clear": { log.clear() }, "to_end": { log.toEnd() }, "follows": { _ = log.follows }, "unseen": { _ = log.unseen }, "count": { _ = log.count }]
        all["key_values"] = ["set_rows": { pairs.setRows([KeyValue(label: "A")]) }, "set_value": { #expect(!pairs.setValue("none", "B")) }, "reads": { _ = pairs.reads }]
        all["code_block"] = ["set_text": { block.setText("A") }, "reads": { _ = block.reads }]
        all["badge_row"] = ["set_badges": { badges.setBadges([BadgeOptions(text: "A")]) }, "reads": { _ = badges.reads }]
        all["step_progress"] = ["set": { steps.set(1, 0.5) }, "step": { _ = steps.step }, "reads": { _ = steps.reads }]
        all["tree"] = ["chosen": { _ = tree.chosen }, "choose": { tree.choose("") }, "set_open": { tree.setOpen("a", true) }, "is_open": { _ = tree.isOpen("a") }, "set_nodes": { tree.setNodes([TreeNode(label: "A")]) }]
        all["transfer_list"] = ["chosen": { _ = lists.chosen }, "set_chosen": { lists.setChosen([]) }, "set_items": { lists.setItems([TransferItem(label: "A")]) }, "refused": { _ = lists.refused }]
        all["tag_field"] = ["tags": { _ = tags.tags }, "text": { _ = tags.text }, "set_tags": { #expect(tags.setTags(["A"]) && !tags.setTags(["A", "a"])) }]
        all["combo_box"] = ["chosen": { _ = combo.chosen }, "choose": { combo.choose(-1) }, "set_choices": { combo.setChoices(["A"]) }]
        all["stepper"] = ["known": { _ = stepper.isKnown }, "set_unknown": { stepper.setUnknown(); #expect(!stepper.isKnown && stepper.value == 0); stepper.setValue(1); #expect(stepper.isKnown) },
            "set_must_reach": { stepper.setMustReach(true); #expect(stepper.mustReach && stepper.affordances[0].mustReach) }, "reads": { _ = stepper.reads }, "value": { _ = stepper.value }, "shown": { _ = stepper.shown }, "unit": { _ = stepper.unit }, "set_value": { stepper.setValue(1) }, "set_unit": { #expect(stepper.setUnit("b") && !stepper.setUnit("c")) }]
        all["pin_pad"] = ["wrong": { pin.wrong() }, "right": { pin.right() }, "unlock": { pin.unlock() }, "is_locked": { _ = pin.isLocked }, "tries_left": { _ = pin.triesLeft }]
        all["gradient_field"] = ["value": { _ = gradient.value }, "set_value": { #expect(gradient.setValue("#fff, #000")) }, "colors": { _ = gradient.colors }]
        return all.merging(sensors()) { $1 }.merging(moves(on: stage)) { $1 }.merging(sound(on: stage)) { $1 }
    }

    /// What music and sound need.
    private func sound(on stage: Stage) -> [String: Calls] {
        let cell = stage.add(CellModel()), grid = stage.add(CellGridModel(CellGridOptions(rows: ["A"], columns: ["B"]))), shape = EnvelopeModel(), wave = WaveformModel(WaveformOptions(length: 10, start: 1, end: 8)), scope = ScopeModel(), spectrum = SpectrumModel()
        let keys = stage.add(KeysModel()), steps = StepSequencerModel(), roll = PianoRollModel(), clips = ClipGridModel(ClipGridOptions(tracks: ["A"], scenes: ["B"])), scale = ScaleChooserModel()
        let strip = MixerStripModel(MixerStripOptions(onPan: { _ in }, onMute: { _ in })), meter = StereoMeterModel(), note = NoteFieldModel(), monitor = MidiMonitorModel()
        var all: [String: Calls] = [:]
        all["cell"] = ["set_amount_says": { cell.setAmountSays { "\($0)" }; #expect(cell.percent(0) == "\(cell.amount)"); cell.setAmountSays(nil) },
                       "on": { _ = cell.isOn }, "amount": { _ = cell.amount }, "is_held": { _ = cell.isTaken }, "set": { cell.set(on: true, amount: 0.5); #expect(cell.isOn && cell.amount == 0.5) }, "set_held": { cell.setHeld(false) },
            "nudge": { cell.nudge(1) }, "use_hold": { cell.useHold() }, "reset_amount": { cell.resetAmount() }, "reads": { _ = cell.reads }]
        all["cell_grid"] = ["cells": { _ = grid.cells }, "set_cells": { grid.setCells([GridCell(row: "a", column: "b", on: true)]) }, "set_names": { grid.setNames(rows: ["A"], columns: ["B", "C"]) },
            "nudge": { grid.nudge(row: "a", column: "b", by: 1) }, "use_hold": { grid.useHold() }, "held_by_hand": { #expect(grid.heldByHand == nil) }, "reads": { _ = grid.reads }]
        all["envelope"] = ["set_time_says": { shape.setTimeSays("attack") { _ in "soon" }; #expect(shape.reads.contains("Attack soon")) }, "set_level_says": { shape.setLevelSays("sustain") { _ in "" }; #expect(shape.reads.contains("Sustain not known")) },
                           "stages": { _ = shape.stages }, "set_stages": { shape.setStages(.adsr) }, "set": { #expect(shape.set("attack", time: 20) && !shape.set("none")) }, "reset": { shape.reset() }, "reads": { _ = shape.reads }]
        all["waveform"] = ["set_samples": { wave.setSamples([0, 1]) }, "set_shape": { wave.setShape(.sine) }, "set_playhead": { wave.setPlayhead(2) }, "set_view": { wave.setView(zoom: 2, from: 1) },
            "set_mark": { #expect(wave.setMark("start", 2) && !wave.setMark("loop_from", 2)) }, "mark": { #expect(wave.mark("end") == 8 && wave.mark("loop_to") == nil) }, "zoom": { _ = wave.zoom }, "view": { _ = wave.viewStart },
            "reads": { _ = wave.reads }]
        all["scope"] = ["set": { scope.set([0, 1]) }, "reads": { _ = scope.reads }]
        all["spectrum"] = ["set": { spectrum.set([-20], peaks: [-10]) }, "reads": { _ = spectrum.reads }]
        all["keys"] = ["set_held": { keys.setHeld([60]) }, "set_highlight": { keys.setHighlight([0]) }, "octave": { _ = keys.octave }, "set_octave": { keys.setOctave(1) }, "sounding": { #expect(keys.sounding == nil) }, "reads": { _ = keys.reads }]
        all["step_sequencer"] = ["on": { _ = steps.on }, "set_on": { steps.setOn([SequencerStep(step: 2)]); #expect(steps.on.map(\.step) == [2]) }, "set_playhead": { steps.setPlayhead(3) }, "length": { _ = steps.length },
            "set_length": { steps.setLength(4); #expect(steps.length == 4) }, "reads": { _ = steps.reads }]
        all["piano_roll"] = ["notes": { _ = roll.notes }, "set_notes": { roll.setNotes([RollNote(note: 60, at: 1)]); #expect(roll.notes.count == 1) }, "set_playhead": { roll.setPlayhead(1) }, "reads": { _ = roll.reads },
            "set_loop": { roll.setLoop(from: 1, to: 2); #expect(roll.options.loopTo == 2) }, "set_snap": { roll.setSnap(0.5); #expect(roll.options.snap == 0.5) }, "selected": { _ = roll.selected }, "select": { roll.select(["none"]); #expect(roll.selected.isEmpty) },
            "set_view": { roll.setView(zoom: 2, view: 1, zoomNotes: 1, viewNotes: 0) }, "split": { #expect(!roll.split(["none"])) }, "remove_notes": { #expect(!roll.removeNotes(["none"])) }]
        all["clip_grid"] = ["clips": { _ = clips.clips }, "set_clips": { clips.setClips([Clip(track: "a", scene: "b")]) }, "set_state": { #expect(clips.setState(track: "a", scene: "b", .playing) && !clips.setState(track: "b", scene: "b", .playing)) },
            "set_names": { clips.setNames(tracks: ["A"], scenes: ["B", "C"]) }, "reads": { _ = clips.reads }]
        all["scale_chooser"] = ["root": { _ = scale.root }, "mode": { _ = scale.mode }, "set": { #expect(scale.set(root: 2, mode: "dorian") && !scale.set(root: 12, mode: "dorian")) }, "notes": { _ = scale.notes }, "value": { _ = scale.value },
            "reads": { _ = scale.reads }]
        all["mixer_strip"] = ["set_level_says": { strip.setLevel(-3); strip.setLevelSays { _ in "loud" }; #expect(strip.reads.contains("loud")); strip.setLevelSays(nil) },
                              "set_pan_says": { strip.setPanSays { _ in "" }; #expect(strip.reads.contains("pan not known")); strip.setPanSays(nil) },
                              "level": { _ = strip.level }, "pan": { _ = strip.pan }, "mute": { _ = strip.isMuted }, "solo": { _ = strip.isSolo }, "arm": { _ = strip.isArmed }, "set_level": { strip.setLevel(-3); #expect(strip.level == -3) },
            "set_pan": { strip.setPan(4); #expect(strip.pan == 4) }, "set_mute": { strip.setMute(true); #expect(strip.isMuted) }, "set_solo": { strip.setSolo(true); #expect(strip.isSolo) }, "set_arm": { strip.setArm(true); #expect(strip.isArmed) },
            "set_meter": { strip.setMeter(-6, -8, peakLeft: -3) }, "set_clip": { strip.setClip(left: true, right: false) }, "control_at": { strip.controlAt(nil) }, "known": { _ = strip.isKnown }, "set_unknown": { strip.setUnknown(); #expect(!strip.isKnown && strip.level == -60) },
            "takes_hold": { _ = strip.takesHold }, "set_takes_hold": { strip.setTakesHold(.jump); #expect(strip.takesHold == .jump && strip.fader.takesHold == .jump) }, "set_must_reach": { strip.setMustReach(true); #expect(strip.fader.mustReach) }, "reads": { _ = strip.reads }]
        all["stereo_meter"] = ["set": { meter.set(-6, -8, peakLeft: -3) }, "set_clip": { meter.setClip(left: true, right: false) }, "set_correlation": { meter.setCorrelation(0.5) }, "reads": { _ = meter.reads }]
        all["note_field"] = ["value": { _ = note.value }, "text": { _ = note.text }, "set_value": { #expect(note.setValue(61) && !note.setValue(128)) }]
        all["midi_monitor"] = ["add": { monitor.add(MIDIEvent(kind: .noteOn, number: 60, value: 100)); #expect(monitor.count == 1) }, "clear": { monitor.clear() }, "to_end": { monitor.toEnd() }, "follows": { _ = monitor.follows },
            "unseen": { _ = monitor.unseen }, "count": { _ = monitor.count }]
        return all.merging(surfaces(on: Stage())) { $1 }
    }

    /// What several fingers play, and cards.
    private func surfaces(on stage: Stage) -> [String: Calls] {
        let lanes = NoteLanesModel(NoteLanesOptions(notes: [LaneNote(id: "a")])), keys = stage.add(MpeKeysModel()), field = XyFieldModel(XyFieldOptions(targets: [XyTarget(label: "A"), XyTarget(label: "B"), XyTarget(label: "C")])), surface = stage.add(XyzSurfaceModel())
        let card = PlayingCardModel(PlayingCardOptions(card: "QH")), hand = CardHandModel(CardHandOptions(cards: [HandCard(id: "a", card: "2S")], picks: true)), pile = CardPileModel()
        func finger(_ id: Int, _ x: Double) -> SurfaceFinger { SurfaceFinger(id: id, x: x, y: 0.2) }
        var all: [String: Calls] = [:]
        all["note_lanes"] = ["notes": { _ = lanes.notes }, "set_notes": { lanes.setNotes([LaneNote(id: "a"), LaneNote()]); #expect(lanes.notes.map(\.id) == ["a", "note-1"]) }, "set_time": { lanes.setTime(1); #expect(lanes.time == 1) },
            "set_state": { #expect(lanes.setState("a", .hit) && !lanes.setState("b", .hit)) }, "set_octave": { lanes.setOctave(1) }, "reads": { _ = lanes.reads }]
        all["mpe_keys"] = ["finger_down": { #expect(keys.stage === stage); keys.fingerDown(finger(1, 0.1)); #expect(keys.sounding.count == 1); keys.fingerUp(1) }, "finger_move": { keys.fingerMove(finger(9, 0.1)) }, "finger_up": { keys.fingerUp(1) }, "sounding": { _ = keys.sounding },
            "set_held": { keys.setHeld([60]) }, "set_highlight": { keys.setHighlight([0]) }, "octave": { _ = keys.octave }, "set_octave": { keys.setOctave(1); #expect(keys.octave == 1) }, "reads": { _ = keys.reads }]
        all["xy_field"] = ["set_says": { #expect(field.setSays("a") { _ in "here" } && !field.setSays("d") { _ in "" }) },
                           "x": { _ = field.x }, "y": { _ = field.y }, "choose": { #expect(field.choose(x: "c", y: "a") && !field.choose(x: "a", y: "a") && field.x == "c") }, "value": { #expect(field.value(of: "a") != nil && field.value(of: "d") == nil) },
            "set": { #expect(field.set("b", 5) && field.value(of: "b") == 5 && !field.set("d", 5)) }, "set_targets": { field.setTargets([XyTarget(label: "A"), XyTarget(label: "B"), XyTarget(label: "C")]) }, "nudge": { field.nudge(x: 1, y: 1) }, "reads": { _ = field.reads }]
        all["xyz_surface"] = ["finger_down": { surface.fingerDown(finger(1, 0.1)) }, "finger_move": { surface.fingerMove(finger(1, 0.2)) }, "finger_up": { surface.fingerUp(1, speed: 0.5) }, "touches": { _ = surface.touches }, "mode": { _ = surface.mode },
            "set_mode": { surface.setMode(.drums); #expect(surface.pads.count == 8); surface.setMode(.pads) }, "pads": { _ = surface.pads }, "set_pads": { surface.setPads([SurfacePad(label: "A")]) }, "light": { #expect(!surface.light("none", true)) },
            "set_fader": { #expect(surface.setFader("fader-1", 0.5) && !surface.setFader("none", 1)) }, "fader": { #expect(surface.fader("fader-2") == 0 && surface.fader("none") == nil) }, "reads": { _ = surface.reads }]
        all["playing_card"] = ["card": { _ = card.card }, "face_up": { _ = card.faceUp }, "set_card": { card.setCard("2S", faceUp: false); #expect(card.reads == "a card, face down") }, "reads": { _ = card.reads }]
        all["card_hand"] = ["cards": { _ = hand.cards }, "set_cards": { hand.setCards([HandCard(id: "a", card: "2S")]) }, "picked": { _ = hand.picked }, "pick": { hand.pick(["a", "none"]); #expect(hand.picked == ["a"]) }, "refused": { #expect(hand.refused == nil) }, "reads": { _ = hand.reads }]
        all["card_pile"] = ["set": { pile.set(2, top: "AS", faceUp: true); #expect(pile.reads == "Pile: 2 cards, Ace of spades on top") }, "count": { _ = pile.count }, "reads": { _ = pile.reads }]
        return all
    }

    /// What every range has besides.
    @Test func everyRangeHasTheseMethods() throws {
        let one = FaderModel(FaderOptions(value: 3, max: 10, scale: .even, defaultValue: 2))
        let used: Calls = [
            "at": { #expect(one.at != nil && SliderModel().at == nil) }, "set_at": { one.go(toStep: 0); #expect(one.value == one.min) }, "reset": { one.reset(); #expect(one.value == 2) },
            "set_marks": { one.setMarks([RangeMark(value: 5)]) }, "set_says": { one.setSays { "\($0)!" } },
            "set_value_and_control": { one.setValue(4, control: 9); #expect(one.value == 4 && one.affordances[0].control == 9); one.setValue(4, control: nil) }
        ]
        #expect(Set(used.keys) == Set(try Catalogue.read("../catalogue/components.json")["range_methods"]?.list?.compactMap { $0["name"]?.text } ?? []))
        for name in ["at", "set_value_and_control", "set_at", "reset", "set_marks", "set_says"] { used[name]?() }
    }


    /// What shows what a sensor says.
    private func sensors() -> [String: Calls] {
        let level = LevelModel(), attitude = AttitudeModel(), compass = CompassModel(), axes = AxesModel(), warm = ThermometerModel(), damp = HygrometerModel(), heavy = BarometerModel(), high = AltimeterModel()
        let air = AirQualityModel(), light = LightLevelModel(), wind = WindModel(), battery = BatteryModel(), power = PowerMeterModel(), place = PositionModel(), far = DistanceModel(), who = PresenceModel()
        let tank = TankModel(), scale = ScaleModel(ScaleOptions(capacity: 10)), pulse = PulseModel()
        var all: [String: Calls] = [:]
        all["level"] = ["set": { level.set(x: 0.2) }, "known": { _ = level.isKnown }, "is_level": { _ = level.isLevel }]
        all["attitude"] = ["set": { attitude.set(pitch: 1, roll: nil) }, "known": { #expect(!attitude.isKnown) }]
        all["compass"] = ["set": { compass.set(20) }, "set_target": { compass.setTarget(nil) }, "heading": { _ = compass.heading }]
        all["axes"] = ["set": { axes.set(x: 1, y: 2, z: 2) }, "magnitude": { _ = axes.magnitude }]
        all["thermometer"] = ["set": { warm.set(3, feels: 1); #expect(warm.reads == "3.0\u{B0}C, feels like 1.0\u{B0}C") }]
        all["hygrometer"] = ["set": { damp.set(50, temperature: 20) }, "dew_point": { _ = damp.dewPoint }]
        all["barometer"] = ["set": { heavy.set(1000) }, "set_samples": { heavy.setSamples([Sample(at: 0, value: 999), Sample(at: 10800, value: 1000)]); #expect(heavy.change == 1) }, "change": { _ = heavy.change }]
        all["altimeter"] = ["set": { high.set(900) }, "set_reference": { high.setReference(1000); #expect(high.reference == 1000) }, "reference": { _ = high.reference }, "altitude": { _ = high.altitude }]
        all["air_quality"] = ["set": { air.set(999.6); #expect(air.reads == "CO2: 1000 ppm, fair") }]
        all["light_level"] = ["set": { light.set(10) }]
        all["wind"] = ["set": { wind.set(speed: 3, from: 90, gust: 5) }]
        all["battery"] = ["set": { battery.set(50, charging: true, left: 90) }]
        all["power_meter"] = ["set": { power.set(voltage: 12, current: nil, power: nil); #expect(power.reads == "voltage 12.00 V, current not known, power not known") }]
        all["position"] = ["set": { place.set(.three, latitude: 1, longitude: 2) }, "set_satellites": { place.setSatellites(4) }, "set_moving": { place.setMoving(speed: 1, course: 2, altitude: 3) }, "known": { _ = place.isKnown }]
        all["distance"] = ["set": { far.set(5); #expect(!far.isInRange) }, "in_range": { _ = far.isInRange }, "is_near": { #expect(!far.isNear) }]
        all["presence"] = ["set": { who.set(true, since: "9:00"); #expect(who.reads == "somebody, since 9:00") }]
        all["tank"] = ["set": { tank.set(40) }]
        all["scale"] = ["set": { scale.set(8, stable: false) }, "set_tare": { scale.setTare(3) }, "too_heavy": { _ = scale.isTooHeavy }]
        all["pulse"] = ["set": { pulse.set(60, oxygen: 97) }, "set_worn": { pulse.setWorn(false); #expect(pulse.options.rate == nil && pulse.reads == "not on a finger") }]
        return all
    }

    /// What all that shows what a sensor says has.
    @Test func everySensorHasTheseMethods() throws {
        let one = TankModel(TankOptions(label: "Water", level: 5))
        let used: Calls = ["set_age": { one.setAge(120) }, "age": { one.setAge(120); #expect(one.age == 120) }, "reads": { one.setAge(120); #expect(one.reads == "Water: 5%, 2 minutes ago") }]
        #expect(Set(used.keys) == Set(try Catalogue.read("../catalogue/components.json")["sensor_methods"]?.list?.compactMap { $0["name"]?.text } ?? []))
        used.values.forEach { $0() }
    }

    private func moves(on stage: Stage) -> [String: Calls] {
        func shares<O: SharesOptions>(_ one: SharesModel<O>) -> Calls { ["set_shares": { one.setShares([Share(label: "A", value: 1)]) }, "reads": { _ = one.reads }] }
        let dot = StatusDotModel(), pager = PagerModel(), pad = PadModel(), order = ReorderListModel(ReorderListOptions(items: ["A", "B"])), clock = ClockModel(), week = WeekdaysModel(), date = DatePickerModel()
        let drawer = stage.drawer(DrawerOptions(choices: ["A"]))
        var all: [String: Calls] = [:]
        all["donut"] = shares(DonutModel())
        all["usage_bar"] = shares(UsageBarModel())
        all["status_dot"] = ["set": { dot.set("Off", tone: .neutral, hollow: true) }, "reads": { _ = dot.reads }]
        all["pager"] = ["page": { _ = pager.page }, "set": { pager.set(2, count: 4) }]
        all["bottom_bar"] = choosing(BottomBarModel())
        all["pad"] = ["x": { _ = pad.x }, "y": { _ = pad.y }, "set": { pad.set(x: 1, y: 2) }, "nudge": { pad.nudge(x: 1, y: 1) }]
        all["reorder_list"] = ["order": { _ = order.order }, "set_items": { order.setItems(["B", "A"]) }]
        all["drawer"] = overlay(drawer)
        all["clock"] = ["set": { #expect(clock.set("9:05") && !clock.set("25:00")) }, "known": { _ = clock.isKnown }, "reads": { _ = clock.reads }]
        all["weekdays"] = ["days": { _ = week.days }, "set_days": { week.setDays(["sunday", "monday", "none"]); #expect(week.days == ["monday", "sunday"]) }]
        func picked<O: PickedOptions>(_ one: PickedModel<O>) -> Calls {
            ["known": { #expect(one.isKnown) }, "is_empty": { #expect(!one.isEmpty) }, "set_unknown": { one.setUnknown(); #expect(!one.isKnown); one.setAllowEmpty(true); one.clear(); one.setAllowEmpty(false); #expect(one.isKnown) },
             "clear": { one.clear(); #expect(!one.isEmpty) }, "set_allow_empty": { one.setAllowEmpty(true); one.clear(); #expect(one.isEmpty); one.setAllowEmpty(false); #expect(!one.isEmpty) }]
        }
        all["date_picker"] = picked(date).merging(["value": { _ = date.value }, "set_value": { #expect(date.setValue("2024-02-29") && !date.setValue("2023-02-29") && !date.setValue("1800-01-01")) }]) { $1 }
        return all
    }

    private func choosing<O: ChoosingOptions>(_ one: ChoosingModel<O>, resets: Bool = false) -> Calls {
        let more: Calls = resets ? ["reset": { one.setChoices(["A", "B"]); one.choose(0); one.reset(); #expect(one.chosen == 1) }] : [:]
        return more.merging(["chosen": { _ = one.chosen }, "choose": { one.choose(0) }, "on_change": { one.onChange { _ in } }, "choices": { _ = one.choices }, "set_choices": { one.setChoices(["A", "B"]) }]) { $1 }
    }
    private func overlay<O: ArxOptions>(_ one: OverlayModel<O>) -> Calls { ["close": { one.close() }, "on_closed": { one.onClosed {} }] }

    /// What all fields have.
    @Test func everyFieldHasTheseMethods() throws {
        let stage = Stage(), one = stage.add(PortFieldModel())
        let used: Calls = [
            "is_valid": { #expect(one.isValid) }, "why_not": { #expect(one.whyNot() == nil && one.whyNot("0")?.id == "not_a_port") }, "set_required": { one.setRequired(true); #expect(one.isRequired) },
            "set_changed": { one.setChanged(true); #expect(one.isChanged) }, "set_now": { one.setNow("81"); #expect(one.now == "81" && one.aside == "Is 81 now") },
            "hold_value": { #expect(one.holdValue("443") && one.value == 443 && !one.holdValue("x") && one.value == 443) }, "known": { #expect(one.isKnown) },
            "set_unknown": { one.setUnknown(); #expect(!one.isKnown && one.value == nil); one.setValue(80) }, "is_empty": { #expect(!one.isEmpty) },
            "clear": { one.clear(); one.setValue(80); #expect(one.value == 80) }, "set_allow_empty": { one.setAllowEmpty(true); #expect(one.allowsEmpty == true); one.setAllowEmpty(false) },
            "refused": { one.setNow(""); one.paste("70000"); #expect(one.refused?.id == "not_a_port" && one.isValid && one.isWrong && one.aside == "Not a port") }
        ]
        #expect(Set(used.keys) == Set(try Catalogue.fieldMethods().compactMap { $0["name"]?.text }))
        used.values.forEach { $0() }
    }

    @Test func everyMethodIsThere() throws {
        var used = used(on: Stage())
        let stage = Stage(), two: [Choice] = ["A", "B"]
        let fits: Calls = ["segmented": { #expect(ArxSegmented.fits(SegmentedOptions(choices: two), on: stage)) }, "radio": { #expect(ArxRadio.fits(RadioOptions(choices: two), height: 200, on: stage)) },
                           "tabs": { #expect(ArxTabs.fits(TabsOptions(choices: two), on: stage)) }, "wheel": { #expect(ArxWheel.fits(WheelOptions(items: ["A", "B"]), on: stage)) },
                           "bottom_bar": { #expect(ArxBottomBar.fits(BottomBarOptions(choices: two), on: stage)) }]
        for (name, call) in fits { used[name]?["fits"] = call }
        for component in try Catalogue.components() {
            let name = try #require(component["name"]?.text), methods = component["methods"]?.list?.compactMap { $0["name"]?.text } ?? []
            guard Factory.names.contains(name) else { continue }
            #expect(Set(used[name]?.keys.map { $0 } ?? []) == Set(methods), "\(name)")
            used[name]?.values.forEach { $0() }
        }
    }

    @Test func everyComponentHasTheCommonMethods() throws {
        let stage = Stage(), one = stage.add(ButtonModel(ButtonOptions(label: "Save")))
        let used: Calls = [
            "stage": { #expect(one.stage === stage) }, "id": { #expect(one.id == "save") }, "label": { #expect(one.label == "Save") },
            "set_label": { one.setLabel("Keep"); #expect(one.label == "Keep" && one.id == "save") }, "name": { one.name("Hold"); #expect(one.label == "Hold") },
            "why_disabled": { one.setEnabled(false, why: "The lid is open"); #expect(one.whyDisabled == "The lid is open"); one.setEnabled(true); #expect(one.whyDisabled.isEmpty) },
            "enabled": { #expect(one.isEnabled) }, "set_enabled": { one.setEnabled(false); #expect(!one.isEnabled) },
            "set_hidden": { one.setHidden(true); #expect(stage.registry.list().isEmpty) }, "learning": { #expect(!one.isLearning) }, "set_learning": { one.setLearning(true); #expect(one.isLearning) }, "assign": { one.assign(to: "CC 74"); #expect(!one.isLearning) },
            "assigned": { #expect(one.assigned == "CC 74") }, "set_width": { one.setWidth(.fill); #expect(one.width == .fill) },
            "set_disabled_parts": { one.setDisabledParts([DisabledPart(part: "none")]); #expect(one.canBeUsed) },
            "set_part_names": { one.setPartNames([PartName(part: "none", name: "No")]); #expect(one.partNames.count == 1 && one.affordances[0].label == "Hold") },
            "set_marked_part": { let seq = stage.registry.seq; one.setMarkedPart("none", held: true); #expect(one.markedPart == "none" && one.isMarkedPartHeld && one.partMarked == nil && stage.registry.seq == seq) },
            "remove": { one.remove(); #expect(one.stage == nil && stage.all.isEmpty) }
        ]
        let missing = try Catalogue.missing("methods")
        for method in try Catalogue.commonMethods() {
            let name = try #require(method["name"]?.text)
            guard missing[name] == nil else { continue }
            let call = try #require(used[name], "\(name)")
            call()
        }
    }
}
