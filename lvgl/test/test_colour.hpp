#pragma once

// The components for colours. Included by test_arx.cpp, after its Screen, tap() and CHECK. colour/test_colour.cpp has the
// arithmetic.

// What is on the screen as light and dark, which is all that some people and some displays see
static std::vector<bool> light_and_dark()
{
    sim::run(400);
    std::vector<bool> light;
    for (const uint16_t pixel : sim::pixels) {
        const uint32_t rgb = sim::rgb(pixel);
        light.push_back((rgb >> 16) * 77 + (rgb >> 8 & 255) * 150 + (rgb & 255) * 29 > 127 << 8);
    }
    return light;
}

// Neither, focused, held and the others that are given look different without their colours
static void check_states(Screen &screen, Component &one, const std::vector<std::function<void()>> &others = {})
{
    std::vector<std::vector<bool>> drawn = {light_and_dark()};
    screen.stage->turn_to(&one, 0);
    drawn.push_back(light_and_dark());
    if (one.holds()) {
        screen.stage->focus(&one, 0, true);
        drawn.push_back(light_and_dark());
        screen.stage->back();
    }
    for (const auto &other : others) {
        other();
        drawn.push_back(light_and_dark());
    }
    for (size_t a = 0; a < drawn.size(); a++) {
        for (size_t b = 0; b < a; b++) {
            CHECK(drawn[a] != drawn[b]);
        }
    }
}

// Every place that the dial goes to is inside the component, and that inside its column
static void check_inside(Component &one)
{
    lv_obj_update_layout(one.obj());
    for (int stop = 0; stop < one.stops(); stop++) {
        for (const bool held : {false, true}) {
            one.stage()->focus(&one, stop, held);
            const Box box = one.stop_box(stop);
            CHECK(box.w > 0 && box.h > 0 && box.x >= 0 && box.right() <= lv_obj_get_width(one.obj()) && box.y >= 0 && box.bottom() <= lv_obj_get_height(one.obj()));
        }
        one.stage()->back();
    }
}

static void stays_held(Stage &stage, Component &one, int stop = 0)
{
    stage.focus(&one, stop, true);
    sim::run(60000);
    CHECK(stage.held() && stage.focused() == &one);
    stage.let_go();
}

static void color_fields()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::string told;
    uint32_t rgba = 0;
    int calls = 0;
    const auto hear = [&](const std::string &text, uint32_t now) { told = text, rgba = now, calls++; };
    const auto plain = color_field(in, {.label = "Accent", .value = "3D9BFF", .on_change = hear});
    const auto clear = color_field(in, {.label = "Shade", .value = "#1234", .alpha = true, .on_change = hear});
    Stage &stage = *screen.stage;
    Registry &all = screen.registry();
    CHECK(plain->value() == "#3d9bff" && plain->rgba() == 0x3D9BFFFF && plain->stops() == 6);
    CHECK(clear->value() == "#11223344" && clear->rgba() == 0x11223344 && clear->stops() == 8);

    // The dial: a digit at a time
    stage.turn(1);
    stage.turn(2);
    CHECK(stage.focused() == plain.get() && stage.focused_stop() == 2 && !stage.held());
    stage.press();
    stage.turn(1);
    CHECK(told == "#3dabff" && rgba == 0x3DABFFFF && calls == 1);
    stage.turn(6);              // Around
    CHECK(told == "#3d0bff");
    stage.turn(-17);
    CHECK(told == "#3dfbff");
    stage.turn(16);
    CHECK(calls == 3);
    stage.press();
    CHECK(!stage.held());
    stage.turn(4);
    CHECK(stage.focused() == clear.get() && stage.focused_stop() == 0);
    stage.turn(7);
    stage.press();
    stage.turn(-5);
    CHECK(told == "#1122334f" && rgba == 0x1122334F);
    stays_held(stage, *clear, 3);

    // By touch: a tap holds a digit, and dragging turns it. Up is more
    tap(*plain, 5);
    CHECK(stage.held() && stage.focused() == plain.get() && stage.focused_stop() == 5);
    const lv_point_t at = middle(*plain, 5);
    sim::drag(at.x, at.y, 0, 60);
    CHECK(told == "#3dfbfc" && stage.held());
    sim::tap(233, 20);
    CHECK(!stage.held());

    // What isn't a colour changes nothing
    calls = 0;
    for (const char *wrong : {"", "#12", "#12345", "red", "#ggg", "#fff ", "#ffff", "#ffffffff"}) {
        CHECK(!plain->set_value(wrong) && plain->value() == "#3dfbfc");
        CHECK(all.operate("accent", {.op = Op::Set, .option = wrong}) == Result::BadArguments);
    }
    CHECK(!clear->set_value("#12") && clear->value() == "#1122334f" && clear->set_value("#fa0") && clear->value() == "#ffaa00ff" && clear->set_value("#0008") && clear->value() == "#00000088");
    CHECK(plain->set_value("#FA0") && plain->value() == "#ffaa00" && calls == 0);

    // Others
    CHECK(screen.find("accent").kind == Kind::Action && screen.find("accent").label == "Accent: #ffaa00" && screen.registry().list().size() == 2);
    CHECK(all.operate("accent", {.op = Op::Set, .option = "#0088FF"}) == Result::Done && told == "#0088ff" && calls == 1);
    CHECK(all.operate("shade", {.op = Op::Invoke, .option = "08f8"}) == Result::Done && told == "#0088ff88" && calls == 2);
    CHECK(all.operate("shade", {.op = Op::Set, .option = "#0088ff88"}) == Result::Done && calls == 2);
    CHECK(all.operate("shade", {}) == Result::Done && stage.focused() == clear.get() && !stage.held());
    CHECK(all.operate("shade", {.op = Op::Nudge, .delta = 1}) == Result::Unsupported);
    CHECK(color_field(in, {.value = "nonsense"})->value() == "#000000" && screen.find("color").label == "Color: #000000");
}

