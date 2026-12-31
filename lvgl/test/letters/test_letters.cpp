// Letters, keys and bytes, without LVGL: what letters.hpp and letters.cpp need is a C++17 standard library
#include <cstdio>
#include <set>
#include "arxenal/letters.hpp"

using namespace arx;

static int failures, checks;

#define CHECK(what)                                                                                                    \
    do {                                                                                                               \
        checks++;                                                                                                      \
        if (!(what)) {                                                                                                 \
            failures++;                                                                                                \
            printf("letters, line %d: %s\n", __LINE__, #what);                                                         \
        }                                                                                                              \
    } while (0)

// "Zoë 🙂 é": seven letters in twelve bytes
#define E_TREMA "\xC3\xAB"
#define SMILE "\xF0\x9F\x99\x82"
#define E_ACUTE "\xC3\xA9"
#define ZOE "Zo" E_TREMA " " SMILE " " E_ACUTE

static void letters_of_text()
{
    using namespace letters;
    const std::string text = ZOE;
    CHECK(text.size() == 12 && count(text) == 7 && count("") == 0);
    CHECK(at(text, 2) == E_TREMA && at(text, 4) == SMILE && at(text, 6) == E_ACUTE && at(text, 7).empty() && at(text, -1).empty());
    CHECK(place(text, 0) == 0 && place(text, 3) == 4 && place(text, 5) == 9 && place(text, 99) == 12);
    CHECK(first(text, 3) == "Zo" E_TREMA && first(text, 99) == text && first(text, 0).empty());
    CHECK(remove(text, 4) == "Zo" E_TREMA "  " E_ACUTE && remove(text, 2) == "Zo " SMILE " " E_ACUTE && remove(text, 7) == text);
    CHECK(put(text, 2, "e") == "Zoe " SMILE " " E_ACUTE && put(text, 0, SMILE) == SMILE "o" E_TREMA " " SMILE " " E_ACUTE);
    CHECK(insert(text, 4, E_ACUTE) == "Zo" E_TREMA " " E_ACUTE SMILE " " E_ACUTE && insert(text, 7, "!") == text + "!" && insert("", 0, SMILE) == SMILE);
    CHECK(upper("a" E_ACUTE "z9") == "A" E_ACUTE "Z9");
    CHECK(is_text(text) && is_text("") && is_text("\xF4\x8F\xBF\xBF") && is_text("\xED\x9F\xBF"));
    for (const char *wrong : {"\n", "a\tb", "\x7F", "\xC2\x85", "\xC3", "\xC3(", "\xA9", "\xC0\xAF", "\xE0\x80\xAF", "\xED\xA0\x80", "\xF0\x80\x80\x80", "\xF4\x90\x80\x80", "\xF5\x80\x80\x80", "\xFF", "a\xE2\x82"}) {
        CHECK(!is_text(wrong));
    }
    CHECK(count("a\xFF" "b") == 3 && remove("a\xFF" "b", 1) == "ab" && count("\xE2\x82") == 2);        // What isn't UTF-8 can still be deleted
    CHECK(found("Living room", "ROOM liv") && found("x", "") && found("x", "  ") && !found("Living room", "room x") && found("Caf" E_ACUTE, "f" E_ACUTE) && !found("", "a"));
}

static void wheel()
{
    using letters::turned;
    const std::string abc = "abc";
    CHECK(turned("ab", 0, 1, abc, 9) == "bb" && turned("ab", 0, -1, abc, 9) == "cb" && turned("ab", 0, 3, abc, 9) == "ab" && turned("ab", 0, -7, abc, 9) == "cb");
    // The last one goes through nothing as well, and so does the free place
    CHECK(turned("ab", 1, 1, abc, 9) == "ac" && turned("ab", 1, 2, abc, 9) == "a" && turned("ab", 1, 3, abc, 9) == "aa" && turned("ab", 1, 4, abc, 9) == "ab");
    CHECK(turned("ab", 2, 1, abc, 9) == "aba" && turned("ab", 2, -1, abc, 9) == "abc" && turned("ab", 2, 4, abc, 9) == "ab" && turned("", 0, 1, abc, 9) == "a");
    CHECK(turned("ab", 2, 1, abc, 2) == "ab" && turned("ab", 1, 1, abc, 2) == "ac");        // Full
    CHECK(turned("ab", 7, 1, abc, 9) == "aba" && turned("ab", 0, 0, abc, 9) == "ab" && turned("ab", 0, 1, "", 9) == "ab");
    // One that the wheel doesn't have is before the first and after the last
    CHECK(turned("xb", 0, 1, abc, 9) == "ab" && turned("xb", 0, -1, abc, 9) == "cb" && turned("ax", 1, -1, abc, 9) == "a" && turned("ax", 1, 1, abc, 9) == "aa");
    CHECK(turned("a" SMILE, 1, 1, abc, 9) == "aa" && turned(SMILE "a", 1, 1, abc, 9) == SMILE "b" && turned(E_ACUTE "a", 0, 1, E_ACUTE SMILE, 9) == SMILE "a");
    CHECK(turned("ab", 0, 2147483647, abc, 9) == "bb" && turned("ab", 0, -2147483647 - 1, abc, 9) == "bb");
    // There and back
    int wrong = 0;
    for (const KeyLayout layout : {KeyLayout::Text, KeyLayout::Email, KeyLayout::Url, KeyLayout::Number, KeyLayout::Hex, KeyLayout::Digits}) {
        const std::string all = wheel_of(layout);
        for (int steps = -120; steps <= 120; steps++) {
            for (int place = 0; place < 2; place++) {
                const std::string from = std::string(1, all[0]) + all[1], to = turned(from, place, steps, all, 9);
                wrong += turned(to, place, -steps, all, 9) != from;
            }
        }
    }
    CHECK(wrong == 0);
}

static void keys()
{
    for (const KeyLayout layout : {KeyLayout::Text, KeyLayout::Email, KeyLayout::Url, KeyLayout::Number, KeyLayout::Hex, KeyLayout::Digits}) {
        for (const KeyShape shape : {KeyShape::Wide, KeyShape::Round, KeyShape::Tiny}) {
            std::set<std::string> types;
            size_t high = 0;
            KeyPage page = KeyPage::Letters;
            do {
                const std::vector<KeyRow> rows = keys_of(layout, page, shape);
                CHECK(!high || rows.size() == high);            // The last row stays where it is
                high = rows.size();
                int done = 0, deletes = 0, shifts = 0, pages = 0;
                for (const KeyRow &row : rows) {
                    float width = 0;
                    for (const KeyCap &key : row.keys) {
                        width += key.width;
                        done += key.does == KeyCap::Does::Done;
                        deletes += key.does == KeyCap::Does::Delete;
                        shifts += key.does == KeyCap::Does::Shift;
                        pages += key.does == KeyCap::Does::Page;
                        CHECK(key.width > 0 && (key.does == KeyCap::Does::Type) == !key.text.empty());
                        if (key.does == KeyCap::Does::Type) {
                            CHECK(has_key(layout, key.text));
                            types.insert(key.text);
                            types.insert(letters::upper(key.text));
                        }
                    }
                    CHECK(width <= static_cast<float>(keys_across(layout, shape)) + 0.01f && row.low == (&row == &rows.back()));
                }
                CHECK(done == 1 && deletes == 1 && pages == has_pages(layout) && shifts == (has_pages(layout) && page == KeyPage::Letters));
                page = page_after(page);
            } while (page != KeyPage::Letters && has_pages(layout));
            // The wheel has what the keys have, each once
            const std::string wheel = wheel_of(layout);
            const std::set<char> each(wheel.begin(), wheel.end());
            CHECK(each.size() == wheel.size());
            size_t on_keys = 0;
            for (const char letter : wheel) {
                on_keys += types.count(std::string(1, letter));
            }
            CHECK(on_keys == wheel.size());
        }
    }
    CHECK(wheel_of(KeyLayout::Text).size() == 95 && wheel_of(KeyLayout::Email).size() == 94 && wheel_of(KeyLayout::Url).size() == 94);      // All of ASCII that shows
    CHECK(has_key(KeyLayout::Text, " ") && !has_key(KeyLayout::Email, " ") && !has_key(KeyLayout::Hex, "g") && !has_key(KeyLayout::Text, "ab") && !has_key(KeyLayout::Text, "") && !has_key(KeyLayout::Text, E_ACUTE));
}

static void bytes()
{
    octets::Bytes to = {7};
    CHECK(octets::parse("DEadbeef", 4, to) && to == (octets::Bytes{0xDE, 0xAD, 0xBE, 0xEF}) && octets::text(to) == "deadbeef" && octets::text(to, ':') == "de:ad:be:ef" && octets::text(to, ' ', 2) == "dead beef" && octets::text(to, '-', 3) == "deadbe-ef");
    for (const char *fine : {"de:ad:be:ef", "de-ad-be-ef", "de ad be ef", "dead beef", "deadbe-ef"}) {
        octets::Bytes same;
        CHECK(octets::parse(fine, 4, same) && same == to);
    }
    const octets::Bytes before = to;
    for (const char *wrong : {"", "dead", "deadbeef00", "deadbee", "deadbeeg", "de:ad-be:ef", ":deadbeef", "deadbeef:", "de::ad:be:ef", "de:adbe:ef", "d:e:a:d:b:e:e:f", "de:ad:beef", "dead.beef", "0xdeadbeef", "de  ad be ef"}) {
        CHECK(!octets::parse(wrong, 4, to) && to == before);
    }
    CHECK(octets::parse("", 0, to) && to.empty() && octets::text({}, ':').empty() && octets::parse("0f", 1, to) && to[0] == 15);
}

#ifdef LVGL_VERSION_MAJOR
#error "letters.hpp includes LVGL"
#endif

int main()
{
    letters_of_text();
    wheel();
    keys();
    bytes();
    printf("%d checks of letters, %d failed\n", checks, failures);
    return failures ? 1 : 0;
}
