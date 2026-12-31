#pragma once

#include <string>
#include "arxenal/seed.hpp"

// What `arxenal-skin make` writes of a seed that is as it should be
std::string skins_of(const arx::Seed &seed);        // As skins.json. If something in it can't be read, generated_by says what, and that it was forced
std::string about_file(const arx::Seed &seed);      // What skins.json has no place for: the font, and which skin is for which form
