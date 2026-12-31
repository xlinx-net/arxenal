#pragma once

// The fields for addresses and networks. Included by test_arx.cpp, after its Screen, tap() and CHECK. net/test_net.cpp has the
// arithmetic.

static void ipv4_fields()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::string told;
    bool valid = true;
    int calls = 0;
    const auto hear = [&](const std::string &text, bool fine) { told = text, valid = fine, calls++; };
    const auto one = ipv4_field(in, {.label = "Address", .value = "192.168.1.255", .on_change = hear});
    const auto next = button(in, {.label = "Next"});
    Stage &stage = *screen.stage;
    Registry &all = screen.registry();

    // The dial: from part to part, and on
    stage.turn(1);
    CHECK(stage.focused() == one.get() && stage.focused_stop() == 0 && !stage.held());
    stage.turn(3);
    CHECK(stage.focused() == one.get() && stage.focused_stop() == 3);
    stage.press();
    CHECK(stage.held() && calls == 0);
    stage.turn(1);              // Around
    CHECK(told == "192.168.1.0" && valid && calls == 1);
    stage.turn(-2);
    CHECK(told == "192.168.1.254");
    stage.turn(256);
    CHECK(told == "192.168.1.254" && calls == 2);
    stage.press();
    CHECK(!stage.held());
    stage.turn(1);
    CHECK(stage.focused() == next.get());
    stage.turn(-2);
    CHECK(stage.focused() == one.get() && stage.focused_stop() == 2);

    // By touch: a tap holds, then dragging turns it. Up is more
    tap(*one, 0);
    CHECK(stage.held() && stage.focused_stop() == 0);
    lv_point_t at = middle(*one, 0);
    sim::drag(at.x, at.y, 0, -60);
    CHECK(told == "195.168.1.254" && stage.held());
    sim::drag(at.x, at.y, 0, 60);
    CHECK(told == "192.168.1.254");
    tap(*one, 1);
    CHECK(stage.held() && stage.focused_stop() == 1);
    sim::tap(233, 20);          // Beside it
    CHECK(!stage.held());
    tap(*one, 1);
    CHECK(stage.back() && !stage.held() && !stage.back());
    tap(*one, 1);
    lv_area_t area;
    lv_obj_get_coords(one->obj(), &area);
    sim::tap(area.x1 + 30, area.y1 + 8);        // On its label, which is beside its parts
    CHECK(!stage.held());
    sim::drag(at.x, at.y, 0, -60);              // Not held: nothing
    CHECK(one->value() == "192.168.1.254");

    // From code
    calls = 0;
    CHECK(one->set_value("10.0.0.1") && one->value() == "10.0.0.1" && one->is_valid());
    CHECK(!one->set_value("10.0.0.256") && !one->set_value("") && one->value() == "10.0.0.1" && calls == 0);

    // From others
    CHECK(screen.find("address").kind == Kind::Action && screen.find("address").label == "Address: 10.0.0.1");
    const Affordance last = screen.find("address-part-4");
    CHECK(last.kind == Kind::Range && last.value == 1 && last.min == 0 && last.max == 255 && last.label == "Address, part 4" && last.unit.empty());
    CHECK(all.operate("address-part-4", {.op = Op::Nudge, .delta = -2}) == Result::Done && told == "10.0.0.255");
    CHECK(all.operate("address-part-1", {.op = Op::Set, .value = 172}) == Result::Done && told == "172.0.0.255" && calls == 2);
    for (const float wrong : {256.0f, -1.0f, NAN, INFINITY}) {
        CHECK(all.operate("address-part-1", {.op = Op::Set, .value = wrong}) == Result::BadArguments);
    }
    CHECK(all.operate("address-part-1", {.op = Op::Flip, .on = true}) == Result::Unsupported && all.operate("address-part-5", {.op = Op::Set}) == Result::Unknown);
    CHECK(all.operate("address", {.op = Op::Set, .option = "1.2.3.4"}) == Result::Done && told == "1.2.3.4" && calls == 3);
    CHECK(all.operate("address", {.op = Op::Invoke, .option = "1.2.3.5"}) == Result::Done && told == "1.2.3.5" && calls == 4);
    CHECK(all.operate("address", {.op = Op::Set, .option = "1.2.3.5"}) == Result::Done && calls == 4);       // As it is
    for (const char *wrong : {"", "1.2.3", "1.2.3.04", "::1"}) {
        CHECK(all.operate("address", {.op = Op::Set, .option = wrong}) == Result::BadArguments);
    }
    CHECK(all.operate("address", {.op = Op::Move}) == Result::Unsupported && one->value() == "1.2.3.5" && calls == 4);
    CHECK(all.operate("address", {.op = Op::Invoke}) == Result::Done && stage.focused() == one.get() && !stage.held() && calls == 4);
    one->set_enabled(false);
    CHECK(all.operate("address", {.op = Op::Set, .option = "9.9.9.9"}) == Result::NoEffect && one->value() == "1.2.3.5");
    tap(*one, 0);
    CHECK(!stage.held());

    // Kinds, and none at all
    const auto home = ipv4_field(in, {.label = "Home", .value = "8.8.8.8", .kind = Ipv4Kind::Private, .on_change = hear});
    CHECK(home->value() == "8.8.8.8" && !home->is_valid() && !home->set_value("9.9.9.9") && home->set_value("192.168.0.1") && home->is_valid());
    CHECK(all.operate("home", {.op = Op::Set, .option = "8.8.8.8"}) == Result::BadArguments && home->value() == "192.168.0.1");
    stage.focus(home.get(), 0, true);
    stage.turn(1);
    CHECK(told == "193.168.0.1" && !valid && !home->is_valid());
    const auto host = ipv4_field(in, {.label = "Device", .value = "192.168.1.254", .kind = Ipv4Kind::Host, .prefix = 24, .on_change = hear});
    stage.focus(host.get(), 3, true);
    stage.turn(1);
    CHECK(told == "192.168.1.255" && !valid);
    stage.turn(1);
    CHECK(told == "192.168.1.0" && !valid);
    stage.turn(1);
    CHECK(told == "192.168.1.1" && valid && !host->set_value("192.168.1.0") && host->value() == "192.168.1.1");
    const auto none = ipv4_field(in, {.label = "DNS", .allow_empty = true, .on_change = hear});
    CHECK(none->value().empty() && none->is_valid() && screen.find("dns").label == "DNS: not set");
    CHECK(all.operate("dns", {.op = Op::Set, .option = "1.1.1.1"}) == Result::Done && all.operate("dns", {.op = Op::Set}) == Result::BadArguments && all.operate("dns", {.op = Op::Set, .none = true}) == Result::Done && told.empty() && valid);
    stage.focus(none.get(), 0, true);
    stage.turn(9);
    CHECK(told == "9.0.0.0");
    const auto bare = ipv4_field(in, {.value = "nonsense"});
    CHECK(bare->value() == "0.0.0.0" && bare->id() == "address-2" && screen.find("address-2").label == "Address: 0.0.0.0");

    // A callback that deletes it, by the dial, a finger, and from afar
    for (int way = 0; way < 3; way++) {
        Ref<Ipv4Field> gone;
        gone = ipv4_field(screen.root, {.label = "Gone", .on_change = [&](const std::string &, bool) { gone->remove(); }});
        lv_obj_align(gone->obj(), LV_ALIGN_TOP_MID, 0, 40);
        sim::run(20);
        stage.focus(gone.get(), 1, true);
        if (way == 0) {
            stage.turn(1);
        } else if (way == 1) {
            at = middle(*gone, 1);
            sim::drag(at.x, at.y, 0, -60);
        } else {
            CHECK(all.operate("gone", {.op = Op::Set, .option = "4.4.4.4"}) == Result::Done);
        }
        CHECK(!gone && !stage.held());
    }
}

