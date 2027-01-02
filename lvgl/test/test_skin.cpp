// Seeds, what arxenal-skin makes of them, and design tokens: run.sh. `test_skin <catalogue> <what arxenal-skin made> `
#include <cstdio>
#include <fstream>
#include <sstream>
#include "../desktop/skin/tokens.hpp"
#include "../src/json_reader.hpp"
#include "arxenal/colour_math.hpp"
#include "arxenal/skin_json.hpp"

using namespace arx;

static int checks = 0, failed = 0;
static std::string about;
#define CHECK(is) check(is, #is, __LINE__)
static void check(bool is, const char *what, int line)
{
    checks++;
    if (!is) {
        failed++;
        printf("%s, line %d: %s\n", about.c_str(), line, what);
    }
}

static std::string catalogue;
static std::string file(const std::string &name)
{
    std::ifstream in(catalogue + "/" + name, std::ios::binary);
    std::ostringstream all;
    all << in.rdbuf();
    CHECK(!all.str().empty());
    return all.str();
}

static std::string plain(const std::string &json) { return write_json(read_json(json).value); }

static void replace(std::string &in, const std::string &from, const std::string &to)
{
    const size_t at = in.find(from);
    CHECK(at != std::string::npos);
    if (at != std::string::npos) {
        in.replace(at, from.size(), to);
    }
}

static bool has(const std::vector<std::string> &all, const std::string &words)
{
    for (const std::string &one : all) {
        if (one.find(words) != std::string::npos) {
            return true;
        }
    }
    for (const std::string &one : all) {
        printf("  %s\n", one.c_str());
    }
    return false;
}

static void json()
{
    about = "json";
    const JsonRead fine = read_json(R"( {"a": [1, -0.5e1, true, null, "\u00e9\ud83d\ude42\n\"\\/"], "b": {}} )");
    CHECK(fine.error.empty() && fine.value.find("a")->items.size() == 5 && fine.value.find("a")->items[1].number == -5);
    CHECK(fine.value.find("a")->items[4].text == "\xC3\xA9\xF0\x9F\x99\x82\n\"\\/");
    CHECK(plain(write_json(fine.value)) == write_json(fine.value));
    for (const char *text : {"", "{", "[1,]", "{\"a\":1,}", "{\"a\":1 \"b\":2}", "{\"a\":1,\"a\":2}", "01", "1.", "-", "+1", "nul", "\"a", "\"\\x\"", "\"\\ud83d\"", "\"\\udc00\"", "\"\\u12", "[1] 2", "1e999", "// a\n1", "\"a\nb\""}) {
        CHECK(!read_json(text).error.empty());
    }
    CHECK(read_json("{\n\n\"a\": x}").error.find("line 3") == 0);
    CHECK(!read_json(std::string(100000, '[')).error.empty());
}

