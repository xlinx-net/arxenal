// Every component of the kit in a window, or in a picture. The keyboard is the dial, and the mouse is a finger.
#define SDL_MAIN_HANDLED
#include <SDL.h>
#include <algorithm>
#include <cstdio>
#include <cstring>
#include <ctime>
#include <memory>
#include <sstream>
#include "../test/sim.hpp"
#include "../test/specimens.hpp"
#include "arxenal/a2ui.hpp"
#include "arxenal/seed.hpp"
#include "poppins.hpp"

// LVGL's copy is C, and doesn't say so to C++
#define LODEPNG_NO_COMPILE_CPP
extern "C" {
#include "src/libs/lodepng/lodepng.h"
}

static constexpr const char *USAGE =
    "arxenal-gallery                    opens a window\n"
    "arxenal-gallery --picture out.png  draws one frame into a file, without a window\n"
    "  --show <name>                starts with a group or a component, such as Values or ipv4_field\n"
    "  --skin <name>                starts with this skin, such as Paper, or with the one in a file: a seed, or what arxenal-skin made\n"
    "  --agent <file>               shows the surface that the messages of A2UI in it make, one message a line. What goes back is printed\n"
    "  --light                      of a file with both forms the light one\n"
    "  --wide                       starts with 800 x 480 instead of a round 466 x 466\n"
    "  --keys \"right return\"        for a picture: what is pressed before\n"
    "Keys: arrows turn the dial, Return presses it, Escape goes back, S is the next skin, R switches between round and rectangular\n";

// The six, and before them the one of a file, if there is one
class SkinList {
public:
    bool load(const std::string &path)
    {
        std::ifstream in(path, std::ios::binary);
        std::ostringstream text;
        text << in.rdbuf();
        LoadedSkins skins = in ? load_skins(text.str()) : LoadedSkins{{}, "It can't be read"};
        if (!skins) {
            fprintf(stderr, "%s: %s\n", path.c_str(), skins.error.c_str());
        }
        _mine = std::move(skins.all);
        return !_mine.empty();
    }
    int count() const { return static_cast<int>(_mine.size()) + Skins::COUNT; }
    Skin at(int index) const
    {
        const int mine = static_cast<int>(_mine.size());
        return index < mine ? _mine[static_cast<size_t>(index)].skin() : Skins::at(index - mine);
    }

private:
    std::vector<NamedSkin> _mine;
};
static SkinList skins;

enum class Key { None, Less, More, Press, Back, Skin, Shape };

static Key key_of(SDL_Keycode code)
{
    switch (code) {
    case SDLK_LEFT:
    case SDLK_UP: return Key::Less;
    case SDLK_RIGHT:
    case SDLK_DOWN: return Key::More;
    case SDLK_RETURN:
    case SDLK_KP_ENTER: return Key::Press;
    case SDLK_ESCAPE: return Key::Back;
    case SDLK_s: return Key::Skin;
    case SDLK_r: return Key::Shape;
    default: return Key::None;
    }
}

// Screens: the groups, a page for each, and one for each component that needs a screen to itself
class Gallery {
public:
    Gallery(lv_display_t *display, int skin, bool round) : _display(display), _skin(skin), _round(round)
    {
        for (const Specimen &one : _all) {
            if (std::find(_groups.begin(), _groups.end(), one.group) == _groups.end()) {
                _groups.push_back(one.group);
            }
        }
        const auto font = [](int size) { return lv_tiny_ttf_create_data(POPPINS, sizeof(POPPINS), size); };
        _fonts = Fonts(font(20), font(26), font(34), font(64));
    }

    // What clicks here with a pointer that a person sees
    void mouse(lv_indev_t *mouse) { _mouse = mouse; }

    // Another file for the page of an agent. False if it can't be read
    bool set_agent(const std::string &path)
    {
        _agent_file = path;
        return static_cast<bool>(std::ifstream(path));
    }

    // Empty: the groups. False if there is nothing with this name
    bool show(const std::string &name)
    {
        if (name == AGENT) {
            open(static_cast<int>(_groups.size()), -1);
            return true;
        }
        for (size_t i = 0; i < _groups.size(); i++) {
            if (_groups[i] == name) {
                open(static_cast<int>(i), -1);
                return true;
            }
        }
        for (size_t i = 0; i < _all.size(); i++) {
            if (_all[i].name == name) {
                open(group_of(_all[i]), static_cast<int>(i));
                return true;
            }
        }
        open(-1, -1);
        return name.empty();
    }