static void ipv6_fields()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::string told;
    int calls = 0;
    const auto hear = [&](const std::string &text) { told = text, calls++; };
    const auto one = ipv6_field(in, {.label = "Address", .value = "2001:DB8::1", .by_digit = false, .on_change = hear});
    const auto fine = ipv6_field(in, {.label = "By digit", .value = "fe80::1", .on_change = hear});
    Stage &stage = *screen.stage;
    Registry &all = screen.registry();
    CHECK(one->value() == "2001:db8::1" && one->stops() == 8);
    lv_obj_update_layout(screen.root);
    const int high = lv_obj_get_height(one->obj());
    CHECK(one->stop_box(3).x == one->stop_box(5).x);         // All in "::"
    stage.turn(1);
    stage.turn(4);
    CHECK(stage.focused_stop() == 4);
    stage.press();
    sim::run(50);
    CHECK(one->stop_box(3).right() < lv_obj_get_width(one->obj()) && one->stop_box(3).y < one->stop_box(4).y && one->stop_box(4).x < one->stop_box(5).x);     // All groups, in two rows
    CHECK(lv_obj_get_height(one->obj()) == high);
    stage.turn(-1);
    CHECK(told == "2001:db8::ffff:0:0:1");
    stage.turn(1);
    CHECK(told == "2001:db8::1");
    stage.press();
    CHECK(!stage.held());
    stage.turn(-3);
    stage.press();
    stage.turn(1);
    CHECK(told == "2001:db9::1");
    stage.turn(65536);
    CHECK(calls == 3);
    tap(*one, 7);
    stage.turn(0x1F);
    CHECK(told == "2001:db9::20" && stage.focused_stop() == 7);
    const lv_point_t at = middle(*one, 7);
    sim::drag(at.x, at.y, 0, 60);
    CHECK(told == "2001:db9::1d");
    sim::tap(233, 20);
    CHECK(!stage.held());

    // A digit at a time
    stage.focus(fine.get(), 0, true);
    stage.turn(1);
    CHECK(told == "e80::1");
    stage.turn(-1);
    stage.press();
    stage.turn(2);
    CHECK(told == "f080::1" && stage.held());
    stage.press();
    stage.press();
    CHECK(stage.held());
    stage.turn(-1);
    CHECK(told == "f08f::1");
    stage.press();
    CHECK(!stage.held());
    stage.press();              // From the first digit again
    stage.turn(-1);
    CHECK(told == "e08f::1");
    stage.press();
    stage.back();
    stage.press();
    stage.turn(1);
    CHECK(told == "f08f::1");
    stage.back();

    calls = 0;
    CHECK(one->set_value("::FFFF:10.0.0.1") && one->value() == "::ffff:10.0.0.1" && !one->set_value("1::2::3") && !one->set_value("") && one->value() == "::ffff:10.0.0.1" && calls == 0);
    CHECK(screen.find("address").label == "Address: ::ffff:10.0.0.1" && all.list().size() == 2);
    CHECK(all.operate("address", {.op = Op::Set, .option = "0:0::1"}) == Result::Done && told == "::1" && calls == 1);
    CHECK(all.operate("address", {.op = Op::Set, .option = "0::0::1"}) == Result::BadArguments && one->value() == "::1" && calls == 1);
}

