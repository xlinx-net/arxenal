#pragma once

// What is pasted is taken whole or not at all: decision 39
template <class T> static void refuses(const char *what, const Ref<T> &one, const std::string &text, const char *why, const std::function<std::string()> &value, const int &heard)
{
    Stage &stage = *one->stage();
    stage.focus(one.get(), 0, true);
    const std::string before = value();
    const int calls = heard;
    one->paste(text);
    const Reason reason = one->refused();
    if (value() != before || heard != calls || stage.focused_stop() != 0 || !stage.held() || reason.id != why) {
        fprintf(stderr, "%s and \"%s\": %s before, now %s, refused as \"%s\"\n", what, text.c_str(), before.c_str(), value().c_str(), reason.id.c_str());
    }
    CHECK(value() == before && heard == calls && stage.focused_stop() == 0 && stage.held() && reason.id == why);
    CHECK(one->aside_words() == reason.words && !reason.words.empty());
}

static void pasting_whole_or_not()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    int heard = 0;
    const auto any = [&](const auto &...) { heard++; };
    const auto address = ipv4_field(in, {.value = "1.2.3.4", .on_change = any});
    for (const char *text : {"1.2.3.4/24", "nothing", "10.1", "1.2.3.4 5"}) {
        refuses("ipv4", address, text, "not_ipv4", [&] { return address->value(); }, heard);
    }
    CHECK(address->is_valid());                             // What is in it is as good as before
    const auto far = ipv6_field(in, {.value = "::1", .on_change = any});
    refuses("ipv6", far, "fe80::1/64", "not_ipv6", [&] { return far->value(); }, heard);
    const auto prefix = prefix_field(in, {.on_change = any});
    refuses("prefix", prefix, "33", "not_a_prefix", [&] { return std::to_string(prefix->value()); }, heard);
    const auto mask = mask_field(in, {.on_change = any});
    refuses("mask", mask, "255.0.255.0", "not_a_mask", [&] { return mask->value(); }, heard);
    const auto net = cidr_field(in, {.on_change = any});
    refuses("cidr", net, "10.0.0.0/33", "not_a_network", [&] { return net->value(); }, heard);
    const auto port = port_field(in, {.value = 80, .on_change = any});
    refuses("port", port, "70000", "not_a_port", [&] { return std::to_string(port->value()); }, heard);
    const auto mac = mac_field(in, {.on_change = any});
    refuses("mac", mac, "00:1a:2b", "not_a_mac", [&] { return mac->value(); }, heard);
    const auto ink = color_field(in, {.value = "#123456", .on_change = any});
    refuses("colour", ink, "red", "not_a_color", [&] { return ink->value(); }, heard);
    refuses("colour", ink, "#12345680", "no_alpha_here", [&] { return ink->value(); }, heard);
    const auto bytes = hex_field(in, {.on_change = any});
    refuses("hex", bytes, "dead", "wrong_length", [&] { return bytes->value(); }, heard);
    const auto code = code_field(in, {.value = "123", .digits = 3, .on_change = any, .on_done = any});
    refuses("code", code, "98", "incomplete", [&] { return code->entered(); }, heard);
    refuses("code", code, "9876", "not_a_code", [&] { return code->entered(); }, heard);
    // In a text it goes where the dial is, and all of what that makes has to be a value
    const auto text = text_field(in, {.value = "ab", .max_length = 4, .on_change = any});
    refuses("text", text, "xyz", "too_long", [&] { return text->value(); }, heard);
    refuses("text", text, "x\ty", "not_text", [&] { return text->value(); }, heard);
    const auto secret = secret_field(in, {.value = "ab", .max_length = 4, .on_change = any});
    refuses("secret", secret, "xyz", "too_long", [&] { return secret->value(); }, heard);
    const auto search = search_field(in, {.value = "ab", .max_length = 4, .on_change = any});
    refuses("search", search, "xyz", "too_long", [&] { return search->value(); }, heard);
    const auto host = host_field(in, {.value = "nas", .on_change = any});
    refuses("host", host, "http://", "not_a_host", [&] { return host->value(); }, heard);

    Stage &stage = *screen.stage;
    stage.turn_to(text.get(), 1);
    const int before = heard;
    text->paste(" xy\n");
    CHECK(text->value() == "axyb" && heard == before + 1 && stage.focused_stop() == 3 && !text->refused());      // Told once
    stage.focus(host.get(), 3);
    host->paste(".Home");
    CHECK(host->value() == "nas.home");

    // It says so until something else happens
    const auto refused = [&] {
        port->paste("70000");
        return port->refused().id == "not_a_port";
    };
    stage.turn_to(port.get(), 0);
    CHECK(refused());
    port->paste(" ");                                       // Nothing was pasted
    CHECK(port->refused());
    port->enter("9");
    CHECK(!port->refused() && refused());
    port->erase();
    CHECK(!port->refused() && refused());
    stage.turn(1);
    CHECK(!port->refused() && refused());
    port->paste("443");
    CHECK(!port->refused() && port->value() == 443 && refused());
    port->set_value(22);
    CHECK(!port->refused() && refused());
    stage.turn_to(mac.get(), 0);
    CHECK(!port->refused());
    port->set_enabled(false);
    port->paste("70000");
    CHECK(!port->refused());
}