    void key(Key key)
    {
        // An agent's surface has a stage of its own, and may be gone at any time
        Stage *stage = _view && _view->stage() ? _view->stage() : _stage.get();
        switch (key) {
        case Key::Less: stage->turn(-1); break;
        case Key::More: stage->turn(1); break;
        case Key::Press:
            if (!stage->enter()) {
                stage->press_down();        // Until up()
            }
            break;
        case Key::Back:
            if (!stage->back()) {
                leave();
            }
            break;
        case Key::Skin:
            _skin = (_skin + 1) % skins.count();
            stage->set_skin(skins.at(_skin));
            break;
        case Key::Shape:
            _round = !_round;
            open(_group, _specimen);
            break;
        case Key::None: break;
        }
    }

    void up() { (_view && _view->stage() ? _view->stage() : _stage.get())->press_up(); }       // Return came up again

    static int width(bool round) { return round ? 466 : 800; }
    static int height(bool round) { return round ? 466 : 480; }
    bool round() const { return _round; }
    static constexpr const char *AGENT = "An agent's surface";

private:
    int group_of(const Specimen &one) const
    {
        return static_cast<int>(std::find(_groups.begin(), _groups.end(), one.group) - _groups.begin());
    }

    static std::string title_of(const Specimen &one)
    {
        std::string title = one.name;
        for (const char *known : {"IPv4", "IPv6", "CIDR", "MAC"}) {
            std::string low = known;
            std::transform(low.begin(), low.end(), low.begin(), [](char letter) { return letter >= 'A' && letter <= 'Z' ? static_cast<char>(letter - 'A' + 'a') : letter; });
            if (title.compare(0, low.size(), low) == 0) {
                title.replace(0, low.size(), known);
            }
        }
        title[0] = title[0] >= 'a' && title[0] <= 'z' ? static_cast<char>(title[0] - 'a' + 'A') : title[0];
        std::replace(title.begin(), title.end(), '_', ' ');
        return title;
    }

    void leave()
    {
        if (_specimen >= 0) {
            const int from = _specimen;
            open(_group, -1, from);
        } else if (_group >= 0) {
            open(-1, -1, _group);
        }
    }

    // `from` is what was left to come here, where the dial goes on
    void open(int group, int specimen, int from = -1)
    {
        _group = group;
        _specimen = specimen;
        if (lv_display_get_horizontal_resolution(_display) != width(_round)) {
            lv_display_set_resolution(_display, width(_round), height(_round));
        }
        _view.reset(), _agent.reset();
        lv_obj_t *old = lv_screen_active(), *root = lv_obj_create(nullptr);
        lv_screen_load(root);
        lv_obj_delete(old);
        _stage = Stage::create(root, {skins.at(_skin), Metrics::of(width(_round), height(_round), _round), _fonts, {}});
        _stage->mouse(_mouse);
        if (specimen >= 0) {
            _all[static_cast<size_t>(specimen)].show(root, *_stage);
            return;
        }
        if (group == static_cast<int>(_groups.size())) {
            listen(root);
            return;
        }
        const Ref<Page> all = page(root, {.title = group < 0 ? "Components" : _groups[static_cast<size_t>(group)]});
        const Ref<Row> on = group < 0 ? groups(all->content(), from) : components(all->content(), group, from);
        // The examples are made for pictures, and some of them hold the dial
        _stage->let_go();
        _stage->aim();
        _stage->turn_to(on ? on.get() : _stage->focused(), on ? 0 : _stage->focused_stop());
        if (!on) {
            all->scroll_to_top();
        }
    }

    // What an app does with an agent, but for the network: the messages are in a file, and what goes back is printed
    void listen(lv_obj_t *root)
    {
        a2ui::App app;
        app.send = [](const std::string &message, const std::string &data) { printf("%s%s%s\n", message.c_str(), data.empty() ? "" : "\n  with ", data.c_str()), fflush(stdout); };
        app.now = [] { return static_cast<int64_t>(time(nullptr)) * 1000; };
        app.open_url = [](const std::string &address) { printf("opens %s\n", address.c_str()), fflush(stdout); };
        _agent = std::make_unique<a2ui::Renderer>(std::move(app));
        std::ifstream file(_agent_file);
        for (std::string line; std::getline(file, line);) {
            if (line.find_first_not_of(" \t\r") != std::string::npos) {
                _agent->receive(line);
            }
        }
        const std::vector<std::string> surfaces = _agent->surfaces();
        if (surfaces.empty()) {
            empty(root, {.icon = &icons::warning, .title = "There is no surface", .text = _agent_file});
            return;
        }
        _view = std::make_unique<a2ui::View>(*_agent, surfaces[0], root, _stage->theme());
    }