static void networks()
{
    {
        Screen screen;
        int told = -1;
        const auto one = prefix_field(screen.column(), {.label = "Prefix", .on_change = [&](int prefix) { told = prefix; }});
        Stage &stage = *screen.stage;
        CHECK(one->value() == 24);
        stage.turn(1);              // All there is on the screen, so it needs no press
        CHECK(told == 25 && stage.held());
        sim::run(9000);
        CHECK(stage.held() && !stage.back());        // And stays that way
        stage.turn(8);
        CHECK(told == 0);
        stage.turn(-1);
        CHECK(told == 32);
        CHECK(!one->set_value(33) && !one->set_value(-1) && one->set_value(8) && one->value() == 8 && told == 32);
        CHECK(one->set_text("/16") && !one->set_text("/33") && one->value() == 16);
        const Affordance range = screen.find("prefix");
        CHECK(range.kind == Kind::Range && range.value == 16 && range.max == 32);
        Registry &all = screen.registry();
        CHECK(all.operate("prefix", {.op = Op::Set, .value = 20}) == Result::Done && told == 20);
        CHECK(all.operate("prefix", {.op = Op::Set, .option = "/22"}) == Result::Done && told == 22);
        CHECK(all.operate("prefix", {.op = Op::Set, .value = 33}) == Result::BadArguments && all.operate("prefix", {.op = Op::Set, .option = "/33"}) == Result::BadArguments);
        CHECK(all.operate("prefix", {.op = Op::Set, .value = NAN}) == Result::BadArguments && one->value() == 22);
        CHECK(all.operate("prefix", {.op = Op::Nudge, .delta = 100}) == Result::Done && told == 32 && all.operate("prefix", {.op = Op::Nudge, .delta = 1}) == Result::NoEffect);
        const auto six = prefix_field(screen.column(), {.label = "Long", .family = net::Family::V6});
        CHECK(six->value() == 64 && six->set_value(128) && !six->set_value(129));
    }
    {
        Screen screen;
        std::string told;
        lv_obj_t *in = screen.column();
        const auto mask = mask_field(in, {.label = "Mask", .on_change = [&](const std::string &text) { told = text; }});
        const auto net = cidr_field(in, {.label = "Network", .value = "192.168.1.77/24", .on_change = [&](const std::string &text) { told = text; }});
        Stage &stage = *screen.stage;
        Registry &all = screen.registry();
        tap(*mask);
        stage.turn(1);
        CHECK(told == "255.255.255.128" && mask->prefix() == 25);
        stage.turn(8);
        CHECK(told == "0.0.0.0");
        for (int i = 0; i < 40; i++) {
            stage.turn(1);
            uint32_t bits = 0;
            CHECK(net::parse_v4(told, bits) && net::prefix_of(bits) >= 0);
        }
        CHECK(!mask->set_value("255.0.255.0") && !mask->set_value("0.0.0.255") && mask->set_value("255.255.0.0") && mask->value() == "255.255.0.0");
        CHECK(screen.find("mask").value == 16 && screen.find("mask").label == "Mask: 255.255.0.0");
        CHECK(all.operate("mask", {.op = Op::Set, .option = "255.0.0.0"}) == Result::Done && told == "255.0.0.0");
        CHECK(all.operate("mask", {.op = Op::Set, .value = 30}) == Result::Done && told == "255.255.255.252");
        CHECK(all.operate("mask", {.op = Op::Set, .option = "255.0.0.1"}) == Result::BadArguments && all.operate("mask", {.op = Op::Set, .value = 40}) == Result::BadArguments);
        CHECK(all.operate("mask", {.op = Op::Nudge, .delta = 5}) == Result::Done && all.operate("mask", {.op = Op::Nudge, .delta = 1}) == Result::NoEffect && mask->prefix() == 32);

        CHECK(net->stops() == 5 && net->network() == "192.168.1.0" && net->first_host() == "192.168.1.1" && net->last_host() == "192.168.1.254" && net->broadcast() == "192.168.1.255" && net->hosts() == "254");
        tap(*net, 4);
        stage.turn(-1);
        CHECK(told == "192.168.1.77/23" && net->prefix() == 23 && net->network() == "192.168.0.0" && net->hosts() == "510");
        tap(*net, 0);
        stage.turn(1);
        CHECK(told == "193.168.1.77/23");
        CHECK(screen.find("network-prefix").value == 23 && screen.find("network-part-1").value == 193 && screen.find("network").label == "Network: 193.168.1.77/23");
        CHECK(all.operate("network-prefix", {.op = Op::Set, .value = 8}) == Result::Done && told == "193.168.1.77/8");
        CHECK(all.operate("network", {.op = Op::Set, .option = "10.0.0.0"}) == Result::BadArguments && net->value() == "193.168.1.77/8");
        // The other family, while the dial is on a part that this one has as well
        lv_obj_update_layout(screen.root);
        const int before = lv_obj_get_height(net->obj());
        CHECK(all.operate("network", {.op = Op::Set, .option = "2001:db8::/32"}) == Result::Done && net->stops() == 9 && net->hosts() == "2^96" && net->broadcast().empty());
        lv_obj_update_layout(screen.root);
        CHECK(lv_obj_get_height(net->obj()) > before);
        CHECK(screen.find("network-part-1").id.empty() && screen.find("network-prefix").max == 128);
        tap(*net, 8);
        stage.turn(100);
        CHECK(told == "2001:db8::/3");
        stage.focus(net.get(), 1, true);            // Its groups go digit by digit
        stage.turn(1);
        stage.press();
        CHECK(told == "2001:1db8::/3" && stage.held());
        stage.turn(-1);
        CHECK(told == "2001:1cb8::/3");
        stage.press();
        stage.press();
        stage.press();
        CHECK(!stage.held());
        CHECK(all.operate("network", {.op = Op::Set, .option = "2001:db8::/32"}) == Result::Done);
        const auto whole = cidr_field(in, {.label = "Whole", .value = "2001:db8::/32", .by_digit = false, .on_change = [&](const std::string &text) { told = text; }});
        stage.focus(whole.get(), 1, true);
        stage.turn(-1);
        CHECK(told == "2001:db7::/32");
        stage.press();
        CHECK(!stage.held());
        whole->remove();
        tap(*net, 8);
        CHECK(net->set_value("10.0.0.0/8"));        // The dial is on a part that is gone now
        stage.turn(1);
        CHECK(told == "10.0.0.0/9");
        sim::run(50);
    }
}

