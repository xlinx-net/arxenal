#include "tokens.hpp"

#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <deque>
#include <map>
#include <utility>
#include "../../src/json_reader.hpp"
#include "arxenal/colour_math.hpp"
#include "arxenal/skin_json.hpp"

using namespace arx;
using Is = JsonValue::Kind;

// What no type of the format can say, such as a shape, is here. arxenal.net is the kit's own domain
static constexpr const char *EXTENSION = "net.arxenal.seed";

static std::string joined(const std::vector<std::string> &all, const char *with)
{
    std::string text;
    for (const std::string &one : all) {
        text += (text.empty() ? "" : with) + one;
    }
    return text;
}

static std::vector<std::string> split(const std::string &text, char at)
{
    std::vector<std::string> all(1);
    for (const char letter : text) {
        if (letter == at) {
            all.emplace_back();
        } else {
            all.back() += letter;
        }
    }
    return all;
}

// --- Colours in other spaces --------------------------------------------------------------------------------------

struct Vec {
    double x, y, z;
};

static Vec times(const double (&m)[9], Vec v)
{
    return {m[0] * v.x + m[1] * v.y + m[2] * v.z, m[3] * v.x + m[4] * v.y + m[5] * v.z, m[6] * v.x + m[7] * v.y + m[8] * v.z};
}

static double curved(double part)
{
    const double size = std::fabs(part), value = size <= 0.0031308 ? 12.92 * size : 1.055 * std::pow(size, 1 / 2.4) - 0.055;
    return part < 0 ? -value : value;
}

static double straight(double part)
{
    const double size = std::fabs(part), value = size <= 0.04045 ? size / 12.92 : std::pow((size + 0.055) / 1.055, 2.4);
    return part < 0 ? -value : value;
}

static uint32_t rgb_of(Vec v, bool &clipped)
{
    uint32_t rgb = 0;
    for (const double part : {v.x, v.y, v.z}) {
        clipped = clipped || part < -0.002 || part > 1.002;
        rgb = rgb << 8 | static_cast<uint32_t>(std::lround(std::clamp(part, 0.0, 1.0) * 255));
    }
    return rgb;
}

// The matrices are those of CSS Color 4, which the format's colour module goes by
static Vec from_xyz(Vec xyz)
{
    static const double M[9] = {3.2409699419045226, -1.537383177570094, -0.4986107602930034, -0.9692436362808796, 1.8759675015077202, 0.04155505740717559, 0.05563007969699366, -0.20397695888897652, 1.0569715142428786};
    const Vec v = times(M, xyz);
    return {curved(v.x), curved(v.y), curved(v.z)};
}

static Vec from_xyz_d50(Vec xyz)
{
    static const double M[9] = {0.955473421488075, -0.02309845494876471, 0.06325924320057072, -0.0283697093338637, 1.0099953980813041, 0.021041441191917323, 0.012314014864481998, -0.020507649298898964, 1.330365926242124};
    return from_xyz(times(M, xyz));
}

static Vec from_lab(Vec lab)
{
    const double fy = (lab.x + 16) / 116, fx = fy + lab.y / 500, fz = fy - lab.z / 200;
    const auto back = [](double f) { return f * f * f > 216.0 / 24389 ? f * f * f : (116 * f - 16) * 27 / 24389; };
    return from_xyz_d50({back(fx) * 0.3457 / 0.3585, back(fy), back(fz) * (1.0 - 0.3457 - 0.3585) / 0.3585});
}

static Vec from_oklab(Vec lab)
{
    const auto cube = [](double x) { return x * x * x; };
    const double l = cube(lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z), m = cube(lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z), s = cube(lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z);
    return {curved(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), curved(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), curved(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)};
}

static Vec from_hue(Vec lch)            // Lightness, chroma and hue as two axes
{
    const double hue = lch.z * 3.14159265358979323846 / 180;
    return {lch.x, lch.y * std::cos(hue), lch.y * std::sin(hue)};
}

// False if this space isn't known here
static bool to_rgb(const std::string &space, Vec v, uint32_t &rgb, bool &clipped)
{
    if (space == "hsl") {
        rgb = colour::from_hsl({static_cast<float>(v.x), static_cast<float>(v.y / 100), static_cast<float>(v.z / 100)});
        return true;
    }
    if (space == "hwb") {
        const double white = v.y / 100, black = v.z / 100, sum = white + black;
        const double value = sum > 1 ? white / sum : 1 - black, grey = sum > 1 ? value : white;
        rgb = colour::from_hsv({static_cast<float>(v.x), static_cast<float>(value > 0 ? 1 - grey / value : 0), static_cast<float>(value)});
        return true;
    }
    Vec out{};
    if (space == "srgb") {
        out = v;
    } else if (space == "srgb-linear") {
        out = {curved(v.x), curved(v.y), curved(v.z)};
    } else if (space == "display-p3") {
        static const double M[9] = {0.4865709486482162, 0.26566769316909306, 0.1982172852343625, 0.2289745640697488, 0.6917385218365064, 0.079286914093745, 0, 0.04511338185890264, 1.043944368900976};
        out = from_xyz(times(M, {straight(v.x), straight(v.y), straight(v.z)}));
    } else if (space == "lab" || space == "lch") {
        out = from_lab(space == "lab" ? v : from_hue(v));
    } else if (space == "oklab" || space == "oklch") {
        out = from_oklab(space == "oklab" ? v : from_hue(v));
    } else if (space == "xyz-d65") {
        out = from_xyz(v);
    } else if (space == "xyz-d50") {
        out = from_xyz_d50(v);
    } else {
        return false;
    }
    rgb = rgb_of(out, clipped);
    return true;
}