// As far as the finger can go on the screen
static void pull(int x, int y, int dx, int dy)
{
    sim::drag(x, y, LV_CLAMP(0, x + dx, 465) - x, LV_CLAMP(0, y + dy, 465) - y);
}

static lv_point_t corner_of(const Component &one)
{
    lv_obj_update_layout(one.obj());
    lv_area_t area;
    lv_obj_get_coords(one.obj(), &area);
    return {area.x1, area.y1};
}

static void color_tracks()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int percent = -1, calls = 0;
    std::string told;
    uint32_t rgba = 0;
    const auto tint = alpha_slider(in, {.label = "Tint", .color = 0x3D9BFF, .value = 40, .on_change = [&](int now) { percent = now, calls++; }});
    const auto hear = [&](const std::string &text, uint32_t now) { told = text, rgba = now, calls++; };
    const auto rgb = channels(in, {.label = "Accent", .value = "#3d9bff", .on_change = hear});
    Stage &stage = *screen.stage;
    Registry &all = screen.registry();

    stage.turn(1);
    CHECK(stage.focused() == tint.get() && !stage.held());
    stage.press();
    stage.turn(3);
    CHECK(percent == 46 && calls == 1);
    stage.turn(1000);
    CHECK(percent == 100);                  // To its end and no further
    stage.turn(1);
    CHECK(calls == 2);
    stage.turn(-1000);
    CHECK(percent == 0);
    stage.press();
    CHECK(!stage.held());
    stays_held(stage, *tint);
    // A finger puts it where it is, and drags it along
    lv_point_t at = corner_of(*tint);
    const int wide = lv_obj_get_width(tint->obj()), low = lv_obj_get_height(tint->obj()) - 26;
    sim::tap(at.x + wide / 2, at.y + low);
    CHECK(LV_ABS(percent - 50) < 2 && stage.held());
    pull(at.x + wide / 2, at.y + low, wide, 0);
    CHECK(percent == 100);
    pull(at.x + wide / 2, at.y + low, -wide, 0);
    CHECK(percent == 0 && stage.held());
    const Affordance range = screen.find("tint");
    CHECK(range.kind == Kind::Range && range.min == 0 && range.max == 100 && range.unit == "%" && range.value == 0);
    CHECK(all.operate("tint", {.op = Op::Set, .value = 33}) == Result::Done && percent == 33 && tint->value() == 33);
    CHECK(all.operate("tint", {.op = Op::Set, .option = "80%"}) == Result::Done && percent == 80 && all.operate("tint", {.op = Op::Set, .option = "7"}) == Result::Done && percent == 7);
    calls = 0;
    for (const char *wrong : {"%", "101", "-1", "8 %", "abc", "99999999999999", "1.5"}) {
        CHECK(all.operate("tint", {.op = Op::Set, .option = wrong}) == Result::BadArguments);
    }
    CHECK(all.operate("tint", {.op = Op::Set, .value = 101}) == Result::BadArguments && all.operate("tint", {.op = Op::Set, .value = NAN}) == Result::BadArguments && all.operate("tint", {.op = Op::Flip, .on = true}) == Result::Unsupported);
    CHECK(tint->value() == 7 && calls == 0);
    CHECK(all.operate("tint", {.op = Op::Nudge, .delta = 2147483647}) == Result::Done && percent == 100 && all.operate("tint", {.op = Op::Nudge, .delta = 1}) == Result::NoEffect);
    calls = 0;
    tint->set_value(-5);
    CHECK(tint->value() == 0 && calls == 0);

    // Each part of a colour is a place of its own
    stage.back();
    stage.turn(1);
    CHECK(stage.focused() == rgb.get() && stage.focused_stop() == 0 && rgb->stops() == 3);
    stage.turn(1);
    stage.press();
    stage.turn(1);
    CHECK(told == "#3da0ff" && rgba == 0x3DA0FFFF && rgb->channel(1) == 160);
    stage.press();
    stage.turn(1);
    stage.press();
    stage.turn(1);
    CHECK(told == "#3da0ff" && calls == 1);         // Blue is at its end
    stage.turn(-51);
    CHECK(told == "#3da000");
    stage.press();
    CHECK(!stage.held());
    at = corner_of(*rgb);
    const Box red = rgb->stop_box(0);
    pull(at.x + red.cx(), at.y + red.cy(), 300, 0);
    CHECK(told == "#ffa000" && stage.focused_stop() == 0 && stage.held());
    CHECK(screen.find("accent-red").value == 255 && screen.find("accent-green").value == 160 && screen.find("accent-blue").label == "Accent, blue" && screen.find("accent-blue").max == 255);
    CHECK(all.operate("accent-blue", {.op = Op::Set, .value = 7}) == Result::Done && told == "#ffa007" && all.operate("accent-blue", {.op = Op::Nudge, .delta = 1}) == Result::Done && told == "#ffa008");
    CHECK(all.operate("accent-blue", {.op = Op::Set, .value = 256}) == Result::BadArguments && all.operate("accent-red", {.op = Op::Set, .option = "ffffff"}) == Result::BadArguments &&
          all.operate("accent-red", {.op = Op::Set, .option = "#ffffffff"}) == Result::BadArguments && rgb->value() == "#ffa008");
    CHECK(all.operate("accent-red", {.op = Op::Set, .option = "#123456"}) == Result::Done && told == "#123456" && rgb->channel(2) == 0x56);
    CHECK(!rgb->set_value("no") && !rgb->set_value("#12345678") && rgb->set_value("#fff") && rgb->value() == "#ffffff" && told == "#123456");
    tint->remove();
    rgb->remove();

    // By hue, which goes around, and with an alpha channel
    const auto hsv = channels(in, {.label = "Glow", .value = "#12345678", .space = ColorSpace::Hsv, .alpha = true, .on_change = hear});
    CHECK(hsv->stops() == 4 && hsv->channel(0) == 210 && hsv->channel(1) == 79 && hsv->channel(2) == 34 && hsv->channel(3) == 47 && hsv->value() == "#12345678");
    CHECK(all.operate("glow-hue", {.op = Op::Nudge, .delta = 1}) == Result::Done && all.operate("glow-hue", {.op = Op::Nudge, .delta = -1}) == Result::Done && told == "#12345678");  // The others stay as fine as they were
    stage.focus(hsv.get(), 0, true);
    stage.turn(40);
    CHECK(hsv->channel(0) == 10);
    stage.turn(-3);
    CHECK(hsv->channel(0) == 358);
    CHECK(all.operate("glow-alpha", {.op = Op::Set, .value = 100}) == Result::Done && (rgba & 255) == 255);
    // Black has no hue, but this one remembers it
    CHECK(all.operate("glow-value", {.op = Op::Set, .value = 0}) == Result::Done && told == "#000000ff" && hsv->channel(0) == 358 && hsv->channel(1) == 79);
    CHECK(hsv->set_value("#000000ff") && hsv->channel(0) == 358);
    CHECK(all.operate("glow-value", {.op = Op::Set, .value = 100}) == Result::Done && rgba >> 24 == 255);
    CHECK(screen.find("glow-hue").max == 359 && screen.find("glow-saturation").unit == "%" && screen.registry().list().size() == 4);
    const auto fine = channels(in, {.value = "#ff0000", .space = ColorSpace::Hsl, .step = 1, .on_change = hear});
    stage.focus(fine.get(), 2, true);
    stage.turn(1);
    CHECK(fine->channel(2) == 51 && screen.find("color-light").value == 51 && screen.find("color-light").label == "Color, lightness");
}