static void ports_and_macs()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int port = -1;
    std::string told;
    const auto one = port_field(in, {.label = "Port", .value = 1883, .names = true, .on_change = [&](int now) { port = now; }});
    const auto mac = mac_field(in, {.label = "MAC", .value = "00-1A-2b-3c-4d-ff", .on_change = [&](const std::string &text) { told = text; }});
    Stage &stage = *screen.stage;
    Registry &all = screen.registry();
    tap(*one, 1);
    stage.turn(7);
    CHECK(port == 8883);
    stage.turn(2);
    CHECK(port == 883);             // Around: ten digits, all of them fine
    tap(*one, 0);
    stage.turn(-1);
    CHECK(port == 60883);           // 6 is the last that gives a port
    CHECK(one->set_value(65535));
    stage.press();
    tap(*one, 4);
    stage.turn(1);
    CHECK(port == 65530);           // 65536 and more aren't any
    CHECK(one->set_value(1));
    stage.turn(-1);
    CHECK(port == 9);               // Nor is 0
    CHECK(!one->set_value(0) && !one->set_value(65536) && !one->set_text("080") && one->set_text("443") && one->value() == 443);
    CHECK(screen.find("port").value == 443 && screen.find("port").min == 1 && screen.find("port").max == 65535);
    CHECK(all.operate("port", {.op = Op::Set, .value = 8123}) == Result::Done && port == 8123);
    CHECK(all.operate("port", {.op = Op::Set, .option = "22"}) == Result::Done && port == 22);
    CHECK(all.operate("port", {.op = Op::Set, .value = 0}) == Result::BadArguments && all.operate("port", {.op = Op::Set, .option = "ssh"}) == Result::BadArguments);
    CHECK(all.operate("port", {.op = Op::Nudge, .delta = -100}) == Result::Done && port == 1 && all.operate("port", {.op = Op::Nudge, .delta = -1}) == Result::NoEffect);
    const auto any = port_field(in, {.label = "Any", .value = 0, .allow_zero = true});
    CHECK(any->value() == 0 && screen.find("any").min == 0);
    stage.back();
    const lv_point_t at = middle(*one, 4);
    sim::tap(at.x, at.y);
    sim::drag(at.x, at.y, 0, -40);
    CHECK(port == 3);
    stage.back();

    CHECK(mac->value() == "00:1a:2b:3c:4d:ff" && !mac->is_local() && !mac->is_multicast());
    tap(*mac, 5);
    stage.turn(1);
    CHECK(told == "00:1a:2b:3c:4d:00");
    tap(*mac, 0);
    stage.turn(3);
    CHECK(told == "03:1a:2b:3c:4d:00" && mac->is_local() && mac->is_multicast());
    CHECK(mac->set_value("aabbccddeeff") && !mac->set_value("aa:bb") && !mac->set_value("aa:bb-cc:dd:ee:ff") && mac->value() == "aa:bb:cc:dd:ee:ff");
    CHECK(screen.find("mac").label == "MAC: aa:bb:cc:dd:ee:ff");
    CHECK(all.operate("mac", {.op = Op::Set, .option = "00-00-00-00-00-01"}) == Result::Done && told == "00:00:00:00:00:01" && all.operate("mac", {.op = Op::Set, .option = "x"}) == Result::BadArguments);
    CHECK(mac_field(in, {.value = "aabbccddeeff", .separator = '-'})->value() == "aa-bb-cc-dd-ee-ff");
    CHECK(mac_field(in, {.value = "aa-bb-cc-dd-ee-ff", .separator = 0})->value() == "aabbccddeeff");
}

