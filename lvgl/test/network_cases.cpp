// Writes the catalogue's cases for the network fields: run.sh network_cases
#include "cases.hpp"

static void ipv4()
{
    const auto way = [](const char *options, Ipv4Options given) {
        return Way<Ipv4Field>{options, [given](lv_obj_t *in) { return ipv4_field(in, given); }, [](Ipv4Field &one, const std::string &text) { return one.set_value(text); },
                              [](Ipv4Field &one) { return one.value(); }, [](Ipv4Field &one) { return one.value(); }};
    };
    const std::string any = cases_of(way("", {}), {"0.0.0.0", "192.168.1.10", "255.255.255.255", "8.8.8.8"},
        {"", ".", "1.2.3", "1.2.3.4.5", "1.2.3.", ".1.2.3", "1..2.3", "256.1.1.1", "1.1.1.256", "01.2.3.4", "1.2.3.00", "1.2.3.4 ", " 1.2.3.4", "1.2.3.a", "-1.2.3.4", "+1.2.3.4", "0x1.2.3.4", "1.2.3.4/24", "::1"},
        {"192.168.1.10"},
        {{"192.168.1.10", {5}}, {"192.168.1.10", {PRESS, 1}}, {"192.168.1.10", {3, PRESS, 5, PRESS}}, {"192.168.1.255", {3, PRESS, 1}}, {"0.0.0.0", {PRESS, -1, PRESS, 1, PRESS, 3}},
         {"10.0.0.1", {2, PRESS, 300}}, {"10.0.0.1", {PRESS, 1, PRESS, 9, PRESS, 9}}, {"10.0.0.1", {3, -2, PRESS, -10}}}) +
        typing_of(way("", {}), {{"1.2.3.4", 0, {{Key::Type, "192.168.1.77"}}}, {"1.2.3.4", 0, {{Key::Type, "0.0.0.0"}}}, {"1.2.3.4", 0, {{Key::Type, "1921681177"}}}, {"1.2.3.4", 0, {{Key::Type, "256"}}}, {"1.2.3.4", 0, {{Key::Type, "9,8 7x6"}}}, {"1.2.3.4", 1, {{Key::Type, "99"}}}, {"1.2.3.4", 0, {{Key::Type, "..5"}}}, {"1.2.3.4", 3, {{Key::Type, "2555"}}}, {"1.2.3.4", 2, {{Key::Type, "25"}, {Key::Backspace, "", 1}}}, {"1.2.3.4", 2, {{Key::Type, "25"}, {Key::Backspace, "", 2}}}, {"1.2.3.4", 2, {{Key::Type, "25"}, {Key::Backspace, "", 3}}}, {"1.2.3.4", 2, {{Key::Type, "25"}, {Key::Backspace, "", 4}}}, {"1.2.3.4", 2, {{Key::Backspace, "", 1}}}, {"1.2.3.4", 2, {{Key::Backspace, "", 2}}}, {"1.2.3.4", 2, {{Key::Backspace, "", 2}, {Key::Type, "9"}}}, {"1.2.3.4", 0, {{Key::Backspace, "", 5}}}, {"1.2.3.4", 0, {{Key::Type, "192"}, {Key::Backspace, "", 1}}}, {"1.2.3.4", 2, {{Key::Paste, " 10.1.2.3\n"}}}, {"1.2.3.4", 0, {{Key::Paste, "nothing"}}}, {"1.2.3.4", 0, {{Key::Paste, "10.1"}}}, {"1.2.3.4", 0, {{Key::Paste, ""}}}, {"1.2.3.4", 0, {{Key::Paste, "1.2.3.4/24"}}}, {"1.2.3.4", 2, {{Key::Paste, "fe80::1"}}}, {"1.2.3.4", 1, {{Key::Paste, "x"}, {Key::Type, "9"}}}, {"1.2.3.4", 1, {{Key::Paste, "x"}, {Key::Paste, "5.6.7.8"}}}}) +
        holds_of(way("", {}), "1.2.3.4", {"8.8.8.8", "8.8.8", "", "010.0.0.1"});
    Texts with_options;
    with_options.push_back("{" + cases_of(way("{\"allow_empty\": true}", {.allow_empty = true}), {"", "1.1.1.1"}, {" ", "1.1.1"}, {""}, {{"", {1, PRESS, 9}}, {"", {PRESS, -1}}}) + typing_of(way("", {.allow_empty = true}), {{"", 0, {{Key::Type, "7"}}}, {"", 1, {{Key::Type, "7"}}}, {"1.2.3.4", 0, {{Key::Backspace, "", 1}}}}) + holds_of(way("", {.allow_empty = true}), "1.2.3.4", {"", "x"}) + "}");
    with_options.push_back("{" + cases_of(way("{\"required\": true}", {.required = true}), {"1.1.1.1"}, {"", "1.1.1"}, {}, {{"1.1.1.1", {PRESS, -1}}}) + "}");
    with_options.push_back("{" + cases_of(way("{\"kind\": \"private\"}", {.value = "10.0.0.1", .kind = Ipv4Kind::Private}),
        {"10.0.0.0", "10.255.255.255", "172.16.0.0", "172.31.255.255", "192.168.0.0", "192.168.255.255"},
        {"9.255.255.255", "11.0.0.0", "172.15.255.255", "172.32.0.0", "192.167.255.255", "192.169.0.0", "8.8.8.8", "127.0.0.1", "169.254.1.1", ""}, {}, {{"10.0.0.1", {PRESS, 1}}}) + holds_of(way("", {.kind = Ipv4Kind::Private}), "10.0.0.1", {"8.8.8.8", "10.1.1.1"}) + "}");
    with_options.push_back("{" + cases_of(way("{\"kind\": \"host\"}", {.value = "10.0.0.1", .kind = Ipv4Kind::Host}), {"192.168.1.0", "192.168.1.255", "1.0.0.0", "223.255.255.255"},
        {"0.0.0.0", "0.1.2.3", "224.0.0.1", "240.0.0.1", "255.255.255.255"}, {}, {}) + "}");
    with_options.push_back("{" + cases_of(way("{\"kind\": \"host\", \"prefix\": 24}", {.value = "10.0.0.1", .kind = Ipv4Kind::Host, .prefix = 24}), {"192.168.1.1", "192.168.1.254"},
        {"192.168.1.0", "192.168.1.255", "10.0.0.0"}, {}, {{"192.168.1.254", {3, PRESS, 1}}, {"192.168.1.254", {3, PRESS, 3}}}) + "}");
    with_options.push_back("{" + cases_of(way("{\"kind\": \"host\", \"prefix\": 31}", {.value = "10.0.0.1", .kind = Ipv4Kind::Host, .prefix = 31}), {"192.168.1.0", "192.168.1.1", "192.168.1.255"}, {}, {}, {}) + "}");
    write("ipv4_field", any, with_options);
}