    Ref<Row> groups(lv_obj_t *in, int from)
    {
        Ref<Row> on;
        lv_obj_t *rows = card(in, {.gap = 0, .flush = true})->content();
        for (int i = 0; i < static_cast<int>(_groups.size()); i++) {
            const Ref<Row> one = row(rows, {.label = _groups[static_cast<size_t>(i)], .trailing = Trailing::Chevron, .on_press = [this, i] { open(i, -1); }});
            on = i == from ? one : on;
        }
        const int agent = static_cast<int>(_groups.size());
        const Ref<Row> one = row(rows, {.label = AGENT, .trailing = Trailing::Chevron, .on_press = [this, agent] { open(agent, -1); }});
        return agent == from ? one : on;
    }

    Ref<Row> components(lv_obj_t *in, int group, int from)
    {
        const auto is_here = [&](const Specimen &one, bool alone) { return one.alone == alone && group_of(one) == group; };
        for (const Specimen &one : _all) {
            if (is_here(one, false)) {
                section(in, title_of(one));
                one.fill(in, *_stage);
            }
        }
        Ref<Row> on;
        lv_obj_t *rows = nullptr;
        for (size_t i = 0; i < _all.size(); i++) {
            if (!is_here(_all[i], true)) {
                continue;
            }
            if (!rows) {
                section(in, "On its own screen");
                rows = card(in, {.gap = 0, .flush = true})->content();
            }
            const int number = static_cast<int>(i);
            const Ref<Row> one = row(rows, {.label = title_of(_all[i]), .trailing = Trailing::Chevron, .on_press = [this, group, number] { open(group, number); }});
            on = number == from ? one : on;
        }
        return on;
    }

    lv_display_t *_display;
    const std::vector<Specimen> _all = specimens();
    std::vector<std::string> _groups;
    Fonts _fonts;
    Ref<Stage> _stage;
    std::string _agent_file = AGENT_FILE;
    std::unique_ptr<a2ui::Renderer> _agent;
    std::unique_ptr<a2ui::View> _view;          // Before the renderer it goes, and before its screen
    int _skin, _group = -1, _specimen = -1;
    bool _round;
    lv_indev_t *_mouse = nullptr;
};

struct Wishes {
    std::string picture, show, keys, agent;
    int skin = 0;
    bool wide = false;
};

static int draw(const Wishes &wishes)
{
    sim::start(Gallery::width(!wishes.wide), Gallery::height(!wishes.wide), nullptr);
    Gallery gallery(sim::display, wishes.skin, !wishes.wide);
    if (!wishes.agent.empty() && !gallery.set_agent(wishes.agent)) {
        fprintf(stderr, "%s can't be read\n", wishes.agent.c_str());
        return 1;
    }
    if (!gallery.show(wishes.show)) {
        fprintf(stderr, "There is nothing called %s\n", wishes.show.c_str());
        return 1;
    }
    sim::run(700);
    std::istringstream keys(wishes.keys);
    for (std::string name; keys >> name;) {
        const Key key = key_of(SDL_GetKeyFromName(name.c_str()));
        if (key == Key::None) {
            fprintf(stderr, "%s does nothing\n", name.c_str());
            return 1;
        }
        const bool round = gallery.round();
        if (key == Key::Shape) {            // It draws into memory of the new size
            sim::start(Gallery::width(!round), Gallery::height(!round), nullptr);
        }
        gallery.key(key);
        gallery.up();
        sim::run(700);
    }
    const std::vector<uint8_t> colors = sim::colors_of({0, 0, sim::width - 1, sim::height - 1}, gallery.round(), false);
    unsigned char *png = nullptr;
    size_t size = 0;
    const unsigned failed = lodepng_encode24(&png, &size, colors.data(), static_cast<unsigned>(sim::width), static_cast<unsigned>(sim::height));
    std::ofstream out(wishes.picture, std::ios::binary);
    out.write(reinterpret_cast<const char *>(png), static_cast<std::streamsize>(failed ? 0 : size));
    out.close();
    lv_free(png);
    if (failed || !out) {
        fprintf(stderr, "%s can't be written\n", wishes.picture.c_str());
        return 1;
    }
    return 0;
}