static void host_fields()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::string told;
    bool valid = false;
    const auto one = host_field(in, {.label = "Server", .value = "NAS.home", .on_change = [&](const std::string &text, bool fine) { told = text, valid = fine; }});
    button(in, {.label = "Next"});
    Stage &stage = *screen.stage;
    Registry &all = screen.registry();
    CHECK(one->value() == "nas.home" && one->kind() == net::HostKind::Name && one->stops() == 9);
    stage.focus(one.get(), 0, true);
    stage.turn(1);
    CHECK(told == "oas.home" && valid);
    stage.turn(-2);
    CHECK(told == "mas.home");
    stage.focus(one.get(), 8, true);        // The free place
    stage.turn(1);
    CHECK(told == "nas.homea" || told == "mas.homea");
    stage.turn(-2);
    CHECK(told == "mas.home:" && !valid && !one->is_valid());
    stage.turn(1);
    CHECK(told == "mas.home" && valid);
    stage.press();
    stage.turn(-1);
    stage.press();
    stage.turn(-5);                         // From e to nothing
    CHECK(told == "mas.hom" && stage.held() && stage.focused_stop() == 7);
    stage.turn(1);
    CHECK(told == "mas.homa");
    stage.press();
    stage.turn(9);
    CHECK(stage.focused() != one.get());

    CHECK(!one->set_value("a..b") && !one->set_value("") && !one->set_value("10.0.0.256") && one->value() == "mas.homa");
    CHECK(all.operate("server", {.op = Op::Set, .option = "FE80::1"}) == Result::Done && told == "fe80::1" && one->kind() == net::HostKind::V6);
    CHECK(all.operate("server", {.op = Op::Set, .option = "a b"}) == Result::BadArguments && all.operate("server", {.op = Op::Set}) == Result::BadArguments && one->value() == "fe80::1");
    const std::string longest(60, 'x');
    CHECK(one->set_value(longest + ".example"));
    stage.focus(one.get(), 50, true);
    sim::run(50);
    const Box far = one->stop_box(50);
    CHECK(far.x >= 0 && far.right() <= lv_obj_get_width(one->obj()));       // It scrolled there
    stage.back();
    // By touch, the keyboard of text_field with the layout for addresses, where it was tapped
    const auto type = [&](const std::vector<const char *> &keys) {
        for (const char *key : keys) {
            CHECK(all.operate("server-keyboard", {.op = Op::Select, .option = key}) == Result::Done);
        }
    };
    CHECK(one->set_value("nas.home"));
    sim::run(50);
    tap(*one, 3);
    sim::run(400);
    CHECK(!stage.held() && all.contexts().size() == 2 && one->typing() && screen.find("server").id.empty() && screen.find("server-text").label == "Server: nas.home");
    CHECK(screen.find("server-keyboard").items[0].id == "a");
    type({"delete", "delete", "delete", "M", "y", "-"});
    CHECK(told.size() == 8 && told.find("my-") != std::string::npos && valid);      // In small letters, wherever the caret was
    CHECK(all.operate("server-text", {.op = Op::Set, .option = "pi.home.arpa"}) == Result::Done && told == "pi.home.arpa" && all.operate("server-text", {.op = Op::Set, .option = "a b"}) == Result::BadArguments);
    type({"."});
    CHECK(told == "pi.home.arpa." && !valid);
    type({"done"});                         // Not while it is no host
    sim::run(400);
    CHECK(all.contexts().size() == 2);
    type({"delete", "done"});
    sim::run(400);
    CHECK(all.contexts().size() == 1 && one->value() == "pi.home.arpa" && valid && stage.focused() == one.get());
    // An IPv4 address begins with the numbers, and can now become a name
    CHECK(one->set_value("10.0.0.1"));
    stage.back();
    one->type();
    sim::run(400);
    CHECK(screen.find("server-keyboard").items[0].id == "1");
    type({"delete", "2", "0"});
    CHECK(told == "10.0.0.20" && valid);
    CHECK(stage.back());                    // Closes it. What was typed stays
    sim::run(400);
    CHECK(one->value() == "10.0.0.20" && all.contexts().size() == 1);
    // It goes away while the keyboard is open
    one->type();
    sim::run(400);
    one->remove();
    type({"1", "done"});
    sim::run(400);
    CHECK(told == "10.0.0.20" && all.contexts().size() == 1);
    const auto none = host_field(screen.root, {.allow_empty = true});
    CHECK(none->is_valid() && none->value().empty() && none->stops() == 1 && none->set_value("a") && none->set_value(""));
    {
        Screen other;
        const auto name = host_field(other.column(), {.label = "Name", .value = "nas"});
        const lv_point_t on = middle(*name);
        sim::tap(on.x, on.y);               // While nothing shows the focus it is plain text
        sim::run(400);
        CHECK(!other.stage->held() && name->typing());
        other.stage->back();
        sim::run(400);
        other.stage->press();               // The dial is as it was
        CHECK(other.stage->held() && other.stage->focused_stop() == 0);
        other.stage->turn(1);
        CHECK(name->value() == "oas");
        tap(*name, 2);                      // While it is held, a tap holds another letter
        CHECK(other.stage->held() && other.stage->focused_stop() == 2 && !name->typing());
    }
}

