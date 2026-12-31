#pragma once

#include <string>
#include <vector>
#include "arxenal/seed.hpp"

// W3C design tokens, by the Design Tokens Format Module 2025.10 and its Color Module: https://www.designtokens.org/TR/2025.10/

struct SeedFromTokens {
    std::string seed{};                     // As the file. Empty if something is wrong
    std::vector<std::string> wrong{};       // What a person has to change
    std::vector<std::string> notes{};       // What was guessed, rounded or left out
};
// `map` is a file too: { "<token>": "<name in a seed>", "$seed": { what no token can say } }. Empty: only by the names that are known
SeedFromTokens seed_from_tokens(const std::string &tokens, const std::string &map);
std::string tokens_of(const arx::Seed &seed);