static void ipv6()
{
    const auto way = [](const char *options, Ipv6Options given) {
        return Way<Ipv6Field>{options, [given](lv_obj_t *in) { return ipv6_field(in, given); }, [](Ipv6Field &one, const std::string &text) { return one.set_value(text); },
                              [](Ipv6Field &one) { return one.value(); }, [](Ipv6Field &one) { return one.value(); }};
    };
    const std::string any = cases_of(way("", {}),
        {"::", "::1", "1::", "1:2:3:4:5:6:7:8", "2001:DB8::1", "0000:0000:0000:0000:0000:0000:0000:0001", "::ffff:192.168.1.1", "64:ff9b::1.2.3.4", "1:2:3:4:5:6:1.2.3.4", "1:2:3:4:5:6:7::", "::2:3:4:5:6:7:8", "1::3:4:5:6:7:8"},
        {"", ":", ":::", "1", "1:2:3:4:5:6:7", "1:2:3:4:5:6:7:8:9", "1::2::3", "::1::", "1:2:3:4:5:6:7:8::", ":1:2:3:4:5:6:7:8", "1:2:3:4:5:6:7:8:", "12345::", "g::", "::1.2.3", "::1.2.3.256", "::01.2.3.4", "1.2.3.4::", "1.2.3.4",
         "::1.2.3.4:5", "1:2:3:4:5:6:7:1.2.3.4", "fe80::1%en0", "[::1]", "::1/64", " ::1", "1:::2", ":1::2", "1::2:"},
        {"2001:0db8::0001", "2001:DB8::ABCD", "0:0:0:0:0:0:0:0", "1:0:0:0:0:0:0:0", "2001:db8:0:0:0:0:2:1", "2001:db8::1:1:1:1:1", "2001:0:0:1:0:0:0:1", "2001:db8:0:0:1:0:0:1", "1:2:3:4:5:6:7:0", "1:2:3:4:5:6:0:0",
         "0:0:3:4:5:6:7:8", "::ffff:c0a8:0101", "::1.2.3.4"},
        {{"2001:db8::1", {8}}, {"fe80::1", {PRESS, 1}}, {"fe80::1", {PRESS, PRESS, 2, PRESS, PRESS, -1}}, {"fe80::1", {PRESS, 1, PRESS, 1, PRESS, 1, PRESS, 1, PRESS, 1, PRESS, 5}}, {"::1", {7, PRESS, PRESS, PRESS, PRESS, -2}},
         {"::", {PRESS, 17}}, {"1:2:3:4:5:6:7:8", {7, -6, PRESS, PRESS, PRESS, PRESS, -3}}}) +
        typing_of(way("", {}), {{"::", 0, {{Key::Type, "2001:db8::1"}}}, {"::", 0, {{Key::Type, "fe80::1"}}}, {"::", 0, {{Key::Type, "1:2:3:4:5:6:7:8"}}}, {"::", 0, {{Key::Type, "20010DB8"}}}, {"::", 0, {{Key::Type, "abcd:1"}}}, {"1:2:3:4:5:6:7:8", 0, {{Key::Type, "::"}}}, {"1:2:3:4:5:6:7:8", 3, {{Key::Type, "::5"}}}, {"::", 0, {{Key::Type, "12xyz3"}}}, {"1:2:3:4:5:6:7:8", 2, {{Key::Type, "ab"}, {Key::Backspace, "", 1}}}, {"1:2:3:4:5:6:7:8", 2, {{Key::Type, "ab"}, {Key::Backspace, "", 2}}}, {"1:2:3:4:5:6:7:8", 2, {{Key::Backspace, "", 2}}}, {"1:2:3:4:5:6:7:8", 0, {{Key::Paste, "2001:DB8::1"}}}, {"1:2:3:4:5:6:7:8", 0, {{Key::Paste, "nothing"}}}, {"1:2:3:4:5:6:7:8", 0, {{Key::Paste, "fe80::1/64"}}}, {"1:2:3:4:5:6:7:8", 0, {{Key::Paste, "1:2:3"}}}}) +
        holds_of(way("", {}), "::1", {"fe80::2", "fe80", ""}) + asides_of(way("", {}), {{"::"}, {"fe80::1", 5}, {"fe80::1", 0}});
    write("ipv6_field", any, {"{" + cases_of(way("{\"by_digit\": false}", {.by_digit = false}), {}, {}, {},
        {{"2001:db8::1", {7, PRESS, 1}}, {"2001:db8::1", {4, PRESS, -1, PRESS}}, {"::", {PRESS, 1, PRESS, 1, PRESS, 2}}, {"::ffff", {7, PRESS, 1}}, {"fe80::1", {7, PRESS, 65537}}, {"1:2:3:4:5:6:7:8", {7, -6, PRESS, -2}}}) + "}"});
}