// "Color/onSurface_2" as "color on surface 2"
static std::string plain_words(const std::string &name)
{
    std::string words;
    char before = 0;
    for (const char letter : name) {
        const bool capital = letter >= 'A' && letter <= 'Z', small = letter >= 'a' && letter <= 'z', digit = letter >= '0' && letter <= '9';
        if (((!capital && !small && !digit) || (capital && before >= 'a' && before <= 'z')) && !words.empty() && words.back() != ' ') {
            words += ' ';
        }
        if (capital || small || digit) {
            words += capital ? static_cast<char>(letter - 'A' + 'a') : letter;
        }
        before = letter;
    }
    return words;
}

// --- A file of tokens ---------------------------------------------------------------------------------------------

struct Token {
    std::string path;                   // "color.background"
    const JsonValue *node;
    std::string type;                   // Its own, or that of a group around it
    bool own_type;
    std::string form = {};              // "dark" or "light", if it is the value that its token has in such a mode
};

static std::string in_form(const std::string &path, const std::string &form) { return path + " [" + form + "]"; }

class TokenFile {
public:
    std::vector<std::string> wrong, notes;

    bool read(const std::string &text)
    {
        const JsonRead file = read_json(text);
        if (!file.error.empty()) {
            return fail("The tokens aren't JSON. " + file.error);
        }
        if (!file.value.is(Is::Object)) {
            return fail("A file of tokens is an object");
        }
        if (file.value.find("resolutionOrder") && file.value.find("version")) {
            return fail("This is a resolver: it says which files of tokens go together, and has none itself. Give one of those");
        }
        _raw = file.value;
        _all = expanded(_raw, "", {});
        collect(_all, "", "");
        // The format asks for all circles, also of those that nobody uses here
        for (const Token &one : _tokens) {
            JsonValue value;
            std::string type;
            if (std::find(_circles.begin(), _circles.end(), one.path) == _circles.end()) {
                _quiet = true;
                get(one.path, value, type, {});
                _quiet = false;
            }
        }
        return wrong.empty();
    }

    const std::vector<Token> &tokens() const { return _tokens; }
    const JsonValue &all() const { return _all; }

    // The value behind all references, and its type
    bool value_of(const std::string &path, JsonValue &value, std::string &type) { return get(path, value, type, {}); }

private:
    using Path = std::vector<std::string>;

    bool fail(const std::string &words)
    {
        if (!_quiet && std::find(wrong.begin(), wrong.end(), words) == wrong.end()) {
            wrong.push_back(words);
        }
        return false;
    }

    bool circle(Path stack, const std::string &again)
    {
        stack.erase(stack.begin(), std::find(stack.begin(), stack.end(), again));
        _circles.insert(_circles.end(), stack.begin(), stack.end());
        stack.push_back(again);
        const bool quiet = std::exchange(_quiet, false);
        fail("These go around in a circle: " + joined(stack, " -> "));
        _quiet = quiet;
        return false;
    }

    static bool is_token(const JsonValue &node) { return node.find("$value"); }

    // "{a.b}" or "#/a/b" as "a.b". Of the second also what is within a value: "a.b.$value.components.0" as segments
    static bool segments(const std::string &reference, Path &to)
    {
        to.clear();
        if (reference.size() > 2 && reference.front() == '{' && reference.back() == '}') {
            to = split(reference.substr(1, reference.size() - 2), '.');
        } else if (reference.compare(0, 2, "#/") == 0) {
            to = split(reference.substr(2), '/');
            for (std::string &one : to) {
                for (const auto &[from, letter] : {std::pair<const char *, const char *>{"~1", "/"}, {"~0", "~"}}) {
                    for (size_t at = one.find(from); at != std::string::npos; at = one.find(from, at + 1)) {
                        one.replace(at, 2, letter);
                    }
                }
            }
        }
        return !to.empty() && std::none_of(to.begin(), to.end(), [](const std::string &one) { return one.empty(); });
    }

    static bool is_reference(const JsonValue &value) { return value.is(Is::Text) && !value.text.empty() && value.text.front() == '{'; }

    static JsonValue merged(JsonValue base, const JsonValue &local)
    {
        for (const auto &[name, value] : local.members) {
            JsonValue *there = base.find(name);
            if (there && name[0] != '$' && there->is(Is::Object) && value.is(Is::Object) && !is_token(*there) && !is_token(value)) {
                *there = merged(*there, value);
            } else {
                base.at(name) = value;
            }
        }
        return base;
    }

    // With what groups inherit by $extends, or by $ref, which is the same for them
    JsonValue expanded(const JsonValue &node, const std::string &path, Path stack)
    {
        if (is_token(node)) {
            return node;
        }
        JsonValue all = node;
        const JsonValue *from = node.find("$extends") ? node.find("$extends") : node.find("$ref");
        if (from) {
            Path way;
            const JsonValue *target = &_raw;
            if (!from->is(Is::Text) || !segments(from->text, way)) {
                fail(path + ": \"" + from->text + "\" isn't a reference. Write {group} or #/group");
                return JsonValue::object();
            }
            for (size_t i = 0; target && i < way.size(); i++) {
                target = target->find(way[i]);
            }
            const std::string name = joined(way, ".");
            const bool value = std::find(way.begin(), way.end(), "$value") != way.end();
            if (!node.find("$extends") && (value || !target || !target->is(Is::Object) || is_token(*target) || target->find("$ref"))) {
                return node;            // A token that is a reference as a whole
            }
            if (!target || !target->is(Is::Object) || is_token(*target)) {
                fail(path + " extends " + name + ", " + (target ? "which isn't a group" : "which isn't there"));
                return JsonValue::object();
            }
            stack.push_back(path);
            if (std::find(stack.begin(), stack.end(), name) != stack.end()) {
                circle(stack, name);
                return JsonValue::object();
            }
            if (path.compare(0, name.size() + 1, name + ".") == 0) {
                fail(path + " extends " + name + ", which it is in itself. That goes around in a circle");
                return JsonValue::object();
            }
            JsonValue local = node;
            local.members.erase(std::remove_if(local.members.begin(), local.members.end(), [](const auto &one) { return one.first == "$extends" || one.first == "$ref"; }), local.members.end());
            all = merged(expanded(*target, name, stack), local);
        }
        for (auto &[name, value] : all.members) {
            if (value.is(Is::Object) && (name[0] != '$' || name == "$root")) {
                value = expanded(value, path + (path.empty() ? "" : ".") + name, stack);
            }
        }
        return all;
    }