// The picker as it was, without anything that is new: what it is to others, and what the dial and time do to it
static void lamp_picker_is_as_it_was()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int calls = 0;
    uint32_t now = 0;
    button(in, {.label = "Before"});
    const auto lamp = color_picker(in, {.label = "Lamp", .hue = 200, .light = 55, .size = 300, .on_change = [&](uint32_t rgb) { now = rgb, calls++; }});
    Stage &stage = *screen.stage;
    const std::vector<Affordance> list = screen.registry().list();
    CHECK(list.size() == 3 && list[1].id == "lamp-hue" && list[1].label == "Lamp, hue" && list[1].max == 359 && list[1].unit == "\xC2\xB0" && list[2].id == "lamp-light" && list[2].label == "Lamp, lightness" && list[2].value == 55 && list[2].unit == "%");
    CHECK(lamp->color() == ColorPicker::color_of(200, 55) && lamp->saturation() == 100 && lamp->alpha() == 100);
    stage.focus(lamp.get(), 0, true);
    stage.turn(1);
    CHECK(lamp->hue() == 204 && now == ColorPicker::color_of(204, 55));
    stage.press();
    CHECK(stage.held());
    stage.turn(-2);
    CHECK(lamp->light() == 51 && lamp->hue() == 204 && calls == 2);
    stage.press();
    CHECK(!stage.held());
    stage.press();
    CHECK(stage.held());
    sim::run(9000);
    CHECK(!stage.held());               // This one always let go by itself
    CHECK(screen.registry().operate("lamp-hue", {.op = Op::Set, .value = 1000}) == Result::Done && lamp->hue() == 359 && screen.registry().operate("lamp-hue", {.op = Op::Set, .value = NAN}) == Result::BadArguments);
    CHECK(screen.registry().operate("lamp-light", {.op = Op::Nudge, .delta = 100}) == Result::Done && lamp->light() == 100 && screen.registry().operate("lamp-light", {.op = Op::Nudge, .delta = 1}) == Result::NoEffect);
    lamp->set(-10, 200);
    CHECK(lamp->hue() == 350 && lamp->light() == 100);
    lamp->set_rgba(0x00FF0080);         // As near as it can
    CHECK(lamp->hue() == 120 && lamp->light() == 50 && lamp->rgba() == 0x00FF00FF);
}

