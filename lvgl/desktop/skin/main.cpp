// Skins of one's own, from a small file: README.md beside this
#include <cstdio>
#include <cstring>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <sstream>
#include "../../src/json_reader.hpp"
#include "make.hpp"
#include "tokens.hpp"

using namespace arx;

static constexpr const char *USAGE =
    "arxenal-skin make seed.json -o out/ [--force]              the whole skin, for all platforms\n"
    "arxenal-skin check seed.json                               says what can't be read, and writes nothing\n"
    "arxenal-skin from-tokens tokens.json [--map map.json] -o seed.json\n"
    "arxenal-skin to-tokens skin.json -o tokens.json            of a seed, or of what make wrote\n"
    "-o - writes to the terminal. In place of a file to read, - reads from it.\n"
    "Ends with 0 if all is well, 1 if something was refused, 2 if it was asked wrongly\n";

static bool read_file(const std::string &path, std::string &to)
{
    std::ostringstream all;
    if (path == "-") {
        all << std::cin.rdbuf();
    } else {
        std::error_code ignored;
        std::ifstream in(path, std::ios::binary);
        if (!in || std::filesystem::is_directory(path, ignored)) {
            fprintf(stderr, "%s can't be read. Is it there?\n", path.c_str());
            return false;
        }
        all << in.rdbuf();
    }
    to = all.str();
    return true;
}

static bool write_file(const std::string &path, const std::string &text)
{
    if (path == "-") {
        fputs(text.c_str(), stdout);
        return true;
    }
    std::ofstream out(path, std::ios::binary);
    out << text;
    out.close();
    if (!out) {
        fprintf(stderr, "%s can't be written. Is its directory there?\n", path.c_str());
        return false;
    }
    fprintf(stderr, "%s\n", path.c_str());
    return true;
}

static int refused(const std::string &path, const std::vector<std::string> &wrong)
{
    for (const std::string &one : wrong) {
        fprintf(stderr, "%s: %s\n", path.c_str(), one.c_str());
    }
    return 1;
}

static std::vector<std::string> words_of(const std::vector<HardToSee> &all)
{
    std::vector<std::string> words;
    for (const HardToSee &one : all) {
        words.push_back(one.words());
    }
    return words;
}

static int make_skin(const std::string &path, const Seed &seed, const std::string &out, bool force)
{
    const std::vector<HardToSee> unread = hard_to_see(seed);
    if (!unread.empty() && !force) {
        refused(path, words_of(unread));
        fprintf(stderr, "Nothing was written. Change the colours, or use --force to have it all the same\n");
        return 1;
    }
    const std::string file = skins_of(seed);
    if (out == "-") {
        return write_file(out, file) ? 0 : 1;
    }
    std::error_code failed;
    std::filesystem::create_directories(out, failed);
    if (failed) {
        fprintf(stderr, "%s can't be made: %s\n", out.c_str(), failed.message().c_str());
        return 1;
    }
    const std::string to = (std::filesystem::path(out) / seed.id).string();
    if (!write_file(to + ".json", file) || !write_file(to + ".about.json", about_file(seed))) {
        return 1;
    }
    if (!seed.font.empty()) {
        fprintf(stderr, "The skin names the font %s, and doesn't bring it. Each app has to, by its licence\n", seed.font.c_str());
    }
    for (const std::string &one : words_of(unread)) {
        fprintf(stderr, "Written by force. %s\n", one.c_str());
    }
    return 0;
}

// The seed of a seed, or of one or two skins that make wrote
static bool seed_from(const std::string &path, const std::string &text, Seed &seed)
{
    const JsonRead file = read_json(text);
    if (file.error.empty() && !file.value.find("skins") && !file.value.find("colors")) {
        SeedRead read = read_seed(text);
        seed = std::move(read.seed);
        return read.wrong.empty() || refused(path, read.wrong) == 0;
    }
    const LoadedSkins skins = load_skins(text);
    if (!skins) {
        return refused(path, {skins.error}) == 0;
    }
    const auto without = [](std::string id, const char *end) {
        const size_t at = id.rfind(end);
        return at != std::string::npos && at + strlen(end) == id.size() ? id.substr(0, at) : id;
    };
    seed = seed_of(skins.all[0].id(), skins.all[0].skin());
    if (skins.all.size() == 1) {
        return true;
    }
    const Skin other = skins.all[1].skin();
    const Seed second = seed_of(skins.all[1].id(), other);
    const std::string id = without(skins.all[0].id(), "_dark"), name = without(skins.all[0].skin().name, " (dark)");
    if (skins.all.size() > 2 || !seed.dark || !second.light || id != without(second.id, "_light")) {
        return refused(path, {"This has several skins that aren't the dark and the light form of one. Give a file with one skin"}) == 0;
    }
    seed.id = id;
    seed.name = name;
    seed.light = second.light;
    seed.quiet_line = seed.quiet_line || second.quiet_line;
    return true;
}

int main(int count, char **arguments)
{
    std::string verb, in, out, map;
    bool force = false;
    for (int i = 1; i < count; i++) {
        const std::string one = arguments[i];
        if (one == "--help" || one == "-h") {
            fputs(USAGE, stdout);
            return 0;
        }
        if (one == "--force") {
            force = true;
        } else if (one == "-o" || one == "--map") {
            if (i + 1 == count) {
                fprintf(stderr, "%s needs a path after it\n", one.c_str());
                return 2;
            }
            (one == "-o" ? out : map) = arguments[++i];
        } else if (one.size() > 1 && one[0] == '-') {
            fprintf(stderr, "There is no %s\n%s", one.c_str(), USAGE);
            return 2;
        } else if (verb.empty()) {
            verb = one;
        } else if (in.empty()) {
            in = one;
        } else {
            fprintf(stderr, "%s is one file too many\n%s", one.c_str(), USAGE);
            return 2;
        }
    }
    const bool checks = verb == "check", makes = verb == "make", reads = verb == "from-tokens", writes = verb == "to-tokens";
    if ((!checks && !makes && !reads && !writes) || in.empty() || (out.empty() != checks) || (force && !makes) || (!map.empty() && !reads)) {
        fputs(USAGE, stderr);
        return 2;
    }
    std::string text, names;
    if (!read_file(in, text) || (!map.empty() && !read_file(map, names))) {
        return 1;
    }
    if (reads) {
        const SeedFromTokens made = seed_from_tokens(text, names);
        for (const std::string &one : made.notes) {
            fprintf(stderr, "note: %s\n", one.c_str());
        }
        return made.wrong.empty() ? (write_file(out, made.seed) ? 0 : 1) : refused(in, made.wrong);
    }
    if (writes) {
        Seed seed;
        return seed_from(in, text, seed) && write_file(out, tokens_of(seed)) ? 0 : 1;
    }
    const SeedRead seed = read_seed(text);
    if (!seed.wrong.empty()) {
        return refused(in, seed.wrong);
    }
    if (makes) {
        return make_skin(in, seed.seed, out, force);
    }
    const std::vector<HardToSee> unread = hard_to_see(seed.seed);
    if (!unread.empty()) {
        return refused(in, words_of(unread));
    }
    printf("%s: everything can be read\n", in.c_str());
    return 0;
}