    void collect(const JsonValue &group, const std::string &path, const std::string &type)
    {
        const JsonValue *own = group.find("$type");
        const std::string here = own && own->is(Is::Text) ? own->text : type;
        for (const auto &[name, node] : group.members) {
            if (name.empty() || (name[0] == '$' && name != "$root")) {
                continue;
            }
            const std::string where = path + (path.empty() ? "" : ".") + name;
            if (name.find_first_of(".{}") != std::string::npos) {
                fail("\"" + name + "\" can't be the name of a token or a group: . { and } are for references. Rename it");
                continue;
            }
            if (!node.is(Is::Object)) {
                fail(where + " has to be a token or a group, and is " + node.what());
                continue;
            }
            if (!is_token(node) && !node.find("$ref")) {
                collect(node, where, here);
                continue;
            }
            for (const auto &member : node.members) {
                if (member.first.empty() || member.first[0] != '$') {
                    fail(where + " has a $value, so it is a token, and " + member.first + " can't be in it. A group's own token is called $root");
                }
            }
            const JsonValue *kind = node.find("$type");
            const Token one = {where, &node, kind && kind->is(Is::Text) ? kind->text : here, kind != nullptr};
            _tokens.push_back(one);
            add_modes(one);
        }
    }

    // The format has no modes. What writes one file for all of them puts them into an extension: "$extensions": { "<whose>": { "modes": { "Dark": value } } }.
    // Each that is dark or light by its name is a token besides
    void add_modes(const Token &of)
    {
        const JsonValue *extensions = of.node->find("$extensions");
        for (const auto &whose : extensions ? extensions->members : JsonValue().members) {
            const JsonValue *modes = whose.second.find("modes");
            for (const auto &[name, value] : modes ? modes->members : JsonValue().members) {
                const std::string words = " " + plain_words(name) + " ";
                const bool dark = words.find(" dark ") != std::string::npos, light = words.find(" light ") != std::string::npos;
                const std::string form = dark ? "dark" : "light";
                if (dark == light || token(in_form(of.path, form))) {
                    continue;
                }
                _modes.push_back(JsonValue::object().add("$value", value));
                _tokens.push_back({in_form(of.path, form), &_modes.back(), of.type, of.own_type, form});
            }
        }
    }

    const Token *token(const std::string &path) const
    {
        const auto at = std::find_if(_tokens.begin(), _tokens.end(), [&](const Token &one) { return one.path == path; });
        return at == _tokens.end() ? nullptr : &*at;
    }

    // What a reference means. Some tools write it with the names that people see, and the tokens with others: {Gray.900} for gray.900, {Scale 10} for scale-10
    std::string meant(const std::string &path)
    {
        if (token(path)) {
            return path;
        }
        const Token *found = nullptr;
        for (const Token &one : _tokens) {
            if (one.form.empty() && one.path.size() == path.size() && same_path(one.path, path)) {
                if (found) {
                    return path;        // Two could be meant, so neither is
                }
                found = &one;
            }
        }
        if (!found) {
            return path;
        }
        if (!std::exchange(_told, true)) {
            notes.push_back("References are spelled otherwise than the tokens, such as " + path + " for " + found->path + ". Capitals, spaces, - and _ were read as the same");
        }
        return found->path;
    }

    static bool same_path(const std::string &a, const std::string &b)
    {
        const auto as = [](char one) { return one == ' ' || one == '-' || one == '_' ? '-' : one >= 'A' && one <= 'Z' ? static_cast<char>(one - 'A' + 'a') : one; };
        return std::equal(a.begin(), a.end(), b.begin(), b.end(), [&](char x, char y) { return as(x) == as(y); });
    }

    bool get(const std::string &path, JsonValue &value, std::string &type, Path stack)
    {
        const Token *one = token(path);
        if (!one) {
            return fail((stack.empty() ? std::string() : stack.back() + " refers to ") + path + (stack.empty() ? " isn't a token of this file" : ", which isn't a token of this file"));
        }
        if (std::find(stack.begin(), stack.end(), path) != stack.end()) {
            return circle(stack, path);
        }
        stack.push_back(path);
        const JsonValue *given = one->node->find("$value");
        std::string of_target;
        bool refers = false;
        if (!given) {
            refers = true;
            if (!pointed(one->node->find("$ref")->text, value, of_target, stack)) {
                return false;
            }
        } else if (is_reference(*given)) {
            Path way;
            if (!segments(given->text, way)) {
                return fail(path + ": \"" + given->text + "\" isn't a reference. Write {group.token}");
            }
            refers = true;
            const std::string target = meant(joined(way, "."));
            const bool in_mode = !one->form.empty() && token(in_form(target, one->form));
            if (!get(in_mode ? in_form(target, one->form) : target, value, of_target, stack)) {
                return false;
            }
        } else {
            value = *given;
            if (!filled_in(value, stack)) {
                return false;
            }
        }
        type = one->own_type || !refers || of_target.empty() ? one->type : of_target;
        if (type.empty()) {
            return fail(path + " has no $type, and neither has a group around it");
        }
        if (one->own_type && !of_target.empty() && of_target != type) {
            return fail(path + " is of type " + type + ", and refers to one of type " + of_target);
        }
        return true;
    }

