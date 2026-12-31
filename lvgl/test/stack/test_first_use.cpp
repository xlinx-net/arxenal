// What is there from the start isn't built when it is first used: words took 7 KB of stack for that once, on a chip whose task had 16
#include <cstdio>
#include "arxenal/json_reader.hpp"
#include "arxenal/measures.hpp"
#include "arxenal/music.hpp"
#include "arxenal/reasons.hpp"
#include "arxenal/words.hpp"
#include "painted.hpp"

using namespace arx;

int main()
{
    int failures = 0;
    const struct {
        const char *what;
        std::function<void()> use;
    } all[] = {
        {"a word", [] { word("back"); }},
        {"a word with something in it", [] { word("hosts", {{"n", "254"}}); }},
        {"a reason", [] { because("not_a_note"); }},
        {"the units of a quantity", [] { measures::units_of(Quantity::Pressure); }},
        {"a mode", [] { musical::mode_named("chromatic"); }},
    };
    for (const auto &[what, use] : all) {
        const size_t used = stack_of(use);
        if (used > 1024) {
            failures++;
            printf("stack: %s takes %zu bytes the first time\n", what, used);
        }
    }
    // Clang keeps the rows of a vector out of the stack, and GCC for a chip doesn't. So the tables are held to what they are, too: a view on constants, for any compiler
    static_assert(std::is_same_v<decltype(all_words()), Constants<Word>> && std::is_same_v<decltype(all_reasons()), Constants<ReasonWords>> && std::is_same_v<decltype(musical::modes()), Constants<musical::Mode>>);
    static_assert(std::is_trivially_destructible_v<Word> && std::is_trivially_destructible_v<ReasonWords> && std::is_trivially_destructible_v<musical::Mode>);
    // A file may be anything, and a skin is read by a task that has 16 KB for everything
    const auto nested = [](size_t deep, bool lists) {
        std::string text;
        for (size_t i = 0; i < deep; i++) {
            text += lists ? "[" : "{\"a\":";
        }
        text += "1";
        for (size_t i = 0; i < deep; i++) {
            text += lists ? ']' : '}';
        }
        return text;
    };
    constexpr size_t MOST = 4096;
    for (const auto &[deep, lists, fine] : {std::tuple<size_t, bool, bool>{4, false, true}, {32, false, true}, {32, true, true}, {33, false, false}, {64, false, false}, {100000, true, false}, {100000, false, false}}) {
        const std::string text = nested(deep, lists);
        std::string error;
        const size_t used = stack_of([&text = text, &error] { error = read_json(text).error; });
        if (used > MOST || error.empty() != fine || (!fine && error != "line 1: this is nested too deeply")) {
            failures++;
            printf("stack: reading %zu within each other takes %zu bytes: %s\n", deep, used, error.c_str());
        }
    }
    printf("stack: %zu things used for the first time, %d take more than 1 KB. Files however deep are read within 4\n", sizeof(all) / sizeof(all[0]), failures);
    return failures ? 1 : 0;
}
