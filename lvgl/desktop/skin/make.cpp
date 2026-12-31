#include "make.hpp"

#include "../../src/json_reader.hpp"
#include "arxenal/skin_json.hpp"

using namespace arx;

std::string skins_of(const Seed &seed)
{
    std::string by = "arxenal-skin make";
    const std::vector<HardToSee> unread = hard_to_see(seed);
    for (const HardToSee &one : unread) {
        by += (&one == &unread.front() ? " --force, though these are too weak: " : "; ") + one.words().substr(0, one.words().find(". "));
    }
    std::vector<std::string> skins;
    for (const bool dark : {true, false}) {
        if (dark ? seed.dark : seed.light) {
            Skin skin = skin_of(seed, dark);
            const std::string name = skin_name(seed, dark);
            skin.name = name.c_str();
            skins.push_back(to_json(skin_id(seed, dark), skin));
        }
    }
    return write_json(read_json(skins_file(by, skins)).value);
}

std::string about_file(const Seed &seed)
{
    JsonValue all = JsonValue::object(), font = JsonValue::object(), forms = JsonValue::object();
    if (!seed.font.empty()) {
        font.add("name", seed.font);
    }
    font.add("small", seed.font_small.value_or(TEXT_SIZES[0])).add("text", seed.font_text.value_or(TEXT_SIZES[1])).add("title", seed.font_title.value_or(TEXT_SIZES[2])).add("display", seed.font_display.value_or(TEXT_SIZES[3]));
    for (const bool dark : {true, false}) {
        if (dark ? seed.dark : seed.light) {
            forms.add(dark ? "dark" : "light", skin_id(seed, dark));
        }
    }
    all.add("v", 1).add("id", seed.id).add("name", seed.name).add("font", font).add("forms", forms);
    return write_json(all);
}