    // A place anywhere in the file
    bool pointed(const std::string &pointer, JsonValue &value, std::string &type, const Path &stack)
    {
        Path way;
        if (pointer.empty() || pointer[0] != '#' || !segments(pointer, way)) {
            return fail(stack.back() + ": \"" + pointer + "\" isn't a pointer. Write #/group/token/$value");
        }
        std::string path;
        const JsonValue *node = &_all;
        size_t i = 0;
        for (; node && i < way.size() && !is_token(*node) && !node->find("$ref"); i++) {
            node = node->find(way[i]);
            path += (path.empty() ? "" : ".") + way[i];
        }
        if (!node || !token(path)) {
            return fail(stack.back() + " refers to " + pointer + ", which isn't there");
        }
        if (i < way.size() && way[i] != "$value") {
            return fail(stack.back() + " refers to " + pointer + ", and only what is in $value can be used");
        }
        if (!get(path, value, type, stack)) {
            return false;
        }
        for (i++; i < way.size(); i++) {
            type.clear();               // Only a part of it
            const JsonValue *next = value.find(way[i]);
            if (value.is(Is::List) && way[i].find_first_not_of("0123456789") == std::string::npos && way[i].size() < 5) {
                const size_t at = std::stoul(way[i]);
                next = at < value.items.size() ? &value.items[at] : nullptr;
            }
            if (!next) {
                return fail(stack.back() + " refers to " + pointer + ", which isn't there");
            }
            value = JsonValue(*next);
        }
        return true;
    }

    // References within a value
    bool filled_in(JsonValue &value, const Path &stack)
    {
        if (const JsonValue *pointer = value.find("$ref")) {
            JsonValue is;
            std::string type;
            if (!pointer->is(Is::Text) || !pointed(pointer->text, is, type, stack)) {
                return pointer->is(Is::Text) ? false : fail(stack.back() + ": a $ref has to be a text");
            }
            value = std::move(is);
            return true;
        }
        for (auto &member : value.members) {
            if (!filled_in(member.second, stack)) {
                return false;
            }
        }
        for (JsonValue &item : value.items) {
            if (!filled_in(item, stack)) {
                return false;
            }
        }
        return true;
    }

    JsonValue _raw, _all;
    std::vector<Token> _tokens;
    std::deque<JsonValue> _modes;       // What the tokens of a mode point to, so it stays where it is
    Path _circles;
    bool _quiet = false, _told = false;
};

// --- Values that a seed can use -----------------------------------------------------------------------------------

// Says in `why` what is wrong with it, or in `note` what became of it
static bool read_color(const JsonValue &value, uint32_t &rgb, std::string &why, std::string &note)
{
    const auto hex = [&](const JsonValue &text) {
        uint32_t rgba = 0;
        if (!text.is(Is::Text) || !colour::parse(text.text, rgba)) {
            return false;
        }
        rgb = colour::rgb_of(rgba);
        if (colour::alpha_of(rgba) != 255) {
            why = "can be seen through, and the colours of a skin can't. Give the colour that is seen in the end";
        }
        return true;
    };
    if (value.is(Is::Text)) {           // As drafts before 2025.10 had it
        note = "is a text, as in older drafts of the format. That was read, but 2025.10 has an object with colorSpace and components";
        if (!hex(value)) {
            why = "is \"" + value.text + "\", which isn't a colour";
        }
        return why.empty();
    }
    const JsonValue *space = value.find("colorSpace"), *parts = value.find("components"), *alpha = value.find("alpha"), *fallback = value.find("hex");
    if (!space || !space->is(Is::Text) || !parts || !parts->is(Is::List) || parts->items.size() != 3) {
        why = "needs a colorSpace and three components";
        return false;
    }
    if (alpha && !(alpha->is(Is::Number) && alpha->number >= 1)) {
        why = "can be seen through, and the colours of a skin can't. Give the colour that is seen in the end";
        return false;
    }
    double v[3] = {};
    for (size_t i = 0; i < 3; i++) {
        const JsonValue &part = parts->items[i];
        if (!part.is(Is::Number) && !(part.is(Is::Text) && part.text == "none")) {
            why = "has a component that is neither a number nor \"none\"";
            return false;
        }
        v[i] = part.is(Is::Number) ? part.number : 0;
    }
    bool clipped = false;
    if (to_rgb(space->text, {v[0], v[1], v[2]}, rgb, clipped)) {
        if (clipped) {
            note = "is outside of what sRGB can show. The nearest of each part was taken";
        }
        return true;
    }
    if (fallback && hex(*fallback) && why.empty()) {
        note = "is in " + space->text + ", which this tool doesn't convert. Its hex was taken";
        return true;
    }
    why = "is in " + space->text + ", which this tool doesn't convert, and has no hex to take instead";
    return false;
}

// { "value": 1, "unit": "px" }, or "1px" as older drafts had it, or a plain number
static bool read_measure(const JsonValue &value, const std::string &type, double &number, std::string &why, std::string &note)
{
    const JsonValue *amount = value.find("value"), *unit = value.find("unit");
    std::string in = unit && unit->is(Is::Text) ? unit->text : "";
    if (value.is(Is::Number) && type == "number") {
        number = value.number;
        return true;
    }
    if (value.is(Is::Text)) {
        char *end = nullptr;
        number = strtod(value.text.c_str(), &end);
        in = end;
        note = "is a text, as in older drafts of the format. 2025.10 has an object with value and unit";
        if (end == value.text.c_str()) {
            in = "?";
        }
    } else if (amount && amount->is(Is::Number)) {
        number = amount->number;
    } else {
        in = "?";
    }
    if (type == "dimension" && (in == "px" || in == "rem")) {
        if (in == "rem") {
            number *= 16;
            note = "is in rem, which was taken as 16 pixels";
        }
        return true;
    }
    if (type == "duration" && (in == "ms" || in == "s")) {
        number *= in == "s" ? 1000 : 1;
        return true;
    }
    why = "isn't a " + type + " with a value and a unit";
    return false;
}

