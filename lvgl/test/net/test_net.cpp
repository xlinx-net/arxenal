// The arithmetic of addresses, without LVGL: what net.hpp and net.cpp need is a C++17 standard library
#include <cstdio>
#include "arxenal/net.hpp"

using namespace arx;
using namespace arx::net;

static int failures, checks;

#define CHECK(what)                                                                                                    \
    do {                                                                                                               \
        checks++;                                                                                                      \
        if (!(what)) {                                                                                                 \
            failures++;                                                                                                \
            printf("net, line %d: %s\n", __LINE__, #what);                                                             \
        }                                                                                                              \
    } while (0)

template <class T, class Parse> static void check_texts(Parse parse, const std::vector<const char *> &valid, const std::vector<const char *> &invalid)
{
    for (const char *text : valid) {
        T to{};
        if (!parse(text, to)) {
            printf("should be valid: \"%s\"\n", text);
            CHECK(false);
        }
        checks++;
    }
    for (const char *text : invalid) {
        T to{};
        if (parse(text, to)) {
            printf("should not be valid: \"%s\"\n", text);
            CHECK(false);
        }
        checks++;
    }
}

static net::Cidr cidr_of(const char *text)
{
    net::Cidr cidr;
    CHECK(net::parse_cidr(text, cidr));
    return cidr;
}

static std::string shortened(const char *text)
{
    net::V6 address;
    return net::parse_v6(text, address) ? net::v6_text(address) : "invalid";
}

static void network_arithmetic()
{
    check_texts<uint32_t>(parse_v4, {"0.0.0.0", "255.255.255.255", "192.168.1.10", "10.0.0.1"},
                          {"", ".", "...", "1.2.3", "1.2.3.4.5", "1.2.3.", ".1.2.3", "1..2.3", "256.1.1.1", "1.1.1.256", "01.2.3.4", "1.2.3.00", "1.2.3.4 ", " 1.2.3.4", "1.2.3.a", "-1.2.3.4",
                           "+1.2.3.4", "1,2,3,4", "99999999999.1.1.1", "0x1.2.3.4", "1.2.3.4/24"});
    uint32_t v4 = 7;
    CHECK(!parse_v4("1.2.3.256", v4) && v4 == 7);
    CHECK(parse_v4("192.168.1.10", v4) && v4 == 0xC0A8010A && v4_text(v4) == "192.168.1.10");

    int whole = 0;
    for (int prefix = 0; prefix <= 32; prefix++) {
        whole += prefix_of(mask_of(prefix)) == prefix;
    }
    CHECK(whole == 33 && mask_of(0) == 0 && mask_of(24) == 0xFFFFFF00 && mask_of(32) == 0xFFFFFFFF);
    CHECK(prefix_of(0xFF00FF00) == -1 && prefix_of(0x00FFFFFF) == -1 && prefix_of(1) == -1 && prefix_of(0xFFFFFFFD) == -1);

    const auto v4_of = [](const char *text) { uint32_t to = 0; CHECK(parse_v4(text, to)); return to; };
    for (const char *text : {"10.0.0.0", "10.255.255.255", "172.16.0.0", "172.31.255.255", "192.168.0.0", "192.168.255.255"}) {
        CHECK(is_private(v4_of(text)));
    }
    for (const char *text : {"9.255.255.255", "11.0.0.0", "172.15.255.255", "172.32.0.0", "192.167.255.255", "192.169.0.0", "8.8.8.8", "0.0.0.0"}) {
        CHECK(!is_private(v4_of(text)));
    }
    CHECK(is_host(v4_of("192.168.1.0")) && !is_host(v4_of("192.168.1.0"), 24) && !is_host(v4_of("192.168.1.255"), 24) && is_host(v4_of("192.168.1.255"), 16));
    CHECK(is_host(v4_of("192.168.1.1"), 24) && is_host(v4_of("192.168.1.254"), 24));
    CHECK(!is_host(0) && !is_host(0xFFFFFFFF) && !is_host(v4_of("224.0.0.1")) && is_host(v4_of("223.255.255.255")));
    CHECK(is_host(v4_of("10.0.0.0"), 31) && is_host(v4_of("10.0.0.1"), 31) && is_host(v4_of("10.0.0.255"), 32));

    check_texts<V6>(parse_v6, {"::", "::1", "1::", "1:2:3:4:5:6:7:8", "2001:DB8::1", "0000:0000:0000:0000:0000:0000:0000:0001", "::ffff:192.168.1.1", "64:ff9b::1.2.3.4", "1:2:3:4:5:6:1.2.3.4",
                               "1:2:3:4:5:6:7::", "::2:3:4:5:6:7:8", "1::3:4:5:6:7:8"},
                    {"", ":", ":::", "1", "1:2:3:4:5:6:7", "1:2:3:4:5:6:7:8:9", "1::2::3", "::1::", "1:2:3:4:5:6:7:8::", "::1:2:3:4:5:6:7:8", ":1:2:3:4:5:6:7:8", "1:2:3:4:5:6:7:8:", "12345::", "g::",
                     "::1.2.3", "::1.2.3.256", "::01.2.3.4", "1.2.3.4::", "1.2.3.4", "::1.2.3.4:5", "1:2:3:4:5:6:7:1.2.3.4", "fe80::1%en0", "[::1]", "::1/64", " ::1", "1:::2", ":1::2", "1::2:"});
    V6 v6;
    v6.groups[0] = 9;
    const V6 before = v6;
    CHECK(!parse_v6("1:2:3::4::", v6) && v6 == before);
    // The rules of RFC 5952, section 4 and 5
    CHECK(shortened("2001:0db8::0001") == "2001:db8::1");
    CHECK(shortened("2001:db8:0:0:0:0:2:1") == "2001:db8::2:1");
    CHECK(shortened("2001:db8:0:1:1:1:1:1") == "2001:db8:0:1:1:1:1:1");
    CHECK(shortened("2001:db8::1:1:1:1:1") == "2001:db8:0:1:1:1:1:1");
    CHECK(shortened("2001:0:0:1:0:0:0:1") == "2001:0:0:1::1");
    CHECK(shortened("2001:db8:0:0:1:0:0:1") == "2001:db8::1:0:0:1");
    CHECK(shortened("2001:DB8::ABCD") == "2001:db8::abcd");
    CHECK(shortened("0:0:0:0:0:0:0:0") == "::" && shortened("1:0:0:0:0:0:0:0") == "1::" && shortened("0:0:0:0:0:0:0:1") == "::1");
    CHECK(shortened("1:2:3:4:5:6:0:0") == "1:2:3:4:5:6::" && shortened("0:0:3:4:5:6:7:8") == "::3:4:5:6:7:8" && shortened("1:2:3:4:5:6:7:0") == "1:2:3:4:5:6:7:0");
    CHECK(shortened("::ffff:c0a8:0101") == "::ffff:192.168.1.1" && shortened("::1.2.3.4") == "::102:304" && shortened("1::ffff:1.2.3.4") == "1::ffff:102:304");
    // What it writes, it reads
    for (unsigned mask = 0; mask < 256; mask++) {
        V6 one, back;
        for (unsigned i = 0; i < 8; i++) {
            one.groups[i] = mask >> i & 1 ? static_cast<uint16_t>(0xFFFF - i) : 0;
        }
        CHECK(parse_v6(v6_text(one), back) && back == one);
    }

    const auto prefix4 = [](const std::string &text, int &to) { return parse_prefix(text, Family::V4, to); };
    const auto prefix6 = [](const std::string &text, int &to) { return parse_prefix(text, Family::V6, to); };
    check_texts<int>(prefix4, {"/0", "/24", "24", "32"}, {"", "/", "/33", "33", "/-1", "/024", "//24", "24/", "/2 4", "255.255.255.0", "/999999999999"});
    check_texts<int>(prefix6, {"/0", "/64", "/128"}, {"/129", "/064"});
    check_texts<Cidr>(parse_cidr, {"192.168.1.0/24", "192.168.1.77/24", "0.0.0.0/0", "10.0.0.1/32", "::/0", "2001:db8::/32", "FE80::1/64", "::1/128"},
                      {"", "/", "/24", "192.168.1.0", "192.168.1.0/", "192.168.1.0/33", "192.168.1.0/024", "192.168.1/24", "192.168.1.0/24/24", "192.168.1.0/255.255.255.0", "::/129", "::1", "192.168.1.0//24"});

    const Cidr home = cidr_of("192.168.1.77/24");
    CHECK(cidr_text(home) == "192.168.1.77/24" && network_text(home) == "192.168.1.0" && first_host_text(home) == "192.168.1.1" && last_host_text(home) == "192.168.1.254");
    CHECK(broadcast_text(home) == "192.168.1.255" && host_count_text(home) == "254");
    const Cidr all = cidr_of("9.9.9.9/0"), four = cidr_of("10.0.0.6/30"), two = cidr_of("10.0.0.7/31"), one = cidr_of("10.0.0.7/32");
    CHECK(network_text(all) == "0.0.0.0" && first_host_text(all) == "0.0.0.1" && last_host_text(all) == "255.255.255.254" && broadcast_text(all) == "255.255.255.255" && host_count_text(all) == "4294967294");
    CHECK(network_text(four) == "10.0.0.4" && first_host_text(four) == "10.0.0.5" && last_host_text(four) == "10.0.0.6" && broadcast_text(four) == "10.0.0.7" && host_count_text(four) == "2");
    CHECK(network_text(two) == "10.0.0.6" && first_host_text(two) == "10.0.0.6" && last_host_text(two) == "10.0.0.7" && broadcast_text(two).empty() && host_count_text(two) == "2");
    CHECK(network_text(one) == "10.0.0.7" && first_host_text(one) == "10.0.0.7" && last_host_text(one) == "10.0.0.7" && broadcast_text(one).empty() && host_count_text(one) == "1");
    const Cidr lan = cidr_of("2001:db8:1:2:3:4:5:6/64"), odd = cidr_of("2001:db8:ffff::/37"), pair = cidr_of("fd00::3/127"), single = cidr_of("fd00::3/128");
    CHECK(network_text(lan) == "2001:db8:1:2::" && first_host_text(lan) == "2001:db8:1:2::1" && last_host_text(lan) == "2001:db8:1:2:ffff:ffff:ffff:ffff" && broadcast_text(lan).empty() && host_count_text(lan) == "2^64");
    CHECK(network_text(odd) == "2001:db8:f800::" && last_host_text(odd) == "2001:db8:ffff:ffff:ffff:ffff:ffff:ffff" && host_count_text(odd) == "2^91");
    CHECK(first_host_text(pair) == "fd00::2" && last_host_text(pair) == "fd00::3" && host_count_text(pair) == "2^1");
    CHECK(first_host_text(single) == "fd00::3" && last_host_text(single) == "fd00::3" && host_count_text(single) == "2^0");

    const auto port = [](const std::string &text, int &to) { return parse_port(text, false, to); };
    check_texts<int>(port, {"1", "80", "65535"}, {"", "0", "65536", "080", "-1", "8 0", "99999999", "http"});
    int zero = 5;
    CHECK(parse_port("0", true, zero) && zero == 0);
    CHECK(std::string(port_name(22)) == "SSH" && std::string(port_name(8883)) == "MQTT over TLS" && !port_name(81) && !port_name(0));

    check_texts<Mac>(parse_mac, {"00:1a:2B:3c:4D:5e", "00-1a-2b-3c-4d-5e", "001a2b3c4d5e", "ff:ff:ff:ff:ff:ff"},
                     {"", "00:1a:2b:3c:4d", "00:1a:2b:3c:4d:5e:6f", "00:1a:2b:3c:4d:5g", "00:1a-2b:3c-4d:5e", "001a:2b3c:4d5e", "001a2b3c4d5", "0:1a:2b:3c:4d:5ee", "00.1a.2b.3c.4d.5e", "00:1a:2b:3c:4d:5e "});
    Mac mac{};
    CHECK(parse_mac("02-1A-2B-3C-4D-5E", mac) && mac_text(mac) == "02:1a:2b:3c:4d:5e" && mac_text(mac, '-') == "02-1a-2b-3c-4d-5e" && mac_text(mac, 0) == "021a2b3c4d5e");
    CHECK(is_local(mac) && !is_multicast(mac) && parse_mac("ffffffffffff", mac) && is_local(mac) && is_multicast(mac) && parse_mac("01005e000001", mac) && !is_local(mac) && is_multicast(mac));

    const std::string label63(63, 'a'), label64(64, 'a');
    for (const std::string &text : {std::string("localhost"), std::string("nas.home.arpa"), std::string("a"), std::string("3com.com"), std::string("a-b.c"), std::string("1.2.3.4x"), label63 + ".de"}) {
        CHECK(host_kind(text) == HostKind::Name);
    }
    for (const std::string &text : {std::string(), std::string("."), std::string("nas."), std::string(".nas"), std::string("a..b"), std::string("-a"), std::string("a-"), std::string("a_b"), std::string("a b"),
                                    std::string("10.0.0.256"), std::string("10.0.0"), std::string("123"), std::string("a.123"), std::string("::g"), std::string("b\xC3\xBCro"), label64,
                                    label63 + "." + label63 + "." + label63 + "." + label63}) {
        CHECK(host_kind(text) == HostKind::None);
    }
    CHECK(host_kind("10.0.0.25") == HostKind::V4 && host_kind("fe80::1") == HostKind::V6);

    CHECK(signal_share(-30) == 1 && signal_share(-20) == 1 && signal_share(-90) == 0 && signal_share(-120) == 0 && signal_share(-60) == 0.5f);
    CHECK(signal_bars(0) == 0 && signal_bars(0.01f) == 1 && signal_bars(0.25f) == 2 && signal_bars(0.5f) == 3 && signal_bars(0.75f) == 4 && signal_bars(1) == 4);
}

#ifdef LVGL_VERSION_MAJOR
#error "net.hpp includes LVGL"
#endif

int main()
{
    network_arithmetic();
    printf("%d checks of addresses, %d failed\n", checks, failures);
    return failures ? 1 : 0;
}