static void prefix_and_mask()
{
    const auto way = [](const char *options, PrefixOptions given) {
        return Way<PrefixField>{options, [given](lv_obj_t *in) { return prefix_field(in, given); }, [](PrefixField &one, const std::string &text) { return one.set_text(text); },
                                [](PrefixField &one) { return std::to_string(one.value()); }, [](PrefixField &one) { return "/" + std::to_string(one.value()); }};
    };
    const Way<PrefixField> four = way("", {});
    Texts masks;
    for (int prefix = 0; prefix <= 32; prefix++) {
        masks.push_back("{\"value\": \"" + std::to_string(prefix) + "\", \"mask\": " + json_text(net::v4_text(net::mask_of(prefix))) + "}");
    }
    write("prefix_field", cases_of(four, {"/0", "/24", "24", "32"}, {"", "/", "/33", "33", "/-1", "/024", "00", "//24", "24/", "/2 4", " 24", "255.255.255.0", "/999999999999"}, {"24", "/8"},
                                   {{"24", {1}}, {"24", {PRESS, 1}}, {"32", {PRESS, 1}}, {"0", {PRESS, -1}}, {"8", {PRESS, 33, PRESS}}, {"8", {PRESS, 40}}, {"24", {PRESS, 1, PRESS, 1}}}) +
                                   typing_of(four, {{"24", 0, {{Key::Type, "16"}}}, {"24", 0, {{Key::Type, "/8"}}}, {"24", 0, {{Key::Type, "33"}}}, {"24", 0, {{Key::Type, "0"}}}, {"24", 0, {{Key::Type, "16"}, {Key::Backspace, "", 1}}}, {"24", 0, {{Key::Type, "16"}, {Key::Backspace, "", 2}}}, {"24", 0, {{Key::Backspace, "", 1}}}, {"24", 0, {{Key::Paste, "/12"}}}, {"24", 0, {{Key::Paste, "x"}}}, {"24", 0, {{Key::Paste, "33"}}}}) + holds_of(four, "24", {"16", "33"}) + asides_of(four, {{"24"}, {"0"}}),
          {"{" + cases_of(way("{\"family\": \"v6\"}", {.family = net::Family::V6}), {"/0", "/64", "128"}, {"/129", "/064"}, {"64"}, {{"128", {PRESS, 1}}, {"0", {PRESS, -1}}}) + "}"}, masks);

    const Way<MaskField> mask = {"", [](lv_obj_t *in) { return mask_field(in, {}); }, [](MaskField &one, const std::string &text) { return one.set_value(text); }, [](MaskField &one) { return one.value(); },
                                 [](MaskField &one) { return one.value(); }};
    Texts all;
    for (int prefix = 0; prefix <= 32; prefix++) {
        all.push_back(net::v4_text(net::mask_of(prefix)));
    }
    write("mask_field", cases_of(mask, all, {"", "255.0.255.0", "255.255.255.1", "0.0.0.255", "0.0.0.1", "255.255.255.253", "254.255.0.0", "128.0.0.1", "255.255.255", "255.255.255.0.0", "255.255.255.256", "255.255.255.00", "/24", "24"}, {"255.255.255.0"},
                                 {{"255.255.255.0", {PRESS, 1}}, {"255.255.255.0", {PRESS, -1}}, {"255.255.255.255", {PRESS, 1}}, {"0.0.0.0", {PRESS, -1}}, {"0.0.0.0", {PRESS, 1}}, {"255.0.0.0", {PRESS, 8, PRESS}}, {"255.0.0.0", {PRESS, 33}}}) +
                                 typing_of(mask, {{"255.0.0.0", 0, {{Key::Type, "255.255.0.0"}}}, {"255.0.0.0", 0, {{Key::Type, "255.255"}}}, {"255.0.0.0", 0, {{Key::Type, "0.0.0.0"}}}, {"255.0.0.0", 0, {{Key::Type, "255.255.255.128"}, {Key::Backspace, "", 1}}}, {"255.0.0.0", 0, {{Key::Backspace, "", 1}}}, {"255.0.0.0", 0, {{Key::Paste, "255.255.255.0"}}}, {"255.0.0.0", 0, {{Key::Paste, "/24"}}}, {"255.0.0.0", 0, {{Key::Paste, "255.0.255.0"}}}}) + holds_of(mask, "255.0.0.0", {"255.255.0.0", "255.0.255.0"}) + asides_of(mask, {{"255.0.0.0"}}));
}