// --- Names --------------------------------------------------------------------------------------------------------

// A guess at what people call these: the names of Figma files and of a few large systems that are widely copied. In each list the best
// comes first. Before comparing, words that say nothing here are left out: said()
struct Guess {
    const char *seed;
    std::vector<const char *> names;
};
static const std::vector<Guess> &guesses()
{
    static const std::vector<Guess> all = {
        {"page", {"page", "background page", "bg page", "surface page", "background", "bg", "background primary", "bg primary", "canvas", "background canvas", "background app", "background base", "body", "background body", "bg body"}},
        {"card", {"card", "background card", "bg card", "surface card", "surface", "background surface", "bg surface", "background secondary", "bg secondary", "surface primary", "surface container"}},
        {"raised", {"raised", "background raised", "bg raised", "surface raised", "elevated", "background elevated", "bg elevated", "surface elevated", "background tertiary", "bg tertiary", "surface secondary", "surface container high", "secondary"}},
        {"text", {"text", "text primary", "foreground", "fg", "foreground primary", "content primary", "on background", "on surface"}},
        // Where there is a brand and a primary, the brand is the logo's and the primary what can be done
        {"accent", {"accent", "primary", "brand primary", "accent primary", "action primary", "background brand", "interactive", "interactive primary", "brand"}},
        {"danger", {"danger", "error", "destructive", "critical", "negative", "status error", "status danger", "feedback error", "feedback danger", "background danger"}},
        {"good", {"good", "success", "positive", "status success", "feedback success", "background success", "background positive"}},
        {"warning", {"warning", "caution", "attention", "status warning", "feedback warning", "background warning"}},
        {"muted", {"text secondary", "text muted", "text subtle", "muted foreground", "foreground muted", "fg muted", "foreground secondary", "content secondary", "on surface variant", "muted"}},
        {"line", {"line", "border", "border primary", "outline", "divider", "stroke", "border subtle"}},
        {"focus", {"focus", "focus ring", "border focus", "ring", "outline focus"}},
        {"on_accent", {"on accent", "on primary", "on brand", "text on accent", "text on primary", "text on brand", "text brand on brand", "primary foreground", "accent foreground"}},
        {"on_danger", {"on danger", "on error", "text on danger", "text on error", "text danger on danger", "destructive foreground"}},
        {"on_good", {"on good", "on success", "text on success", "text positive on positive", "text success on success", "success foreground"}},
        {"on_warning", {"on warning", "text on warning", "text warning on warning", "warning foreground"}},
        {"corners.cards", {"radius card", "corner radius card", "border radius card", "radius large", "radius lg", "radius", "corner radius", "border radius"}},
        {"corners.controls", {"radius control", "radius button", "corner radius button", "border radius button", "radius full"}},
        {"line", {"border width", "stroke width", "width border", "line width"}},
        {"font.name", {"font family", "font family body", "font family sans", "font body", "font sans", "typeface", "typeface primary", "typography body font family"}},
        {"font.small", {"font size small", "font size sm", "font size caption", "typography body size small"}},
        {"font.text", {"font size", "font size body", "font size medium", "font size md", "font size text", "typography body size medium"}},
        {"font.title", {"font size title", "font size heading", "font size large", "font size lg", "typography heading size base"}},
        {"font.display", {"font size display"}},
    };
    return all;
}

// "Color/Background/Default" in a mode is "background", and the mode
static std::string said(const std::string &path, std::string &form)
{
    form.clear();
    static const std::vector<std::string> nothing = {"color", "colors", "colour", "colours", "semantic", "default", "theme", "themes", "tokens", "token", "base", "root", "sys", "ui", "mode", "alias", "aliases", "variables"};
    std::vector<std::string> left;
    for (const std::string &word : split(plain_words(path), ' ')) {
        if (word == "dark" || word == "light") {
            form = word;
        } else if (!word.empty() && std::find(nothing.begin(), nothing.end(), word) == nothing.end()) {
            left.push_back(word);
        }
    }
    return joined(left, " ");
}

static const SeedNumberName *number_named(const std::string &name)
{
    for (const SeedNumberName &one : seed_numbers()) {
        if (name == one.name) {
            return &one;
        }
    }
    return nullptr;
}

static bool is_color_name(const std::string &name)
{
    return std::any_of(seed_colors().begin(), seed_colors().end(), [&](const SeedColorName &one) { return name == one.name; });
}

static JsonValue &place(JsonValue &in, const std::string &path)
{
    JsonValue *at = &in;
    for (const std::string &name : split(path, '.')) {
        at->kind = Is::Object;
        at = &at->at(name);
    }
    return *at;
}

// --- In -----------------------------------------------------------------------------------------------------------

