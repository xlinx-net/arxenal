#pragma once

// What the catalogue's third round mended: ../../docs/catalogue-round-2.md, "For the catalogue's third round". Included by
// test_arx.cpp, after its Screen, tap() and CHECK.

// Without an option it takes what others are told is focused, and nothing if nothing is
static void keys_have_to_be_said()
{
    Screen screen;
    std::string code, typed;
    lv_obj_t *in = screen.column();
    const auto pad = keypad(in, {.digits = 0, .secret = false, .on_done = [&](const std::string &all) { code = all; }});
    const auto keys = keyboard(in, {.on_key = [&](const std::string &key) { typed += key; }});
    Registry &registry = screen.registry();
    CHECK(registry.operate("keypad", {.op = Op::Select}) == Result::UnknownOption && pad->entered().empty());
    CHECK(registry.operate("keyboard", {.op = Op::Select}) == Result::UnknownOption && typed.empty());
    CHECK(registry.operate("keypad", {.op = Op::Focus, .index = 1}) == Result::Done && registry.operate("keypad", {.op = Op::Select}) == Result::Done);
    CHECK(pad->entered() == "2");
    CHECK(registry.operate("keyboard", {.op = Op::Focus, .index = 2}) == Result::Done && registry.operate("keyboard", {.op = Op::Select}) == Result::Done);
    CHECK(typed == "c");
}

// A nudge that changes nothing says so, whatever it is sent to
static void nudges_without_effect()
{
    Screen screen;
    int told = 0;
    lv_obj_t *in = screen.column();
    const auto lamp = color_picker(in, {.label = "Lamp", .light = 100, .on_change = [&](const PickedColor &) { told++; }});
    time_picker(in, {.label = "Wake", .on_change = [&](int, int) { told++; }});
    ipv4_field(in, {.label = "Router", .on_change = [&](const std::string &, bool) { told++; }});
    Registry &registry = screen.registry();
    CHECK(registry.operate("lamp-light", {.op = Op::Nudge, .delta = 1}) == Result::NoEffect);
    CHECK(registry.operate("lamp-hue", {.op = Op::Nudge, .delta = 360}) == Result::NoEffect);
    CHECK(registry.operate("wake-hour", {.op = Op::Nudge, .delta = 24}) == Result::NoEffect);
    CHECK(registry.operate("wake-minute", {.op = Op::Nudge, .delta = -60}) == Result::NoEffect);
    CHECK(registry.operate("router-part-1", {.op = Op::Nudge, .delta = 256}) == Result::NoEffect);
    CHECK(told == 0);
    CHECK(registry.operate("lamp-light", {.op = Op::Nudge, .delta = -1}) == Result::Done && lamp->light() == 99 && told == 1);
    CHECK(registry.operate("lamp-hue", {.op = Op::Nudge, .delta = -1}) == Result::Done && lamp->hue() == 359);
    CHECK(registry.operate("wake-hour", {.op = Op::Nudge, .delta = -1}) == Result::Done && told == 3);
}

// No two keys on a page have one id, in any layout and shape
static void keys_have_their_own_ids()
{
    for (const KeyLayout layout : {KeyLayout::Text, KeyLayout::Email, KeyLayout::Url, KeyLayout::Number, KeyLayout::Hex, KeyLayout::Digits}) {
        for (const KeyShape shape : {KeyShape::Wide, KeyShape::Round, KeyShape::Tiny}) {
            std::string all;
            for (const KeyPage page : {KeyPage::Letters, KeyPage::Numbers, KeyPage::Signs}) {
                std::string here;
                for (const KeyRow &row : keys_of(layout, page, shape)) {
                    CHECK(!row.keys.empty());
                    for (const KeyCap &key : row.keys) {
                        CHECK(key.does != KeyCap::Does::Type || here.find(key.text) == std::string::npos);
                        here += key.text;
                    }
                }
                all += here;
            }
            // And none got lost on the way
            for (const char letter : wheel_of(layout)) {
                const bool capital = letter >= 'A' && letter <= 'Z';
                CHECK(capital || (letter == ' ' && layout != KeyLayout::Text) || all.find(letter) != std::string::npos);
            }
        }
    }
}