static void cidr()
{
    const auto way = [](const char *options, CidrOptions given) {
        return Way<CidrField>{options, [given](lv_obj_t *in) { return cidr_field(in, given); }, [](CidrField &one, const std::string &text) { return one.set_value(text); }, [](CidrField &one) { return one.value(); },
                              [](CidrField &one) { return one.value(); }};
    };
    const Way<CidrField> plain = way("", {});
    Texts says;
    for (const char *text : {"192.168.1.77/24", "10.1.2.3/8", "172.16.5.4/12", "9.9.9.9/0", "10.0.0.6/30", "10.0.0.7/31", "10.0.0.7/32", "10.0.0.200/25", "2001:db8:1:2:3:4:5:6/64", "2001:db8:ffff::/37", "::/0", "fd00::3/126", "fd00::3/127", "fd00::3/128"}) {
        says.push_back(said<CidrField>(plain, text, [](CidrField &one) {
            return "\"network\": " + json_text(one.network()) + ", \"first_host\": " + json_text(one.first_host()) + ", \"last_host\": " + json_text(one.last_host()) + ", \"broadcast\": " + json_text(one.broadcast()) + ", \"hosts\": " + json_text(one.hosts()) +
                   ", \"prefix\": " + std::to_string(one.prefix());
        }));
    }
    write("cidr_field", cases_of(plain, {"192.168.1.0/24", "192.168.1.77/24", "0.0.0.0/0", "10.0.0.1/32", "::/0", "2001:db8::/32", "FE80::1/64", "::1/128", "::ffff:1.2.3.4/96"},
                                 {"", "/", "/24", "192.168.1.0", "192.168.1.0/", "192.168.1.0/33", "192.168.1.0/024", "192.168.1/24", "192.168.1.0/24/24", "192.168.1.0/255.255.255.0", "192.168.1.0//24", "::/129", "::1", " 10.0.0.0/8"},
                                 {"192.168.1.77/24", "2001:DB8:0::/32"},
                                 {{"192.168.1.0/24", {4, PRESS, 1}}, {"192.168.1.0/32", {4, PRESS, 1}}, {"192.168.1.0/24", {2, PRESS, 255, PRESS}}, {"192.168.1.0/24", {4, PRESS, -8, PRESS, -1, PRESS, 7}}, {"192.168.1.0/24", {5, PRESS, 1}},
                                  {"2001:db8::/32", {8, PRESS, 16}}, {"2001:db8::/128", {8, PRESS, 1}}, {"2001:db8::/32", {PRESS, 1, PRESS, PRESS, PRESS, 1, PRESS, 8, PRESS, 1, PRESS, 1}}, {"192.168.1.0/24", {PRESS, 1, PRESS, 1, PRESS, 1}}}) +
                                 typing_of(plain, {{"192.168.1.0/24", 0, {{Key::Type, "10.0.0.0/8"}}}, {"192.168.1.0/24", 0, {{Key::Type, "/16"}}}, {"192.168.1.0/24", 0, {{Key::Type, "10.1.2.3/24"}}}, {"192.168.1.0/24", 0, {{Key::Type, "fe80::1/64"}}}, {"2001:db8::/32", 0, {{Key::Type, "10.0.0.0/8"}}}, {"2001:db8::/32", 0, {{Key::Type, "fd00:1/48"}}}, {"192.168.1.0/24", 4, {{Key::Type, "16"}, {Key::Backspace, "", 1}}}, {"192.168.1.0/24", 4, {{Key::Backspace, "", 2}}}, {"192.168.1.0/24", 0, {{Key::Paste, "2001:db8::/32"}}}, {"192.168.1.0/24", 2, {{Key::Paste, "10.1.2.3/30"}}}, {"192.168.1.0/24", 0, {{Key::Paste, "nothing"}}}, {"192.168.1.0/24", 0, {{Key::Paste, "10.0.0.0/33"}}}, {"192.168.1.0/24", 0, {{Key::Paste, "10.1.2.3"}}}}) +
                                 holds_of(plain, "10.0.0.0/8", {"::/0", "10.0.0.0"}) + asides_of(plain, {{"10.0.0.0/24"}, {"10.0.0.0/8"}, {"10.0.0.0/30"}, {"10.0.0.0/31"}, {"10.0.0.0/32"}, {"0.0.0.0/0"}, {"::/64"}, {"::/0"}, {"::/127"}, {"::1/128"}, {"10.0.0.0/24", 1}}),
          {"{" + cases_of(way("{\"by_digit\": false}", {.by_digit = false}), {}, {}, {}, {{"2001:db8::/32", {1, PRESS, 1}}, {"2001:db8::/32", {PRESS, 1, PRESS, 1, PRESS, 1}}, {"192.168.1.0/24", {PRESS, 1, PRESS, 1, PRESS, 1}}}) + "}"}, says);
}