class FromTokens {
public:
    SeedFromTokens read(const std::string &tokens, const std::string &map)
    {
        if (!_file.read(tokens)) {
            return done(true);
        }
        JsonValue names = JsonValue::object();
        if (!map.empty()) {
            const JsonRead given = read_json(map);
            if (!given.error.empty() || !given.value.is(Is::Object)) {
                _file.wrong.push_back("The map isn't a JSON object. " + given.error);
                return done(true);
            }
            names = given.value;
        }
        _seed = JsonValue::object();
        const bool ours = own_tokens();
        for (const auto &[token, name] : names.members) {
            if (token == "$seed") {
                add_all(_seed, name);
            } else if (!name.is(Is::Text)) {
                _file.wrong.push_back("The map says that " + token + " is " + name.what() + ". It has to be a name in a seed, such as \"dark.page\"");
            } else {
                by_map(token, name.text);
            }
        }
        if (!ours) {
            guess();
        }
        settle_forms();
        return done(false);
    }

private:
    SeedFromTokens done(bool early)
    {
        SeedFromTokens out;
        if (!early && _file.wrong.empty()) {
            prune(_seed);
            _seed.at("v") = 1;
            for (const auto &[name, value] : {std::pair<const char *, const char *>{"id", "mine"}, {"name", "Mine"}}) {
                if (!_seed.find(name)) {
                    _seed.add(name, value);
                    _file.notes.push_back(std::string("No token can say the ") + name + " of a skin. It is \"" + value + "\" now: change it, or put it into $seed of the map");
                }
            }
            for (const char *form : {"dark", "light"}) {
                const JsonValue *colors = _seed.find(form);
                for (const char *needed : {"page", "accent"}) {
                    if (colors && !colors->find(needed)) {
                        _file.wrong.push_back("No token was recognised as " + std::string(form) + "." + needed + ". Say which it is in a map: { \"" + example() + "\": \"" + form + "." + needed + "\" }");
                    }
                }
            }
            if (!_seed.find("dark") && !_seed.find("light")) {
                _file.wrong.push_back("No colour was recognised. Say in a map which token is what: { \"" + example() + "\": \"dark.page\" }");
            }
            if (_file.wrong.empty()) {
                const SeedRead read = read_seed(write_json(_seed));
                _file.wrong = read.wrong;
                out.seed = read.wrong.empty() ? to_json(read.seed) : "";
            }
        }
        out.wrong = _file.wrong;
        out.notes = _file.notes;
        return out;
    }

    std::string example() const { return _file.tokens().empty() ? "color.background" : _file.tokens().front().path; }

    // Places that were looked at, and stayed empty
    static void prune(JsonValue &in)
    {
        for (auto &member : in.members) {
            prune(member.second);
        }
        in.members.erase(std::remove_if(in.members.begin(), in.members.end(), [](const auto &one) { return one.second.is(Is::Null); }), in.members.end());
    }

    static void add_all(JsonValue &to, const JsonValue &from)
    {
        to.kind = Is::Object;
        for (const auto &[name, value] : from.members) {
            if (value.is(Is::Object)) {
                add_all(to.at(name), value);
            } else {
                to.at(name) = value;
            }
        }
    }

    // What tokens_of() wrote is known exactly
    bool own_tokens()
    {
        const JsonValue *group = _file.all().find("seed"), *extensions = group ? group->find("$extensions") : nullptr;
        const JsonValue *said = extensions ? extensions->find(EXTENSION) : nullptr;
        if (!said) {
            return false;
        }
        add_all(_seed, *said);
        for (const Token &one : _file.tokens()) {
            if (one.path.compare(0, 5, "seed.") == 0) {
                const std::string name = one.path.substr(5);
                const size_t dot = name.find('.');
                const std::string form = name.substr(0, dot == std::string::npos ? 0 : dot);
                if ((form == "dark" || form == "light") ? is_color_name(name.substr(dot + 1)) : name == "font.name" || number_named(name)) {
                    take(one.path, name, false);
                } else {
                    _file.wrong.push_back(one.path + " isn't a part of a seed");
                }
            }
        }
        return true;
    }

    void by_map(const std::string &token, const std::string &name)
    {
        const size_t dot = name.find('.');
        const std::string form = name.substr(0, dot == std::string::npos ? 0 : dot), rest = form == "dark" || form == "light" ? name.substr(dot + 1) : name;
        const bool color = is_color_name(rest), other = rest == name && (name == "font.name" || number_named(name));
        if (!color && !other) {
            std::vector<std::string> all;
            for (const SeedColorName &one : seed_colors()) {
                all.push_back(one.name);
            }
            for (const SeedNumberName &one : seed_numbers()) {
                all.push_back(one.name);
            }
            _file.wrong.push_back("The map has \"" + name + "\" for " + token + ", which isn't in a seed. There are " + joined(all, ", ") + " and font.name. Colours can have dark. or light. before them");
            return;
        }
        take(token, name, false);
        // One that has a value for each form is both
        for (const Token &one : _file.tokens()) {
            if (color && form.empty() && !one.form.empty() && one.path == in_form(token, one.form)) {
                take(one.path, one.form + "." + name, false);
            }
        }
    }

    void guess()
    {
        for (const Guess &one : guesses()) {
            std::map<std::string, std::string> found;           // By form
            const bool color = is_color_name(one.seed);
            for (const char *name : one.names) {
                for (const Token &token : _file.tokens()) {
                    JsonValue value;
                    std::string type, form;
                    if (said(token.path, form) != name || found.count(form) || !_file.value_of(token.path, value, type)) {
                        continue;
                    }
                    const bool a_color = type == "color", fits = one.seed == std::string("line") ? true : color == a_color;
                    if (!fits || (std::string(one.seed) == "font.name") != (type == "fontFamily")) {
                        continue;
                    }
                    // "line" is a colour and a width, and the two have other names
                    if (one.seed == std::string("line") && (std::string(one.names.front()) == "line") != a_color) {
                        continue;
                    }
                    found[form] = token.path;
                }
            }
            if (found.count("dark") && found.count("light")) {
                found.erase("");            // It is one of the two
            }
            for (const auto &[form, path] : found) {
                const bool width = one.seed == std::string("line") && std::string(one.names.front()) != "line";
                const std::string name = (color && !width && !form.empty() ? form + "." : "") + one.seed;
                take(path, name, true);
            }
        }
    }