static void grown_picker()
{
    for (const ColorLayout layout : {ColorLayout::Ring, ColorLayout::Square, ColorLayout::Sliders}) {
        Screen screen;
        uint32_t rgb = 0, rgba = 0;
        int calls = 0;
        const auto one = color_picker(screen.root, {.label = "Accent", .hue = 210, .light = 60, .on_change = [&](uint32_t now) { rgb = now, calls++; }, .saturation = 60, .alpha = 80, .layout = layout, .on_rgba = [&](uint32_t now) { rgba = now; }});
        lv_obj_center(one->obj());
        button(screen.root, {.label = "Next"});
        Stage &stage = *screen.stage;
        Registry &all = screen.registry();
        const bool square = layout == ColorLayout::Square;
        const std::string third = square ? "accent-value" : "accent-light";
        CHECK(one->hue() == 210 && one->saturation() == 60 && one->light() == 60 && one->alpha() == 80);
        CHECK(one->rgba() == colour::with_alpha(colour::from_hsl({210, 0.6f, 0.6f}), 204));
        CHECK(all.list().size() == 5 && all.list()[0].id == "accent-hue" && all.list()[1].id == "accent-saturation" && all.list()[2].id == third && all.list()[3].id == "accent-alpha");

        // A press goes on to the next, and lets go after the last
        stage.focus(one.get(), 0, true);
        const char *const ids[] = {"accent-hue", "accent-saturation", third.c_str(), "accent-alpha"};
        for (const char *id : ids) {
            CHECK(stage.held());
            const float before = screen.find(id).value;
            const std::vector<Affordance> list = all.list();
            calls = 0;
            stage.turn(-3);
            CHECK(screen.find(id).value == before - (id == ids[0] ? 12 : 6) && calls == 1 && rgba == one->rgba() && rgb == one->color());
            for (const Affordance &other : list) {
                CHECK(other.id == id || screen.find(other.id).value == other.value);
            }
            stage.press();
        }
        CHECK(!stage.held());
        stays_held(stage, *one);

        // What is set comes back as it was, until a person changes it
        one->set_rgba(0x12345678);
        CHECK(one->rgba() == 0x12345678);
        CHECK(all.operate("accent-alpha", {.op = Op::Set, .value = 100}) == Result::Done && one->rgba() == 0x123456FF);
        CHECK(all.operate("accent-hue", {.op = Op::Set, .option = "#fedcba98"}) == Result::Done && rgba == 0xFEDCBA98 && rgb == 0xFEDCBA);
        CHECK(all.operate("accent-hue", {.op = Op::Set, .option = "fedcba"}) == Result::BadArguments && all.operate("accent-hue", {.op = Op::Set, .option = "#fe"}) == Result::BadArguments &&
              all.operate("accent-hue", {.op = Op::Set, .value = 360}) == Result::BadArguments && all.operate(third, {.op = Op::Set, .value = -1}) == Result::BadArguments && one->rgba() == 0xFEDCBA98);
        CHECK(all.operate(third, {.op = Op::Nudge, .delta = -200}) == Result::Done && all.operate(third, {.op = Op::Nudge, .delta = -1}) == Result::NoEffect);
        CHECK(all.operate("accent-hue", {.op = Op::Set, .value = 359}) == Result::Done && all.operate("accent-hue", {.op = Op::Nudge, .delta = 2}) == Result::Done && one->hue() == 1);
    }
    // By touch: the square sets two at once, the bars one
    Screen screen;
    int calls = 0;
    const auto one = color_picker(screen.root, {.label = "Accent", .hue = 0, .on_change = [&](uint32_t) { calls++; }, .alpha = 50, .layout = ColorLayout::Square});
    lv_obj_center(one->obj());
    const auto value = [&](const char *what) { return screen.find(std::string("accent-") + what).value; };
    const lv_point_t at = corner_of(*one);
    const int size = lv_obj_get_width(one->obj()), side = size * 56 / 100, top = at.y + (size - side) / 2, bar = size * 85 / 1000, gap = size * 4 / 100, left = at.x + (size - side - 2 * (bar + gap)) / 2;
    sim::tap(left + side / 4, top + side / 4);
    CHECK(LV_ABS(value("saturation") - 25) < 2 && LV_ABS(value("value") - 75) < 2 && calls == 1 && value("hue") == 0 && screen.stage->held());
    pull(left + side / 4, top + side / 4, side, -side);
    CHECK(value("saturation") == 100 && value("value") == 100);
    sim::tap(left + side + gap + bar / 2, top + side / 2);
    CHECK(LV_ABS(value("hue") - 180) < 3 && value("saturation") == 100);
    pull(left + side + 2 * gap + bar + bar / 2, top + side / 2, 0, -side);
    CHECK(value("alpha") == 100 && LV_ABS(value("hue") - 180) < 3);
    calls = 0;
    sim::tap(at.x + size / 2, at.y + 20);           // Its label isn't for taking hold of
    CHECK(calls == 0);
    // Black forgets neither its hue nor its saturation
    CHECK(screen.registry().operate("accent-value", {.op = Op::Set, .value = 0}) == Result::Done && one->color() == 0 && value("saturation") == 100 && LV_ABS(value("hue") - 180) < 3);
    // The arcs in the ring
    one->remove();
    const auto ring = color_picker(screen.root, {.label = "Ring", .hue = 90, .saturation = 50, .alpha = 50});
    lv_obj_center(ring->obj());
    lv_obj_update_layout(screen.root);
    const int far = lv_obj_get_width(ring->obj()) / 2 - lv_obj_get_width(ring->obj()) / 11 - 36;
    const auto touch_at = [&](float angle) { sim::tap(circle_x(233, static_cast<float>(far), angle), circle_y(233, static_cast<float>(far), angle)); };
    touch_at(240);
    CHECK(LV_ABS(ring->saturation() - 50) < 3);
    touch_at(200);
    CHECK(ring->saturation() < 8 && ring->light() == 50 && ring->alpha() == 50 && ring->hue() == 90);
    touch_at(40);
    CHECK(ring->light() > 90 && ring->saturation() < 8);
    touch_at(76);
    CHECK(ring->alpha() < 6 && ring->light() > 90);
}

