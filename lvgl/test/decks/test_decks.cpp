// The cards that there are, their order, and a shuffle that is the same for the same seed, without LVGL
#include <cmath>
#include <cstdio>
#include <set>
#include <utility>
#include "arxenal/decks.hpp"

using namespace arx;

static int failures, checks;

#define CHECK(what)                                                                                                    \
    do {                                                                                                               \
        checks++;                                                                                                      \
        if (!(what)) {                                                                                                 \
            failures++;                                                                                                \
            printf("decks, line %d: %s\n", __LINE__, #what);                                                           \
        }                                                                                                              \
    } while (0)

static void all_cards()
{
    const std::vector<CardFace> deck = decks::deck(2);
    CHECK(deck.size() == 54 && decks::code(deck[0]) == "AS" && decks::code(deck[12]) == "KS" && decks::code(deck[13]) == "AH" && decks::code(deck[51]) == "KC" && decks::code(deck[52]) == "JOKER" && decks::code(deck[53]) == "JOKER-RED");
    std::set<std::string> codes;
    for (const CardFace &one : deck) {
        CardFace back;
        CHECK(decks::parse(decks::code(one), back) && back == one && codes.insert(decks::code(one)).second);
        CHECK(one.is_red() == (one.suit == Suit::Hearts || one.suit == Suit::Diamonds));
    }
    CHECK(decks::deck().size() == 52 && decks::deck(0, 2).size() == 104 && decks::deck(3, 2).size() == 110 && decks::deck(-1, 0).size() == 52);
    CardFace same = {Suit::Clubs, 7};
    for (const char *wrong : {"", "Q", "H", "QX", "1H", "11H", "0S", "QHH", " QH", "QH ", "joker-blue", "10", "H10", "\xE2\x99\xA5Q"}) {
        CHECK(!decks::parse(wrong, same) && same == (CardFace{Suit::Clubs, 7}));
    }
    CHECK(decks::parse("qh", same) && same == (CardFace{Suit::Hearts, QUEEN}) && decks::parse("Joker", same) && same.is_joker() && !same.is_red() && decks::parse("10d", same) && same.rank == 10);
}

static void shuffles()
{
    // The first four that are quoted for this seed wherever this generator is shown. Marsaglia's paper itself wasn't read
    decks::Dice dice(2463534242u);
    CHECK(dice.next() == 723471715u && dice.next() == 2497366906u && dice.next() == 2064144800u && dice.next() == 2008045182u);
    const std::vector<CardFace> deck = decks::deck(), one = decks::shuffle(deck, 1), again = decks::shuffle(deck, 1), other = decks::shuffle(deck, 2);
    CHECK(one == again && one != other && one != deck && one.size() == 52);
    std::set<std::string> seen;
    for (const CardFace &card : one) {
        seen.insert(decks::code(card));
    }
    CHECK(seen.size() == 52);
    CHECK(decks::shuffled(0, 1).empty() && decks::shuffled(1, 1) == std::vector<int>{0} && decks::shuffled(-3, 1).empty() && decks::shuffled(52, 0) == decks::shuffled(52, 2463534242u));
    // Each place is as likely for each card: 24000 shuffles of six
    int times[6][6] = {};
    for (uint32_t seed = 1; seed <= 24000; seed++) {
        const std::vector<int> all = decks::shuffled(6, seed * 2654435761u);
        for (int i = 0; i < 6; i++) {
            times[i][all[static_cast<size_t>(i)]]++;
        }
    }
    for (const auto &row : times) {
        for (const int count : row) {
            CHECK(std::abs(count - 4000) < 300);
        }
    }
    for (const int count : {1, 2, 3, 7, 52, 1000}) {
        decks::Dice some(99);
        for (int i = 0; i < 1000; i++) {
            const int at = some.below(count);
            CHECK(at >= 0 && at < count);
        }
    }
}

static void signs()
{
    for (int rank = -1; rank <= 13; rank++) {
        const std::vector<decks::Pip> all = decks::pips(rank);
        CHECK(static_cast<int>(all.size()) == (rank >= 1 && rank <= 10 ? rank : 0));
        for (const decks::Pip &one : all) {
            CHECK(one.x >= 0 && one.x <= 1 && one.y >= 0 && one.y <= 1 && one.turned == (one.y > 0.51f));
            // Turned around, a card is the same card, but for the signs in its middle and the single one of a seven
            bool other = false;
            for (const decks::Pip &each : all) {
                other = other || (std::fabs(each.x - (1 - one.x)) < 1e-3f && std::fabs(each.y - (1 - one.y)) < 1e-3f);
            }
            CHECK(other || (rank == 7 && one.x == 0.5f));
        }
    }
}

int main()
{
    all_cards(), shuffles(), signs();
    printf("decks: %d checks, %d failed\n", checks, failures);
    return failures ? 1 : 0;
}