    // One token as one name of a seed. What is there already, by the map, stays before a guess
    void take(const std::string &token, const std::string &name, bool guessed)
    {
        JsonValue value;
        std::string type, why, note;
        if (!_file.value_of(token, value, type)) {
            return;
        }
        const size_t dot = name.find('.');
        const std::string form = name.substr(0, dot == std::string::npos ? 0 : dot);
        const bool formed = form == "dark" || form == "light", color = type == "color" && is_color_name(formed ? name.substr(dot + 1) : name);
        JsonValue *there = color ? &place(_forms, (formed ? form : "any") + "." + (formed ? name.substr(dot + 1) : name)) : &place(_seed, name);
        if (guessed && !there->is(Is::Null)) {
            return;
        }
        if (color) {
            uint32_t rgb = 0;
            if (read_color(value, rgb, why, note)) {
                *there = colour_text(rgb);
            }
        } else if (name == "font.name") {
            const JsonValue *first = value.is(Is::List) && !value.items.empty() ? &value.items.front() : &value;
            if (type != "fontFamily" || !first->is(Is::Text)) {
                why = "is of type " + type + ", and has to be a fontFamily";
            } else {
                *there = first->text;
                note = value.items.size() > 1 ? "has more than one font. The first was taken" : "";
            }
        } else if (const SeedNumberName *number = number_named(name); number && (type == "number" || type == "dimension" || type == "duration")) {
            double is = 0;
            const bool time = number->unit == SeedNumberName::Unit::Milliseconds;
            if (type != "number" && time != (type == "duration")) {
                why = "is of type " + type + ", and has to be a " + (time ? "duration" : "dimension");
            } else if (read_measure(value, type, is, why, note)) {
                if (name == "corners.controls" && type == "dimension") {        // In percent of a pill, and a control is 64 pixels high
                    is = std::min(100.0, is * 200 / 64);
                    note = "is a radius, and became the percent of a pill that it is on a control of 64 pixels";
                }
                const double whole = std::round(is);
                note += whole != is ? (note.empty() ? "" : ", and ") + std::string("was rounded to ") + number_text(whole) : "";
                *there = whole;
            }
        } else {
            why = "is of type " + type + ", which " + name + " can't be";
        }
        if (!why.empty() && guessed) {          // Then it wasn't meant to be this
            _file.notes.push_back(token + " " + why + ". It looked like " + name + " by its name, and was left out");
        } else if (!why.empty()) {
            _file.wrong.push_back(token + " " + why);
        } else if (guessed) {
            _file.notes.push_back(name + " is " + token + ", by its name. That is a guess");
        }
        // Who writes one as older drafts had it writes all like that
        const bool older = note.find("older drafts") != std::string::npos;
        if (why.empty() && !note.empty() && !(older && std::exchange(_older, true))) {
            _file.notes.push_back(token + " " + note + (older ? ". So may be others" : ""));
        }
    }

    // Colours without a form are those of the only one, which their page tells, or of both
    void settle_forms()
    {
        const JsonValue any = _forms.find("any") ? *_forms.find("any") : JsonValue::object();
        const bool both = _forms.find("dark") || _forms.find("light");
        if (!both && !any.members.empty()) {
            uint32_t page = 0;
            if (const JsonValue *is = any.find("page")) {
                colour::parse(is->text, page);
                page = colour::rgb_of(page);
            }
            _forms.at(colour::ink_on(page) == 0xFFFFFF ? "dark" : "light") = any;
        }
        for (const char *form : {"dark", "light"}) {
            const JsonValue *colors = _forms.find(form);
            if (!colors) {
                continue;
            }
            JsonValue &to = place(_seed, form);
            to.kind = Is::Object;
            for (const JsonValue *from : {colors, &any}) {
                for (const auto &[name, value] : from->members) {
                    if (value.is(Is::Text) && (from == colors || !to.find(name))) {
                        to.at(name) = value;
                    }
                }
            }
        }
    }

    TokenFile _file;
    JsonValue _seed, _forms = JsonValue::object();
    bool _older = false;
};

SeedFromTokens seed_from_tokens(const std::string &tokens, const std::string &map)
{
    return FromTokens().read(tokens, map);
}

// --- Out ----------------------------------------------------------------------------------------------------------

static JsonValue color_value(uint32_t rgb)
{
    JsonValue parts = JsonValue::list();
    for (const int shift : {16, 8, 0}) {
        parts.items.emplace_back(std::round((rgb >> shift & 255) / 255.0 * 10000) / 10000);
    }
    return JsonValue::object().add("colorSpace", "srgb").add("components", parts).add("hex", colour::rgb_text(rgb));
}

static JsonValue token(JsonValue value)
{
    return JsonValue::object().add("$value", std::move(value));
}

static JsonValue number_token(const SeedNumberName &one, int is)
{
    using Unit = SeedNumberName::Unit;
    if (one.unit == Unit::Percent) {
        return JsonValue::object().add("$type", "number").add("$value", is);
    }
    return JsonValue::object().add("$type", one.unit == Unit::Pixels ? "dimension" : "duration").add("$value", JsonValue::object().add("value", is).add("unit", one.unit == Unit::Pixels ? "px" : "ms"));
}

// Which of the seed's a derived colour is, if it is one. Several can be the same: then the one whose name is in the path
class Aliases {
public:
    Aliases(const SeedColors &given, const SeedColors &all, const std::string &form) : _given(given), _all(all), _form(form) {}