// The skins of the kit, of their seeds: exactly what skins.json has, with all that is derived
static void seeds_give_the_skins()
{
    const JsonValue skins = read_json(file("skins.json")).value;
    CHECK(skins.find("skins")->items.size() == static_cast<size_t>(Skins::COUNT));
    for (const JsonValue &wanted : skins.find("skins")->items) {
        const std::string id = wanted.find("id")->text;
        about = "the seed of " + id;
        const std::string text = file("seeds/" + id + ".json");
        const SeedRead read = read_seed(text);
        CHECK(read.wrong.empty());
        CHECK(to_json(read.seed) == text);                      // It is written as the kit writes it
        CHECK(hard_to_see(read.seed).empty());
        const bool dark = static_cast<bool>(read.seed.dark);
        CHECK(plain(to_json(skin_id(read.seed, dark), skin_of(read.seed, dark))) == write_json(wanted));
        // Nothing of it comes from its shape in secret: also in every other one it is the same, once a seed says everything. But for the shape
        const Seed whole = seed_of(id, skin_of(read.seed, dark), true);
        for (const char *shape : {"filled", "paper", "hairline", "bubble", "ink", "console"}) {
            Seed other = whole;
            other.shape = shape;
            Skin made = skin_of(other, dark);
            made.surface = skin_of(whole, dark).surface;
            CHECK(plain(to_json(id, made)) == write_json(wanted));
        }
        // And of what make wrote, as LVGL reads it
        const LoadedSkins loaded = load_skins(write_json(wanted));
        CHECK(loaded && plain(to_json(id, loaded.all[0].skin())) == write_json(wanted));
    }
    about = "loading";
    const LoadedSkins all = load_skins(file("skins.json"));
    CHECK(all.all.size() == static_cast<size_t>(Skins::COUNT) && std::string(all.for_dark(false)->skin().name) == "Paper");
    const LoadedSkins mine = load_skins(file("seeds/examples/harbour.json"));
    CHECK(mine.all.size() == 2 && mine.all[0].id() == "harbour_dark" && mine.for_dark(false)->id() == "harbour_light" && !hard_to_read(mine.all[0].skin()) && !hard_to_read(mine.all[1].skin()));
    CHECK(!load_skins("{\"skins\": []}") && !load_skins("{\"skins\": [{}]}") && load_skins("{\"skins\": [{}]}").error.find("colors.background.color") != std::string::npos);
    // Of several in a file it says which one, by its id: only the number helps nobody who has many
    {
        JsonValue file_of = read_json(file("skins.json")).value;
        std::string text = write_json(file_of);
        const std::string id = all.all[1].id(), before = "\"id\"";
        const size_t second = text.find(id), colour = text.find("\"muted\"", second);
        CHECK(second != std::string::npos && colour != std::string::npos);
        text.replace(colour, 7, "\"moody\"");
        const std::string error = load_skins(text).error;
        CHECK(error.find("skin 2, " + id + ": ") == 0 && error.find("colors.muted is missing") != std::string::npos);
    }
    CHECK(!load_skins("nothing") && !load_skins("nothing").for_dark(true));
}

// A copy without what is at that place, or with something else there
static JsonValue with(const JsonValue &from, const std::string &path, const JsonValue *instead)
{
    const size_t dot = path.find('.');
    const std::string name = path.substr(0, dot);
    JsonValue all = JsonValue::object();
    for (const auto &[key, value] : from.members) {
        if (key != name) {
            all.add(key, value);
        } else if (dot != std::string::npos) {
            all.add(key, with(value, path.substr(dot + 1), instead));
        } else if (instead) {
            all.add(key, *instead);
        }
    }
    return all;
}

// What a system decides about a skin, as on all platforms
static void as_the_system_is()
{
    about = "system.json";
    const JsonValue cases = read_json(file("cases/system.json")).value;
    for (const JsonValue &one : cases.find("form")->items) {
        about = one.find("name")->text;
        const LoadedSkins all = load_skins(file(one.find("file")->text));
        LoadedSkins given;
        for (const JsonValue &id : one.find("skins")->items) {
            for (const NamedSkin &skin : all.all) {
                if (skin.id() == id.text) {
                    given.all.push_back(skin);
                }
            }
        }
        CHECK(given.all.size() == one.find("skins")->items.size());
        CHECK(given.for_dark(true)->id() == one.find("dark")->text && given.for_dark(false)->id() == one.find("light")->text);
    }
    const auto at = [](const JsonValue &from, std::string path) {
        const JsonValue *here = &from;
        for (size_t dot = 0; here && dot != std::string::npos; path = dot == std::string::npos ? "" : path.substr(dot + 1)) {
            dot = path.find('.');
            here = here->find(path.substr(0, dot));
        }
        return here ? here->text : std::string();
    };
    const JsonValue &more = *cases.find("more_contrast");
    for (const NamedSkin &skin : load_skins(file("skins.json")).all) {
        about = skin.id();
        const JsonValue before = read_json(plain(to_json(skin.id(), skin.skin()))).value, after = read_json(plain(to_json(skin.id(), stronger(skin.skin())))).value;
        for (const auto &[name, ground] : after.find("derived")->members) {
            const JsonValue &was = *before.find("derived")->find(name);
            for (const auto &[path, same] : more.find("as")->members) {
                CHECK(!at(ground, path).empty() && at(ground, path) == at(was, same.text));
            }
            for (const JsonValue &box : more.find("lined")->items) {
                CHECK(at(ground, box.text + ".fill").empty() || at(ground, box.text + ".line") == at(was, "outline"));
            }
        }
    }
}