static void swatches_and_wells()
{
    {
        Screen screen;
        std::string told;
        uint32_t rgba = 0;
        int calls = 0;
        const auto some = swatches(screen.column(), {.label = "Paint", .colors = {{"#ff6f73", "Coral"}, {"#FC3", ""}, {"nonsense"}, {"#ffcc33"}, {"#3d9bff80", "Sky"}}, .value = "#fc3", .remember = 2,
                                                     .on_change = [&](const std::string &text, uint32_t now) { told = text, rgba = now, calls++; }});
        Stage &stage = *screen.stage;
        Registry &all = screen.registry();
        CHECK(some->stops() == 3 && some->value() == "#ffcc33" && some->chosen() == 1);
        stage.turn(1);
        CHECK(stage.focused_stop() == 0 && calls == 0);
        stage.press();
        CHECK(told == "#ff6f73" && rgba == 0xFF6F73FF && calls == 1 && !stage.held());
        stage.press();                          // It is already
        CHECK(calls == 1);
        tap(*some, 2);
        CHECK(told == "#3d9bff80" && calls == 2);
        // What comes from elsewhere is remembered, the newest first, and not what is there anyway
        CHECK(some->use("#112233") && some->value() == "#112233" && some->use("#445566") && some->use("#ff6f73") && some->chosen() == 0 && some->remembered() == (std::vector<std::string>{"#445566", "#112233"}));
        CHECK(some->use("#778899") && some->remembered() == (std::vector<std::string>{"#778899", "#445566"}) && some->stops() == 5 && calls == 2 && !some->use("grey"));
        tap(*some, 4);
        CHECK(told == "#445566" && some->remembered().front() == "#778899");       // Nothing moves under the finger
        const Affordance list = screen.find("paint");
        CHECK(list.kind == Kind::List && list.total == 5 && list.items[0].id == "ff6f73" && list.items[0].label == "Coral" && list.items[1].label == "#ffcc33" && list.items[4].chosen && !list.items[0].chosen);
        CHECK(all.operate("paint", {.op = Op::Select, .option = "3d9bff80"}) == Result::Done && told == "#3d9bff80" && all.operate("paint", {.op = Op::Select, .option = "#FF6F73"}) == Result::Done && told == "#ff6f73");
        CHECK(all.operate("paint", {.op = Op::Select, .option = "#000"}) == Result::UnknownOption && all.operate("paint", {.op = Op::Select, .option = "Coral"}) == Result::UnknownOption && some->value() == "#ff6f73");
        CHECK(all.operate("paint", {.op = Op::Focus, .index = 1}) == Result::Done && stage.focused_stop() == 1 && all.operate("paint", {.op = Op::Move, .delta = 9}) == Result::Done && stage.focused_stop() == 4 && all.operate("paint", {.op = Op::Focus, .index = 5}) == Result::BadArguments);
        CHECK(!some->choose("#000") && some->choose("") && some->value().empty() && some->chosen() == -1);
        const auto none = swatches(screen.root, {});
        CHECK(none->stops() == 0 && none->use("#fff") && none->chosen() == -1 && screen.find("swatches").total == 0);
    }
    Screen screen;
    std::string told;
    uint32_t rgba = 0;
    int calls = 0;
    const auto well = color_well(screen.column(), {.label = "Glow", .value = "#12345678", .alpha = true, .on_change = [&](const std::string &text, uint32_t now) { told = text, rgba = now, calls++; }});
    Stage &stage = *screen.stage;
    Registry &all = screen.registry();
    CHECK(screen.find("glow").kind == Kind::Action && screen.find("glow").label == "Glow: #12345678");
    tap(*well);
    sim::run(400);
    CHECK(all.contexts().size() == 2 && stage.held() && screen.find("glow").id.empty() && screen.find("glow-picker-alpha").value == 47);
    CHECK(calls == 0 && well->value() == "#12345678");         // Looking changes nothing
    stage.turn(1);
    CHECK(calls == 1 && screen.find("glow-picker-hue").value == 214 && told == well->value() && rgba == well->rgba() && (rgba & 255) == 0x78);
    CHECK(well->set_value("#ff0000ff") && screen.find("glow-picker-hue").value == 0 && screen.find("glow-picker-value").value == 100 && calls == 1);
    for (int i = 0; i < 4; i++) {
        CHECK(stage.held());
        stage.press();
    }
    CHECK(!stage.held());
    stage.turn(1);
    stage.press();                          // Done
    sim::run(400);
    CHECK(all.contexts().size() == 1 && well->value() == "#ff0000ff" && stage.focused() == well.get());
    CHECK(all.operate("glow", {.op = Op::Set, .option = "#08f"}) == Result::Done && told == "#0088ffff" && calls == 2 && all.operate("glow", {.op = Op::Set, .option = "x"}) == Result::BadArguments && all.operate("glow", {.op = Op::Set}) == Result::BadArguments);
    CHECK(all.operate("glow", {}) == Result::Done && all.contexts().size() == 2);
    sim::run(400);
    well->remove();                         // While its picker is open
    sim::run(100);                          // Which goes with it
    CHECK(all.contexts().size() == 1 && calls == 2 && !stage.back());
    const auto plain = color_well(screen.root, {.value = "#fff"});
    CHECK(plain->value() == "#ffffff" && !plain->set_value("#ffff") && screen.find("color").label == "Color: #ffffff");
}

