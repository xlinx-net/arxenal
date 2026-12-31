// What is left of a password in memory that is given back: nothing. Every piece is looked through before it is freed. run.sh
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <new>
#include "arxenal/arxenal.hpp"
#include "sim.hpp"

static const char *looked_for;              // While it isn't nullptr
static int found;

static void *taken(size_t size)
{
    auto *at = static_cast<size_t *>(malloc(size + 16));
    if (!at) {
        abort();
    }
    *at = size;
    return at + 2;
}

static void given_back(void *what)
{
    if (!what) {
        return;
    }
    auto *at = static_cast<size_t *>(what) - 2;
    const size_t size = *at, long_enough = looked_for ? strlen(looked_for) : 0;
    const char *text = static_cast<const char *>(what);
    for (size_t i = 0; looked_for && i + long_enough <= size; i++) {
        if (!memcmp(text + i, looked_for, long_enough)) {
            found++;
            break;
        }
    }
    free(at);
}

void *operator new(size_t size) { return taken(size); }
void *operator new[](size_t size) { return taken(size); }
void operator delete(void *what) noexcept { given_back(what); }
void operator delete[](void *what) noexcept { given_back(what); }
void operator delete(void *what, size_t) noexcept { given_back(what); }
void operator delete[](void *what, size_t) noexcept { given_back(what); }

using namespace arx;

int main(int, char **arguments)
{
    sim::start(466, 466, arguments[1]);
    static const Fonts fonts(sim::font(20), sim::font(26), sim::font(34), sim::font(64));
    int failures = 0;
    const auto check = [&](const char *what) {
        looked_for = nullptr;
        if (found) {
            failures++;
            printf("secrets: %s: %d pieces of memory still had it\n", what, found);
        }
        found = 0;
    };
    const auto on_screen = [&](const char *what, const char *secret, const std::function<void(lv_obj_t *, Stage &)> &use) {
        lv_obj_t *old = lv_screen_active(), *root = lv_obj_create(nullptr);
        lv_screen_load(root);
        lv_obj_delete(old);
        const Ref<Stage> stage = Stage::create(root, {graphite(), Metrics::of(466, 466, true), fonts, {}});
        sim::run(20);
        looked_for = secret;
        use(root, *stage);
        sim::run(300);
        lv_obj_clean(root);
        sim::run(20);
        check(what);
    };
    {                                       // That this program finds one that is left
        const std::string secret = "correct horse battery staple";
        looked_for = "horse battery";
        { std::string careless = secret + "!"; }
        if (!found) {
            failures++;
            printf("secrets: this looks at nothing\n");
        }
        found = 0, looked_for = nullptr;
    }
    // Long enough not to be kept in the string itself. What is typed goes in letter by letter, so no piece of it may stay either
    static const std::string whole = "correct horse battery staple and more";
    on_screen("typed, changed and taken away", "horse", [](lv_obj_t *in, Stage &) {
        const auto one = secret_field(in, {.label = "Password", .on_change = [](const std::string &) {}});
        for (const char letter : whole) {
            one->enter(std::string(1, letter));
        }
        for (int i = 0; i < 8; i++) {
            one->erase();
        }
        one->show(true), one->show(false);
        one->clear();
    });
    on_screen("said by the app and gone with the screen", "horse", [](lv_obj_t *in, Stage &stage) {
        const auto one = secret_field(in, {.label = "Password", .on_done = [](const std::string &) {}});
        one->set_value(whole), one->hold_value(whole);
        stage.focus(one.get(), 3, true), stage.turn(2), stage.press();
        one->paste("xy");
    });
    on_screen("typed with the keys on the screen", "horse", [](lv_obj_t *in, Stage &stage) {
        const auto one = secret_field(in, {.label = "Password"});
        one->set_value(whole);
        one->type();
        sim::run(500);
        stage.press(), stage.press();
        stage.back();
        sim::run(100);
    });
    on_screen("a code", "2468", [](lv_obj_t *in, Stage &) {
        const auto one = pin_pad(in, {.digits = 8, .on_done = [](const std::string &) {}});
        for (const char *key : {"2", "4", "6", "8", "2", "4", "6", "8", "2", "4", "6", "8"}) {
            one->activate((*key - '0' + 8) % 9);
        }
    });
    printf("secrets: %s\n", failures ? "something was left in memory" : "nothing is left in memory that was given back");
    return failures ? 1 : 0;
}