// What comes of a file that is read while an app runs, as on all platforms
static void files_of_skins()
{
    about = "skin_files.json";
    const JsonValue cases = read_json(file("cases/skin_files.json")).value;
    const auto skins_in = [](const LoadedSkins &from) {
        std::vector<std::string> out;
        for (const NamedSkin &one : from.all) {
            out.push_back(plain(to_json(one.id(), one.skin())));
        }
        return out;
    };
    for (const JsonValue &one : cases.find("read")->items) {
        about = one.find("name")->text;
        const std::string text = file(one.find("file")->text);
        const JsonValue all = read_json(text).value, *only = one.find("only");
        const LoadedSkins given = load_skins(only ? write_json(all.find("skins")->items[static_cast<size_t>(only->number)]) : text);
        const std::vector<JsonValue> &ids = one.find("skins")->items;
        CHECK(given.all.size() == ids.size());
        for (size_t i = 0; i < ids.size() && i < given.all.size(); i++) {
            CHECK(given.all[i].id() == ids[i].text);
            for (const JsonValue &wanted : all.find("skins")->items) {
                CHECK(wanted.find("id")->text != ids[i].text || skins_in(given)[i] == write_json(wanted));      // With all that is derived
            }
        }
    }
    JsonValue all = read_json(file(cases.find("file")->text)).value;
    const std::vector<std::string> before = skins_in(load_skins(write_json(all)));
    const size_t at = static_cast<size_t>(cases.find("changed")->number);
    for (const JsonValue &one : cases.find("refused")->items) {
        about = one.find("name")->text;
        JsonValue changed = JsonValue::object(), skins = JsonValue::list();
        skins.items = all.find("skins")->items;
        skins.items[at] = with(skins.items[at], one.find("at")->text, one.find("value"));
        changed.add("skins", skins);
        const LoadedSkins given = load_skins(write_json(changed));
        if (one.find("derived")) {
            CHECK(given && skins_in(given) == before);          // The kit makes it again, so it doesn't look
        } else {
            CHECK(!given && has({given.error}, one.find("refused")->find("wrong")->text) && has({given.error}, one.find("refused")->find("skin")->text));
        }
    }
    about = "no skins";
    for (const JsonValue &text : cases.find("no_skins")->items) {
        CHECK(!load_skins(text.text) && !load_skins(text.text).error.empty());
    }
}

