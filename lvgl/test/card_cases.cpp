// Writes the catalogue's cases for playing cards: run.sh card_cases
#include "recorder.hpp"
#include "cases.hpp"
#include "arxenal/decks.hpp"

static std::string number(float value)
{
    return number_text(value, 0.0001f);
}

int main(int count, char **arguments)
{
    if (count < 3) {
        fprintf(stderr, "card_cases <font> <directory>\n");
        return 2;
    }
    start_cases(arguments);
    Texts cards, refused, shuffles, dice, signs, below;
    for (const CardFace &one : decks::deck(2)) {
        const std::string code = decks::code(one);
        cards.push_back("{\"code\": " + json_text(code) + (one.is_joker() ? std::string() : ", \"suit\": " + json_text(decks::id_of(one.suit)) + ", \"rank\": " + json_text(decks::id_of_rank(one.rank))) + ", \"red\": " + yes(one.is_red()) + ", \"says\": " + json_text(card_name(code)) + "}");
    }
    for (const char *wrong : {"", "Q", "QX", "1H", "11H", "QHH", " QH", "H10"}) {
        CardFace none;
        if (decks::parse(wrong, none)) {
            return 1;
        }
        refused.push_back(wrong);
    }
    for (const auto &[seed, of] : std::vector<std::pair<uint32_t, int>>{{1, 52}, {2, 52}, {0, 52}, {4294967295u, 54}, {7, 5}}) {
        Texts each;
        for (const int from : decks::shuffled(of, seed)) {
            each.push_back(std::to_string(from));
        }
        shuffles.push_back("{\"seed\": " + std::to_string(seed) + ", \"count\": " + std::to_string(of) + ", \"from\": " + list_of(each, false) + "}");
    }
    decks::Dice numbers(2463534242u), places(1);
    for (int i = 0; i < 4; i++) {
        dice.push_back(std::to_string(numbers.next()));
    }
    for (const int of : {52, 51, 50, 6, 6, 6, 1, 2}) {
        below.push_back("{\"count\": " + std::to_string(of) + ", \"gives\": " + std::to_string(places.below(of)) + "}");
    }
    for (int rank = 1; rank <= 10; rank++) {
        Texts each;
        for (const decks::Pip &one : decks::pips(rank)) {
            each.push_back("{\"x\": " + number(one.x) + ", \"y\": " + number(one.y) + ", \"turned\": " + yes(one.turned) + "}");
        }
        signs.push_back("{\"rank\": " + json_text(decks::id_of_rank(rank)) + ", \"signs\": " + list_of(each, false) + "}");
    }
    namespace at = card_places;
    std::ofstream(out + "/cards.json") << "{\"about\": \"arx::decks\", \"cards\": " << list_of(cards, false) << ", \"not_a_card\": " << list_of(refused) << ", \"dice\": {\"seed\": 2463534242, \"gives\": " << list_of(dice, false) << ", \"in_place_of_0\": 2463534242, \"below\": {\"seed\": 1, \"each\": " << list_of(below, false) << "}}, \"shuffled\": " << list_of(shuffles, false)
                                       << ", \"signs\": {\"left\": " << number(at::LEFT) << ", \"right\": " << number(at::RIGHT) << ", \"top\": " << number(at::TOP) << ", \"low\": " << number(at::LOW) << ", \"index_x\": " << number(at::INDEX_X) << ", \"index_y\": " << number(at::INDEX_Y) << ", \"index_suit\": " << number(at::INDEX_SUIT) << ", \"each\": " << list_of(signs, false) << "}}\n";
    return 0;
}