static void choosers_name_their_list()
{
    for (const bool radial : {false, true}) {
        Screen screen;
        ChooserOptions options;
        options.id = "place";
        options.radial = radial;
        options.list.id = "mine";
        options.list.count = 1;
        options.list.item = [](int) { return ListItem{.label = "Home"}; };
        chooser(*screen.stage, options);
        CHECK(screen.registry().list()[0].id == (radial ? "place-ring" : "place-list"));
    }
}

// What the app says is in a field is, also if it won't do. set_value() still refuses it
static void fields_hold_what_an_app_says()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int told = 0;
    const auto host = host_field(in, {.value = "a..B", .on_change = [&](const std::string &, bool) { told++; }});
    CHECK(host->value() == "a..b" && host->why_not().id == "not_a_host");
    CHECK(!host->set_value("-") && host->value() == "a..b");
    host->hold_value("-");
    CHECK(host->value() == "-" && !host->is_valid());
    host->hold_value("a\nb");                   // No text at all
    CHECK(host->value().empty());
    const auto name = text_field(in, {.max_length = 3, .validate = [](const std::string &text) { return Verdict{text != "no", "Not no"}; }});
    name->hold_value("no");
    CHECK(name->value() == "no" && name->why_not().words == "Not no");
    name->hold_value("noon");
    CHECK(name->value() == "noo");
    const auto router = ipv4_field(in, {.kind = Ipv4Kind::Private});
    router->hold_value("8.8.8.8");
    CHECK(router->value() == "8.8.8.8" && router->why_not().id == "not_private");
    router->hold_value("8.8.8");                // Its parts can't say this, so it keeps what it had
    CHECK(router->value() == "8.8.8.8");
    router->hold_value("");
    CHECK(router->value() == "0.0.0.0");
    const auto far = ipv4_field(in, {.value = "1.1.1.1", .required = true});
    far->hold_value("");
    CHECK(far->value().empty() && far->why_not().id == "required");
    const auto port = port_field(in, {.value = 443});
    port->hold_value("70000");
    CHECK(port->value() == 443);
    port->hold_value("22");
    CHECK(port->value() == 22);
    CHECK(told == 0);
}

// Half a code is told, and can be given back
static void half_a_code()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::vector<std::string> heard, done;
    std::vector<bool> fine;
    const auto one = code_field(in, {.digits = 4, .on_change = [&](const std::string &text, bool valid) { heard.push_back(text), fine.push_back(valid); }, .on_done = [&](const std::string &code) { done.push_back(code); }});
    button(in, {.label = "Next"});
    screen.stage->focus(one.get(), 0, true);
    screen.stage->turn(2);
    screen.stage->focus(one.get(), 2, true);
    screen.stage->turn(3);
    CHECK((heard == std::vector<std::string>{"1", "1-2"}) && (fine == std::vector<bool>{false, false}));
    CHECK(one->entered() == "1-2" && one->value().empty() && one->why_not().id == "incomplete");
    heard.clear(), fine.clear();
    one->hold_value("1-2");
    CHECK(one->entered() == "1-2" && heard.empty());
    one->hold_value("987");
    CHECK(one->entered() == "987" && !one->is_full());
    one->hold_value("98765");                   // More than it has boxes, or no code at all: it keeps what it had
    one->hold_value("9x");
    CHECK(one->entered() == "987" && !one->set_value("12") && one->entered() == "987");
    screen.stage->focus(one.get(), 3, true);
    screen.stage->turn(7);
    CHECK((heard == std::vector<std::string>{"9876"}) && (fine == std::vector<bool>{true}) && done.empty());
    screen.stage->press();
    CHECK((done == std::vector<std::string>{"9876"}));
    CHECK(screen.registry().operate("code", {.op = Op::Set, .option = "1234"}) == Result::Done);
    CHECK(heard.back() == "1234" && done.back() == "1234" && heard.size() == 2);
    CHECK(screen.registry().operate("code", {.op = Op::Set, .option = "1234"}) == Result::Done);
    CHECK(heard.size() == 2 && done.size() == 3);       // It is done again, but no other one
    heard.clear();
    screen.stage->let_go();
    tap(*one, 0);                               // Its keyboard, which writes into it at once
    CHECK(screen.registry().operate("code-keyboard", {.op = Op::Select, .option = "delete"}) == Result::Done && one->entered() == "1234");
    CHECK(screen.registry().operate("code-keyboard", {.op = Op::Select, .option = "9"}) == Result::Done && (heard == std::vector<std::string>{"9234"}));
    CHECK(screen.registry().operate("code-text", {.op = Op::Set, .option = "5678"}) == Result::Done && heard.back() == "5678" && done.size() == 3);
    screen.stage->back();
    const auto other = code_field(in, {.id = "other", .value = "12", .digits = 4});
    CHECK(other->entered() == "12" && other->why_not().id == "incomplete");
}