static void what_a_seed_leaves_out()
{
    about = "defaults";
    // Whatever a dark or a light page and the accent are, what follows from them can be read. Only the accent itself may be too weak
    const auto look = [](uint32_t page, uint32_t accent, const char *shape) {
        Seed seed;
        seed.id = "a", seed.name = "A", seed.shape = shape;
        SeedColors &c = (contrast(page, 0xFFFFFF) > 4.5f ? seed.dark : seed.light).emplace();
        c.page = page, c.accent = accent;
        return hard_to_see(seed);
    };
    for (const uint32_t all : {0x0u, 0xBBBBBBu}) {
        for (const uint32_t red : {0x0u, 0x22u, 0x44u}) {
            for (const uint32_t green : {0x0u, 0x22u, 0x44u}) {
                for (const uint32_t blue : {0x0u, 0x22u, 0x44u}) {
                    for (const uint32_t accent : {0x3D9BFFu, 0x802020u, 0xF0F0F0u, 0x101010u}) {
                        for (const char *shape : {"filled", "paper", "hairline", "bubble", "console"}) {
                            const uint32_t page = all + (red << 16 | green << 8 | blue);
                            const std::vector<HardToSee> found = look(page, accent, shape);
                            for (const HardToSee &one : found) {
                                CHECK(one.color == "accent");
                                if (one.color != "accent") {
                                    printf("  %s: %s\n", shape, one.words().c_str());
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    CHECK(!look(0, 0x101010, "filled").empty() && look(0, 0x3D9BFF, "filled").empty() && look(0xFFFFFF, 0x1F5D50, "paper").empty() && look(0, 0xFFFFFF, "ink").empty());
}

static void what_cant_be_read()
{
    about = "refusals";
    const std::string text = file("seeds/examples/harbour.json");
    const auto with = [&](const std::string &colors) {
        std::string changed = text;
        replace(changed, "\"accent\": \"#FF9466\"", "\"accent\": \"#FF9466\", " + colors);
        const SeedRead read = read_seed(changed);
        CHECK(read.wrong.empty());
        return hard_to_see(read.seed);
    };
    CHECK(with("\"card\": \"#10232F\"").empty());
    const struct {
        const char *colors, *name;
        float needed;
    } all[] = {{"\"text\": \"#7A6A5A\"", "text", 4.5f}, {"\"muted\": \"#2A4454\"", "muted", 3}, {"\"line\": \"#22384A\"", "line", 3}, {"\"focus\": \"#6A2020\"", "focus", 3}, {"\"danger\": \"#701010\"", "danger", 3}, {"\"on_accent\": \"#FFFFFF\"", "on_accent", 4.5f}};
    for (const auto &[colors, name, needed] : all) {
        const std::vector<HardToSee> found = with(colors);
        CHECK(!found.empty());
        std::vector<uint32_t> grounds;
        for (const HardToSee &one : found) {
            if (one.color == name) {
                grounds.push_back(one.on);
            }
        }
        CHECK(!grounds.empty());
        for (const HardToSee &one : found) {
            if (one.color != name) {
                continue;               // Others may follow from it
            }
            CHECK(one.dark && one.needed == needed && one.measured < needed && one.better && one.everywhere);
            const std::string words = one.words();
            CHECK(words.find("dark." + one.color + " " + colour_text(one.is) + " on dark." + one.ground) == 0 && words.find(colour_text(*one.better)) != std::string::npos);
            // It would do on all of them, has the hue, and no other lightness that would do is nearer
            const colour::Hsl from = colour::to_hsl(one.is), to = colour::to_hsl(*one.better);
            for (const uint32_t ground : grounds) {
                CHECK(contrast(*one.better, ground) >= needed);
            }
            CHECK(from.s < 0.05f || to.s < 0.05f || std::abs(from.h - to.h) < 4 || std::abs(from.h - to.h) > 356);
            const float far = std::abs(to.l - from.l) - 0.006f;
            for (float by = 0; by < far; by += 0.002f) {
                for (const float light : {from.l + by, from.l - by}) {
                    const uint32_t near = colour::from_hsl({from.h, from.s, std::max(0.0f, std::min(1.0f, light))});
                    bool does = true;
                    for (const uint32_t ground : grounds) {
                        does = does && contrast(near, ground) >= needed;
                    }
                    CHECK(!does);
                }
            }
        }
    }
    CHECK(has({with("\"line\": \"#22384A\"")[0].words()}, "quiet_line"));
    // Both forms are looked at
    std::string light = text;
    replace(light, "\"page\": \"#E9F0EF\"", "\"page\": \"#E9F0EF\", \"muted\": \"#D0D8D7\"");
    CHECK(!hard_to_see(read_seed(light).seed).empty() && !hard_to_see(read_seed(light).seed)[0].dark);
    // Black and white grounds: nothing does on both
    const std::vector<HardToSee> torn = with("\"card\": \"#FFFFFF\", \"raised\": \"#808080\", \"muted\": \"#777777\"");
    CHECK(!torn.empty() && !torn[0].everywhere && torn[0].words().find("closer together") != std::string::npos);
    // Quiet, a line may be faint
    std::string quiet = text;
    replace(quiet, "\"line\": 3,", "\"line\": 3, \"details\": {\"quiet_line\": true},");
    CHECK(hard_to_see(read_seed(quiet).seed).empty());

    about = "wrong seeds";
    const std::pair<const char *, const char *> wrong[] = {
        {"{}", "id has to be there"},
        {"{}", "Neither dark nor light"},
        {"[]", "A seed is an object"},
        {"{", "It isn't JSON. line 1"},
        {R"({"v":1,"id":"a","name":"A","dark":{"accent":"#fff"}})", "dark.page is missing"},
        {R"({"v":1,"id":"a","name":"A","dark":{"page":"red","accent":"#fff"}})", "dark.page is \"red\""},
        {R"({"v":1,"id":"a","name":"A","dark":{"page":"#0008","accent":"#fff"}})", "seen through"},
        {R"({"v":1,"id":"a","name":"A","dark":{"page":7,"accent":"#fff"}})", "dark.page is a number"},
        {R"({"v":1,"id":"a","name":"A","dark":{"page":"#000","acent":"#fff"}})", "dark.acent isn't a part of a seed"},
        {R"({"v":2,"id":"a","name":"A","dark":{"page":"#000","accent":"#fff"}})", "v has to be 1"},
        {R"({"v":1,"id":"A b","name":"A","dark":{"page":"#000","accent":"#fff"}})", "id has to be there"},
        {R"({"v":1,"id":"a","name":"A","shape":"round","dark":{"page":"#000","accent":"#fff"}})", "shape is \"round\", and can be filled, paper"},
        {R"({"v":1,"id":"a","name":"A","corners":{"controls":101},"dark":{"page":"#000","accent":"#fff"}})", "corners.controls is 101"},
        {R"({"v":1,"id":"a","name":"A","line":1.5,"dark":{"page":"#000","accent":"#fff"}})", "line is 1.5"},
        {R"({"v":1,"id":"a","name":"A","font":"Poppins","dark":{"page":"#000","accent":"#fff"}})", "font has to be an object"},
    };
    for (const auto &[seed, words] : wrong) {
        CHECK(has(read_seed(seed).wrong, words));
    }
}

static std::string again(const std::string &seed)
{
    const SeedFromTokens back = seed_from_tokens(tokens_of(read_seed(seed).seed), "");
    CHECK(back.wrong.empty() && back.notes.empty());
    return back.seed;
}

static void tokens()
{
    for (const char *name : {"graphite", "paper", "hairline", "bubble", "ink", "console", "xlinx", "examples/harbour", "examples/variables.seed"}) {
        about = std::string("there and back: ") + name;
        const std::string seed = file(std::string("seeds/") + name + ".json");
        CHECK(again(seed) == seed);
        Seed whole = read_seed(seed).seed;          // And one that says all there is
        whole = seed_of(whole.id, skin_of(whole, static_cast<bool>(whole.dark)), true);
        whole.font = "Any", whole.font_small = 11, whole.font_text = 12, whole.font_title = 13, whole.font_display = 14;
        CHECK(again(to_json(whole)) == to_json(whole));
    }
    about = "aliases";
    const std::string file_of = tokens_of(read_seed(file("seeds/graphite.json")).seed);
    const JsonValue all = read_json(file_of).value;
    const auto at = [&](const char *path) {
        const JsonValue *one = &all;
        std::istringstream names(path);
        for (std::string name; one && std::getline(names, name, '.');) {
            one = one->find(name);
        }
        return one && one->find("$value") ? one->find("$value")->text : std::string("nothing");
    };
    CHECK(at("skin.dark.accent") == "{seed.dark.accent}" && at("derived.dark.surface.muted") == "{seed.dark.muted}" && at("derived.dark.background.controls.solid.primary.normal.ink") == "{seed.dark.on_accent}");
    CHECK(at("derived.dark.background.controls.solid.primary.normal.fill") == "{seed.dark.accent}" && at("derived.dark.background.outline").empty());       // That one was made
    // With what a seed left out, the alias goes to what the kit made of it
    const std::string harbour = tokens_of(read_seed(file("seeds/examples/harbour.json")).seed);
    CHECK(harbour == file("seeds/examples/harbour.tokens.json"));
    CHECK(harbour.find("{skin.dark.muted}") != std::string::npos && harbour.find("{seed.light.accent}") != std::string::npos);

    about = "from tokens";
    const std::string given = file("seeds/examples/variables.tokens.json"), map = file("seeds/examples/variables.map.json");
    const SeedFromTokens made = seed_from_tokens(given, map);
    CHECK(made.wrong.empty() && made.seed == file("seeds/examples/variables.seed.json") && has(made.notes, "accent is color.brand, by its name. That is a guess"));
    CHECK(hard_to_see(read_seed(made.seed).seed).empty());
    const SeedFromTokens alone = seed_from_tokens(given, "");
    CHECK(alone.wrong.empty() && has(alone.notes, "No token can say the id"));

    // One file for a dark and a light mode, as a tool exports it: without a map, and with references that are spelled otherwise
    const SeedFromTokens modes = seed_from_tokens(file("seeds/examples/modes.tokens.json"), "");
    CHECK(modes.wrong.empty() && modes.seed == file("seeds/examples/modes.seed.json") && hard_to_see(read_seed(modes.seed).seed).empty());
    CHECK(has(modes.notes, "References are spelled otherwise") && has(modes.notes, "dark.accent is @color.background.brand.default [dark], by its name. That is a guess"));

    const auto of = [](const std::string &tokens, const std::string &names = "") { return seed_from_tokens(tokens, names); };
    // The names of a stylesheet: the logo has a colour of its own there, and the page is the body
    const auto named = [](const char *name, const char *hex) { return "\"" + std::string(name) + "\": {\"$type\": \"color\", \"$value\": \"" + hex + "\"}"; };
    const SeedFromTokens sheet = of("{" + named("brand", "#ff4f1f") + ", " + named("primary", "#3d9eff") + ", " + named("bg-body", "#151a20") + ", " + named("secondary", "#2b3542") + ", " + named("bg-elevated", "#222932") + "}");
    CHECK(sheet.wrong.empty() && has(sheet.notes, "accent is primary,") && has(sheet.notes, "page is bg-body,") && has(sheet.notes, "raised is bg-elevated,"));
    const std::string page = R"("page":{"$type":"color","$value":{"colorSpace":"srgb","components":[0,0,0]}},)";
    const auto accent = [&](const std::string &token) {
        const SeedFromTokens one = of("{" + page + "\"accent\":" + token + "}");
        const SeedRead read = read_seed(one.seed);
        return one.wrong.empty() && read.wrong.empty() ? colour_text(*read.seed.dark->accent) : one.wrong.empty() ? "" : one.wrong[0];
    };
    const auto in = [&](const char *space, const char *parts) { return accent(std::string(R"({"$type":"color","$value":{"colorSpace":")") + space + R"(","components":)" + parts + "}}"); };
    CHECK(in("srgb", "[1, 0, 1]") == "#FF00FF" && in("srgb-linear", "[1, 0, 1]") == "#FF00FF" && in("hsl", "[\"none\", 0, 100]") == "#FFFFFF" && in("hsl", "[300, 100, 50]") == "#FF00FF");
    // The same pink in others, as the colour module's own examples have it
    for (const std::string &pink : {in("hwb", "[300, 0, 0]"), in("lab", "[60.17, 93.54, -60.5]"), in("lch", "[60.17, 111.4, 327.11]"), in("oklab", "[0.701674, 0.274566, -0.169156]"), in("oklch", "[0.701674, 0.322491, 328.363]"), in("display-p3", "[0.92, 0.2, 0.97]"),
                                    in("xyz-d65", "[0.592894, 0.284848, 0.969638]")}) {
        uint32_t rgba = 0;
        CHECK(colour::parse(pink, rgba));
        const uint32_t rgb = colour::rgb_of(rgba);
        if ((rgb >> 16) < 252 || (rgb >> 8 & 255) > 8 || (rgb & 255) < 250) {
            printf("  %s\n", pink.c_str());
        }
        CHECK((rgb >> 16) >= 252 && (rgb >> 8 & 255) <= 8 && (rgb & 255) >= 250);
    }
    CHECK(has(of(R"({"a":{"$type":"color","$value":{"colorSpace":"rec2020","components":[1,0,1]}}})", R"({"a":"accent"})").wrong, "a is in rec2020, which this tool doesn't convert"));
    CHECK(accent(R"({"$type":"color","$value":{"colorSpace":"rec2020","components":[1,0,1],"hex":"#ff00aa"}})") == "#FF00AA");
    CHECK(accent(R"({"$type":"color","$value":"#ff00aa"})") == "#FF00AA");              // As older drafts had it
    CHECK(accent(R"({"$type":"color","$value":{"colorSpace":"srgb","components":[1,0,1],"alpha":0.5}})").find("dark.accent") != std::string::npos);      // A guess that doesn't fit is none
    CHECK(accent(R"({"$type":"color","$value":{"colorSpace":"srgb","components":[{"$ref":"#/page/$value/components/0"},1,0]}})") == "#00FF00");
    CHECK(accent(R"({"$ref":"#/other/$value"},"other":{"$type":"color","$value":"#010203"})") == "#010203");
    CHECK(accent(R"({"$value":"{a.b.c}"},"a":{"$type":"color","b":{"c":{"$value":"#010203"}}})") == "#010203");
    // Groups that inherit, and a group's own token
    CHECK(of("{" + page + R"("old":{"$type":"color","brand":{"$value":"#010203"},"text":{"$value":"#fefefe"}},"new":{"$extends":"{old}","text":{"$value":"#f0f0f0"}}})", R"({"new.brand":"accent","new.text":"dark.text"})").seed.find("#F0F0F0") != std::string::npos);
    CHECK(accent(R"({"$root":{"$type":"color","$value":"#010203"},"hover":{"$type":"color","$value":"#020304"}})") == "#010203");
    // Two forms by their names, and what is the same in both
    const SeedFromTokens both = of(R"({"$type":"color","dark":{"bg":{"$value":"#000"},"text":{"$value":"#eee"}},"light":{"bg":{"$value":"#fff"}},"primary":{"$value":"#777777"}})");
    CHECK(both.wrong.empty() && read_seed(both.seed).seed.dark->accent == 0x777777u && read_seed(both.seed).seed.light->accent == 0x777777u && read_seed(both.seed).seed.dark->text == 0xEEEEEEu && !read_seed(both.seed).seed.light->text);

    // A map names the token, and each mode of it goes to its form
    const auto moded = [](const char *light, const char *dark) { return std::string(R"({"$type":"color","$value":")") + light + R"(","$extensions":{"any":{"modes":{"light":")" + light + R"(","Very dark":")" + dark + R"(","High contrast":"#123456"}}}})"; };
    const SeedRead mapped = read_seed(of("{\"a\":" + moded("#fff", "#000") + ",\"b\":" + moded("#111", "#eee") + "}", R"({"a":"page","b":"accent"})").seed);
    CHECK(mapped.wrong.empty() && mapped.seed.dark->page == 0u && mapped.seed.dark->accent == 0xEEEEEEu && mapped.seed.light->page == 0xFFFFFFu && mapped.seed.light->accent == 0x111111u);

    about = "wrong tokens";
    const std::tuple<const char *, const char *, const char *> wrong[] = {
        {"{", "", "aren't JSON"},
        {"{}", "", "No colour was recognised"},
        {R"({"a":{"$value":"{b}"},"b":{"$value":"{c}"},"c":{"$value":"{a}"}})", "", "in a circle: a -> b -> c -> a"},
        {R"({"a":{"$extends":"{b}"},"b":{"$extends":"{a}"}})", "", "in a circle"},
        {R"({"a":{"c":{"$extends":"{a}"}}})", "", "in a circle"},
        {R"({"a":{"$extends":"{b}"}})", "", "extends b, which isn't there"},
        {R"({"a":{"$type":"color","$value":"#000","b":{}}})", "", "b can't be in it"},
        {R"({"a.b":{"$type":"color","$value":"#000"}})", "", "can't be the name"},
        {R"({"accent":{"$value":"{nowhere}"}})", "", "accent refers to nowhere"},
        {R"({"accent":{"$value":"#fff"}})", "", "has no $type"},
        {R"({"accent":{"$type":"dimension","$value":"{b}"},"b":{"$type":"color","$value":"#fff"}})", "", "refers to one of type color"},
        {R"({"a":{"$type":"dimension","$value":{"value":1,"unit":"em"}}})", R"({"a":"line"})", "a isn't a dimension"},
        {R"({"a":{"$type":"color","$value":"#fff"}})", R"({"a":"corners.cards"})", "which corners.cards can't be"},
        {R"({"a":{"$type":"color","$value":"#fff8"}})", R"({"a":"page"})", "seen through"},
        {R"({"a":{"$type":"color","$value":"#fff"}})", R"({"a":"pagee"})", "isn't in a seed"},
        {R"({"a":{"$type":"color","$value":"#fff"}})", R"({"b":"page"})", "b isn't a token of this file"},
        {R"({"a":{"$type":"color","$value":"#fff"}})", R"({"a":"page"})", "No token was recognised as light.accent"},
        {R"({"a":{"$type":"color","$value":"#fff"}})", "[]", "The map isn't"},
        {R"({"accent":{"$type":"color","$value":"{Sea Green}"},"sea-green":{"$value":"#fff"},"sea_green":{"$value":"#000"}})", "", "accent refers to Sea Green, which isn't a token"},     // Which of the two?
        {R"({"version":"2025.10","sets":{},"resolutionOrder":[]})", "", "This is a resolver"},
    };
    for (const auto &[file_text, names, words] : wrong) {
        const SeedFromTokens one = of(file_text, names);
        CHECK(one.seed.empty() && has(one.wrong, words));
    }
}

extern "C" const char *arxenal_skin_make(const char *seed, int force);
static void for_a_page()
{
    about = "what a page calls";
    const std::string seed = file("seeds/graphite.json");
    const JsonValue made = read_json(arxenal_skin_make(seed.c_str(), 0)).value;
    CHECK(made.find("file")->find("skins")->items.size() == 1 && write_json(made.find("file")->find("skins")->items[0]) == write_json(read_json(file("skins.json")).value.find("skins")->items[0]));
    std::string weak = seed;
    replace(weak, "#FFFFFF", "#111111");
    CHECK(read_json(arxenal_skin_make(weak.c_str(), 0)).value.find("file")->is(JsonValue::Kind::Null) && !read_json(arxenal_skin_make(weak.c_str(), 0)).value.find("unread")->items.empty());
    CHECK(read_json(arxenal_skin_make(weak.c_str(), 1)).value.find("file")->find("skins") && read_json(arxenal_skin_make(nullptr, 1)).value.find("wrong")->items.size() == 1);
}

int main(int count, char **arguments)
{
    if (count != 2) {
        fprintf(stderr, "test_skin <catalogue>\n");
        return 2;
    }
    catalogue = arguments[1];
    json();
    seeds_give_the_skins();
    files_of_skins();
    as_the_system_is();
    what_a_seed_leaves_out();
    what_cant_be_read();
    tokens();
    for_a_page();
    printf("%d checks of skins, %d failed\n", checks, failed);
    return failed != 0;
}