static void signals()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int presses = 0;
    const auto bars = signal(in, {.dbm = -60});
    CHECK(bars->bars() == 3 && bars->share() == 0.5f);
    bars->set_dbm(-95);
    CHECK(bars->bars() == 0);
    bars->set_share(7);
    CHECK(bars->bars() == 4 && screen.registry().list().empty() && bars->stops() == 0);
    const auto attic = network_row(in, {.name = "Attic", .dbm = -52, .secured = true, .in_use = true, .on_press = [&] { presses++; }});
    const auto guests = network_row(in, {.name = "Guests", .share = 0.2f});
    CHECK(attic->bars() == 3 && guests->bars() == 1 && guests->stops() == 0);
    tap(*attic);
    screen.stage->press();
    CHECK(presses == 2);
    CHECK(screen.find("attic").kind == Kind::Action && screen.find("attic").label == "Attic, in use" && screen.registry().list().size() == 1);
    CHECK(screen.registry().operate("attic", {}) == Result::Done && presses == 3 && screen.registry().operate("attic", {.op = Op::Flip, .on = true}) == Result::Unsupported);
    attic->set_in_use(false);
    CHECK(!attic->in_use() && screen.find("attic").label == "Attic");
}

// Other values are let go of after 8 seconds. These aren't, however long someone reads the address off a box.
static void fields_stay_held()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int calls = 0;
    const auto one = ipv4_field(in, {.label = "Address", .on_change = [&](const std::string &, bool) { calls++; }});
    const auto loud = slider(in, {.label = "Volume"});
    Stage &stage = *screen.stage;
    stage.press();
    stage.press();
    CHECK(stage.held() && stage.focused() == one.get());
    sim::run(60000);
    CHECK(stage.held() && calls == 0 && one->value() == "0.0.0.0");
    sim::now += 60000;                  // The device was busy for a minute
    sim::run(100);
    CHECK(stage.held());
    stage.turn(1);
    CHECK(one->value() == "1.0.0.0" && calls == 1);
    CHECK(stage.back() && !stage.held());
    sim::run(5000);
    stage.focus(loud.get(), 0, true);   // The others are as they were
    sim::run(9000);
    CHECK(!stage.held());
    stage.focus(one.get(), 2, true);
    sim::run(20000);
    CHECK(stage.held());
    stage.press();
    CHECK(!stage.held());
    // From one that does to one that doesn't, and back
    stage.focus(loud.get(), 0, true);
    sim::run(5000);
    tap(*one, 1);
    sim::run(20000);
    CHECK(stage.held() && stage.focused() == one.get());
    tap(*loud);
    CHECK(stage.held() && stage.focused() == loud.get());
    sim::run(9000);
    CHECK(!stage.held() && calls == 1);
    tap(*one, 1);
    sim::run(20000);
    sim::tap(233, 20);                  // Beside it
    CHECK(!stage.held());
}