// The dial and what is chosen stay with what they are, wherever that is among others
static void choices_are_data()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int told = 0;
    const auto size = segmented(in, {.label = "Size", .choices = {{"", "S"}, {"", "M"}, {"", "L"}}, .chosen = 1, .on_change = [&](int) { told++; }});
    Stage &stage = *screen.stage;
    stage.turn_to(size.get(), 2);
    std::string key = screen.registry().key();
    size->set_choices({{"", "XS"}, {"", "S"}, {"", "M"}, {"", "L"}});
    CHECK(size->chosen() == 2 && stage.focused() == size.get() && stage.focused_stop() == 3 && screen.registry().key() == key);
    size->set_choices({{"", "XS"}, {"", "L"}});         // What was chosen is gone, and the dial isn't on that
    CHECK(size->chosen() == -1 && stage.focused_stop() == 1 && screen.registry().key() == key);
    size->set_choices({{"", "XS"}, {"", "XL"}});        // Now it was
    CHECK(stage.focused_stop() == 1 && screen.registry().key() != key);
    CHECK(screen.registry().operate("size", {.op = Op::Select, .key = key}) == Result::StaleContext);
    key = screen.registry().key();
    size->set_choices({{"", "XS"}});
    CHECK(stage.focused_stop() == 0 && screen.registry().key() != key && told == 0);
    size->set_choices({});
    CHECK(size->stops() == 0 && screen.find("size").focused == -1 && screen.registry().operate("size", {.op = Op::Select}) == Result::NoEffect && screen.registry().operate("size", {.op = Op::Move, .delta = 1}) == Result::NoEffect);
    stage.turn(1);
    stage.press();

    const auto later = radio(in, {.label = "Later", .chosen = 1});      // The choices come after what is chosen
    CHECK(later->chosen() == -1);
    later->set_choices({{"", "One"}, {"", "Two"}});
    CHECK(later->chosen() == 1);
    const auto places = tabs(in, {.label = "Places", .choices = {{"", "Hall"}, {"", "Attic"}}, .chosen = 1});
    places->set_choices({{"", "Attic"}, {"", "Hall"}, {"", "Cellar"}});
    CHECK(places->chosen() == 0);
    sim::run(500);

    const auto theme = select(in, {.label = "Theme", .choices = {{"", "Slate"}, {"", "Sand"}}, .chosen = 1, .on_change = [&](int) { told++; }});
    theme->set_choices({{"", "Moss"}, {"", "Slate"}, {"", "Sand"}});
    CHECK(theme->chosen() == 2 && screen.find("theme").label == "Theme: Sand");
    theme->open();
    CHECK(stage.focused() != theme.get());
    theme->set_choices({{"", "Sand"}, {"", "Rust"}, {"", "Slate"}});    // While its list is open, that stays on its row
    auto *open = static_cast<List *>(stage.focused());
    CHECK(open->count() == 3 && open->now() == 0 && theme->chosen() == 0);
    stage.turn(1);
    stage.press();
    CHECK(theme->chosen() == 1 && told == 1);
    theme->set_choices({{"", "Moss"}});
    CHECK(theme->chosen() == -1 && screen.find("theme").label == "Theme");
    theme->open();
    theme->set_choices({});                             // Nothing to choose from any more
    CHECK(screen.registry().contexts().size() == 1);

    const auto brew = wheel(in, {.label = "Brew", .items = {"Filter", "Espresso", "Lungo"}, .chosen = 2, .on_change = [&](int) { told++; }});
    key = screen.registry().key();
    brew->set_items({"Lungo", "Filter"});
    CHECK(brew->chosen() == 0 && screen.registry().key() == key);
    brew->set_items({"Mocha", "Filter"});               // Something is always in its middle
    CHECK(brew->chosen() == 0 && screen.registry().key() != key && told == 1);
    brew->set_items({"One", "Mocha"});
    brew->set_items({"One"});
    CHECK(brew->chosen() == 0);

    const auto fan = radial(in, {.label = "Fan", .items = {{.label = "Off"}, {.label = "On"}}, .size = 200});
    stage.turn_to(fan.get(), 1);
    fan->set_items({{.label = "Auto"}, {.label = "Off"}, {.label = "On"}});
    CHECK(stage.focused_stop() == 2);
    key = screen.registry().key();
    fan->set_items({{.label = "Auto"}, {.label = "Off"}});
    CHECK(stage.focused_stop() == 1 && screen.registry().key() != key);

    const auto inks = swatches(in, {.colors = {{"#f00"}, {"#0f0"}}, .value = "#0f0", .remember = 2});
    stage.turn_to(inks.get(), 1);
    inks->set_colors({{"#00f"}, {"#f00"}, {"#0f0"}});
    CHECK(inks->value() == "#00ff00" && inks->chosen() == 2 && stage.focused_stop() == 2);
    inks->use("#112233");
    inks->use("#445566");                               // Comes before the one before it
    stage.turn_to(inks.get(), 4);
    inks->use("#112233");
    CHECK(stage.focused_stop() == 4 && inks->chosen() == 4);
    inks->use("#778899");                               // And the oldest goes, which the dial is on
    CHECK(stage.focused_stop() == 4 && inks->remembered().size() == 2 && inks->value() == "#778899");
    inks->set_colors({{"#445566"}});                    // Now one of the fixed ones
    CHECK(inks->remembered() == std::vector<std::string>{"#778899"} && inks->stops() == 2);
}