static void port_and_mac()
{
    const auto way = [](const char *options, PortOptions given) {
        return Way<PortField>{options, [given](lv_obj_t *in) { return port_field(in, given); }, [](PortField &one, const std::string &text) { return one.set_text(text); }, [](PortField &one) { return std::to_string(one.value()); },
                              [](PortField &one) { return std::to_string(one.value()); }};
    };
    Texts names;
    for (int port = 0; port <= 65535; port++) {
        if (const char *name = net::port_name(port)) {
            names.push_back("{\"value\": \"" + std::to_string(port) + "\", \"name\": " + json_text(name) + "}");
        }
    }
    write("port_field", cases_of(way("", {}), {"1", "80", "443", "65535"}, {"", "0", "65536", "080", "-1", "+80", "8 0", "80.0", "99999999", "http"}, {"80", "65535"},
                                 {{"1883", {1, PRESS, 7}}, {"8883", {1, PRESS, 2}}, {"883", {PRESS, -1}}, {"65535", {4, PRESS, 1}}, {"65535", {4, PRESS, -6}}, {"1", {4, PRESS, -1}}, {"9", {4, PRESS, 1}}, {"9999", {PRESS, 6}}, {"9999", {PRESS, 5}},
                                  {"80", {2, PRESS, 4, PRESS, 1, PRESS, 6, PRESS}}, {"80", {5, PRESS, 1}}}) +
                                 typing_of(way("", {}), {{"80", 0, {{Key::Type, "8443"}}}, {"80", 3, {{Key::Type, "22"}}}, {"80", 0, {{Key::Type, "99999"}}}, {"80", 0, {{Key::Type, "0"}}}, {"80", 0, {{Key::Type, "8a0"}}}, {"80", 0, {{Key::Type, "8443"}, {Key::Backspace, "", 1}}}, {"80", 0, {{Key::Type, "8443"}, {Key::Backspace, "", 5}}}, {"80", 4, {{Key::Backspace, "", 1}}}, {"80", 0, {{Key::Paste, "65535"}}}, {"80", 0, {{Key::Paste, "http"}}}, {"80", 0, {{Key::Paste, "70000"}}}, {"80", 0, {{Key::Paste, " 443 "}}}}) + holds_of(way("", {}), "80", {"443", "70000"}) + asides_of(way("{\"names\": true}", {.names = true}), {{"443"}, {"444"}}),
          {"{" + cases_of(way("{\"allow_zero\": true}", {.allow_zero = true}), {"0", "1"}, {"00", ""}, {"0"}, {{"1", {4, PRESS, -1}}, {"0", {4, PRESS, -1}}}) + "}"}, names);

    const auto mac = [](const char *options, MacOptions given) {
        return Way<MacField>{options, [given](lv_obj_t *in) { return mac_field(in, given); }, [](MacField &one, const std::string &text) { return one.set_value(text); }, [](MacField &one) { return one.value(); }, [](MacField &one) { return one.value(); }};
    };
    const Way<MacField> plain = mac("", {});
    Texts says;
    for (const char *text : {"00:1a:2b:3c:4d:5e", "02:00:00:00:00:01", "01:00:5e:00:00:01", "ff:ff:ff:ff:ff:ff"}) {
        says.push_back(said<MacField>(plain, text, [](MacField &one) { return "\"is_local\": " + yes(one.is_local()) + ", \"is_multicast\": " + yes(one.is_multicast()); }));
    }
    const Texts shown = {"00-1A-2B-3C-4D-5E", "001a2b3c4d5e"};
    write("mac_field", cases_of(plain, {"00:1a:2B:3c:4D:5e", "00-1a-2b-3c-4d-5e", "001a2b3c4d5e", "ff:ff:ff:ff:ff:ff"},
                                {"", "00:1a:2b:3c:4d", "00:1a:2b:3c:4d:5e:6f", "00:1a:2b:3c:4d:5g", "00:1a-2b:3c-4d:5e", "001a:2b3c:4d5e", "001a2b3c4d5", "00.1a.2b.3c.4d.5e", "00:1a:2b:3c:4d:5e ", "0:1a:2b:3c:4d:5ee"}, shown,
                                {{"00:1a:2b:3c:4d:5e", {PRESS, 2}}, {"00:1a:2b:3c:4d:ff", {5, PRESS, 1}}, {"00:1a:2b:3c:4d:5e", {PRESS, -1, PRESS, 3, PRESS, 16}}, {"00:1a:2b:3c:4d:5e", {6, PRESS, 1}}}) +
                                typing_of(plain, {{"00:00:00:00:00:00", 0, {{Key::Type, "001A2b3c4d5e"}}}, {"00:00:00:00:00:00", 0, {{Key::Type, "0:1a:2b"}}}, {"00:00:00:00:00:00", 0, {{Key::Type, "00-1a-2b-3c-4d-5e"}}}, {"00:00:00:00:00:00", 0, {{Key::Type, "1g2"}}}, {"01:02:03:04:05:06", 1, {{Key::Type, "ab"}, {Key::Backspace, "", 1}}}, {"01:02:03:04:05:06", 1, {{Key::Type, "a"}, {Key::Backspace, "", 1}}}, {"01:02:03:04:05:06", 1, {{Key::Backspace, "", 2}}}, {"00:00:00:00:00:00", 3, {{Key::Paste, "001a2b3c4d5e"}}}, {"00:00:00:00:00:00", 0, {{Key::Paste, "x"}}}, {"00:00:00:00:00:00", 0, {{Key::Paste, "00:1a:2b"}}}}) + holds_of(plain, "00:1a:2b:3c:4d:5e", {"02:00:00:00:00:01", "02:00"}) +
                                asides_of(plain, {{"00:1a:2b:3c:4d:5e"}, {"02:00:00:00:00:01"}, {"01:00:5e:00:00:01"}, {"ff:ff:ff:ff:ff:ff"}}),
          {"{" + cases_of(mac("{\"separator\": \"-\"}", {.separator = '-'}), {}, {}, shown, {}) + "}", "{" + cases_of(mac("{\"separator\": \"\"}", {.separator = 0}), {}, {}, shown, {{"001a2b3c4d5e", {1, PRESS, 1}}}) + "}"}, says);
}