static void colors_in_every_skin()
{
    for (int i = 0; i < Skins::COUNT; i++) {
        Screen screen(Skins::at(i));
        lv_obj_t *in = screen.column();
        const auto field = color_field(in, {.label = "Shade", .value = "#3d9bff80", .alpha = true});
        check_states(screen, *field, {[&] { field->set_value("#3d9bffff"); }});
        check_inside(*field);
        field->remove();
        const auto tint = alpha_slider(in, {.label = "Tint", .color = 0x3D9BFF});
        check_states(screen, *tint, {[&] { tint->set_value(20); }});
        check_inside(*tint);
        tint->remove();
        const auto parts = channels(in, {.label = "Accent", .value = "#3d9bff80", .space = ColorSpace::Hsl, .alpha = true});
        check_states(screen, *parts);
        check_inside(*parts);
        parts->remove();
        const auto some = swatches(in, {.label = "Paint", .colors = {{"#3d9bff"}, {"#3a9bfe"}, {"#3d9bff80"}}, .value = "#3a9bfe"});
        check_states(screen, *some, {[&] { some->choose(""); }});       // Which one is chosen isn't only a colour either
        check_inside(*some);
        some->remove();
        const auto well = color_well(in, {.label = "Glow", .value = "#3d9bff"});
        screen.stage->turn_to(well.get(), 0);
        sim::run(400);
        check_inside(*well);
        well->remove();
        for (const ColorLayout layout : {ColorLayout::Ring, ColorLayout::Square, ColorLayout::Sliders}) {
            const auto one = color_picker(screen.root, {.label = "Accent", .hue = 210, .saturation = 60, .alpha = 40, .layout = layout});
            lv_obj_center(one->obj());
            check_states(screen, *one, {[&] { one->set_rgba(0x3D9BFFFF); }});
            check_inside(*one);
            one->remove();
        }
    }
    // What says what a colour is: in black and white only as text, otherwise as it is
    Screen screen;
    lv_obj_center(swatches(screen.root, {.colors = {{"#3d9bff"}}, .width = NATURAL})->obj());
    sim::run(100);
    const uint32_t seen = sim::rgb(sim::pixels[233 * 466 + 233]);
    CHECK(LV_ABS(static_cast<int>(seen >> 16) - 0x3D) < 9 && LV_ABS(static_cast<int>(seen >> 8 & 255) - 0x9B) < 5 && (seen & 255) == 255);
}