// The marks of a form are for everything with a value
static void values_know_a_form()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int seen = 0;
    const auto pump = toggle(in, {.label = "Pump", .width = FILL, .changed = true, .now = "on"});
    const auto level = slider(in, {.label = "Level"});
    const int high = (lv_obj_update_layout(screen.root), lv_obj_get_height(level->obj()));
    level->set_now("40");
    level->set_changed(true);
    lv_obj_update_layout(screen.root);
    CHECK(lv_obj_get_height(level->obj()) > high);              // A line below it says so
    CHECK(screen.find("pump").changed && screen.find("pump").now == "on" && screen.find("level").now == "40");
    sim::run(100);
    level->set_now({});
    lv_obj_update_layout(screen.root);
    CHECK(lv_obj_get_height(level->obj()) == high);
    screen.stage->turn(1);
    CHECK(pump->changed_here());                                // Nobody but the app takes it away
    for (const Affordance &one : (range_slider(in, {.label = "Heat", .now = "19 - 22"}), select(in, {.label = "Theme", .choices = {{"", "Sand"}}, .changed = true}), screen.registry().list())) {
        seen += one.id == "heat-low" || one.id == "heat-high" ? one.now == "19 - 22" : one.id == "theme" ? one.changed : one.id == "theme-options" ? !one.changed : 0;
    }
    CHECK(seen == 4);
}