static void host()
{
    const auto way = [](const char *options, HostOptions given) {
        return Way<HostField>{options, [given](lv_obj_t *in) { return host_field(in, given); }, [](HostField &one, const std::string &text) { return one.set_value(text); }, [](HostField &one) { return one.value(); }, [](HostField &one) { return one.value(); }};
    };
    const Way<HostField> plain = way("", {});
    const std::string label63(63, 'a');
    const Texts valid = {"localhost", "nas.home.arpa", "NAS", "a", "3com.com", "a-b.c", "1.2.3.4x", label63 + ".de", "10.0.0.25", "fe80::1", "::"};
    Texts says;
    for (const std::string &text : valid) {
        static const char *const kinds[] = {"none", "name", "v4", "v6"};
        says.push_back(said<HostField>(plain, text, [](HostField &one) { return "\"kind\": " + json_text(kinds[static_cast<int>(one.kind())]); }));
    }
    write("host_field", cases_of(plain, valid, {"", ".", "nas.", ".nas", "a..b", "-a", "a-", "a_b", "a b", "10.0.0.256", "10.0.0", "123", "a.123", "::g", "b\xC3\xBCro", "a" + label63, label63 + "." + label63 + "." + label63 + "." + label63},
                                 {"NAS.Home", "FE80::1"},
                                 {{"nas", {PRESS, 1}}, {"nas", {PRESS, -13, PRESS, 1, PRESS, -1}}, {"nas", {3, PRESS, 1}}, {"nas", {3, PRESS, -1}}, {"nas", {2, PRESS, -19}}, {"nas", {2, PRESS, 21}}, {"nas", {PRESS, 26}}, {"nas", {4, PRESS, 1}}}) + typing_of(plain, {{"", 0, {{Key::Paste, " NAS.home\n"}}}, {"nas", 3, {{Key::Paste, ".home"}}}, {"nas", 0, {{Key::Paste, "http://nas"}}}, {"nas", 3, {{Key::Paste, "."}}}, {"nas", 1, {{Key::Paste, " "}}}}) + holds_of(plain, "nas", {"a..B", "10.0.0.256", "", "a\nb"}) + asides_of(plain, {{"nas"}, {"10.0.0.7"}, {"::1"}, {"nas."}, {""}}),
          {"{" + cases_of(way("{\"allow_empty\": true}", {.allow_empty = true}), {"", "a"}, {" "}, {""}, {{"", {PRESS, 8, PRESS, 1, PRESS, 9}}}) + "}"}, says);
}

