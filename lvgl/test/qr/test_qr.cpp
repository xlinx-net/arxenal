// QR codes without LVGL: what qr.hpp and qr.cpp need is a C++17 standard library. The numbers here are those that ISO/IEC 18004 prints
#include <cstdio>
#include "arxenal/qr.hpp"

using namespace arx;
using qr::Level;

static int failures, checks;

#define CHECK(what)                                                                                                    \
    do {                                                                                                               \
        checks++;                                                                                                      \
        if (!(what)) {                                                                                                 \
            failures++;                                                                                                \
            printf("qr, line %d: %s\n", __LINE__, #what);                                                              \
        }                                                                                                              \
    } while (0)

// Takes a code apart again: the mask by what the code says, the bytes in their order, blocks, and what is in them
static bool read(const qr::Code &code, Level level, std::string &to)
{
    int format = 0;
    for (int i = 0; i < 15; i++) {
        format |= code.at(8, i < 6 ? i : i < 8 ? i + 1 : code.size - 15 + i) << i;
    }
    int again = 0;
    for (int i = 0; i < 15; i++) {
        again |= code.at(i < 8 ? code.size - 1 - i : i < 9 ? 7 : 14 - i, 8) << i;
    }
    if (format != qr::format_bits(level, code.mask) || again != format) {
        return false;
    }
    // Everything but the corners with what is beside them, the two lines, and the one small square of versions 2 to 6
    const auto is_data = [&](int x, int y) {
        const int far = code.size - 8, square = code.size - 7;
        return !((x < 9 && y < 9) || (x >= far && y < 9) || (x < 9 && y >= far) || x == 6 || y == 6 || (code.version > 1 && x >= square - 2 && x <= square + 2 && y >= square - 2 && y <= square + 2));
    };
    std::vector<int> bits;
    bool up = true;
    for (int right = code.size - 1; right > 0; right -= 2, up = !up) {
        right -= right == 6;
        for (int step = 0; step < code.size; step++) {
            const int y = up ? code.size - 1 - step : step;
            for (const int x : {right, right - 1}) {
                if (is_data(x, y)) {
                    const bool turned[] = {(x + y) % 2 == 0, y % 2 == 0, x % 3 == 0, (x + y) % 3 == 0, (x / 3 + y / 2) % 2 == 0, x * y % 2 + x * y % 3 == 0, (x * y % 2 + x * y % 3) % 2 == 0, ((x + y) % 2 + x * y % 3) % 2 == 0};
                    bits.push_back(code.at(x, y) != turned[code.mask]);
                }
            }
        }
    }
    // Only for one block, where nothing is woven
    const auto number = [&](size_t from, size_t count) {
        int all = 0;
        for (size_t i = from; i < from + count && i < bits.size(); i++) {
            all = all << 1 | bits[i];
        }
        return all;
    };
    if (number(0, 4) != 4) {
        return false;
    }
    to.clear();
    for (int i = 0; i < number(4, 8); i++) {
        to += static_cast<char>(number(12 + 8 * static_cast<size_t>(i), 8));
    }
    return true;
}

int main()
{
    // Annex I: the example of version 1-M, "01234567". Its data, and the ten codewords of correction that belong to it
    CHECK((qr::correction({0x10, 0x20, 0x0C, 0x56, 0x61, 0x80, 0xEC, 0x11, 0xEC, 0x11, 0xEC, 0x11, 0xEC, 0x11, 0xEC, 0x11}, 10) == std::vector<uint8_t>{0xA5, 0x24, 0xD4, 0xC1, 0xED, 0x36, 0xC7, 0x87, 0x2C, 0x55}));
    // The same place: level M and mask 2
    CHECK(qr::format_bits(Level::Medium, 2) == 0b101111001111100);
    // Table C.1: all 32
    static const int formats[4][8] = {{0x77C4, 0x72F3, 0x7DAA, 0x789D, 0x662F, 0x6318, 0x6C41, 0x6976}, {0x5412, 0x5125, 0x5E7C, 0x5B4B, 0x45F9, 0x40CE, 0x4F97, 0x4AA0}, {0x355F, 0x3068, 0x3F31, 0x3A06, 0x24B4, 0x2183, 0x2EDA, 0x2BED}, {0x1689, 0x13BE, 0x1CE7, 0x19D0, 0x0762, 0x0255, 0x0D0C, 0x083B}};
    for (int level = 0; level < 4; level++) {
        for (int mask = 0; mask < 8; mask++) {
            CHECK(qr::format_bits(static_cast<Level>(level), mask) == formats[level][mask]);
        }
    }
    // Table D.1, as far as version 10
    CHECK(qr::version_bits(7) == 0x07C94 && qr::version_bits(8) == 0x085BC && qr::version_bits(9) == 0x09A99 && qr::version_bits(10) == 0x0A4D3);
    // Table 7: how many bytes fit
    static const int most[4][10] = {{17, 32, 53, 78, 106, 134, 154, 192, 230, 271}, {14, 26, 42, 62, 84, 106, 122, 152, 180, 213}, {11, 20, 32, 46, 60, 74, 86, 108, 130, 151}, {7, 14, 24, 34, 44, 58, 64, 84, 98, 119}};
    for (int level = 0; level < 4; level++) {
        for (int version = 1; version <= qr::LARGEST; version++) {
            const int count = most[level][version - 1];
            CHECK(qr::most_bytes(version, static_cast<Level>(level)) == count);
            qr::Code code;
            CHECK(qr::encode(std::string(static_cast<size_t>(count), 'x'), static_cast<Level>(level), code) && code.version == version && code.size == 17 + 4 * version && code.dots.size() == static_cast<size_t>(code.size * code.size));
            CHECK(!qr::encode(std::string(static_cast<size_t>(count) + 1, 'x'), static_cast<Level>(level), code, version) && code.version == version);
        }
    }
    qr::Code code;
    CHECK(!qr::encode(std::string(272, 'x'), Level::Low, code) && !qr::encode("x", Level::Low, code, 11) && !qr::encode("x", Level::Low, code, -1) && !qr::encode("x", Level::Low, code, 0, 8) && code.version == 0);
    // Taken apart, it is what went in
    const struct {
        const char *text;
        Level level;
        int version;
    } some[] = {{"", Level::High, 1}, {"HTTP://X", Level::Medium, 1}, {"Caf\xC3\xA9", Level::High, 1}, {"https://arx.invalid/pair?code=1234", Level::Low, 3}, {"WIFI:T:WPA;S:Attic;P:hunter2;;", Level::Medium, 3}, {"abc", Level::Low, 5}};
    for (const auto &one : some) {
        for (int mask = -1; mask < 8; mask++) {
            std::string back;
            CHECK(qr::encode(one.text, one.level, code, one.version, mask) && (mask < 0 || code.mask == mask) && read(code, one.level, back) && back == one.text);
        }
    }
    CHECK(code.at(0, 0) && !code.at(7, 0) && !code.at(-1, 0) && !code.at(0, code.size) && code.at(8, code.size - 8));
    printf("%d checks of QR codes, %d failed\n", checks, failures);
    return failures ? 1 : 0;
}