// What a round screen doesn't have
static lv_obj_t *make_corners()
{
    lv_obj_t *ring = lv_obj_create(lv_layer_sys());
    const int across = Gallery::width(true), wide = across / 4;     // Out to the corners
    lv_obj_remove_style_all(ring);
    lv_obj_remove_flag(ring, LV_OBJ_FLAG_CLICKABLE);
    lv_obj_set_size(ring, across + 2 * wide, across + 2 * wide);
    lv_obj_center(ring);
    lv_obj_set_style_radius(ring, LV_RADIUS_CIRCLE, 0);
    lv_obj_set_style_border_width(ring, wide, 0);
    lv_obj_set_style_border_color(ring, lv_color_hex(0x50555F), 0);
    lv_obj_set_style_border_opa(ring, LV_OPA_COVER, 0);
    return ring;
}

static int run(const Wishes &wishes)
{
    SDL_SetMainReady();
    lv_init();
    lv_display_t *display = lv_sdl_window_create(Gallery::width(!wishes.wide), Gallery::height(!wishes.wide));
    if (!display) {
        fprintf(stderr, "There is no window: %s\n", SDL_GetError());
        return 1;
    }
    lv_sdl_window_set_title(display, "Arxenal");
    lv_indev_t *mouse = lv_sdl_mouse_create();
    // LVGL takes the events out of SDL's queue, and turns keys into letters. This sees them before.
    static std::vector<SDL_Keycode> pressed;            // 0: Return came up
    SDL_AddEventWatch([](void *, SDL_Event *event) {
        const bool is_press = key_of(event->key.keysym.sym) == Key::Press;
        if (event->type == SDL_KEYDOWN && !(is_press && event->key.repeat)) {
            pressed.push_back(event->key.keysym.sym);
        } else if (event->type == SDL_KEYUP && is_press) {
            pressed.push_back(0);
        }
        return 0;
    }, nullptr);
    lv_obj_t *corners = make_corners();
    Gallery gallery(display, wishes.skin, !wishes.wide);
    gallery.mouse(mouse);
    if (!wishes.agent.empty() && !gallery.set_agent(wishes.agent)) {
        fprintf(stderr, "%s can't be read\n", wishes.agent.c_str());
        return 1;
    }
    if (!gallery.show(wishes.show)) {
        fprintf(stderr, "There is nothing called %s\n", wishes.show.c_str());
        return 1;
    }
    printf("%s", USAGE);
    fflush(stdout);
    while (true) {              // Closing the window ends the program: LV_SDL_DIRECT_EXIT
        lv_obj_set_flag(corners, LV_OBJ_FLAG_HIDDEN, !gallery.round());
        SDL_Delay(LV_MIN(lv_timer_handler(), 5u));
        const std::vector<SDL_Keycode> now = std::exchange(pressed, {});
        for (const SDL_Keycode code : now) {
            code ? gallery.key(key_of(code)) : gallery.up();
        }
    }
}

int main(int count, char **arguments)
{
    Wishes wishes;
    bool light = false;
    std::string skin;
    for (int i = 1; i < count; i++) {
        const std::string option = arguments[i];
        if (option == "--wide") {
            wishes.wide = true;
            continue;
        }
        if (option == "--light") {
            light = true;
            continue;
        }
        if (option == "--help" || i + 1 == count) {
            printf("%s", USAGE);
            return option != "--help";
        }
        const std::string value = arguments[++i];
        if (option == "--picture") {
            wishes.picture = value;
        } else if (option == "--show") {
            wishes.show = value;
        } else if (option == "--agent") {
            wishes.agent = value;
            wishes.show = Gallery::AGENT;
        } else if (option == "--keys") {
            wishes.keys = value;
        } else if (option == "--skin") {
            skin = value;
        } else {
            printf("%s", USAGE);
            return 1;
        }
    }
    if (skin.size() > 5 && skin.compare(skin.size() - 5, 5, ".json") == 0) {
        if (!skins.load(skin)) {
            return 1;
        }
        wishes.skin = light && skins.count() > Skins::COUNT + 1 && is_dark(skins.at(0)) ? 1 : 0;
    } else if (!skin.empty()) {
        wishes.skin = -1;
        for (int i = 0; i < Skins::COUNT; i++) {
            wishes.skin = skin == Skins::at(i).name ? i : wishes.skin;
        }
        if (wishes.skin < 0) {
            fprintf(stderr, "There is no skin called %s\n", skin.c_str());
            return 1;
        }
    }
    return wishes.picture.empty() ? run(wishes) : draw(wishes);
}
