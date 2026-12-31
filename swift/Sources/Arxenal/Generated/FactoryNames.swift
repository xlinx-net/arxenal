// Written by Scripts/generate.py from the catalogue. Change that and run it again, never this file.

extension Factory {
    /// The names of all components it can make, as in the catalogue.
    public static let names: [String] = [
        "page",
        "button",
        "icon_button",
        "segmented",
        "toggle",
        "checkbox",
        "radio",
        "chip",
        "slider",
        "fader",
        "range_slider",
        "dial",
        "number",
        "rating",
        "cell",
        "cell_grid",
        "progress",
        "progress_ring",
        "gauge",
        "spinner",
        "skeleton",
        "stat",
        "sparkline",
        "reading",
        "line_chart",
        "bar_chart",
        "level_meter",
        "range_bar",
        "donut",
        "usage_bar",
        "badge",
        "avatar",
        "card",
        "row",
        "section",
        "divider",
        "text",
        "marquee",
        "alert",
        "empty",
        "timeline",
        "steps",
        "breadcrumb",
        "table",
        "qr_code",
        "log_view",
        "key_values",
        "code_block",
        "badge_row",
        "step_progress",
        "status_dot",
        "tabs",
        "dots",
        "carousel",
        "list",
        "wheel",
        "select",
        "menu",
        "radial",
        "accordion",
        "pager",
        "bottom_bar",
        "tree",
        "transfer_list",
        "tag_field",
        "combo_box",
        "stepper",
        "pin_pad",
        "pad",
        "reorder_list",
        "dialog",
        "sheet",
        "popover",
        "chooser",
        "toast",
        "hint",
        "drawer",
        "keypad",
        "time_picker",
        "color_picker",
        "calendar",
        "date_field",
        "date_range",
        "time_field",
        "duration_field",
        "countdown",
        "stopwatch",
        "clock",
        "weekdays",
        "date_picker",
        "level",
        "attitude",
        "compass",
        "axes",
        "thermometer",
        "hygrometer",
        "barometer",
        "altimeter",
        "air_quality",
        "light_level",
        "wind",
        "battery",
        "power_meter",
        "position",
        "distance",
        "presence",
        "tank",
        "scale",
        "pulse",
        "ipv4_field",
        "ipv6_field",
        "prefix_field",
        "mask_field",
        "cidr_field",
        "port_field",
        "mac_field",
        "host_field",
        "signal",
        "network_row",
        "color_field",
        "alpha_slider",
        "channels",
        "swatches",
        "color_well",
        "gradient_field",
        "keyboard",
        "text_field",
        "secret_field",
        "unseen_field",
        "search_field",
        "code_field",
        "hex_field",
        "hold_to_confirm",
        "slide_to_confirm",
        "read_first",
        "envelope",
        "waveform",
        "scope",
        "spectrum",
        "keys",
        "step_sequencer",
        "piano_roll",
        "clip_grid",
        "scale_chooser",
        "note_lanes",
        "mpe_keys",
        "xy_field",
        "xyz_surface",
        "mixer_strip",
        "stereo_meter",
        "note_field",
        "midi_monitor",
        "transport",
        "now_playing",
        "playing_card",
        "card_hand",
        "card_pile"
    ]

    /// Those that hold any others.
    static let holders: Set<String> = ["page", "card", "accordion", "sheet", "popover"]

