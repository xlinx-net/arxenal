// arxenal-skin for a page: README.md. Texts in and out are UTF-8, and what comes out stays until the next call
#include <string>
#include "../../src/json_reader.hpp"
#include "make.hpp"
#ifdef __EMSCRIPTEN__
#include <emscripten/emscripten.h>
#else
#define EMSCRIPTEN_KEEPALIVE
#endif

using namespace arx;

// A seed as text. Gives { "file": what make writes, or null, "wrong": [what isn't a seed], "unread": [what can't be read] }. With something
// unread there is a file only by force
extern "C" EMSCRIPTEN_KEEPALIVE const char *arxenal_skin_make(const char *seed, int force)
{
    static std::string out;
    const SeedRead read = read_seed(seed ? seed : "");
    JsonValue all = JsonValue::object(), wrong = JsonValue::list(), unread = JsonValue::list();
    for (const std::string &one : read.wrong) {
        wrong.items.emplace_back(one);
    }
    if (read.wrong.empty()) {
        for (const HardToSee &one : hard_to_see(read.seed)) {
            unread.items.emplace_back(one.words());
        }
    }
    const bool makes = read.wrong.empty() && (unread.items.empty() || force);
    all.add("file", makes ? read_json(skins_of(read.seed)).value : JsonValue()).add("wrong", wrong).add("unread", unread);
    out = write_json(all);
    return out.c_str();
}