// Held, focused, invalid and neither look different, also when only light and dark is left of the colours
static void fields_in_every_skin()
{
    for (int i = 0; i < Skins::COUNT; i++) {
        Screen screen(Skins::at(i));
        const Ref<Page> all = page(screen.root);
        const auto one = ipv4_field(all->content(), {.label = "Address", .value = "192.168.1.10", .kind = Ipv4Kind::Private});
        const auto six = ipv6_field(all->content(), {.label = "IPv6", .value = "2001:db8:85a3:8d3:1319:8a2e:370:7348"});
        const auto net = cidr_field(all->content(), {.label = "Net", .value = "2001:db8:85a3:8d3:1319:8a2e:370:7348/64"});
        const auto mac = mac_field(all->content(), {.label = "MAC"});
        const auto draw = [] {
            sim::run(400);
            std::vector<bool> light;
            for (const uint16_t pixel : sim::pixels) {
                const uint32_t rgb = sim::rgb(pixel);
                light.push_back((rgb >> 16) * 77 + (rgb >> 8 & 255) * 150 + (rgb & 255) * 29 > 127 << 8);
            }
            return light;
        };
        std::vector<std::vector<bool>> drawn = {draw()};
        screen.stage->turn_to(one.get(), 1);
        drawn.push_back(draw());
        screen.stage->press();
        drawn.push_back(draw());
        screen.stage->back();
        CHECK(!one->set_value("8.8.8.8"));
        screen.registry().operate("address-part-1", {.op = Op::Set, .value = 8});
        CHECK(!one->is_valid());
        drawn.push_back(draw());
        for (size_t a = 0; a < drawn.size(); a++) {
            for (size_t b = 0; b < a; b++) {
                CHECK(drawn[a] != drawn[b]);
            }
        }
        // Everything is inside, held or not
        const auto inside = [](const Field &field, int stop) {
            const Box box = field.stop_box(stop);
            return box.w > 0 && box.x >= 0 && box.right() <= lv_obj_get_width(field.obj()) && box.y >= 0 && box.bottom() <= lv_obj_get_height(field.obj());
        };
        for (const Field *field : {static_cast<const Field *>(one.get()), static_cast<const Field *>(six.get()), static_cast<const Field *>(net.get()), static_cast<const Field *>(mac.get())}) {
            for (int stop = 0; stop < field->stops(); stop++) {
                CHECK(inside(*field, stop));
                screen.stage->focus(const_cast<Field *>(field), stop, true);
                CHECK(inside(*field, stop));
                screen.stage->back();
            }
            CHECK(lv_obj_get_width(field->obj()) <= Metrics::of(466, 466, true).column());
        }
    }
}