    static func model(_ name: String, _ from: OptionReader) throws -> Component? {
        switch name {
        case "page": PageModel(try PageOptions(from: from))
        case "button": ButtonModel(try ButtonOptions(from: from))
        case "icon_button": IconButtonModel(try IconButtonOptions(from: from))
        case "segmented": SegmentedModel(try SegmentedOptions(from: from))
        case "toggle": ToggleModel(try ToggleOptions(from: from))
        case "checkbox": CheckboxModel(try CheckboxOptions(from: from))
        case "radio": RadioModel(try RadioOptions(from: from))
        case "chip": ChipModel(try ChipOptions(from: from))
        case "slider": SliderModel(try SliderOptions(from: from))
        case "fader": FaderModel(try FaderOptions(from: from))
        case "range_slider": RangeSliderModel(try RangeSliderOptions(from: from))
        case "dial": DialModel(try DialOptions(from: from))
        case "number": NumberModel(try NumberOptions(from: from))
        case "rating": RatingModel(try RatingOptions(from: from))
        case "cell": CellModel(try CellOptions(from: from))
        case "cell_grid": CellGridModel(try CellGridOptions(from: from))
        case "progress": ProgressModel(try ProgressOptions(from: from))
        case "progress_ring": ProgressRingModel(try ProgressRingOptions(from: from))
        case "gauge": GaugeModel(try GaugeOptions(from: from))
        case "spinner": SpinnerModel(try SpinnerOptions(from: from))
        case "skeleton": SkeletonModel(try SkeletonOptions(from: from))
        case "stat": StatModel(try StatOptions(from: from))
        case "sparkline": SparklineModel(try SparklineOptions(from: from))
        case "reading": ReadingModel(try ReadingOptions(from: from))
        case "line_chart": LineChartModel(try LineChartOptions(from: from))
        case "bar_chart": BarChartModel(try BarChartOptions(from: from))
        case "level_meter": LevelMeterModel(try LevelMeterOptions(from: from))
        case "range_bar": RangeBarModel(try RangeBarOptions(from: from))
        case "donut": DonutModel(try DonutOptions(from: from))
        case "usage_bar": UsageBarModel(try UsageBarOptions(from: from))
        case "badge": BadgeModel(try BadgeOptions(from: from))
        case "avatar": AvatarModel(try AvatarOptions(from: from))
        case "card": CardModel(try CardOptions(from: from))
        case "row": RowModel(try RowOptions(from: from))
        case "section": SectionModel(try SectionOptions(from: from))
        case "divider": DividerModel(try DividerOptions(from: from))
        case "text": TextModel(try TextOptions(from: from))
        case "marquee": MarqueeModel(try MarqueeOptions(from: from))
        case "alert": AlertModel(try AlertOptions(from: from))
        case "empty": EmptyModel(try EmptyOptions(from: from))
        case "timeline": TimelineModel(try TimelineOptions(from: from))
        case "steps": StepsModel(try StepsOptions(from: from))
        case "breadcrumb": BreadcrumbModel(try BreadcrumbOptions(from: from))
        case "table": TableModel(try TableOptions(from: from))
        case "qr_code": QrCodeModel(try QrCodeOptions(from: from))
        case "log_view": LogViewModel(try LogViewOptions(from: from))
        case "key_values": KeyValuesModel(try KeyValuesOptions(from: from))
        case "code_block": CodeBlockModel(try CodeBlockOptions(from: from))
        case "badge_row": BadgeRowModel(try BadgeRowOptions(from: from))
        case "step_progress": StepProgressModel(try StepProgressOptions(from: from))
        case "status_dot": StatusDotModel(try StatusDotOptions(from: from))
        case "tabs": TabsModel(try TabsOptions(from: from))
        case "dots": DotsModel(try DotsOptions(from: from))
        case "carousel": CarouselModel(try CarouselOptions(from: from))
        case "list": ListModel(try ListOptions(from: from))
        case "wheel": WheelModel(try WheelOptions(from: from))
        case "select": SelectModel(try SelectOptions(from: from))
        case "menu": MenuModel(try MenuOptions(from: from))
        case "radial": RadialModel(try RadialOptions(from: from))
        case "accordion": AccordionModel(try AccordionOptions(from: from))
        case "pager": PagerModel(try PagerOptions(from: from))
        case "bottom_bar": BottomBarModel(try BottomBarOptions(from: from))
        case "tree": TreeModel(try TreeOptions(from: from))
        case "transfer_list": TransferListModel(try TransferListOptions(from: from))
        case "tag_field": TagFieldModel(try TagFieldOptions(from: from))
        case "combo_box": ComboBoxModel(try ComboBoxOptions(from: from))
        case "stepper": StepperModel(try StepperOptions(from: from))
        case "pin_pad": PinPadModel(try PinPadOptions(from: from))
        case "pad": PadModel(try PadOptions(from: from))
        case "reorder_list": ReorderListModel(try ReorderListOptions(from: from))
        case "keypad": KeypadModel(try KeypadOptions(from: from))
        case "time_picker": TimePickerModel(try TimePickerOptions(from: from))
        case "color_picker": ColorPickerModel(try ColorPickerOptions(from: from))
        case "calendar": CalendarModel(try CalendarOptions(from: from))
        case "date_field": DateFieldModel(try DateFieldOptions(from: from))
        case "date_range": DateRangeModel(try DateRangeOptions(from: from))
        case "time_field": TimeFieldModel(try TimeFieldOptions(from: from))
        case "duration_field": DurationFieldModel(try DurationFieldOptions(from: from))
        case "countdown": CountdownModel(try CountdownOptions(from: from))
        case "stopwatch": StopwatchModel(try StopwatchOptions(from: from))
        case "clock": ClockModel(try ClockOptions(from: from))
        case "weekdays": WeekdaysModel(try WeekdaysOptions(from: from))
        case "date_picker": DatePickerModel(try DatePickerOptions(from: from))
        case "level": LevelModel(try LevelOptions(from: from))
        case "attitude": AttitudeModel(try AttitudeOptions(from: from))
        case "compass": CompassModel(try CompassOptions(from: from))
        case "axes": AxesModel(try AxesOptions(from: from))
        case "thermometer": ThermometerModel(try ThermometerOptions(from: from))
        case "hygrometer": HygrometerModel(try HygrometerOptions(from: from))
        case "barometer": BarometerModel(try BarometerOptions(from: from))
        case "altimeter": AltimeterModel(try AltimeterOptions(from: from))
        case "air_quality": AirQualityModel(try AirQualityOptions(from: from))
        case "light_level": LightLevelModel(try LightLevelOptions(from: from))
        case "wind": WindModel(try WindOptions(from: from))
        case "battery": BatteryModel(try BatteryOptions(from: from))
        case "power_meter": PowerMeterModel(try PowerMeterOptions(from: from))
        case "position": PositionModel(try PositionOptions(from: from))
        case "distance": DistanceModel(try DistanceOptions(from: from))
        case "presence": PresenceModel(try PresenceOptions(from: from))
        case "tank": TankModel(try TankOptions(from: from))
        case "scale": ScaleModel(try ScaleOptions(from: from))
        case "pulse": PulseModel(try PulseOptions(from: from))
        case "ipv4_field": Ipv4FieldModel(try Ipv4FieldOptions(from: from))
        case "ipv6_field": Ipv6FieldModel(try Ipv6FieldOptions(from: from))
        case "prefix_field": PrefixFieldModel(try PrefixFieldOptions(from: from))
        case "mask_field": MaskFieldModel(try MaskFieldOptions(from: from))
        case "cidr_field": CidrFieldModel(try CidrFieldOptions(from: from))
        case "port_field": PortFieldModel(try PortFieldOptions(from: from))
        case "mac_field": MacFieldModel(try MacFieldOptions(from: from))
        case "host_field": HostFieldModel(try HostFieldOptions(from: from))
        case "signal": SignalModel(try SignalOptions(from: from))
        case "network_row": NetworkRowModel(try NetworkRowOptions(from: from))
        case "color_field": ColorFieldModel(try ColorFieldOptions(from: from))
        case "alpha_slider": AlphaSliderModel(try AlphaSliderOptions(from: from))
        case "channels": ChannelsModel(try ChannelsOptions(from: from))
        case "swatches": SwatchesModel(try SwatchesOptions(from: from))
        case "color_well": ColorWellModel(try ColorWellOptions(from: from))
        case "gradient_field": GradientFieldModel(try GradientFieldOptions(from: from))
        case "keyboard": KeyboardModel(try KeyboardOptions(from: from))
        case "text_field": TextFieldModel(try TextFieldOptions(from: from))
        case "secret_field": SecretFieldModel(try SecretFieldOptions(from: from))
        case "unseen_field": UnseenFieldModel(try UnseenFieldOptions(from: from))
        case "search_field": SearchFieldModel(try SearchFieldOptions(from: from))
        case "code_field": CodeFieldModel(try CodeFieldOptions(from: from))
        case "hex_field": HexFieldModel(try HexFieldOptions(from: from))
        case "hold_to_confirm": HoldToConfirmModel(try HoldToConfirmOptions(from: from))
        case "slide_to_confirm": SlideToConfirmModel(try SlideToConfirmOptions(from: from))
        case "read_first": ReadFirstModel(try ReadFirstOptions(from: from))
        case "envelope": EnvelopeModel(try EnvelopeOptions(from: from))
        case "waveform": WaveformModel(try WaveformOptions(from: from))
        case "scope": ScopeModel(try ScopeOptions(from: from))
        case "spectrum": SpectrumModel(try SpectrumOptions(from: from))
        case "keys": KeysModel(try KeysOptions(from: from))
        case "step_sequencer": StepSequencerModel(try StepSequencerOptions(from: from))
        case "piano_roll": PianoRollModel(try PianoRollOptions(from: from))
        case "clip_grid": ClipGridModel(try ClipGridOptions(from: from))
        case "scale_chooser": ScaleChooserModel(try ScaleChooserOptions(from: from))
        case "note_lanes": NoteLanesModel(try NoteLanesOptions(from: from))
        case "mpe_keys": MpeKeysModel(try MpeKeysOptions(from: from))
        case "xy_field": XyFieldModel(try XyFieldOptions(from: from))
        case "xyz_surface": XyzSurfaceModel(try XyzSurfaceOptions(from: from))
        case "mixer_strip": MixerStripModel(try MixerStripOptions(from: from))
        case "stereo_meter": StereoMeterModel(try StereoMeterOptions(from: from))
        case "note_field": NoteFieldModel(try NoteFieldOptions(from: from))
        case "midi_monitor": MidiMonitorModel(try MidiMonitorOptions(from: from))
        case "transport": TransportModel(try TransportOptions(from: from))
        case "now_playing": NowPlayingModel(try NowPlayingOptions(from: from))
        case "playing_card": PlayingCardModel(try PlayingCardOptions(from: from))
        case "card_hand": CardHandModel(try CardHandOptions(from: from))
        case "card_pile": CardPileModel(try CardPileOptions(from: from))
        default: nil
        }
    }
}