    std::string of(uint32_t rgb, const std::vector<std::string> &path) const
    {
        static const std::map<std::string, std::string> names = {
            {"primary", "accent"}, {"success", "good"}, {"warning", "warning"}, {"danger", "danger"}, {"muted", "muted"}, {"detail", "muted"}, {"close", "muted"}, {"neutral", "muted"},
            {"outline", "line"}, {"outline_faint", "line"}, {"outline_faintest", "line"}, {"line", "line"}, {"focus", "focus"}, {"text", "text"}, {"title", "text"}, {"ink", "text"}, {"chosen", "accent"}, {"action", "accent"},
            {"background", "page"}, {"surface", "card"}, {"raised", "raised"},
        };
        const bool written = path.back() == "ink" || path.back() == "knob";
        for (const bool on_it : {true, false}) {
            for (auto one = path.rbegin(); one != path.rend(); ++one) {
                const auto at = names.find(*one);
                if (at != names.end() && (!on_it || written)) {
                    if (std::string found = named((on_it ? "on_" : "") + at->second, rgb); !found.empty()) {
                        return found;
                    }
                }
            }
        }
        for (const SeedColorName &one : seed_colors()) {
            if (std::string found = named(one.name, rgb); !found.empty()) {
                return found;
            }
        }
        return {};
    }

private:
    std::string named(const std::string &name, uint32_t rgb) const
    {
        for (const SeedColorName &one : seed_colors()) {
            if (name == one.name && *(_all.*one.at) == rgb) {
                return "{" + std::string(_given.*one.at ? "seed." : "skin.") + _form + "." + name + "}";
            }
        }
        return {};
    }

    const SeedColors &_given, &_all;
    std::string _form;
};

// A part of what is derived, as groups and tokens. Nothing where there is no colour
static void add_derived(JsonValue &to, const JsonValue &from, std::vector<std::string> path, const Aliases &aliases)
{
    for (const auto &[name, value] : from.members) {
        path.push_back(name);
        uint32_t rgba = 0;
        if (value.is(Is::Object)) {
            JsonValue group = JsonValue::object();
            add_derived(group, value, path, aliases);
            to.add(name, std::move(group));
        } else if (value.is(Is::Text) && colour::parse(value.text, rgba)) {
            const std::string alias = aliases.of(colour::rgb_of(rgba), path);
            to.add(name, token(alias.empty() ? color_value(colour::rgb_of(rgba)) : JsonValue(alias)));
        } else if (value.is(Is::Number)) {
            const bool percent = name == "percent";
            to.add(name, JsonValue::object().add("$type", percent ? "number" : "dimension").add("$value", percent ? value : JsonValue::object().add("value", value).add("unit", "px")));
        }
        path.pop_back();
    }
}

std::string tokens_of(const Seed &seed)
{
    JsonValue all = JsonValue::object();
    all.add("$description", "Design tokens of the skin " + seed.name + ", by the Design Tokens Format Module 2025.10. seed: what a person wrote. skin: that, and what it left out. derived: what the kit makes of it for each ground. Written by arxenal-skin");
    JsonValue ours = JsonValue::object();
    {
        // Everything that isn't a token
        JsonValue file = read_json(to_json(seed)).value;
        for (const auto &[name, value] : file.members) {
            if (name == "v" || value.is(Is::Text)) {
                ours.add(name, value);
            }
        }
        if (const JsonValue *details = file.find("details")) {
            JsonValue left = JsonValue::object();
            for (const auto &[name, value] : details->members) {
                if (value.is(Is::Text) || value.is(Is::Bool)) {
                    left.add(name, value);
                }
            }
            if (seed.springy) {
                left.add("motion", JsonValue::object().add("springy", *seed.springy));
            }
            if (!left.members.empty()) {
                ours.add("details", left);
            }
        }
    }
    JsonValue &from = all.at("seed");
    from = JsonValue::object().add("$description", "What a person wrote").add("$extensions", JsonValue::object().add(EXTENSION, ours));
    JsonValue skin = JsonValue::object(), derived = JsonValue::object();
    skin.add("$description", "All of it, also what the seed left out");
    derived.add("$description", "By the ground that something is on. Change the seed and make them again, and not these");
    bool first = true;
    for (const bool dark : {true, false}) {
        if (!(dark ? seed.dark : seed.light)) {
            continue;
        }
        const char *form = dark ? "dark" : "light";
        const Skin made = skin_of(seed, dark);
        // A light page can be darker than its name says, so the form is ours to say
        const Seed whole = seed_of(seed.id, made, true);
        const SeedColors &given = seed.colors(dark), &complete = whole.colors(static_cast<bool>(whole.dark));
        JsonValue &mine = from.at(form);
        mine = JsonValue::object().add("$type", "color");
        JsonValue &both = skin.at(form);
        both = JsonValue::object().add("$type", "color");
        for (const SeedColorName &one : seed_colors()) {
            const std::optional<uint32_t> &is = given.*one.at;
            if (is) {
                mine.add(one.name, token(color_value(*is)).add("$description", one.about));
            }
            both.add(one.name, token(is ? JsonValue("{seed." + std::string(form) + "." + one.name + "}") : color_value(*(complete.*one.at))).add("$description", one.about));
        }
        if (std::exchange(first, false)) {          // The same in both forms
            if (!seed.font.empty()) {
                place(from, "font.name") = JsonValue::object().add("$type", "fontFamily").add("$value", seed.font);
            }
            for (const SeedNumberName &one : seed_numbers()) {
                const std::string path = one.name;
                std::optional<int> is = whole.*one.at;
                if (path.compare(0, 5, "font.") == 0) {
                    is = TEXT_SIZES[path == "font.small" ? 0 : path == "font.text" ? 1 : path == "font.title" ? 2 : 3];
                }
                if (seed.*one.at) {
                    place(from, path) = number_token(one, *(seed.*one.at));
                    place(skin, path) = token("{seed." + path + "}");
                } else if (is) {
                    place(skin, path) = number_token(one, *is);
                }
            }
        }
        const JsonValue file = read_json(to_json(skin_id(seed, dark), made)).value;
        const Aliases aliases(given, complete, form);
        JsonValue &here = derived.at(form);
        here = JsonValue::object().add("$type", "color");
        add_derived(here, *file.find("derived"), {}, aliases);
        for (const char *name : {"track_empty", "anywhere"}) {
            add_derived(here, JsonValue::object().add(name, *file.find(name)), {}, aliases);
        }
    }
    all.add("skin", std::move(skin)).add("derived", std::move(derived));
    return write_json(all);
}