static void network_json()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    ipv4_field(in, {.label = "Address", .value = "192.168.1.10"});
    ipv6_field(in, {.label = "IPv6 address"});
    prefix_field(in, {.label = "Prefix"});
    mask_field(in, {.label = "Mask"});
    cidr_field(in, {.label = "Network"});
    port_field(in, {.label = "Port"});
    mac_field(in, {});
    host_field(in, {.label = "Server"});
    network_row(in, {.name = "Attic", .in_use = true, .on_press = [] {}});
    signal(in, {.dbm = -50});
    const std::string all = document(screen, "network");
    const auto has = [&](const char *what) { return all.find(what) != std::string::npos; };
    CHECK(has("{\"id\":\"address\",\"kind\":\"action\",\"context\":\"main\",\"label\":\"Address: 192.168.1.10\",\"state\":{\"enabled\":true}}"));
    CHECK(has("{\"id\":\"address-part-4\",\"kind\":\"range\",\"context\":\"main\",\"label\":\"Address, part 4\",\"state\":{\"value\":10,\"min\":0,\"max\":255,\"step\":1}}"));
    CHECK(has("\"id\":\"network-prefix\"") && has("\"label\":\"Mask: 255.255.255.0\"") && has("\"label\":\"MAC address: 00:00:00:00:00:00\"") && has("\"label\":\"Server: not set\""));
    CHECK(has("\"label\":\"Attic, in use\""));
}

// All parts are on a screen of 128 x 64 too
static void tiny_fields(lv_obj_t *in, Stage &stage)
{
    const auto check = [&](Field &field) {
        for (int stop = 0; stop < field.stops(); stop++) {
            stage.focus(&field, stop, true);
            sim::run(20);
            lv_obj_update_layout(field.obj());
            const Box box = field.stop_box(stop);
            CHECK(box.w > 0 && box.x >= 0 && box.right() <= lv_obj_get_width(field.obj()) && box.bottom() <= lv_obj_get_height(field.obj()));
            stage.back();
        }
        field.remove();
    };
    check(*ipv4_field(in, {.label = "IP", .value = "255.255.255.255", .kind = Ipv4Kind::Private}));
    check(*ipv6_field(in, {.label = "IP"}));
    check(*cidr_field(in, {.label = "Net"}));
    check(*cidr_field(in, {.label = "Net", .value = "ffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff/128"}));
    check(*mask_field(in, {.label = "Mask", .value = "255.255.255.255"}));
    check(*port_field(in, {.label = "Port"}));
    check(*mac_field(in, {.label = "MAC"}));
    check(*host_field(in, {.label = "Host", .value = "a.rather.long.name.example"}));
}