// What it shows and what others get, by its options
static void network()
{
    const struct {
        const char *options;
        NetworkRowOptions given;
    } all[] = {
        {"{\"name\": \"Attic\", \"dbm\": -52, \"on_press\": true}", {.name = "Attic", .dbm = -52, .on_press = [] {}}},
        {"{\"name\": \"Attic\", \"dbm\": -75, \"secured\": true, \"in_use\": true, \"on_press\": true}", {.name = "Attic", .dbm = -75, .secured = true, .in_use = true, .on_press = [] {}}},
        {"{\"name\": \"Attic\", \"share\": 0.5, \"in_use\": true}", {.name = "Attic", .share = 0.5f, .in_use = true}},
        {"{\"name\": \"Attic\", \"dbm\": -90, \"share\": 1, \"id\": \"x\", \"on_press\": true, \"disabled\": true, \"why_disabled\": \"Out of reach\"}", {.name = "Attic", .id = "x", .dbm = -90, .share = 1, .on_press = [] {}, .disabled = true, .why_disabled = "Out of reach"}},
        {"{\"name\": \"Attic\", \"share\": 7, \"on_press\": true}", {.name = "Attic", .share = 7, .on_press = [] {}}},
        {"{\"name\": \"\", \"on_press\": true}", {.on_press = [] {}}},
    };
    Texts says;
    for (const auto &[options, given] : all) {
        const Way<NetworkRow> way = {"", [given = given](lv_obj_t *in) { return network_row(in, given); }, {}, {}, {}};
        with(way, [&](NetworkRow &one, Stage &stage) {
            std::string offers = "null";
            for (const Affordance &each : stage.registry().list()) {
                if (each.id == one.id()) {
                    offers = "{\"id\": " + json_text(each.id) + ", \"kind\": \"action\", \"label\": " + json_text(each.label) + (each.enabled ? "" : ", \"enabled\": false") + (each.why_disabled.empty() ? "" : ", \"why\": " + json_text(each.why_disabled)) + "}";
                }
            }
            says.push_back(std::string("{\"options\": ") + options + ", \"bars\": " + std::to_string(one.bars()) + ", \"in_use\": " + yes(one.in_use()) + ", \"stops\": " + std::to_string(one.stops()) + ", \"offers\": " + offers + "}");
        });
    }
    std::ofstream(out + "/network_row.json") << "{\"component\": \"network_row\", \"says\": " << list_of(says, false) << "}\n";
}

static void bars()
{
    Texts says;
    for (const int dbm : {-20, -30, -44, -45, -46, -59, -60, -61, -75, -76, -89, -90, -100}) {
        says.push_back("{\"dbm\": " + std::to_string(dbm) + ", \"bars\": " + std::to_string(net::signal_bars(net::signal_share(dbm))) + "}");
    }
    for (const char *share : {"0", "0.01", "0.24", "0.25", "0.5", "0.75", "1"}) {
        says.push_back(std::string("{\"share\": ") + share + ", \"bars\": " + std::to_string(net::signal_bars(strtof(share, nullptr))) + "}");
    }
    std::ofstream(out + "/signal.json") << "{\"component\": \"signal\", \"says\": " << list_of(says, false) << "}\n";
}

int main(int, char **arguments)
{
    start_cases(arguments);
    ipv4();
    ipv6();
    prefix_and_mask();
    cidr();
    port_and_mac();
    host();
    bars();
    network();
    return 0;
}