// A keyboard that is really there
static void typing_into_parts()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::string told;
    const auto address = ipv4_field(in, {.label = "Address", .value = "1.2.3.4", .on_change = [&](const std::string &text, bool) { told = text; }});
    button(in, {.label = "Next"});
    Stage &stage = *screen.stage;
    const auto type = [](Field &to, const std::string &text) {
        for (const char letter : text) {
            to.enter(std::string(1, letter));
        }
    };
    type(*address, "192.168.1.77");
    CHECK(address->value() == "192.168.1.77" && told == address->value() && stage.focused() == address.get() && stage.focused_stop() == 3 && stage.held());
    address->erase();
    CHECK(address->value() == "192.168.1.7");
    address->erase();
    CHECK(address->value() == "192.168.1.0" && stage.focused_stop() == 3);
    address->erase();
    CHECK(address->value() == "192.168.1.0" && stage.focused_stop() == 2);
    address->paste(" 10.1.2.3\n");
    CHECK(address->value() == "10.1.2.3");
    address->paste("nothing");
    CHECK(address->value() == "10.1.2.3");
    address->set_enabled(false);
    type(*address, "9");
    address->erase(), address->paste("1.1.1.1");
    CHECK(address->value() == "10.1.2.3");

    const auto far = ipv6_field(in, {});
    type(*far, "fe80::1");
    CHECK(far->value() == "fe80::1");
    const auto net = cidr_field(in, {});
    type(*net, "10.0.0.0/8");
    CHECK(net->value() == "10.0.0.0/8");
    type(*net, "/24");
    CHECK(net->value() == "10.0.0.0/24" && stage.focused_stop() == 4);
    const auto port = port_field(in, {});
    type(*port, "8443");
    CHECK(port->value() == 8443);
    const auto name = text_field(in, {.value = "ab"});          // A text has a letter in each part
    stage.turn_to(name.get(), 1);
    type(*name, "xy");
    CHECK(name->value() == "axyb");
    name->erase();
    CHECK(name->value() == "axb");
    // What it is told may be the end of it
    Ref<CodeField> code;
    code = code_field(in, {.digits = 2, .on_done = [&](const std::string &) { code->remove(); }});
    type(*code, "1");
    code->enter("2");
    CHECK(!code);
}

// All words come from one table, and other ones change no id
static void other_words()
{
    CHECK(word("group_of", {{"n", "6"}, {"all", "8"}}) == "Group 6 of 8" && word("hosts", {{"n", "1"}}) == "1 host" && word("hosts", {{"n", "254"}}) == "254 hosts");
    CHECK(word("label_and_value", {{"label", "{value}"}, {"value", "{label}"}}) == "{value}: {label}" && word("nothing_like_it").empty());
    for (size_t i = 0; i < all_words().size(); i++) {
        for (size_t k = 0; k < i; k++) {
            CHECK(std::string(all_words()[i].id) != all_words()[k].id);
        }
    }
    const auto everything = [](Screen &screen) {
        lv_obj_t *in = screen.column();
        ipv4_field(in, {}), mac_field(in, {}), secret_field(in, {}), color_picker(in, {.saturation = 5, .alpha = 5}), channels(in, {.space = ColorSpace::Hsl}), time_picker(in, {}), calendar(in, {}), keypad(in, {});
        menu(in, {.items = {{.label = "One"}}}), alert(in, {.title = "Rain", .can_close = true}), card(in, {.on_press = [] {}}), transport(in, {}), keyboard(in, {}), swatches(in, {});
        std::vector<std::string> ids, labels;
        for (const Affordance &one : screen.registry().list()) {
            ids.push_back(one.id);
            labels.push_back(one.label);
        }
        sim::run(50);
        return std::make_pair(ids, labels);
    };
    std::pair<std::vector<std::string>, std::vector<std::string>> before, after;
    {
        Screen screen;
        before = everything(screen);
    }
    set_words([](const std::string &id, const std::string &count) { return id == "hosts" ? count == "2" ? "{n} Rechner (zwei)" : "{n} Rechner" : id == "not_a_word" ? "" : id == "color" ? "" : "<" + id + (count.empty() ? "" : " {n}") + ">"; });
    CHECK(word("hosts", {{"n", "2"}}) == "2 Rechner (zwei)" && word("hosts", {{"n", "9"}}) == "9 Rechner" && word("color") == "Color" && word("found", {{"n", "3"}}) == "<found 3>");
    {
        Screen screen;
        after = everything(screen);
    }
    set_words({});
    CHECK(before.first == after.first);
    for (size_t i = 0; i < after.second.size(); i++) {
        CHECK(after.second[i][0] == '<');
    }
    CHECK(word("back") == "Back");
}