static void color_json()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    color_field(in, {.label = "Accent", .value = "#3d9bff"});
    alpha_slider(in, {.label = "Tint", .value = 40});
    channels(in, {.label = "Parts", .value = "#ffc93c80", .space = ColorSpace::Hsv, .alpha = true});
    color_picker(in, {.label = "Lamp"});
    color_picker(in, {.label = "Paint", .saturation = 50, .alpha = 50, .layout = ColorLayout::Square});
    swatches(in, {.label = "Known", .colors = {{"#ff0000", "Red"}, {"#00ff0080"}}, .value = "#f00"});
    const auto well = color_well(in, {.label = "Glow", .value = "#ffc93c"});
    std::string all = document(screen, "colour");
    const auto has = [&](const char *what) { return all.find(what) != std::string::npos; };
    CHECK(has("{\"id\":\"accent\",\"kind\":\"action\",\"context\":\"main\",\"label\":\"Accent: #3d9bff\",\"state\":{\"enabled\":true}}"));
    CHECK(has("{\"id\":\"tint\",\"kind\":\"range\",\"context\":\"main\",\"label\":\"Tint\",\"state\":{\"value\":40,\"min\":0,\"max\":100,\"step\":1,\"unit\":\"%\"}}"));
    CHECK(has("\"id\":\"parts-hue\"") && has("\"id\":\"parts-alpha\"") && has("\"id\":\"paint-value\"") && has("\"id\":\"lamp-light\"") && has("{\"id\":\"00ff0080\",\"label\":\"#00ff0080\"}") && has("\"label\":\"Glow: #ffc93c\""));
    well->open();
    all = document(screen, "colour-well");
    CHECK(has("\"context\":\"glow-sheet\"") && has("\"id\":\"glow-picker-saturation\"") && has("\"id\":\"glow-done\"") && has("\"id\":\"back\""));
}

// On a screen of 128 x 64
static void tiny_colors(lv_obj_t *in, Stage &stage)
{
    const auto draw = [&](Component &one) {
        check_inside(one);
        CHECK(lv_obj_get_width(one.obj()) <= 128 && (one.stops() > 1 || lv_obj_get_height(one.obj()) <= 64));
        stage.focus(&one, 0, true);
        sim::run(20);
        stage.back();
        one.remove();
    };
    draw(*color_field(in, {.label = "Ink", .value = "#12345678", .alpha = true}));
    draw(*alpha_slider(in, {.label = "Tint", .value = 40}));
    draw(*channels(in, {.label = "Accent", .alpha = true}));
    draw(*swatches(in, {.label = "Paint", .colors = {{"#ff0000"}, {"#00ff0080"}, {"#0000ff"}}}));
    draw(*color_well(in, {.label = "Glow"}));
    for (const ColorLayout layout : {ColorLayout::Ring, ColorLayout::Square, ColorLayout::Sliders}) {
        draw(*color_picker(in, {.label = "Accent", .saturation = 60, .alpha = 40, .layout = layout}));
    }
    const auto well = color_well(in, {.label = "Glow"});
    well->open();
    sim::run(50);
    stage.turn(1);
    CHECK(stage.held());
    stage.back();
    stage.back();
    sim::run(50);
    well->remove();
}
