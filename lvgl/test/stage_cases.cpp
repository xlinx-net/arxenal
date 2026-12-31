// Writes the rules of the stage as cases: run.sh stage. They are what "Decided" in docs/catalogue-round-2.md says, done with the
// kit. What a step does and what comes after it is in the catalogue's README. Nothing here goes by how fast it is done: each step
// is long after the one before
#include <cmath>
#include <cstring>
#include <set>
#include "arxenal/sizes.hpp"
#include "scenes.hpp"

static const Fonts *fonts;

// One case: a stage, things on it, and steps
class Case {
public:
    enum Turned { Any, TurnsOnly, NoDial };
    static inline const char *now = "";         // The one that is being made, by its name
    Case(Json &all, const char *name, std::vector<int> decided, const char *why, bool dial_turns_only) : Case(all, name, std::move(decided), why, dial_turns_only ? TurnsOnly : Any) {}
    Case(Json &all, const char *name, std::vector<int> decided, const char *why, Turned dial = Any) : _all(all), scene(*fonts, dial == TurnsOnly, dial == NoDial), r(*scene.stage)
    {
        now = name;
        static std::set<std::string> names;
        if (!names.insert(name).second) {               // A platform finds a case by its name
            fprintf(stderr, "two cases are called %s\n", name), exit(1);
        }
        all.open('{');
        all.add("name", name), all.add("decided", decided), all.add("why", why);
        if (dial != Any) {
            all.add_raw("stage", dial == NoDial ? "{\"dial\":\"none\"}" : "{\"dial_turns_only\":true}");
        }
    }
    ~Case()
    {
        _all.close(']');
        _all.close('}');
    }

    // What a person changes stays with the component, and the app doesn't say it again. Where that matters
    void own_values() { _all.add("own_values", true); }
    void says_chosen() { _says_chosen = true; }                     // Which items of a list are chosen, where that is what a case is about
    void slide(const std::string &id) { _slides.insert(id); }       // Its handle is what a finger pulls
    void knob(const std::string &id) { _knobs.insert(id); }         // An endless dial: each step has its place

    // What was made so far is what it starts with
    // `first`: what the options say in place of a null, which the recorder makes of what isn't a number
    void start(const char *first = nullptr)
    {
        std::string options = r.take();
        for (size_t at = 0; first && (at = options.find("\"value\":null", at)) != std::string::npos;) {
            options.replace(at + 8, 4, first);
        }
        _all.add_raw("options", "[" + options + "]");
        _all.key("steps");
        _all.open('[');
        settle();
        step("start", "true");
    }

    // An app hears of it. Writes down with what it was called
    auto hear(std::string id, std::string what)
    {
        return [this, id = std::move(id), what = std::move(what)](auto &&...args) {
            struct Then {                           // What the app does inside of the call, once it is written down that it was called
                Case &c;
                ~Then()
                {
                    if (const auto then = std::exchange(c._inside, nullptr)) {
                        then();
                    }
                }
            } then{*this};
            Json one;
            one.open('{');
            one.add("id", id), one.add("call", what);
            one.key("with");
            one.open('[');
            (add(one, args), ...);
            one.close(']');
            one.close('}');
            _told.push_back(one.out);
        };
    }

    void turn(int steps) { scene.stage->turn(steps), step("turn", std::to_string(steps)); }
    void press() { scene.stage->press(), step("press", "true"); }
    void press_down() { scene.stage->press_down(), step("press_down", "true"); }
    void press_up() { scene.stage->press_up(), step("press_up", "true"); }
    // With when it was, in ms on a clock of the case, whatever goes by between the steps
    void press_down(uint32_t at) { scene.stage->press_down(_zero + at), step("press_down", "{\"at\":" + std::to_string(at) + "}"); }
    void press_up(uint32_t at) { scene.stage->press_up(_zero + at), step("press_up", "{\"at\":" + std::to_string(at) + "}"); }
    // Time goes by and nothing runs: the program was busy with something else
    void stall(int ms) { sim::now += static_cast<uint32_t>(ms), lv_timer_handler(), step("stall", std::to_string(ms)); }
    // In the next step the app does this as soon as it is called, inside of the callback
    void inside(const std::string &what, const std::function<void()> &how) { _inside = how, _inside_is = what; }
    void inside_open(const std::function<void()> &fill)
    {
        r.take();
        inside("", [this, fill] { fill(), _inside_is = "{\"open\":[" + r.take() + "]}"; });
    }
    void quiet() { _listens = true, _seq = scene.registry().seq(); }        // From here on each step says whether others could notice anything
    void back()
    {
        const bool gave = scene.stage->back();
        step("back", "true", gave ? "true" : "false");
    }
    void tap_beside() { scene.stage->tapped_beside(), step("tap", "\"beside\""); }
    void wait(int ms) { sim::run(static_cast<uint32_t>(ms)), step("wait", std::to_string(ms)); }
    // The app says something else. `to` as JSON
    void set(const std::string &id, const char *option, const std::string &to, const std::function<void()> &how)
    {
        how();
        Json what;
        what.open('{');
        what.add("id", id), what.add("option", option), what.add_raw("to", to);
        what.close('}');
        step("set", what.out);
    }
    // Several options at once, which mean something else one after the other
    void set_both(const std::string &id, const char *option, const std::string &to, const std::string &also, const std::function<void()> &how)
    {
        how();
        Json what;
        what.open('{');
        what.add("id", id), what.add("option", option), what.add_raw("to", to), what.add_raw("also", also);
        what.close('}');
        step("set", what.out);
    }
    // A finger on the way of a fader comes down at one place, goes to another and lifts: shares, from its lowest value. `over`: it goes to these before
    void finger_on_way(const std::string &id, float from, float to, const std::vector<float> &over = {})
    {
        const Component *one = r.find(id);
        lv_obj_update_layout(scene.root);
        lv_area_t area;
        lv_obj_get_coords(one->obj(), &area);
        const Box box = one->stop_box(0);
        const int cap = sizes::CAP_HEIGHT.of(scene.stage->theme());
        const auto y = [&](float share) { return area.y1 + box.bottom() - cap / 2 - static_cast<int>(lroundf(share * static_cast<float>(box.h - cap))); };
        sim::press(area.x1 + box.cx(), y(from));
        std::vector<float> way = over;
        way.push_back(to);
        for (float here = from; const float next : way) {
            for (int i = 1; i <= 10; i++) {
                sim::finger.y = y(here) + (y(next) - y(here)) * i / 10, sim::run(35);
            }
            here = next;
        }
        sim::release();
        Json what;
        what.open('{');
        what.add("id", id), what.add("from", from), what.add("to", to);
        if (!over.empty()) {
            what.add("over", over);
        }
        what.close('}');
        step("way", what.out);
    }
    // One of several fingers, as a platform hears of it: `is` is down, move or up. `x` and `y` are shares of the surface, to the right and up
    void touch(const std::string &id, const char *is, const Finger &finger)
    {
        const auto tell = [&](auto &one) { !strcmp(is, "down") ? one.finger_down(finger) : !strcmp(is, "move") ? one.finger_move(finger) : one.finger_up(finger.id, finger.speed); };
        dynamic_surface(id) ? tell(r.get<XyzSurface>(id)) : tell(r.get<MpeKeys>(id));
        Json what;
        what.open('{');
        what.add("id", id), what.add("finger", finger.id), what.add("is", is);
        if (strcmp(is, "up")) {
            what.add("x", finger.x), what.add("y", finger.y);
        }
        for (const auto &[name, value] : {std::pair("pressure", finger.pressure), std::pair("speed", finger.speed)}) {
            if (value) {
                what.add(name, *value);
            }
        }
        what.close('}');
        step("touch", what.out);
    }
    void surface(const std::string &id) { _surfaces.insert(id); }
    // Who has only a click, such as a screen reader
    void click(const std::string &id, int stop)
    {
        scene.stage->click(*r.find(id), stop);
        Json what;
        what.open('{');
        what.add("id", id), what.add("stop", stop);
        what.close('}');
        step("click", what.out);
    }
    // A finger comes down on one place and lifts somewhere else, beside all controls
    void slide_off(const std::string &id, int stop)
    {
        const Component *one = r.find(id);
        lv_obj_update_layout(scene.root);
        lv_area_t area;
        lv_obj_get_coords(one->obj(), &area);
        const Box box = one->stop_box(stop);
        sim::press(area.x1 + box.cx(), area.y1 + box.cy());
        sim::finger = {area.x1 + box.cx(), area.y1 - 40};
        sim::run(60), sim::release();
        Json what;
        what.open('{');
        what.add("id", id), what.add("stop", stop);
        what.close('}');
        step("slide_off", what.out);
    }
    // The app calls a method. `with`: what it gives, as JSON
    void call(const std::string &id, const char *method, const std::string &with, const std::function<void()> &how)
    {
        how();
        Json what;
        what.open('{');
        what.add("id", id), what.add("method", method), what.add_raw("with", "[" + with + "]");
        what.close('}');
        step("call", what.out);
    }
    // The keys that a platform has for its own focus: Tab goes on to the next place without taking hold of anything, and Return is a press
    void tab()
    {
        scene.stage->let_go(), scene.stage->turn(1);
        step("tab", "1");
    }
    void enter()
    {
        if (!scene.stage->enter()) {
            scene.stage->press();
        }
        step("return", "true");
    }
    // A finger takes the handle of a slide and goes through these places on its way, from 0 to 1, before it lets go
    void drag(const std::string &id, const std::vector<float> &through)
    {
        const Component *one = r.find(id);
        lv_obj_update_layout(scene.root);
        lv_area_t area;
        lv_obj_get_coords(one->obj(), &area);
        const int half = lv_area_get_height(&area) / 2, y = area.y1 + half;
        const auto x = [&](float share) { return area.x1 + half + static_cast<int>(lroundf(share * static_cast<float>(lv_area_get_width(&area) - 2 * half))); };
        sim::press(x(0), y);
        int from = x(0);
        for (const float to : through) {
            for (int i = 1; i <= 10; i++) {
                sim::finger = {from + (x(to) - from) * i / 10, y};
                sim::run(35);
            }
            from = x(to);
        }
        sim::release();
        Json what;
        what.open('{');
        what.add("id", id), what.add("through", through);
        what.close('}');
        step("drag", what.out);
    }
    // A finger comes down at one place of a component, goes to another if there is one, and lifts unless it stays. Shares of the component, to the right and down. If it is down already it goes on from where it is
    void point(const std::string &id, std::pair<float, float> from, std::optional<std::pair<float, float>> to = {}, bool lifts = true, bool mouse = false)
    {
        const Component *one = r.find(id);
        into_view(one);
        lv_area_t area;
        lv_obj_get_coords(one->obj(), &area);
        const auto place = [&](const std::pair<float, float> &at) {
            return lv_point_t{area.x1 + static_cast<int>(lroundf(at.first * static_cast<float>(lv_area_get_width(&area) - 1))), area.y1 + static_cast<int>(lroundf(at.second * static_cast<float>(lv_area_get_height(&area) - 1)))};
        };
        by(mouse);
        if (!sim::down) {
            sim::press(place(from).x, place(from).y);
        }
        if (to) {
            const lv_point_t begin = sim::finger, end = place(*to);
            for (int i = 1; i <= 10; i++) {
                sim::finger = {begin.x + (end.x - begin.x) * i / 10, begin.y + (end.y - begin.y) * i / 10};
                sim::run(35);
            }
        }
        if (lifts) {
            sim::release();
        }
        Json what;
        what.open('{');
        what.add("id", id), what.add("from", std::vector<float>{from.first, from.second});
        if (to) {
            what.add("to", std::vector<float>{to->first, to->second});
        }
        if (!lifts) {
            what.add("stays", true);
        }
        if (mouse) {
            what.add("mouse", true);
        }
        what.close('}');
        step("point", what.out);
    }
    // What a finger is for has to be on the screen, as for a person
    void into_view(const Component *one)
    {
        lv_obj_update_layout(scene.root);
        lv_area_t area;
        lv_obj_get_coords(one->obj(), &area);
        if (!sim::down && (area.y1 < 0 || area.y2 >= sim::height)) {
            lv_obj_scroll_to_view_recursive(one->obj(), LV_ANIM_OFF), lv_obj_update_layout(scene.root);
        }
    }
    // It comes up, whatever is under it by now
    void lift() { sim::release(), step("lift", "true"); }
    // The system takes it, for a gesture of its own
    void lost()
    {
        lv_indev_wait_release(lv_indev_get_next(nullptr)), sim::release();         // Which LVGL says once it is up
        step("lost", "true");
    }
    // From here on each step says whether the mark of the dial is seen, as on a stage without one
    void marks() { _marks = true; }

    // A finger on the way of a slider or the handle of a slide, from where it is, or from the lowest value if it isn't down yet. It stays there unless it lifts
    void pull(const std::string &id, float to, bool lifts)
    {
        const Component *one = r.find(id);
        into_view(one);
        lv_area_t area;
        lv_obj_get_coords(one->obj(), &area);
        const Theme &t = scene.stage->theme();
        const bool slides = dynamic_slide(id);
        const int half = slides ? lv_area_get_height(&area) / 2 : LV_MAX(t.metrics.thumb, t.track_width()) / 2, y = slides ? area.y1 + half : area.y2 - half - 4;
        const auto x = [&](float share) { return area.x1 + half + static_cast<int>(lroundf(share * static_cast<float>(lv_area_get_width(&area) - 2 * half))); };
        if (!sim::down) {
            sim::press(x(0), y);
        }
        const int from = sim::finger.x;
        for (int i = 1; i <= 10; i++) {
            sim::finger = {from + (x(to) - from) * i / 10, sim::finger.y};
            sim::run(35);
        }
        if (lifts) {
            sim::release();
        }
        Json what;
        what.open('{');
        what.add("id", id), what.add("to", to);
        if (!lifts) {
            what.add("stays", true);
        }
        what.close('}');
        step("pull", what.out);
    }
    // A finger pulls the rows of a wheel or a list, one after the other as fast as that goes, then rests for so long and lifts
    void rows(const std::string &id, float rows, int rests)
    {
        const Component *one = nullptr;
        for (const auto &[name, made] : r.made()) {
            one = made && made->id() == id ? made.get() : one;
        }
        const std::function<void(lv_obj_t *)> look = [&](lv_obj_t *in) {
            for (uint32_t i = 0; i < lv_obj_get_child_count(in); i++) {
                lv_obj_t *child = lv_obj_get_child(in, static_cast<int32_t>(i));
                const Component *found = Component::of(child);
                one = found && found->id() == id ? found : one;
                look(child);
            }
        };
        look(scene.root);
        lv_obj_update_layout(scene.root);
        lv_area_t area;
        lv_obj_get_coords(one->obj(), &area);
        const Theme &t = scene.stage->theme();
        const bool list = lv_area_get_height(&area) == t.metrics.height;
        const int each = list ? t.control(Size::Medium) + t.px(8) : wheel_pitch(t), x = (area.x1 + area.x2) / 2, y = (area.y1 + area.y2) / 2, far = static_cast<int>(lroundf(rows * static_cast<float>(each)));
        sim::press(x, y);
        for (int i = 1; i <= 4; i++) {
            sim::finger = {x, y - far * i / 4}, sim::run(35);
        }
        sim::run(static_cast<uint32_t>(rests));
        sim::release();
        Json what;
        what.open('{');
        what.add("id", id), what.add("rows", rows), what.add("rests", rests);
        what.close('}');
        step("rows", what.out);
    }
    // One goes down on a place of a component, or up again without having moved
    void finger(const std::string &id, int stop, bool down)
    {
        const Component *one = r.find(id);
        into_view(one);
        lv_area_t area;
        lv_obj_get_coords(one->obj(), &area);
        const Box box = one->stop_box(stop);
        down ? sim::press(area.x1 + box.cx(), area.y1 + box.cy()) : sim::release();
        Json what;
        what.open('{');
        what.add("id", id), what.add("stop", stop), what.add("down", down);
        what.close('}');
        step("finger", what.out);
    }
    // A real keyboard, or a paste, as in `typing` of the component files: `id` is the field that it goes into, wherever the dial is
    void key(std::string id, const char *what, const std::string &with, const std::function<void()> &how) { how(), _into = std::move(id), step(what, with); }
    void remove(const std::string &id)
    {
        r.find(id)->remove();
        step("remove", Json::quoted(id));
    }
    // More on the stage
    void add(const std::function<void()> &fill)
    {
        r.take();
        fill();
        step("open", "[" + r.take() + "]");
    }
    // More in a page that is there, after what is in it
    void add_to(const std::string &page, const std::function<void()> &fill)
    {
        r.take(r.get<Page>(page).content());
        fill();
        step("add", "{\"to\":" + Json::quoted(page) + ",\"entries\":[" + r.take() + "]}");
    }
    void new_page(const std::function<void()> &clear, const std::function<void()> &fill)
    {
        clear();
        scene.stage->new_page();
        r.take();
        fill();
        step("page", "[" + r.take() + "]");
    }
    void operate(const std::string &id, Operation operation, const std::string &key = "")
    {
        Json what;
        what.open('{');
        what.add("id", id), what.add("op", name_of(operation.op));
        write_given(what, operation);
        if (!key.empty()) {
            what.add("key", key);
            operation.key = _keys.at(key);
        }
        what.close('}');
        const Answer answer = scene.registry().operate(id, operation);
        Json came;
        if (answer.at || answer.mark) {
            came.open('{');
            if (answer.at) {
                came.add("at", *answer.at);
            }
            if (answer.mark) {
                came.key("mark");
                came.open('{');
                answer.mark->at ? came.add("at", *answer.mark->at) : came.add("value", *answer.mark->value);
                if (!answer.mark->word.empty()) {
                    came.add("word", answer.mark->word);
                }
                came.close('}');
            }
            came.close('}');
        }
        step("operate", what.out, Json::quoted(name_of(answer.result)), came.out);
    }
    // The key of what is offered now, to name it later
    void remember(const char *name)
    {
        _keys[name] = scene.registry().key();
        step("remember_key", Json::quoted(name));
    }

private:
    static void add(Json &to, bool value) { to.comma(), to.value(value); }
    static void add(Json &to, int value) { to.comma(), to.value(value); }
    static void add(Json &to, const FieldNumber &value) { value.is_number() ? add(to, static_cast<int>(value)) : to.raw(value.known() ? "\"\"" : "null"); }
    static void add(Json &to, uint32_t value) { to.raw(std::to_string(value)); }
    // As many digits as it takes to have the same number again: 29.92 inHg as hPa needs nine
    static void add(Json &to, float value)
    {
        if (!std::isfinite(value)) {            // Nobody knows it
            to.raw("null");
            return;
        }
        char text[32];
        for (int digits = 7; digits <= 9; digits++) {
            snprintf(text, sizeof(text), "%.*g", digits, static_cast<double>(value));
            if (strtof(text, nullptr) == value) {
                break;
            }
        }
        to.raw(text);
    }
    static void add(Json &to, const std::string &value) { to.comma(), to.value(value); }
    static void add(Json &to, const std::vector<std::string> &value) { to.comma(), to.value(value); }
    static void add(Json &to, const char *value) { to.comma(), to.value(value); }
    static void add(Json &to, const std::vector<RollNote> &notes)
    {
        to.open('[');
        for (const RollNote &one : notes) {
            to.open('{');
            Recorder::write_note(to, one);
            to.close('}');
        }
        to.close(']');
    }
    static void add(Json &to, const MpeNote &one)
    {
        to.open('{');
        to.add("finger", one.finger), to.add("note", one.note), to.add("channel", one.channel), to.add("velocity", one.velocity), to.add("bend", units::rounded(one.bend, 0.0001f)), to.add("slide", units::rounded(one.slide, 0.0001f));
        if (one.pressure) {
            to.add("pressure", *one.pressure);
        }
        to.add("lift", one.lift);
        to.close('}');
    }
    static void add(Json &to, const SurfaceTouch &one)
    {
        to.open('{');
        to.add("finger", one.finger);
        if (!one.on.empty()) {
            to.add("on", one.on);
        }
        if (one.note >= 0) {
            to.add("note", one.note);
        }
        to.add("x", units::rounded(one.x, 0.01f)), to.add("y", units::rounded(one.y, 0.01f));
        for (const auto &[name, value] : {std::pair("pressure", one.pressure), std::pair("speed", one.speed)}) {
            if (value) {
                to.add(name, *value);
            }
        }
        to.close('}');
    }
    static void add(Json &to, const FieldDate &day) { day.is_day() ? (to.comma(), to.value(dates::text(day))) : to.raw(day.known() ? "\"\"" : "null"); }
    static void add(Json &to, SurfaceMode mode) { to.comma(), to.value(name_of(mode)); }
    static void add(Json &to, const RollEdit &edit)
    {
        to.open('{');
        to.add("ids", edit.ids);
        to.key("before");
        add(to, edit.before);
        to.key("after");
        add(to, edit.after);
        to.close('}');
    }
    static void add(Json &to, const PickedColor &color)
    {
        to.comma(), to.value(hex(color.rgb));
        for (const int part : {color.hue, color.saturation, color.light, color.alpha}) {
            to.comma(), to.value(part);
        }
    }

    void settle() { sim::run(700); }

    void step(const char *what, const std::string &with, const std::string &gives = "", const std::string &led_to = "")
    {
        settle();
        _all.open('{');
        if (strcmp(what, "start")) {
            _all.key("do");
            _all.open('{');
            _all.add_raw(what, with);
            _all.close('}');
        }
        if (!_into.empty()) {
            _all.add("into", std::exchange(_into, {}));
        }
        if (!_inside_is.empty()) {
            _all.add_raw("inside", std::exchange(_inside_is, {}));
        }
        if (!gives.empty()) {
            _all.add_raw("gives", gives);
        }
        if (!led_to.empty()) {
            _all.add_raw("led_to", led_to);
        }
        const Stage &stage = *scene.stage;
        _all.key("focus");
        if (stage.focused()) {
            _all.open('{');
            _all.add("id", stage.focused()->id()), _all.add("stop", stage.focused_stop()), _all.add("shown", stage.shows_focus());
            _all.close('}');
        } else {
            _all.out += "null";
        }
        _all.add("held", stage.held());
        if (stage.theme().metrics.no_dial || _marks) {
            _all.add("marked", stage.marks());
        }
        if (!_told.empty()) {
            _all.key("told");
            _all.open('[');
            for (const std::string &one : std::exchange(_told, {})) {
                _all.raw(one);
            }
            _all.close(']');
        }
        std::vector<std::pair<std::string, std::string>> refused;
        // Also what is a part of another one, such as the button of a compass
        const std::function<void(lv_obj_t *)> look = [&](lv_obj_t *in) {
            for (uint32_t i = 0; i < lv_obj_get_child_count(in); i++) {
                lv_obj_t *child = lv_obj_get_child(in, static_cast<int32_t>(i));
                const Component *one = Component::of(child);
                if (one && one->refused()) {
                    refused.push_back({one->id(), one->refused().id});
                }
                look(child);
            }
        };
        look(scene.root);
        for (const auto &[id, one] : r.made()) {        // An endless dial has a place of its own
            const Dial *dial = _knobs.count(id) && one ? static_cast<const Dial *>(one.get()) : nullptr;
            if (dial) {
                _all.key("places");
                _all.open('{');
                _all.add(id.c_str(), dial->place());
                _all.close('}');
            }
        }
        bool any = false;
        for (const auto &[id, one] : r.made()) {        // The parts that who has the dial has marked, as far as they are there
            if (one && !one->marked_part().empty() && one->part_mark(one->marked_part())) {
                if (!std::exchange(any, true)) {
                    _all.key("marks"), _all.open('{');
                }
                _all.key(id.c_str());
                _all.open('{');
                _all.add("part", one->marked_part()), _all.add("held", one->marks_held());
                _all.close('}');
            }
        }
        if (any) {
            _all.close('}');
        }
        if (!refused.empty()) {
            _all.key("refused");
            _all.open('{');
            for (const auto &[id, why] : refused) {
                _all.add(id.c_str(), why);
            }
            _all.close('}');
        }
        if (_listens) {
            const uint32_t seq = scene.registry().seq();
            _all.add("noticed", seq != std::exchange(_seq, seq));
        }
        const std::string key = scene.registry().key();
        if (!_key.empty() && key != _key) {
            _all.add("another_key", true);
        }
        _key = key;
        // The part of the document that matters
        write_offers(_all, scene.registry(), _says_chosen);
        const std::string entered = scene.registry().entered();
        if (!entered.empty()) {
            _all.add("entered", entered);
        }
        _all.close('}');
    }

    Json &_all;
    std::vector<std::string> _told;
    std::map<std::string, std::string> _keys;
    std::set<std::string> _knobs, _slides, _surfaces;
    std::string _key, _inside_is, _into;
    std::function<void()> _inside;
    bool _listens = false, _says_chosen = false, _marks = false;
    void by(bool mouse) { scene.stage->mouse(mouse ? lv_indev_get_next(nullptr) : nullptr); }
    uint32_t _seq = 0, _zero = sim::now;
    bool dynamic_slide(const std::string &id) const { return _slides.count(id) > 0; }
    bool dynamic_surface(const std::string &id) const { return _surfaces.count(id) > 0; }

public:
    Scene scene;
    Recorder r;
};

// For what a case has only because it is there. `told` has every callback that was called, so one that comes here is no case: it takes c.hear()
static const auto NOTHING = [](auto &&...) { fprintf(stderr, "%s: a callback was called that nobody listens to\n", Case::now), exit(1); };

static void focus_and_holding(Json &all)
{
    {
        Case c(all, "a_press_shows_first", {1}, "With nothing in focus, a press only shows where the dial is, also if there is only one control and that holds");
        c.r.page({}, [&] { c.r.add(SliderOptions{.label = "Volume", .value = 50, .max = 60, .step = 2, .on_change = c.hear("volume", "on_change")}); });
        c.start();
        c.press(), c.press(), c.turn(1), c.press(), c.turn(1);
    }
    {
        Case c(all, "a_press_shows_first_button", {1}, "The same for something to press: it isn't pressed yet");
        c.r.page({}, [&] { c.r.add(ButtonOptions{.label = "Off", .on_press = NOTHING, .disabled = true}), c.r.add(ButtonOptions{.label = "Go", .on_press = c.hear("go", "on_press")}); });
        c.start();
        c.press(), c.press();
    }
    {
        Case c(all, "busy_stays_a_stop", {2}, "A loading button keeps the dial. A press on it does nothing, and the next turn goes on from there");
        c.r.page({}, [&] {
            c.r.add(SliderOptions{.label = "Volume", .value = 20, .max = 40, .on_change = c.hear("volume", "on_change")});
            c.r.add(ButtonOptions{.label = "Save", .on_press = c.hear("save", "on_press")});
            c.r.add(ButtonOptions{.label = "Last", .on_press = c.hear("last", "on_press")});
        });
        c.start();
        c.turn(1), c.turn(1), c.press();
        c.set("save", "loading", "true", [&] { c.r.get<Button>("save").set_loading(true); });
        c.press(), c.press(), c.operate("save", {}), c.turn(1), c.turn(-1), c.turn(-1), c.turn(1);
        c.set("save", "loading", "false", [&] { c.r.get<Button>("save").set_loading(false); });
        c.press();
    }
    for (const bool hidden : {false, true}) {
        Case c(all, hidden ? "held_and_hidden" : "held_and_disabled", {3}, "What is held lets go. Neither a turn nor a press reaches it, and the dial goes on to what is beside it");
        c.r.page({}, [&] {
            c.r.add(ButtonOptions{.label = "First", .on_press = c.hear("first", "on_press")});
            c.r.add(SliderOptions{.label = "Volume", .value = 20, .max = 40, .on_change = c.hear("volume", "on_change")});
            c.r.add(ButtonOptions{.label = "Last", .on_press = c.hear("last", "on_press")});
        });
        c.start();
        c.turn(1), c.turn(1), c.press(), c.turn(1);
        c.set("volume", hidden ? "hidden" : "disabled", "true", [&] { hidden ? c.r.get<Slider>("volume").set_hidden(true) : c.r.get<Slider>("volume").set_enabled(false, ""); });
        c.turn(1), c.turn(-1), c.press();
        c.set("volume", hidden ? "hidden" : "disabled", "false", [&] { hidden ? c.r.get<Slider>("volume").set_hidden(false) : c.r.get<Slider>("volume").set_enabled(true); });
        c.turn(1);
    }
    {
        Case c(all, "held_and_disabled_alone", {3}, "Also if it is all there is, and a press then has nothing to show");
        c.r.page({}, [&] { c.r.add(SliderOptions{.label = "Volume", .value = 20, .max = 40, .on_change = c.hear("volume", "on_change")}); });
        c.start();
        c.turn(1);
        c.set("volume", "disabled", "true", [&] { c.r.get<Slider>("volume").set_enabled(false); });
        c.turn(1), c.press(), c.operate("volume", {.op = Op::Set, .value = 3});
    }
    {
        Case c(all, "disabled_with_a_reason", {}, "The reason is for others, too");
        c.r.page({}, [&] { c.r.add(ButtonOptions{.label = "Scan", .on_press = c.hear("scan", "on_press"), .disabled = true, .why_disabled = "The lid is open"}); });
        c.start();
        c.operate("scan", {});
        c.set("scan", "disabled", "false", [&] { c.r.get<Button>("scan").set_enabled(true); });
        c.operate("scan", {});
    }
    for (const bool turns_only : {false, true}) {
        Case c(all, turns_only ? "tap_beside_for_a_dial_that_only_turns" : "tap_beside", {10, 21}, "A tap beside all controls lets go of what is held. It presses what is in focus only if the stage was told that its dial can't be pressed", turns_only);
        c.r.page({}, [&] {
            c.r.add(ButtonOptions{.label = "Go", .on_press = c.hear("go", "on_press")});
            c.r.add(SliderOptions{.label = "Volume", .value = 20, .max = 40, .on_change = c.hear("volume", "on_change")});
        });
        c.start();
        c.tap_beside(), c.turn(1), c.tap_beside(), c.turn(1), c.press(), c.tap_beside(), c.tap_beside();
    }
    {
        Case c(all, "turning_goes_step_by_step", {14}, "So many steps are so many, whoever sends them and however fast");
        c.r.page({}, [&] {
            c.r.add(SliderOptions{.label = "Volume", .value = 20, .max = 40, .on_change = c.hear("volume", "on_change")});
            c.r.add(WheelOptions{.label = "Size", .items = {"S", "M", "L", "XL"}, .on_change = c.hear("size", "on_change")});
        });
        c.start();
        c.turn(1), c.press(), c.turn(3), c.turn(-5), c.turn(100), c.press(), c.turn(1), c.press(), c.turn(2), c.turn(9), c.back(), c.turn(-1);
    }
    {
        Case c(all, "parts_begin_again", {}, "What has two values begins with its first one at each press that takes it, also after back");
        c.r.page({}, [&] {
            c.r.add(RangeSliderOptions{.label = "Heat", .low = 20, .high = 30, .max = 40, .on_change = c.hear("heat", "on_change")});
            c.r.add(ButtonOptions{.label = "Ok", .on_press = NOTHING});
        });
        c.start();
        c.turn(1), c.press(), c.turn(1), c.press(), c.turn(1), c.back(), c.press(), c.turn(1), c.press(), c.press();
    }
}

static void ids_and_keys(Json &all)
{
    {
        Case c(all, "a_dialog_that_stays", {4}, "back isn't offered, and operate refuses it. The dial's own back is used up, so that it doesn't leave the app");
        c.r.page({}, [&] { c.r.add(ButtonOptions{.label = "Under", .on_press = NOTHING}); });
        c.r.add(DialogOptions{.title = "Terms", .buttons = {{.label = "Agree", .on_press = c.hear("agree", "on_press")}}, .can_leave = false, .on_closed = c.hear("dialog", "on_closed")});
        c.start();
        c.operate("back", {}), c.tap_beside(), c.back(), c.operate("agree", {});
    }
    {
        Case c(all, "back_is_reserved", {5}, "A button called Back is back-2, and back is still the way out");
        c.r.page({}, [&] { c.r.add(ButtonOptions{.label = "Under", .on_press = NOTHING}); });
        c.r.add(DialogOptions{.title = "Setup", .buttons = {{.label = "Back", .on_press = c.hear("back-2", "on_press")}, {.label = "Next", .on_press = NOTHING}}, .on_closed = c.hear("dialog", "on_closed")});
        c.start();
        c.operate("back", {}), c.operate("back", {});
    }
    {
        Case c(all, "rows_with_one_name", {5}, "Two rows with the same label are two, and choosing by the id reaches the right one");
        c.r.add(ListOptions{.title = "Songs", .on_pick = c.hear("songs", "on_pick")}, {{.label = "Intro"}, {.label = "Verse"}, {.label = "Intro"}});
        c.start();
        c.operate("songs", {.op = Op::Select, .option = "intro-2"}), c.operate("songs", {.op = Op::Select, .option = "intro"}), c.operate("songs", {.op = Op::Select, .option = "intro-3"});
    }
    {
        Case c(all, "another_page", {6}, "An operation that names the key of an old page is refused before anything else, and changes nothing");
        c.r.page({}, [&] { c.r.add(ButtonOptions{.label = "Delete", .on_press = c.hear("delete", "on_press")}); });
        c.start();
        c.remember("a"), c.operate("delete", {}, "a");
        c.new_page([&] { lv_obj_clean(c.scene.root); }, [&] { c.r.page({}, [&] { c.r.add(ButtonOptions{.label = "Delete", .on_press = c.hear("delete", "on_press")}); }); });
        c.operate("delete", {}, "a"), c.operate("gone", {}, "a");
        c.remember("b"), c.operate("delete", {}, "b"), c.operate("delete", {});
        c.add([&] { c.r.add(DialogOptions{.title = "Sure?", .buttons = {{.label = "Yes", .on_press = c.hear("yes", "on_press")}}}); });
        c.operate("yes", {}, "b"), c.operate("back", {}, "b");
        c.remember("dialog"), c.operate("back", {}, "dialog"), c.operate("delete", {}, "dialog"), c.operate("delete", {}, "b");
    }
    {
        Case c(all, "a_page_without_being_told", {19}, "If the app never says which page it is, there is another key once nothing of the old one is left");
        c.r.page({}, [&] { c.r.add(ButtonOptions{.label = "One", .on_press = c.hear("one", "on_press")}), c.r.add(ButtonOptions{.label = "Two", .on_press = c.hear("two", "on_press")}); });
        c.start();
        c.remember("a"), c.remove("one"), c.operate("two", {}, "a");
        c.remove("page");
        c.add([&] { c.r.page({}, [&] { c.r.add(ButtonOptions{.label = "Two", .on_press = c.hear("two", "on_press")}); }); });
        c.operate("two", {}, "a"), c.operate("two", {});
    }
    {
        Case c(all, "entered_is_there", {}, "The context names what was entered only as long as that is offered");
        c.r.page({}, [&] { c.r.add(SelectOptions{.label = "Theme", .choices = {{"", "Slate"}, {"", "Sand"}}, .on_change = NOTHING}); });
        c.start();
        c.operate("theme", {.op = Op::Focus});
        c.set("theme", "hidden", "true", [&] { c.r.get<Select>("theme").set_hidden(true); });
        c.set("theme", "hidden", "false", [&] { c.r.get<Select>("theme").set_hidden(false); });
        c.operate("theme", {.op = Op::Blur});
    }
}

static void what_comes_from_outside(Json &all)
{
    {
        Case c(all, "nonsense_is_refused", {7, 16}, "What isn't a number, isn't on or off, or isn't one of the choices changes nothing. \"nan\" and \"infinity\" stand for those numbers, which JSON doesn't have");
        c.r.page({}, [&] {
            c.r.add(SliderOptions{.label = "Volume", .value = 20, .max = 40, .on_change = c.hear("volume", "on_change")});
            c.r.add(SwitchOptions{.label = "Pump", .on_change = c.hear("pump", "on_change")});
            c.r.add(SegmentedOptions{.label = "Mode", .choices = {{"", "Heat"}, {"", "Cool"}}, .on_change = c.hear("mode", "on_change")});
            c.r.add(ButtonOptions{.label = "Go", .on_press = c.hear("go", "on_press")});
        });
        c.start();
        c.operate("volume", {.op = Op::Set, .value = NAN}), c.operate("volume", {.op = Op::Set, .value = INFINITY}), c.operate("volume", {.op = Op::Set, .option = "loud"}), c.operate("volume", {.op = Op::Nudge, .delta = NAN});
        c.operate("pump", {.op = Op::Set, .option = "false"}), c.operate("pump", {.op = Op::Set, .value = 0.5f}), c.operate("pump", {.op = Op::Flip});
        c.operate("mode", {.op = Op::Select, .option = "dry"}), c.operate("mode", {.op = Op::Focus, .index = 7}), c.operate("mode", {.op = Op::Move, .delta = NAN});
        c.operate("go", {.op = Op::Invoke, .option = "now"}), c.operate("go", {.op = Op::Flip, .on = true}), c.operate("nothing", {});
        c.operate("volume", {.op = Op::Set, .value = 1000}), c.operate("volume", {.op = Op::Nudge, .delta = 1});
    }
    {
        Case c(all, "a_flip_says_which_way", {16}, "A switch that is already so answers done and changes nothing");
        c.r.page({}, [&] { c.r.add(SwitchOptions{.label = "Pump", .on_change = c.hear("pump", "on_change")}); });
        c.start();
        c.operate("pump", {.op = Op::Flip, .on = true}), c.operate("pump", {.op = Op::Flip, .on = true}), c.operate("pump", {.op = Op::Flip, .on = false}), c.operate("pump", {.op = Op::Flip});
    }
    {
        Case c(all, "what_the_app_says_is_so", {8}, "The app puts a value back that a person changed, and that is what shows. on_change is only for what a person did");
        c.r.page({}, [&] { c.r.add(SliderOptions{.label = "Volume", .value = 5, .max = 10, .on_change = c.hear("volume", "on_change")}); });
        c.start();
        c.operate("volume", {.op = Op::Set, .value = 8});
        c.set("volume", "value", "5", [&] { c.r.get<Slider>("volume").set_value(5); });
        c.set("volume", "value", "50", [&] { c.r.get<Slider>("volume").set_value(50); });
    }
    {
        Case c(all, "back_for_others", {20}, "The dial's back lets go of a value first. Who sends back can't see that one is held, so it closes what is open at once");
        c.r.page({}, [&] { c.r.add(ButtonOptions{.label = "Under", .on_press = NOTHING}); });
        const auto open = [&] { c.r.add(SheetOptions{.title = "Lamp", .on_closed = c.hear("sheet", "on_closed")}, [&] { c.r.add(SliderOptions{.label = "Bright", .value = 20, .max = 40, .on_change = NOTHING}), c.r.add(ButtonOptions{.label = "Off", .on_press = NOTHING}); }); };
        open();
        c.start();
        c.turn(1), c.press(), c.back(), c.press(), c.operate("back", {}), c.operate("back", {});
        c.add(open);
        c.back(), c.back();
    }
    {
        Case c(all, "play_is_a_toggle", {22}, "A pause that comes after the end of the song doesn't start it");
        c.r.page({}, [&] { c.r.add(TransportOptions{.playing = true, .on_next = c.hear("player", "on_next"), .on_play = c.hear("player", "on_play")}); });
        c.start();
        c.set("player", "playing", "false", [&] { c.r.get<Transport>("player").set_playing(false); });
        c.operate("player-play", {.op = Op::Flip, .on = false}), c.operate("player-play", {}), c.operate("player-play", {.op = Op::Flip, .on = true}), c.operate("player-next", {});
    }
    {
        Case c(all, "a_picker_tells_all", {18}, "The colour, then hue, saturation, lightness and alpha");
        c.r.page({}, [&] {
            c.r.add(ColorOptions{.label = "Lamp", .hue = 200, .light = 50, .on_change = c.hear("lamp", "on_change")});
            c.r.add(ColorOptions{.label = "Accent", .hue = 200, .light = 40, .on_change = c.hear("accent", "on_change"), .saturation = 70, .alpha = 80});
        });
        c.start();
        c.operate("lamp-hue", {.op = Op::Set, .value = 120}), c.operate("accent-saturation", {.op = Op::Nudge, .delta = -10}), c.operate("accent-alpha", {.op = Op::Set, .value = 50});
    }
    {
        Case c(all, "minutes_nobody_touched", {24}, "They are told as the app gave them. From 57 with steps of 5, one down is 55 and one up is 0");
        c.r.page({}, [&] { c.r.add(TimeOptions{.label = "Wake", .hour = 7, .minute = 57, .step = 5, .on_change = c.hear("wake", "on_change")}), c.r.add(ButtonOptions{.label = "Ok", .on_press = NOTHING}); });
        c.start();
        c.operate("wake-hour", {.op = Op::Nudge, .delta = 1}), c.operate("wake-minute", {.op = Op::Nudge, .delta = -1}), c.operate("wake-minute", {.op = Op::Nudge, .delta = -1});
        c.set("wake", "minute", "57", [&] { c.r.get<TimePicker>("wake").set(8, 57); });
        c.turn(1), c.press(), c.turn(1), c.press(), c.turn(1);
    }
    {
        Case c(all, "values_stay_in_range", {26}, "What is passed in beyond the end is the end");
        c.r.add(NowPlayingOptions{.title = "A", .seconds = 215, .at = 215.4f, .on_seek = c.hear("player-position", "on_seek"), .transport = {.on_play = NOTHING}});
        c.start();
        c.set("player-position", "at", "-3", [&] { c.r.get<NowPlaying>("player-position").set_at(-3); });
        c.operate("player-position", {.op = Op::Set, .value = 900});
    }
    {
        Case c(all, "ranges_stay_in_range", {26}, "Whatever has a range");
        c.r.page({}, [&] {
            c.r.add(SliderOptions{.label = "Volume", .value = 400, .on_change = NOTHING}), c.r.add(RangeSliderOptions{.label = "Heat", .low = -10, .high = 400, .on_change = NOTHING}), c.r.add(RatingOptions{.label = "Stars", .value = 9, .on_change = NOTHING});
            c.r.add(AlphaSliderOptions{.label = "Tint", .value = 140, .on_change = NOTHING});
        });
        c.start();
    }
}

static void lists_and_notices(Json &all)
{
    const auto rows = [](std::vector<std::string> labels) {
        std::vector<ListItem> items;
        for (std::string &label : labels) {
            items.push_back({.label = std::move(label)});
        }
        return items;
    };
    const auto as_json = [](const std::vector<std::string> &labels) {
        std::string out;
        for (const std::string &label : labels) {
            out += (out.empty() ? "" : ",") + ("{\"label\":" + Json::quoted(label)) + "}";
        }
        return "[" + out + "]";
    };
    // The list asks this for its rows, so that they can change
    std::vector<std::string> now;
    const auto changing = [&](Case &c, std::vector<std::string> first) {
        now = std::move(first);
        const Ref<List> one = c.r.add(ListOptions{.title = "Mail", .on_pick = c.hear("mail", "on_pick"), .on_focus = c.hear("mail", "on_focus")}, rows(now));
        one->set_item([&now](int i) { return ListItem{.label = now[static_cast<size_t>(i)]}; });
        return one;
    };
    const auto change = [&](Case &c, std::vector<std::string> to) { c.set("mail", "items", as_json(to), [&] { now = to, c.r.get<List>("mail").set_count(static_cast<int>(to.size())); }); };
    {
        Case c(all, "rows_are_data", {9, 23}, "Other rows show at once, and others hear of them. The dial stays with its row by the id, wherever that is now");
        changing(c, {"Ada", "Ben", "Cleo"});
        c.start();
        c.turn(1), c.remember("a");
        change(c, {"New", "Ada", "Ben", "Cleo"});
        c.press();
        change(c, {"Ben", "Cleo"});
        c.operate("mail", {.op = Op::Select}, "a");
    }
    {
        Case c(all, "a_row_that_is_gone", {23}, "The focus stays at its number, on another row. What was meant for the one before is refused: there is another key");
        changing(c, {"Ada", "Ben", "Cleo"});
        c.start();
        c.turn(1), c.remember("a");
        change(c, {"Ada", "Dora", "Cleo"});
        c.operate("mail", {.op = Op::Select}, "a"), c.remember("b"), c.operate("mail", {.op = Op::Select}, "b");
        change(c, {"Ada"});
        c.press();
    }
    {
        Case c(all, "a_list_lets_go", {}, "back lets go of a list when there is something else, so that the dial can go there. Alone there is nothing to let go for");
        const Ref<List> all_of_them = c.r.add(ListOptions{.title = "Mail", .on_pick = c.hear("mail", "on_pick"), .on_focus = c.hear("mail", "on_focus")}, rows({"Ada", "Ben", "Cleo"}));
        c.r.add(SearchFieldOptions{.label = "Find", .list = all_of_them, .width = 270, .on_change = NOTHING});
        c.start();
        c.press(), c.press(), c.turn(1), c.press(), c.back(), c.turn(1), c.turn(-1), c.press(), c.turn(1);
        c.remove("find");
        c.back();
    }
    {
        Case c(all, "pages_of_a_carousel", {23}, "Their ids are made from their labels");
        c.r.page({}, [&] { c.r.add(CarouselOptions{.label = "Rooms", .height = 100, .on_change = c.hear("rooms", "on_change"), .chosen = 1}, {{"Kitchen", {}}, {"Hall", {}}, {"Hall", {}}, {"", {}}}); });
        c.start();
        c.operate("rooms", {.op = Op::Select, .option = "hall-2"}), c.operate("rooms", {.op = Op::Select, .option = "page-2"}), c.operate("rooms", {.op = Op::Select, .option = "page-4"});
    }
    {
        Case c(all, "a_toast_stays_for_the_dial", {11}, "One with something to press doesn't go while it has the focus, and goes when the dial leaves it after its time");
        c.r.page({}, [&] { c.r.add(ButtonOptions{.label = "Under", .on_press = c.hear("under", "on_press")}); });
        c.r.add(ToastOptions{.text = "Deleted", .action = "Undo", .on_action = c.hear("undo", "on_action"), .ms = 5000});
        c.start();
        c.turn(1), c.turn(1), c.wait(20000), c.turn(-1);
        c.add([&] { c.r.add(ToastOptions{.text = "Deleted", .action = "Undo", .on_action = c.hear("undo", "on_action"), .ms = 5000}); });
        c.turn(1), c.wait(20000), c.press();
    }
    {
        Case c(all, "a_toast_waits_for_another", {17}, "A new one doesn't take the place of one that has the focus. It comes when that one was used or left, and its time begins then");
        c.r.page({}, [&] { c.r.add(ButtonOptions{.label = "Under", .on_press = c.hear("under", "on_press")}); });
        c.r.add(ToastOptions{.text = "One", .action = "Undo", .on_action = c.hear("undo", "on_action"), .ms = 5000});
        c.start();
        c.turn(1), c.turn(1);
        c.add([&] { c.r.add(ToastOptions{.text = "Two", .action = "Open", .on_action = c.hear("open", "on_action"), .ms = 5000}); });
        c.wait(20000), c.press(), c.wait(1000), c.operate("open", {});
        c.add([&] { c.r.add(ToastOptions{.text = "Three", .action = "Keep", .on_action = NOTHING, .ms = 5000}); });
        c.add([&] { c.r.add(ToastOptions{.text = "Four", .action = "Drop", .on_action = NOTHING, .ms = 5000}); });
        c.wait(10000);
    }
    {
        Case c(all, "closed_and_back", {25}, "What a person closed shows again when the app says something else, and only then");
        c.r.page({}, [&] { c.r.add(AlertOptions{.title = "No network", .id = "notice", .can_close = true, .on_close = c.hear("notice", "on_close")}); });
        c.start();
        c.operate("notice", {});
        c.set("notice", "title", "\"No network\"", [&] { c.r.get<Alert>("notice").set("No network", ""); });
        c.set("notice", "title", "\"Disk full\"", [&] { c.r.get<Alert>("notice").set("Disk full", ""); });
        c.operate("notice", {});
        c.set("notice", "text", "\"Delete something.\"", [&] { c.r.get<Alert>("notice").set("Disk full", "Delete something."); });
    }
}

// --- Added in the third round -------------------------------------------------------------------------------------

static std::string labels_as_json(const std::vector<std::string> &labels)
{
    std::string out;
    for (const std::string &label : labels) {
        out += (out.empty() ? "" : ",") + ("{\"label\":" + Json::quoted(label)) + "}";
    }
    return "[" + out + "]";
}

static std::vector<Choice> choices_of(const std::vector<std::string> &labels)
{
    std::vector<Choice> all;
    for (const std::string &label : labels) {
        all.push_back({.label = label});
    }
    return all;
}

template <class T, class Options> static void choices_change(Json &all, const char *name)
{
    Case c(all, name, {23, 28}, "What is chosen and where the dial is stay, by the id. If what was chosen is gone none is, as nobody chose what is there now. If the dial was on it, it stays at the number, and what was meant for the one before is refused");
    c.r.page({}, [&] {
        Options options;
        options.label = "Size", options.choices = choices_of({"S", "M", "L"}), options.chosen = 1, options.on_change = c.hear("size", "on_change");
        c.r.add(std::move(options));
        c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING});
    });
    const auto change = [&](const std::vector<std::string> &to) { c.set("size", "choices", labels_as_json(to), [&] { c.r.get<T>("size").set_choices(choices_of(to)); }); };
    c.own_values();
    c.start();
    c.turn(1), c.turn(2), c.remember("a");
    change({"XS", "S", "M", "L"});
    c.operate("size", {.op = Op::Select}, "a");
    change({"L", "XL"});
    c.turn(1), c.remember("b");
    change({"L"});
    c.operate("size", {.op = Op::Select}, "b"), c.press();
    change({"S", "M"});
    c.turn(2), c.operate("size", {.op = Op::Select}), c.operate("size", {.op = Op::Move, .delta = 1});
    change({});
    c.operate("size", {.op = Op::Select}), c.turn(-1), c.turn(1);
}

static void choices_and_values(Json &all)
{
    choices_change<Segmented, SegmentedOptions>(all, "choices_of_a_segmented_control");
    choices_change<Tabs, TabsOptions>(all, "choices_of_tabs");
    choices_change<Radio, RadioOptions>(all, "choices_of_a_radio_group");
    {
        Case c(all, "choices_that_come_later", {28}, "What was said to be chosen before there was anything to choose from counts once there is");
        c.r.page({}, [&] {
            c.r.add(SegmentedOptions{.label = "Size", .chosen = 1, .on_change = NOTHING});
            c.r.add(SelectOptions{.label = "Theme", .chosen = 1, .on_change = NOTHING});
            c.r.add(WheelOptions{.label = "Brew", .chosen = 1, .on_change = NOTHING});
        });
        c.own_values();
        c.start();
        c.set("size", "choices", labels_as_json({"S", "M"}), [&] { c.r.get<Segmented>("size").set_choices(choices_of({"S", "M"})); });
        c.set("theme", "choices", labels_as_json({"Slate", "Sand"}), [&] { c.r.get<Select>("theme").set_choices(choices_of({"Slate", "Sand"})); });
        c.set("brew", "items", "[\"Filter\",\"Lungo\"]", [&] { c.r.get<Wheel>("brew").set_items({"Filter", "Lungo"}); });
    }
    {
        Case c(all, "choices_of_a_select", {23, 28}, "The same, and its list stays on its row while it is open. It closes if nothing is left");
        c.r.page({}, [&] { c.r.add(SelectOptions{.label = "Theme", .choices = choices_of({"Slate", "Sand"}), .chosen = 1, .on_change = c.hear("theme", "on_change")}), c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
        const auto change = [&](const std::vector<std::string> &to) { c.set("theme", "choices", labels_as_json(to), [&] { c.r.get<Select>("theme").set_choices(choices_of(to)); }); };
        c.own_values();
        c.start();
        change({"Moss", "Slate", "Sand"});
        c.operate("theme", {});
        change({"Rust", "Moss", "Slate", "Sand"});
        c.turn(-1), c.press();
        change({"Rust", "Sand"});
        c.operate("theme", {});
        change({});
    }
    {
        Case c(all, "items_of_a_wheel", {23, 28}, "It stays on its value. If that is gone, something else is in its middle: it stays at the number, and what was meant for the one before is refused");
        c.r.page({}, [&] { c.r.add(WheelOptions{.label = "Brew", .items = {"Filter", "Espresso", "Lungo"}, .chosen = 1, .on_change = c.hear("brew", "on_change")}), c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
        const auto change = [&](const std::vector<std::string> &to) {
            Json json;
            json.value(to);
            c.set("brew", "items", json.out, [&] { c.r.get<Wheel>("brew").set_items(to); });
        };
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.remember("a");
        change({"Mocha", "Filter", "Espresso", "Lungo"});
        c.operate("brew", {.op = Op::Move, .delta = 1}, "a"), c.remember("b");
        change({"Mocha", "Filter"});
        c.operate("brew", {.op = Op::Move, .delta = -1}, "b"), c.turn(-1);
    }
    {
        Case c(all, "items_of_a_radial_menu", {23, 28}, "The dial stays on its item");
        c.r.page({}, [&] { c.r.add(RadialOptions{.label = "Fan", .items = {{.label = "Off"}, {.label = "On"}}, .size = 240, .on_pick = c.hear("fan", "on_pick")}); });
        const auto change = [&](const std::vector<std::string> &to) {
            c.set("fan", "items", labels_as_json(to), [&] {
                std::vector<ListItem> items;
                for (const std::string &label : to) {
                    items.push_back({.label = label});
                }
                c.r.get<Radial>("fan").set_items(std::move(items));
            });
        };
        c.own_values();
        c.start();
        c.turn(1), c.turn(1), c.remember("a");
        change({"Auto", "Off", "On"});
        c.press();
        change({"Auto", "Off"});
        c.operate("fan", {.op = Op::Select}, "a"), c.press();
    }
    {
        Case c(all, "colors_of_swatches", {23, 28}, "The same, by the colour. Those that were used last stay as well");
        c.r.page({}, [&] { c.r.add(SwatchesOptions{.label = "Accent", .colors = {{"#ff6f73"}, {"#ffc93c"}}, .value = "#ffc93c", .on_change = c.hear("accent", "on_change")}), c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
        const auto change = [&](const std::vector<std::string> &to) {
            std::string json;
            std::vector<Swatch> colors;
            for (const std::string &color : to) {
                json += (json.empty() ? "" : ",") + ("{\"color\":" + Json::quoted(color)) + "}";
                colors.push_back({color});
            }
            c.set("accent", "colors", "[" + json + "]", [&] { c.r.get<Swatches>("accent").set_colors(colors); });
        };
        c.own_values();
        c.start();
        c.turn(1), c.turn(1), c.remember("a");
        change({"#3d9bff", "#ff6f73", "#FFC93C"});
        change({"#3d9bff", "#ff6f73"});
        c.operate("accent", {.op = Op::Select}, "a"), c.press();
    }
    {
        Case c(all, "a_field_may_hold_what_isnt_valid", {29}, "What the app says is in a field is, as far as it can show it, and it says why that won't do. What others or a person set all at once has to be valid");
        c.r.page({}, [&] {
            c.r.add(HostOptions{.label = "Server", .value = "a..B", .on_change = c.hear("server", "on_change")});
            c.r.add(TextFieldOptions{.label = "Name", .value = "Ada", .max_length = 3, .on_change = c.hear("name", "on_change"), .required = true});
            c.r.add(Ipv4Options{.label = "Router", .value = "8.8.8.8", .kind = Ipv4Kind::Private, .on_change = c.hear("router", "on_change")});
            c.r.add(PortOptions{.label = "Port", .value = 443, .on_change = c.hear("port", "on_change")});
        });
        c.start();
        const auto hold = [&](const char *id, const std::string &text) { c.set(id, "value", Json::quoted(text), [&] { c.r.get<Field>(id).hold_value(text); }); };
        hold("server", "nas."), c.operate("server", {.op = Op::Set, .option = "-"}), c.operate("server", {.op = Op::Set, .option = "nas"});
        hold("name", ""), hold("name", "Grace"), hold("name", "a\tb");
        hold("router", "1.1.1.1"), hold("router", "1.1.1"), hold("router", "");
        c.set("port", "value", "70000", [&] { c.r.get<Field>("port").hold_value("70000"); });
        c.set("port", "value", "22", [&] { c.r.get<Field>("port").hold_value("22"); });
    }
    {
        Case c(all, "half_a_code", {30}, "Each box is told, so that an app can keep the value like any other. Empty boxes that others come after are hyphens");
        c.r.page({}, [&] { c.r.add(CodeFieldOptions{.label = "Code", .digits = 3, .on_change = c.hear("code", "on_change"), .on_done = c.hear("code", "on_done")}), c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
        c.start();
        const auto hold = [&](const std::string &text) { c.set("code", "value", Json::quoted(text), [&] { c.r.get<Field>("code").hold_value(text); }); };
        c.turn(1), c.press(), c.turn(2), c.press(), c.press(), c.turn(3), hold("1-2"), c.press();
        hold("98"), hold("9x"), hold("9876"), c.operate("code", {.op = Op::Set, .option = "98"}), c.operate("code", {.op = Op::Set, .option = "987"}), c.operate("code", {.op = Op::Set, .option = "987"}), hold("");
    }
    {
        Case c(all, "changed_and_now", {31}, "Everything with a value can say that it wasn't sent yet, and what it is elsewhere. Only the app says so, and takes it back");
        c.r.page({}, [&] {
            c.r.add(SwitchOptions{.label = "Pump", .on = true, .on_change = c.hear("pump", "on_change"), .changed = true, .now = "off"});
            c.r.add(SliderOptions{.label = "Level", .value = 20, .on_change = c.hear("level", "on_change")});
            c.r.add(SelectOptions{.label = "Theme", .choices = choices_of({"Slate", "Sand"}), .on_change = NOTHING, .changed = true});
            c.r.add(RangeSliderOptions{.label = "Heat", .on_change = NOTHING, .now = "19 - 22"});
        });
        c.start();
        c.operate("pump", {.op = Op::Flip, .on = false}), c.operate("level", {.op = Op::Set, .value = 30});
        c.set("level", "changed", "true", [&] { c.r.get<Slider>("level").set_changed(true); });
        c.set("level", "now", "\"25\"", [&] { c.r.get<Slider>("level").set_now("25"); });
        c.set("pump", "changed", "false", [&] { c.r.get<Switch>("pump").set_changed(false); });
        c.set("pump", "now", "\"\"", [&] { c.r.get<Switch>("pump").set_now(""); });
    }
    {
        Case c(all, "a_key_has_to_be_said", {32, 111}, "Select without an option takes what the list says is focused. While nothing is, it is an unknown option, and nothing is typed. A keypad for a secret never says where the dial is, as that would tell the digits one after the other: there it always has to be said");
        c.r.page({}, [&] { c.r.add(KeypadOptions{.label = "Channel", .digits = 2, .secret = false, .on_done = c.hear("channel", "on_done")}), c.r.add(KeyboardOptions{.label = "Keys", .layout = KeyLayout::Digits, .on_key = c.hear("keys", "on_key")}), c.r.add(KeypadOptions{.label = "Code", .digits = 2, .on_done = c.hear("code", "on_done")}); });
        c.start();
        c.operate("channel", {.op = Op::Select}), c.operate("keys", {.op = Op::Select});
        c.turn(1), c.operate("channel", {.op = Op::Select}), c.operate("keys", {.op = Op::Select}), c.press(), c.operate("code", {.op = Op::Focus, .index = 1}), c.operate("code", {.op = Op::Select}), c.operate("code", {.op = Op::Select, .option = "5"});
    }
    {
        Case c(all, "a_nudge_without_effect", {33}, "One that changes nothing says so and tells nobody, at an end as well as all the way around");
        c.r.page({}, [&] {
            c.r.add(ColorOptions{.label = "Lamp", .hue = 10, .light = 100, .on_change = c.hear("lamp", "on_change")});
            c.r.add(TimeOptions{.label = "Wake", .hour = 7, .on_change = c.hear("wake", "on_change")});
            c.r.add(Ipv4Options{.label = "Router", .value = "10.0.0.1", .on_change = c.hear("router", "on_change")});
        });
        c.start();
        c.operate("lamp-light", {.op = Op::Nudge, .delta = 1}), c.operate("lamp-hue", {.op = Op::Nudge, .delta = 360}), c.operate("lamp-hue", {.op = Op::Nudge, .delta = -11});
        c.operate("wake-hour", {.op = Op::Nudge, .delta = 24}), c.operate("wake-minute", {.op = Op::Nudge, .delta = 60}), c.operate("router-part-1", {.op = Op::Nudge, .delta = 256});
    }
    for (const bool radial : {false, true}) {
        Case c(all, radial ? "the_ring_of_a_chooser" : "the_list_of_a_chooser", {34}, "It is named after the chooser, whatever id it was given itself");
        c.r.add(ChooserOptions{.id = "place", .list = {.title = "Where to", .id = "mine", .on_pick = c.hear("place", "on_pick")}, .radial = radial, .on_closed = c.hear("place", "on_closed")}, {{.label = "Home"}, {.label = "Work"}});
        c.start();
        c.operate(radial ? "place-ring" : "place-list", {.op = Op::Select, .option = "work"});
    }
    {
        Case c(all, "a_page_that_grows", {27}, "The dial gets to what comes into a page after it was made. What was alone and held is let go of as any other from then on");
        c.r.page({}, [&] { c.r.add(SliderOptions{.label = "Volume", .value = 20, .max = 40, .on_change = c.hear("volume", "on_change")}); });
        c.start();
        c.turn(1), c.back();
        c.add_to("page", [&] { c.r.add(ButtonOptions{.label = "Go", .on_press = c.hear("go", "on_press")}); });
        c.turn(1), c.back(), c.turn(1), c.turn(1);
        c.add_to("page", [&] { c.r.add(ButtonOptions{.label = "Last", .on_press = c.hear("last", "on_press")}); });
        c.turn(1), c.press();
        c.remove("last"), c.turn(1), c.turn(-1);
    }
}

// --- Added in the fourth round ------------------------------------------------------------------------------------

static void mended_in_the_fourth_round(Json &all)
{
    {
        Case c(all, "nothing_to_choose_from", {33, 40}, "Moving and picking have no effect where there is nothing, alike in a wheel and a radial menu. Going to an item by its number is still an argument that makes no sense");
        c.r.page({}, [&] { c.r.add(WheelOptions{.label = "Brew", .on_change = c.hear("brew", "on_change")}), c.r.add(RadialOptions{.label = "Fan", .size = 240, .on_pick = c.hear("fan", "on_pick")}); });
        c.start();
        for (const char *id : {"brew", "fan"}) {
            c.operate(id, {.op = Op::Move, .delta = 1}), c.operate(id, {.op = Op::Select}), c.operate(id, {.op = Op::Select, .option = "x"}), c.operate(id, {.op = Op::Focus, .index = 0});
        }
    }
    {
        Case c(all, "nothing_among_choices_and_swatches", {33, 40}, "Selecting has no effect either where there is nothing to choose from, whatever it is asked for");
        c.r.page({}, [&] { c.r.add(SegmentedOptions{.label = "Mode", .on_change = c.hear("mode", "on_change")}), c.r.add(TabsOptions{.label = "View", .on_change = c.hear("view", "on_change")}), c.r.add(SwatchesOptions{.label = "Paint", .on_change = c.hear("paint", "on_change")}); });
        c.start();
        for (const char *id : {"mode", "view", "paint"}) {
            c.operate(id, {.op = Op::Select}), c.operate(id, {.op = Op::Select, .option = "x"}), c.operate(id, {.op = Op::Move, .delta = 1}), c.operate(id, {.op = Op::Focus, .index = 0});
        }
    }
    {
        Case c(all, "nothing_in_a_list", {33, 40}, "The same for a list, which has the screen to itself");
        c.r.add(ListOptions{.title = "Mail", .on_pick = c.hear("mail", "on_pick"), .on_focus = c.hear("mail", "on_focus")}, {});
        c.start();
        c.operate("mail", {.op = Op::Move, .delta = 1}), c.operate("mail", {.op = Op::Select}), c.operate("mail", {.op = Op::Select, .option = "x"}), c.operate("mail", {.op = Op::Focus, .index = 0});
    }
    {
        Case c(all, "the_end_of_a_breadcrumb", {41}, "Its last part is where one is. It is in the list, but no place for the dial, so going there has no effect");
        c.r.page({}, [&] { c.r.breadcrumb("Where", choices_of({"Home", "Music", "Jazz"}), c.hear("where", "on_change")); });
        c.start();
        c.operate("where", {.op = Op::Focus, .index = 2}), c.operate("where", {.op = Op::Focus, .index = 1}), c.operate("where", {.op = Op::Move, .delta = 1}), c.operate("where", {.op = Op::Focus, .index = 3});
        c.operate("where", {.op = Op::Move, .delta = -1}), c.operate("where", {.op = Op::Select});
    }
    {
        Case c(all, "the_whole_says_what_is_new", {31, 42}, "changed and now are about all of what is in a field. The ranges of its parts don't repeat them, and neither does the list of a select. Of two ranges that are the value together, both say it");
        c.r.page({}, [&] {
            c.r.add(Ipv4Options{.label = "Router", .value = "10.0.0.1", .on_change = c.hear("router", "on_change"), .changed = true, .now = "10.0.0.2"});
            c.r.add(TimeOptions{.label = "Wake", .hour = 7, .on_change = c.hear("wake", "on_change"), .changed = true, .now = "6:30"});
        });
        c.start();
        c.operate("router-part-4", {.op = Op::Nudge, .delta = 4});
    }
    {
        Case c(all, "what_has_no_name", {}, "A rating without a label is called one, and so is the cross of an alert without a title. Their ids are from no word");
        c.r.page({}, [&] { c.r.add(RatingOptions{.value = 3, .on_change = NOTHING}), c.r.add(AlertOptions{.text = "The disk is full.", .can_close = true, .on_close = c.hear("close", "on_close")}); });
        c.start();
        c.set("close", "title", "\"Disk full\"", [&] { c.r.get<Alert>("close").set("Disk full", "The disk is full."); });
    }
    {
        Case c(all, "a_title_that_changes", {5, 61}, "A component is the same one while its words change, so it keeps the id that it was given or that was made of its first label. Only one that is made anew gets an id from its new words");
        c.r.page({}, [&] { c.r.add(AlertOptions{.title = "No network", .text = "Try again.", .can_close = true, .on_close = c.hear("close-no-network", "on_close")}), c.r.add(ButtonOptions{.label = "Save", .on_press = c.hear("save", "on_press")}); });
        c.start();
        c.set("close-no-network", "title", "\"Disk full\"", [&] { c.r.get<Alert>("close-no-network").set("Disk full", "Try again."); });
        c.set("save", "label", "\"Keep\"", [&] { c.r.get<Button>("save").set_label("Keep"); });
        c.operate("close-no-network", {}), c.operate("save", {});
    }
}

static void points_and_rows(Json &all)
{
    Case c(all, "points_of_a_chart", {23, 28, 45}, "A press holds a chart, and turning goes from point to point. It is on the last one until somebody goes elsewhere, and then stays on that by its id while others come. If it is gone, it stays at the number and the context gets another key");
    const auto points = [](const std::vector<std::string> &labels) {
        std::vector<Point> some;
        for (const std::string &label : labels) {
            some.push_back({label, static_cast<float>(label[0] - 'A')});
        }
        return some;
    };
    c.r.page({}, [&] { c.r.add(LineChartOptions{.label = "Heat", .points = points({"A", "B", "C"}), .on_change = c.hear("heat", "on_change")}), c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
    const auto change = [&](const std::vector<std::string> &to) {
        std::string json;
        for (const Point &one : points(to)) {
            json += (json.empty() ? "" : ",") + ("{\"label\":" + Json::quoted(one.label)) + ",\"value\":" + std::to_string(static_cast<int>(one.value)) + "}";
        }
        c.set("heat", "points", "[" + json + "]", [&] { c.r.get<LineChart>("heat").set_points(points(to)); });
    };
    c.own_values();
    c.start();
    change({"B", "C", "D"});
    c.turn(1), c.press(), c.turn(-1), c.turn(-9), c.remember("a");
    change({"A", "B", "C", "D"});
    c.operate("heat", {.op = Op::Move, .delta = 1}, "a");
    change({"D", "E"});
    c.operate("heat", {.op = Op::Move, .delta = -1}, "a"), c.operate("heat", {.op = Op::Select, .option = "d"}), c.operate("heat", {.op = Op::Select, .option = "z"}), c.operate("heat", {.op = Op::Focus, .index = 1}), c.operate("heat", {.op = Op::Select});
    change({"D", "E", "F"});
    change({});
    c.operate("heat", {.op = Op::Move, .delta = 1}), c.operate("heat", {.op = Op::Select}), c.press();
}

static void lines_that_arrive(Json &all)
{
    Case c(all, "lines_that_arrive", {46}, "The last line stays in view until somebody scrolls up. From then on what is in view stays, and it says how many are new below. At the end it follows again. Lines keep their ids when the oldest go");
    c.r.page({}, [&] { c.r.add(LogViewOptions{.label = "Engine", .lines = {"a", "b", "c", "d"}, .rows = 2, .most = 5}), c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
    const auto add = [&](const char *line) {
        c.call("engine", "add", Json::quoted(line), [&] { c.r.get<LogView>("engine").add(line); });
    };
    c.start();
    add("e"), c.turn(1), c.press(), c.turn(-2), add("f"), add("g"), c.turn(1), c.operate("engine", {.op = Op::Select, .option = "line-7"}), add("h");
    c.operate("engine", {.op = Op::Move, .delta = -9}), c.operate("engine", {.op = Op::Focus, .index = 4}), c.operate("engine", {.op = Op::Select, .option = "line-1"});
}

static void more_to_choose_with(Json &all)
{
    {
        Case c(all, "a_tree", {16, 23, 47}, "A press opens or closes what has others in it, and picks what has none. To others each that can be opened is a toggle, which says which way, and only what can be picked is in the list. The dial stays on its row when others come or go");
        const std::vector<TreeNode> nodes = {{"", "Music"}, {"", "Jazz", "music"}, {"", "Dub", "music"}, {"", "Films"}, {"", "Old", "films"}, {"", "Notes"}};
        c.r.page({}, [&] { c.r.add(TreeOptions{.label = "Folders", .nodes = nodes, .on_change = c.hear("folders", "on_change"), .on_open = c.hear("folders", "on_open")}); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(2), c.press(), c.press(), c.operate("folders-open-music", {.op = Op::Flip, .on = true}), c.operate("folders-open-films", {.op = Op::Flip, .on = true}), c.operate("folders-open-films", {.op = Op::Flip}), c.operate("folders-open-films", {});
        c.operate("folders", {.op = Op::Select, .option = "old"}), c.operate("folders", {.op = Op::Select, .option = "films"}), c.remember("a"), c.operate("folders-open-music", {.op = Op::Flip, .on = false}), c.operate("folders", {.op = Op::Select}, "a"), c.operate("folders", {.op = Op::Move, .delta = 1});
        const std::vector<TreeNode> fewer = {{"", "Films"}, {"", "Notes"}};
        c.set("folders", "nodes", R"([{"label":"Films"},{"label":"Notes"}])", [&] { c.r.get<Tree>("folders").set_nodes(fewer); });
    }
    {
        Case c(all, "from_one_list_to_the_other", {23, 48}, "A press moves an item, and the dial goes with it, so that another press takes it back. To others it is in one list or in the other, and who names it where it isn't any more is refused");
        c.r.page({}, [&] { c.r.add(TransferListOptions{.label = "Play", .items = {{"", "A"}, {"", "B"}, {"", "C"}, {"", "D"}}, .chosen = {"d"}, .most = 2, .on_change = c.hear("play", "on_change")}); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.press(), c.press(), c.turn(-1), c.press(), c.turn(-1);
        c.operate("play-available", {.op = Op::Select, .option = "b"}), c.operate("play-available", {.op = Op::Select, .option = "a"}), c.operate("play-chosen", {.op = Op::Select, .option = "d"}), c.operate("play-chosen", {.op = Op::Select, .option = "d"}), c.operate("play-available", {.op = Op::Select, .option = "d"});
        c.set("play", "chosen", "[\"c\",\"gone\"]", [&] { c.r.get<TransferList>("play").set_chosen({"c", "gone"}); });
    }
    {
        Case c(all, "tags_come_and_go", {23, 39, 49}, "A press on a tag takes it away, and one on the last place opens the keyboard for another. Others say whether they add or remove one. What makes two of one is refused, and all that is set at once has to do. If the app has fewer the dial goes to the place for another one, and a tag that goes under the dial gives another key, the last one of a required field as well");
        c.r.page({}, [&] { c.r.add(TagFieldOptions{.label = "Genres", .tags = {"Jazz", "Dub"}, .most = 3, .max_length = 8, .on_change = c.hear("genres", "on_change"), .required = true}); });
        c.own_values();
        c.start();
        c.turn(1), c.turn(1), c.press(), c.operate("genres-add", {.option = "Folk"}), c.operate("genres-add", {.option = "FOLK"}), c.operate("genres-add", {.option = "Soul, Ska"}), c.operate("genres-add", {}), c.operate("genres-add", {.option = "Drum and Bass"});
        c.operate("genres-remove", {.option = "jazz"}), c.operate("genres-remove", {.option = "jazz"}), c.operate("genres-remove", {}), c.operate("genres", {.op = Op::Set, .option = "Ska, Soul, Dub"}), c.operate("genres-add", {.option = "Jazz"}), c.operate("genres", {.op = Op::Set, .option = "a, b, c, d"});
        c.set("genres", "tags", "[\"Dub\",\"Dub\"]", [&] { c.r.get<TagField>("genres").hold_value("Dub, Dub"); });
        c.set("genres", "tags", "[\"Dub\"]", [&] { c.r.get<TagField>("genres").hold_value("Dub"); });
        c.turn(-5), c.press(), c.operate("genres-add", {.option = "Folk"}), c.turn(-1), c.press();
    }
    {
        Case c(all, "typing_a_tag", {36, 39, 49}, "A keyboard that is really there types into the last place. A comma adds what was typed, a press as well, and Backspace takes away the last letter or else the last tag. What is pasted is taken whole or not at all");
        c.r.page({}, [&] { c.r.add(TagFieldOptions{.label = "Genres", .tags = {"Jazz"}, .on_change = c.hear("genres", "on_change")}); });
        c.own_values();
        c.start();
        const auto field = [&]() -> Field & { return c.r.get<Field>("genres"); };
        c.turn(1);
        for (const char *letter : {"D", "u", "p"}) {
            c.key("genres", "type", Json::quoted(letter), [&] { field().enter(letter); });
        }
        c.key("genres", "backspace", "1", [&] { field().erase(); });
        for (const char *letter : {"b", ",", ","}) {
            c.key("genres", "type", Json::quoted(letter), [&] { field().enter(letter); });
        }
        c.key("genres", "backspace", "1", [&] { field().erase(); });
        c.key("genres", "paste", "\"Folk, Ska\"", [&] { field().paste("Folk, Ska"); });
        c.key("genres", "paste", "\"Soul, folk\"", [&] { field().paste("Soul, folk"); });
        c.key("genres", "type", "\"X\"", [&] { field().enter("X"); });
        c.press();
    }
    {
        Case c(all, "typing_on_after_a_tag", {8, 36, 49}, "The app has the tags and says them again after each change. What is typed right after the comma is the beginning of the next tag: none of its letters is lost, and the tag before it is there once");
        c.r.page({}, [&] { c.r.add(TagFieldOptions{.label = "Genres", .tags = {"Jazz"}, .on_change = c.hear("genres", "on_change")}); });
        c.start();
        const auto field = [&]() -> Field & { return c.r.get<Field>("genres"); };
        const auto say = [&](const char *json, std::vector<std::string> tags) { c.set("genres", "tags", json, [&] { c.r.get<TagField>("genres").set_tags(tags); }); };
        c.turn(2);
        for (const char *letter : {"D", "u", "b", ",", "S", "k"}) {
            c.key("genres", "type", Json::quoted(letter), [&] { field().enter(letter); });
        }
        say("[\"Jazz\",\"Dub\"]", {"Jazz", "Dub"});
        c.key("genres", "type", "\"a\"", [&] { field().enter("a"); }), c.key("genres", "type", "\",\"", [&] { field().enter(","); });
        say("[\"Jazz\",\"Dub\",\"Ska\"]", {"Jazz", "Dub", "Ska"});
    }
    {
        Case c(all, "colors_of_a_gradient", {23, 53}, "Each colour has a name that it keeps while others come and go, so that nobody moves another one than they meant. One stays between its neighbours. Two are the least");
        c.r.page({}, [&] { c.r.add(GradientFieldOptions{.label = "Sky", .value = "#f00 0%, #00f 100%", .on_change = c.hear("sky", "on_change")}); });
        c.own_values();
        c.start();
        c.turn(1), c.turn(2), c.press(), c.press(), c.turn(200), c.turn(-30), c.press(), c.operate("back", {});
        c.operate("sky-add", {.option = "#0f0 20%"}), c.operate("sky-color-3", {.op = Op::Nudge, .delta = -5}), c.operate("sky-color-4", {.op = Op::Set, .value = 90}), c.operate("sky-color-4-is", {.op = Op::Set, .option = "#fff"}), c.operate("sky-color-4-is", {.op = Op::Set, .option = "white"});
        c.operate("sky-remove", {.option = "color-1"}), c.operate("sky-remove", {.option = "color-1"}), c.operate("sky-remove", {.option = "color-2"}), c.operate("sky-remove", {.option = "color-3"}), c.operate("sky-add", {.option = "#0f0"});
        c.operate("sky", {.op = Op::Set, .option = "#fff, #000"}), c.operate("sky", {.op = Op::Set, .option = "#fff"});
    }
    {
        Case c(all, "typing_narrows_a_combo_box", {50}, "Its list has a field for text over it, <id>-find, which the dial gets to once it lets go of the list. Being done with the text picks the row that is left, if it is one. Others see the select, as nobody has to type for them, and opening it twice opens one list");
        c.r.page({}, [&] { c.r.add(ComboBoxOptions{.label = "Country", .choices = choices_of({"Austria", "Australia", "Chile"}), .on_change = c.hear("country", "on_change")}), c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
        c.own_values();
        c.start();
        c.operate("country", {.option = "chile"}), c.turn(1), c.press(), c.operate("country", {}), c.back(), c.turn(1), c.press();
        const auto type = [&](const char *letter) { c.key(c.scene.stage->focused()->id(), "type", Json::quoted(letter), [&] { static_cast<Field *>(c.scene.stage->focused())->enter(letter); }); };
        type("a"), type("u"), type("s"), c.press(), type("t"), type("r"), type("i"), c.press(), c.press(), c.operate("country", {.option = "chile"}), c.back(), c.back();
    }
    {
        Case c(all, "the_day_that_was_wanted", {8, 55}, "The app holds the date and says what it was told, each time. That is the same again, so the 31st comes back after February. If it says another day, that is the one that is wanted from then on");
        c.r.page({}, [&] { c.r.add(DateFieldOptions{.label = "Day", .value = "2026-01-31", .on_change = c.hear("day", "on_change")}), c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
        c.start();
        const auto say = [&](const char *text) { c.set("day", "value", Json::quoted(text), [&] { c.r.get<DateField>("day").hold_value(text); }); };
        c.turn(1), c.turn(1), c.press(), c.turn(1), say("2026-02-28"), c.turn(1), say("2026-03-31"), c.turn(-1), say("2026-02-28"), say("2026-02-27"), c.turn(1), say("2026-03-27");
    }
    {
        Case c(all, "another_unit", {24, 51}, "The app has its value in the first unit, whichever is shown. Going to another one and back changes nothing, and a step goes by what is shown: 20 degrees are 68, one up is 69, and that is 20.55556");
        const std::vector<Unit> both = {{.label = "C"}, {.label = "F", .factor = 0.5555556f, .offset = -17.77778f, .step = 1}};
        c.r.page({}, [&] { c.r.add(StepperOptions{.label = "Heat", .value = 20.4f, .min = 5, .max = 30, .units = both, .on_change = c.hear("heat", "on_change")}), c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
        c.own_values();
        c.start();
        c.operate("heat-unit", {.op = Op::Select, .option = "f"}), c.operate("heat-unit", {.op = Op::Select, .option = "c"}), c.turn(1), c.press(), c.turn(1), c.turn(-1), c.press(), c.turn(1), c.press(), c.press(), c.turn(1), c.turn(1000);
        c.operate("heat", {.op = Op::Nudge, .delta = 1}), c.operate("heat", {.op = Op::Set, .value = 68}), c.operate("heat", {.op = Op::Set, .value = 1000}), c.operate("heat-unit", {.op = Op::Select, .option = "k"});
    }
    {
        Case c(all, "a_code_nobody_else_gets", {22, 52}, "Others hear that it is there and whether it is locked, and can lead somebody to it. They get neither keys nor how much was entered. Tries are counted, and only the app unlocks it");
        c.r.page({}, [&] { c.r.add(PinPadOptions{.label = "Door", .digits = 2, .tries = 2, .on_done = c.hear("door", "on_done"), .on_locked = c.hear("door", "on_locked")}); });
        c.own_values();
        c.start();
        c.operate("door", {.op = Op::Select, .option = "1"}), c.operate("door", {}), c.press(), c.turn(1), c.press();
        c.call("door", "wrong", "", [&] { c.r.get<PinPad>("door").wrong(); });
        c.press(), c.press();
        c.call("door", "wrong", "", [&] { c.r.get<PinPad>("door").wrong(); });
        c.press(), c.press(), c.operate("door", {}), c.wait(100000);
        c.call("door", "unlock", "", [&] { c.r.get<PinPad>("door").unlock(); });
        c.press(), c.press();
    }
}

static const char *const TERMS = "The boat is yours until Sunday. Bring it back with a full tank. Whoever scratches it tells the harbour master. Dogs are welcome, but not at the wheel. After dark nobody sails without lights. "
                                 "Leave the key in the box beside the office, also when nobody is there. Thank you, and mind the step.";

static void what_cant_be_undone(Json &all)
{
    {
        Case c(all, "held_until_it_is_full", {43}, "How long it is held is all that counts here, so this case waits. Let go of early it has done nothing and says so. It is done once, when its time is over, and not again until it was let go of");
        c.r.page({}, [&] { c.r.add(HoldToConfirmOptions{.label = "Erase", .ms = 5000, .on_confirm = c.hear("erase", "on_confirm")}), c.r.add(ButtonOptions{.label = "Keep", .on_press = c.hear("keep", "on_press")}); });
        c.start();
        c.press_down(), c.press_up(), c.press_down(), c.wait(1000), c.press_up(), c.press_down(), c.wait(10000), c.wait(10000), c.press_up();
        c.press(), c.press_down(), c.turn(1), c.wait(10000), c.press_up(), c.press_down(), c.press_up();
    }
    {
        Case c(all, "held_and_disabled_meanwhile", {3, 43}, "Then it isn't held any more, and nothing comes of it, whatever the hand does");
        c.r.page({}, [&] { c.r.add(HoldToConfirmOptions{.label = "Erase", .ms = 5000, .on_confirm = c.hear("erase", "on_confirm")}), c.r.add(ButtonOptions{.label = "Keep", .on_press = NOTHING}); });
        c.start();
        c.press(), c.press_down();
        c.set("erase", "disabled", "true", [&] { c.r.get<HoldToConfirm>("erase").set_enabled(false); });
        c.wait(10000);
        c.set("erase", "disabled", "false", [&] { c.r.get<HoldToConfirm>("erase").set_enabled(true); });
        c.wait(10000), c.press_up();
    }
    {
        Case c(all, "confirmed_by_others", {6, 43}, "Another program can't hold anything. It confirms, and has to name what it saw: without a key that makes no sense, with an old one it is refused, and an invoke never does it");
        c.r.page({}, [&] {
            c.r.add(HoldToConfirmOptions{.label = "Erase", .on_confirm = c.hear("erase", "on_confirm")});
            c.r.add(SlideToConfirmOptions{.label = "Power off", .on_confirm = c.hear("power-off", "on_confirm")});
            c.r.add(ButtonOptions{.label = "Keep", .on_press = c.hear("keep", "on_press")});
        });
        c.start();
        c.remember("a"), c.operate("erase", {}), c.operate("erase", {}, "a"), c.operate("erase", {.op = Op::Confirm}), c.operate("erase", {.op = Op::Confirm}, "a"), c.operate("power-off", {.op = Op::Confirm}, "a");
        c.operate("keep", {.op = Op::Confirm}, "a"), c.operate("keep", {.op = Op::Confirm});
        c.add([&] { c.r.add(DialogOptions{.title = "Low battery", .buttons = {{.label = "Ok"}}}); });
        c.operate("erase", {.op = Op::Confirm}, "a");
    }
    {
        Case c(all, "slid_all_the_way", {43, 62}, "A press takes the handle, and ten steps bring it across: its end confirms, and lets go. A press before that brings it back, and it says so. back and a tap beside it let go, and that is never a yes");
        c.r.page({}, [&] { c.r.add(SlideToConfirmOptions{.label = "Power off", .on_confirm = c.hear("power-off", "on_confirm")}), c.r.add(ButtonOptions{.label = "Keep", .on_press = NOTHING}); });
        c.start();
        c.turn(1), c.press(), c.turn(9), c.press(), c.press(), c.turn(9), c.back(), c.press(), c.turn(9), c.turn(-1), c.turn(1), c.tap_beside(), c.press(), c.turn(9), c.turn(1), c.turn(1), c.turn(-1), c.press(), c.turn(12);
    }
    {
        Case c(all, "slid_by_a_crown", {21, 43, 62}, "A dial that only turns can do it, too, whatever it is in dial.kinds: a tap beside all controls takes the handle, and turning to the end confirms. Before that the same tap lets go of it, and nothing was done", true);
        c.r.page({}, [&] { c.r.add(ButtonOptions{.label = "Keep", .on_press = c.hear("keep", "on_press")}), c.r.add(SlideToConfirmOptions{.label = "Power off", .on_confirm = c.hear("power-off", "on_confirm")}); });
        c.start();
        c.turn(1), c.turn(1), c.tap_beside(), c.turn(9), c.tap_beside(), c.tap_beside(), c.turn(9), c.turn(1), c.turn(-1);
    }
    {
        Case c(all, "slid_where_it_is_alone", {43, 62}, "The dial has nothing else to go to, so turning takes the handle. One yes is all that comes of one turning. It has to be turned back, or pressed, before the next");
        c.r.page({}, [&] { c.r.add(SlideToConfirmOptions{.label = "Power off", .on_confirm = c.hear("power-off", "on_confirm")}); });
        c.start();
        c.turn(9), c.turn(1), c.turn(12), c.turn(-1), c.turn(9), c.turn(1), c.press(), c.turn(10);
    }
    {
        Case c(all, "read_to_its_end", {44}, "The button does nothing before all of the text was there to be read. A press holds the text, and turning goes through its lines. With another text it has to be read again, and what others were shown before doesn't count");
        c.r.page({}, [&] { c.r.add(ReadFirstOptions{.title = "Before you sail", .text = TERMS, .id = "terms", .button = "I agree", .on_confirm = c.hear("terms", "on_confirm")}); });
        c.start();
        c.remember("a"), c.turn(1), c.turn(1), c.press(), c.turn(-1), c.press(), c.turn(100), c.press(), c.turn(1), c.press();
        c.operate("terms", {}), c.operate("terms", {.op = Op::Confirm}, "a");
        c.set("terms", "text", Json::quoted(std::string(TERMS) + " And lock the gate."), [&] { c.r.get<ReadFirst>("terms").set_text("Before you sail", std::string(TERMS) + " And lock the gate."); });
        c.press(), c.operate("terms", {.op = Op::Confirm}, "a"), c.remember("b"), c.operate("terms", {.op = Op::Confirm}, "b");
        c.set("terms", "text", "\"Mind the step.\"", [&] { c.r.get<ReadFirst>("terms").set_text("Before you sail", "Mind the step."); });
        c.press();
    }
    {
        Case c(all, "another_text_to_read", {6, 44}, "One with another text is another one to read, also if it is made anew with the id of the one before. So the key that somebody got with the old text doesn't confirm the new one, whatever else is still on the page");
        c.r.page({.title = "Boat"}, [&] { c.r.add(ButtonOptions{.label = "Later", .on_press = NOTHING}), c.r.add(ReadFirstOptions{.text = "Bring it back with a full tank.", .id = "terms", .button = "I agree", .on_confirm = c.hear("terms", "on_confirm")}); });
        c.start();
        c.remember("a"), c.remove("terms");
        c.add_to("page", [&] { c.r.add(ReadFirstOptions{.text = "Whoever scratches it buys it.", .id = "terms", .button = "I agree", .on_confirm = c.hear("terms", "on_confirm")}); });
        c.operate("terms", {.op = Op::Confirm}, "a"), c.remember("b"), c.operate("terms", {.op = Op::Confirm}, "b");
    }
}

static void days_and_orders(Json &all)
{
    {
        Case c(all, "days_of_the_week", {16, 42, 63}, "Each day is a toggle, and has to be told which way. on_change has all that are on, from Monday, whichever is first on the screen");
        c.r.page({}, [&] { c.r.add(WeekdaysOptions{.label = "Alarm", .days = {"monday"}, .first_weekday = 0, .on_change = c.hear("alarm", "on_change")}); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(1), c.press(), c.operate("alarm-friday", {.op = Op::Flip}), c.operate("alarm-friday", {.op = Op::Flip, .on = true}), c.operate("alarm-friday", {.op = Op::Flip, .on = true}), c.operate("alarm-friday", {}), c.operate("alarm-monday", {.op = Op::Set, .value = 1});
    }
    {
        Case c(all, "a_date_on_wheels", {28, 55, 64}, "There are as many days as the month has, and the one that was wanted comes back. Beyond the first and the last there is nothing: it stays on that. Others know a month by its number, as its name is another one in each language");
        c.r.page({}, [&] { c.r.add(DatePickerOptions{.label = "Day", .value = "2026-01-31", .first = "2026-01-10", .last = "2027-03-05", .on_change = c.hear("day", "on_change")}); });
        c.own_values();
        c.start();
        c.turn(1), c.turn(1), c.press(), c.turn(1), c.turn(1), c.press(), c.operate("day-month", {.op = Op::Select, .option = "1"}), c.operate("day-day", {.op = Op::Select, .option = "3"}), c.operate("day-year", {.op = Op::Select, .option = "2027"}), c.operate("day-month", {.op = Op::Select, .option = "12"}), c.operate("day-month", {.op = Op::Select, .option = "january"});
    }
    {
        Case c(all, "an_order_that_changes", {23, 48, 65}, "A press takes an item, turning moves it, and the dial goes with it. Others say which one goes up or down, by its id, so a late request moves the one that was meant, wherever it is by then");
        const std::vector<Choice> some = {{"", "Radio"}, {"", "Phone"}, {"", "Tape"}};
        c.r.page({}, [&] { c.r.add(ReorderListOptions{.label = "Sources", .items = some, .on_change = c.hear("sources", "on_change")}); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(1), c.turn(5), c.turn(1), c.press(), c.turn(-1);
        c.operate("sources-up", {.option = "tape"}), c.operate("sources-up", {.option = "tape"}), c.operate("sources-down", {.option = "tape"}), c.operate("sources-down", {}), c.operate("sources-down", {.option = "disc"}), c.operate("sources", {.op = Op::Select, .option = "tape"});
        c.set("sources", "items", "[{\"label\":\"Tape\"},{\"label\":\"Radio\"}]", [&] { c.r.get<ReorderList>("sources").set_items({{"", "Tape"}, {"", "Radio"}}); });
    }
    {
        Case c(all, "a_pad_with_one_dial", {14, 24, 66}, "A press holds x, the next one y, and one more lets go. Another press begins with x again. The one that nobody touched is told as the app gave it");
        c.r.page({}, [&] { c.r.add(PadOptions{.label = "Camera", .x = 10, .y = 7, .max_x = 12, .step = 5, .on_change = c.hear("camera", "on_change")}), c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(1), c.turn(1), c.press(), c.turn(-1), c.press(), c.turn(1), c.turn(-1), c.press(), c.turn(-1), c.back();
        c.operate("camera-y", {.op = Op::Set, .value = 1000}), c.operate("camera-y", {.op = Op::Nudge, .delta = 1}), c.operate("camera-x", {.op = Op::Set, .option = "5"});
    }
    {
        Case c(all, "pages_of_something", {33}, "A press holds it, and turning goes from page to page. Others count from 1, as it is written, and on_change from 0");
        c.r.page({}, [&] { c.r.add(PagerOptions{.count = 3, .on_change = c.hear("pager", "on_change")}), c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(1), c.turn(9), c.turn(1), c.press(), c.operate("pager", {.op = Op::Nudge, .delta = 1}), c.operate("pager", {.op = Op::Set, .value = 1});
    }
    {
        Case c(all, "a_drawer_closes", {20, 67}, "Going somewhere closes it, and so does going where one is already. The dial begins on that one");
        const std::vector<Choice> places = {{"", "Kitchen"}, {"", "Hall"}, {"", "Attic"}};
        c.r.page({}, [&] { c.r.add(ButtonOptions{.label = "Open", .on_press = NOTHING}); });
        c.start();
        const auto open = [&] { c.add([&] { c.r.add(DrawerOptions{.title = "House", .choices = places, .chosen = 1, .on_change = c.hear("drawer", "on_change"), .on_closed = c.hear("drawer", "on_closed")}); }); };
        open(), c.turn(1), c.press(), open(), c.operate("drawer-list", {.op = Op::Select, .option = "hall"}), open(), c.back();
    }
}

// What sensors measure is only looked at. What they can be told is a button, or a value
static void what_sensors_can_be_told(Json &all)
{
    {
        Case c(all, "what_a_sensor_can_be_told", {43, 60}, "Setting something to zero is a press, as it can be done again. Calibrating isn't: what the sensor knew is gone then, so it has to be held, and others confirm it. Being disabled goes for that as well");
        c.r.page({}, [&] {
            c.r.add(LevelOptions{.label = "Table", .x = 2, .on_zero = c.hear("table", "on_zero")});
            c.r.add(CompassOptions{.label = "Course", .heading = 90, .size = 200, .on_calibrate = c.hear("course", "on_calibrate")});
            c.r.add(ScaleOptions{.label = "Flour", .weight = 200, .on_tare = c.hear("flour", "on_tare")});
        });
        c.start();
        c.turn(1), c.press(), c.turn(1), c.press(), c.turn(1), c.press();
        c.remember("a"), c.operate("table-zero", {}), c.operate("course-calibrate", {}), c.operate("course-calibrate", {.op = Op::Confirm}, "a");
        c.set("course", "disabled", "true", [&] { c.r.get<Compass>("course").set_enabled(false); });
        c.operate("course-calibrate", {.op = Op::Confirm}, "a"), c.turn(-1);
    }
    {
        Case c(all, "the_pressure_at_sea_level", {51, 60}, "The app has it in hPa, whichever unit is shown, as with another_unit. By dial it is held and turned");
        c.r.page({}, [&] { c.r.add(AltimeterOptions{.label = "Height", .pressure = 954.6f, .reference = 1021, .reference_unit = PressureUnit::Inhg, .on_reference = c.hear("height", "on_reference")}), c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(1), c.press(), c.turn(1), c.operate("height-reference", {.op = Op::Set, .value = 29.92f}), c.operate("height-reference", {.op = Op::Set, .value = 1000}), c.operate("height-reference", {.op = Op::Nudge, .delta = 1}), c.operate("height-reference", {});
    }
}

static void missing_until_the_sixth_round(Json &all)
{
    {
        Case c(all, "words_of_a_wheel_change", {28, 64}, "Its items are known by their ids, so in another language it stays on its value, nothing is told, and what was meant for it before still counts");
        c.r.page({}, [&] { c.r.add(WheelOptions{.label = "Month", .items = {"January", "February", "March"}, .ids = {"1", "2", "3"}, .chosen = 1, .on_change = c.hear("month", "on_change")}), c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
        c.own_values();
        c.start();
        c.remember("a"), c.turn(1), c.press(), c.turn(1);
        c.set("month", "items", R"(["Januar","Februar","M\u00e4rz"])", [&] { c.r.get<Wheel>("month").set_items({"Januar", "Februar", "M\xC3\xA4rz"}, {"1", "2", "3"}); });
        c.turn(-1), c.operate("month", {.op = Op::Select, .option = "1"}, "a"), c.operate("month", {.op = Op::Select, .option = "january"}), c.operate("month", {.op = Op::Select, .option = "januar"});
    }
    {
        Case c(all, "a_keyboard_on_an_order", {12, 65}, "Tab goes from item to item and never takes hold of one, though it does of a slider: an order isn't a value that arrows change. Return takes the item, arrows move it, and Return leaves it there. Tab leaves it there as well, and goes on");
        c.r.page({}, [&] { c.r.add(ReorderListOptions{.label = "Sources", .items = {{"", "Radio"}, {"", "Phone"}, {"", "Tape"}}, .on_change = c.hear("sources", "on_change")}), c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
        c.own_values();
        c.start();
        c.tab(), c.tab(), c.enter(), c.turn(-1), c.enter(), c.tab(), c.enter(), c.turn(1), c.tab();
    }
    {
        Case c(all, "slid_there_and_back", {62}, "A finger that reaches the end has confirmed, wherever it lets go. One that turns back before the end hasn't");
        c.r.page({}, [&] { c.r.add(SlideToConfirmOptions{.label = "Power off", .on_confirm = c.hear("power-off", "on_confirm")}), c.r.add(ButtonOptions{.label = "Keep", .on_press = NOTHING}); });
        c.start();
        c.drag("power-off", {0.7f, 0}), c.drag("power-off", {1, 0.1f}), c.drag("power-off", {0.5f});
    }
    {
        Case c(all, "a_pad_with_two_dials", {24, 66}, "One dial for each value: the app sends the steps of both with nudge. The focus stays where it is, and so does what is held. on_change comes once for both");
        c.r.page({}, [&] { c.r.add(PadOptions{.label = "Camera", .x = 10, .y = 7, .max_x = 12, .step = 5, .on_change = c.hear("camera", "on_change")}), c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
        c.own_values();
        c.start();
        const auto nudge = [&](int x, int y) { c.call("camera", "nudge", std::to_string(x) + "," + std::to_string(y), [&] { c.r.get<Pad>("camera").nudge(x, y); }); };
        c.turn(1), c.turn(1), nudge(-1, 1), nudge(0, 1), nudge(1, 0), nudge(9, 0), nudge(0, 0), c.turn(-1), c.press(), nudge(0, -1), c.turn(-1);
    }
    {
        Case c(all, "a_toast_with_another_action", {25, 61}, "It is the same toast while its id in the data is the same, or its place where it has none. So it keeps its id for others, with another action as well, and the focus stays on it");
        c.r.page({}, [&] { c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
        c.r.add(ToastOptions{.text = "Deleted", .action = "Undo", .on_action = c.hear("undo", "on_action"), .ms = 5000});
        c.start();
        c.turn(1), c.turn(1);
        c.set("undo", "action", "\"Look\"", [&] { c.r.get<Toast>("undo").set({.text = "Deleted", .action = "Look", .on_action = c.hear("undo", "on_action"), .ms = 5000}); });
        c.operate("look", {}), c.operate("undo", {});
        c.add([&] { c.r.add(ToastOptions{.text = "Sending", .id = "mail", .action = "Stop", .on_action = c.hear("mail", "on_action"), .ms = 5000}); });
        c.set("mail", "action", "\"Open\"", [&] { c.r.get<Toast>("mail").set({.text = "Sending", .action = "Open", .on_action = c.hear("mail", "on_action"), .ms = 5000}); });
        c.operate("mail", {});
    }
    {
        Case c(all, "the_whole_of_a_date", {42, 80}, "The three wheels are the parts of one value. The whole is an action, as with a field: only it says what is new, and it takes all of a date at once. Without one it leads somebody there");
        c.r.page({}, [&] { c.r.add(ButtonOptions{.label = "Before", .on_press = NOTHING}), c.r.add(DatePickerOptions{.label = "Day", .value = "2026-01-31", .first = "2026-01-10", .last = "2027-03-05", .on_change = c.hear("day", "on_change"), .changed = true, .now = "1 May"}); });
        c.own_values();
        c.start();
        c.operate("day", {.op = Op::Set, .option = "2027-02-28"}), c.operate("day", {.option = "2026-12-31"}), c.operate("day", {.option = "2026-12-31"}), c.operate("day", {.option = "2027-03-06"}), c.operate("day", {.option = "2026-02-30"}), c.operate("day", {.op = Op::Nudge, .delta = 1}), c.operate("day", {});
        c.set("day", "changed", "false", [&] { c.r.get<DatePicker>("day").set_changed(false); });
        c.set("day", "now", "\"\"", [&] { c.r.get<DatePicker>("day").set_now(""); });
    }
}

// What a panel needs
static void on_a_panel(Json &all)
{
    const std::vector<Mark> middle = {{0, "Middle"}};
    {
        Case c(all, "a_dial_stops_on_a_mark", {71}, "One more step in the same direction goes on from a mark, and none is needed to go back. However the steps come, one by one or several at once, as many lead to the same value. Once it is let go of, or the app says another value, nothing is left of that");
        c.r.page({}, [&] { c.r.add(SliderOptions{.label = "Pan", .value = -2, .min = -50, .max = 50, .on_change = c.hear("pan", "on_change"), .marks = middle}), c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
        c.own_values();
        c.start();
        const auto say = [&](float value) { c.set("pan", "value", std::to_string(static_cast<int>(value)), [&] { c.r.get<Slider>("pan").set_value(value); }); };
        c.turn(1), c.press(), c.turn(1), c.turn(1), c.turn(1), c.turn(1), c.turn(-3), c.turn(1), c.turn(-1), say(-2), c.turn(4), say(-1), c.turn(1), c.press(), c.press(), c.turn(1), c.turn(-1), say(-1), say(0), c.turn(-1);
    }
    {
        Case c(all, "others_and_marks", {71}, "A nudge from another program goes as far as it says, over marks as well. Its answer says when the value is on one then, so that a dial somewhere else can stop by itself");
        c.r.page({}, [&] { c.r.add(FaderOptions{.label = "Volume", .value = -3, .min = -60, .max = 6, .unit = "dB", .on_change = c.hear("volume", "on_change"), .marks = {{0, "0 dB"}, {-6}}}); });
        c.own_values();
        c.start();
        c.operate("volume", {.op = Op::Nudge, .delta = 5}), c.operate("volume", {.op = Op::Nudge, .delta = -2}), c.operate("volume", {.op = Op::Nudge, .delta = -6}), c.operate("volume", {.op = Op::Nudge, .delta = -1}), c.operate("volume", {.op = Op::Set, .value = 0}), c.operate("volume", {.op = Op::Set, .value = 0}), c.operate("volume", {.op = Op::Set, .value = 100}), c.operate("volume", {.op = Op::Nudge, .delta = 1});
    }
    {
        Case c(all, "steps_on_a_scale", {72}, "It is at a whole step, and its value is that of the step, in Hz. A nudge and the dial go by whole steps. Others set a value, which goes to the nearest step, or the step itself, and the answer says which it is. Both at once make no sense, and neither does a step where there are none");
        c.r.page({}, [&] { c.r.add(SliderOptions{.label = "Cutoff", .value = 1000, .min = 20, .max = 20000, .unit = "Hz", .on_change = c.hear("cutoff", "on_change"), .marks = {{{}, "Low", 10}, {440, "A"}}, .scale = ScaleKind::Log, .steps = 30, .default_value = 1000}), c.r.add(NumberOptions{.label = "Voices", .value = 4, .on_change = c.hear("voices", "on_change")}), c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
        c.own_values();
        c.start();
        c.operate("cutoff", {.op = Op::Nudge, .delta = 1}), c.operate("cutoff", {.op = Op::Nudge, .delta = -1}), c.operate("cutoff", {.op = Op::Set, .value = 400}), c.operate("cutoff", {.op = Op::Set, .at = 11}), c.turn(1), c.press(), c.turn(1), c.turn(1), c.turn(1), c.turn(1), c.turn(-2);
        c.operate("cutoff", {.op = Op::Set, .value = 100, .at = 5}), c.operate("cutoff", {.op = Op::Set, .at = NAN}), c.operate("cutoff", {.op = Op::Set, .at = 1000}), c.operate("cutoff", {.op = Op::Nudge, .delta = 1}), c.operate("cutoff", {.op = Op::Set, .value = 0}), c.operate("cutoff", {.op = Op::Nudge, .delta = -1}), c.operate("voices", {.op = Op::Set, .at = 5}), c.operate("voices", {.op = Op::Set, .value = 5});
        c.set("cutoff", "value", "500", [&] { c.r.get<Slider>("cutoff").set_value(500); });
        c.call("cutoff", "reset", "", [&] { c.r.get<Slider>("cutoff").reset(); });
    }
    {
        Case c(all, "an_endless_dial", {74, 75}, "Its ring shows the value, whoever changes that. The knob has a place of its own, `places`, that only a person changes: by as much as the ring goes for a step, also where the value has come to its end. Words in place of the number go to others, too");
        c.r.page({}, [&] { c.r.add(DialOptions{.label = "Shape", .max = 3, .size = 200, .endless = true, .on_change = c.hear("shape", "on_change"), .says = {{0, "Sine"}, {1, "Saw"}, {3, "Noise"}}}), c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
        c.knob("shape");
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(1);
        c.set("shape", "value", "3", [&] { c.r.get<Dial>("shape").set_value(3); });
        c.turn(1), c.turn(-1), c.operate("shape", {.op = Op::Set, .value = 0}), c.turn(2);
    }
    {
        Case c(all, "a_lit_pad", {16, 76}, "A press switches it, and it keeps its amount. While it is held down, turning changes the amount, and then letting go doesn't switch it. How long it is held doesn't matter. Others say which way, and see that it is held");
        c.r.page({}, [&] { c.r.add(CellOptions{.label = "Cutoff", .amount = 0.4f, .step = 0.1f, .on_change = c.hear("cutoff", "on_change"), .on_amount = c.hear("cutoff", "on_amount"), .on_hold = c.hear("cutoff", "on_hold")}), c.r.add(ButtonOptions{.label = "Next", .on_press = c.hear("next", "on_press")}); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.press_down(), c.wait(10000), c.press_up(), c.press_down(), c.turn(2), c.turn(-1), c.press_up(), c.turn(1), c.press_down(), c.press_up(), c.turn(-1);
        c.operate("cutoff", {.op = Op::Flip}), c.operate("cutoff", {.op = Op::Flip, .on = true}), c.operate("cutoff", {.op = Op::Flip, .on = true}), c.operate("cutoff", {}), c.operate("cutoff-amount", {.op = Op::Set, .value = 1}), c.operate("cutoff-amount", {.op = Op::Nudge, .delta = 1}), c.operate("cutoff-amount", {.op = Op::Nudge, .delta = -10});
        c.set("cutoff", "held", "true", [&] { c.r.get<Cell>("cutoff").set_held(true); });
        c.call("cutoff", "nudge", "3", [&] { c.r.get<Cell>("cutoff").nudge(3); });
        c.press_down();
        c.set("cutoff", "disabled", "true", [&] { c.r.get<Cell>("cutoff").set_enabled(false); });
        c.press_up();
    }
    {
        Case c(all, "a_lit_pad_under_a_finger", {76}, "While a finger has it, the dial is for its amount, wherever the focus is. That stays where it is");
        c.r.page({}, [&] { c.r.add(CellOptions{.label = "Kick", .two_sided = true, .on_change = c.hear("kick", "on_change"), .on_amount = c.hear("kick", "on_amount"), .on_hold = c.hear("kick", "on_hold")}), c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
        c.own_values();
        c.start();
        c.turn(1), c.turn(1), c.finger("kick", 0, true), c.turn(-1), c.wait(10000), c.finger("kick", 0, false), c.turn(-1), c.finger("kick", 0, true), c.wait(10000), c.finger("kick", 0, false);
    }
    {
        Case c(all, "a_grid_of_pads", {23, 28, 77}, "The dial goes from cell to cell, row by row. Each is known by its row and its column, so it stays what it is, and the dial on it, when others come or go. If it is gone the dial stays at the number and the context gets another key");
        const auto heard = [&c](const char *what) { return c.hear("matrix", what); };
        c.r.page({}, [&] { c.r.add(CellGridOptions{.label = "Matrix", .rows = {{"", "LFO"}, {"", "Env"}}, .columns = {{"", "Pitch"}, {"", "Cut"}}, .cells = {{"env", "pitch", true, 0.5f}, {"env", "cut", false, 0.2f}}, .step = 0.1f, .on_change = heard("on_change"), .on_amount = heard("on_amount"), .on_hold = heard("on_hold")}), c.r.add(ButtonOptions{.label = "Next", .on_press = NOTHING}); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(3), c.press_down(), c.turn(3), c.press_up(), c.operate("matrix-lfo-cut", {.op = Op::Flip, .on = true}), c.operate("matrix-lfo-cut-amount", {.op = Op::Nudge, .delta = 2}), c.operate("matrix-lfo-cut-amount", {.op = Op::Nudge, .delta = -9}), c.operate("matrix-lfo-cut-amount", {.op = Op::Nudge, .delta = -1}), c.remember("a");
        const auto names = [&](const char *option, const char *json, std::vector<Choice> rows, std::vector<Choice> columns) { c.set("matrix", option, json, [&] { c.r.get<CellGrid>("matrix").set_names(rows, columns); }); };
        names("rows", R"([{"label":"Wheel"},{"label":"LFO"},{"label":"Env"}])", {{"", "Wheel"}, {"", "LFO"}, {"", "Env"}}, {{"", "Pitch"}, {"", "Cut"}});
        c.operate("matrix-env-cut", {.op = Op::Flip, .on = false}, "a");
        names("columns", R"([{"label":"Pitch"}])", {{"", "Wheel"}, {"", "LFO"}, {"", "Env"}}, {{"", "Pitch"}});
        c.operate("matrix-env-pitch", {.op = Op::Flip, .on = false}, "a"), c.operate("matrix-env-cut", {.op = Op::Flip, .on = false});
    }
}

static void sound_and_midi(Json &all)
{
    const auto next = [](Case &c) { c.r.add(ButtonOptions{.label = "Next", .on_press = c.hear("next", "on_press")}); };
    {
        Case c(all, "an_envelope_by_its_handles", {53, 86, 87}, "One place for each stage. A press holds its time, and the next one lets go, or goes on to its level if it has one of its own. A stage that lasts has only a level. Others have a range for each. With other stages the dial stays on its own, by the id");
        c.r.page({}, [&] { c.r.add(EnvelopeOptions{.label = "Filter", .stages = envelopes::adsr(10, 100, 0.5f, 1000), .steps = 40, .on_change = c.hear("filter", "on_change")}), next(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(1), c.press(), c.turn(2), c.press(), c.turn(-10), c.press();
        c.operate("filter-release", {.op = Op::Set, .value = 2000}), c.operate("filter-release", {.op = Op::Set, .at = 40}), c.operate("filter-release", {.op = Op::Nudge, .delta = 1}), c.operate("filter-sustain", {.op = Op::Set, .value = 7}), c.operate("filter-sustain", {.op = Op::Set, .at = 1});
        c.set("filter", "stages", R"([{"id":"attack","time":5,"level":1,"fixed":true},{"id":"hold","time":20,"level":1,"fixed":true},{"id":"sustain","level":0.3},{"id":"end","label":"End","time":50,"level":0.1}])", [&] {
            c.r.get<Envelope>("filter").set_stages({{.id = "attack", .time = 5, .level = 1, .fixed = true}, {.id = "hold", .time = 20, .level = 1, .fixed = true}, {.id = "sustain", .level = 0.3f}, {.id = "end", .label = "End", .time = 50, .level = 0.1f}});
        });
        c.turn(1), c.press(), c.turn(-1), c.press(), c.turn(-1), c.press();
    }
    {
        Case c(all, "marks_of_a_waveform", {88}, "None goes past the one beside it, by dial, by a finger or by others. One that the app doesn't give isn't there");
        c.r.page({}, [&] { c.r.add(WaveformOptions{.label = "Sample", .shape = WaveShape::Sine, .step = 10, .start = 0, .end = 90, .loop_from = 30, .loop_to = 50, .on_change = c.hear("sample", "on_change")}), next(c); });
        c.own_values();
        c.start();
        c.turn(1), c.turn(1), c.press(), c.turn(5), c.turn(1), c.press(), c.operate("sample-start", {.op = Op::Set, .value = 100}), c.operate("sample-end", {.op = Op::Set, .value = 0}), c.operate("sample-loop-to", {.op = Op::Nudge, .delta = 1});
        c.call("sample", "set_mark", "\"start\",10", [&] { c.r.get<Waveform>("sample").set_mark("start", 10); });
    }
    {
        Case c(all, "keys_and_their_octave", {84, 86}, "A key sounds as long as the dial, a key or a finger is down on it, and what goes on ends once, as the note that it was. The app hears that at once. Others have only the octave, and no way to play");
        c.r.page({}, [&] { c.r.add(KeysOptions{.label = "Keys", .from = 60, .to = 64, .least_octave = -1, .most_octave = 1, .on_note = c.hear("keys", "on_note"), .on_octave = c.hear("keys", "on_octave")}), next(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(1), c.turn(1), c.press(), c.turn(2), c.press_down(), c.wait(10000), c.press_up(), c.press_down(), c.turn(1), c.press_up(), c.press();
        c.finger("keys", 1, true), c.operate("keys-octave", {.op = Op::Nudge, .delta = -1}), c.finger("keys", 1, false);
        c.finger("keys", 3, true);
        c.set("keys", "disabled", "true", [&] { c.r.get<Keys>("keys").set_enabled(false); });
        c.finger("keys", 3, false);
    }
    {
        Case c(all, "steps_with_amounts", {76, 77, 89}, "As a lit pad. One that is switched on without an amount gets all of it, and one that kept some gets that. How many are played is a number of its own. Where it plays the app says, and nobody hears of that");
        c.r.page({}, [&] { c.r.add(StepSequencerOptions{.label = "Beat", .rows = {{"", "Kick"}}, .steps = 3, .on = {{"kick", 2, false, 0.5f}}, .amounts = true, .on_change = c.hear("beat", "on_change"), .on_amount = c.hear("beat", "on_amount"), .on_length = c.hear("beat", "on_length")}), next(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(1), c.press(), c.press_down(), c.turn(-2), c.press_up();
        c.set("beat", "playhead", "2", [&] { c.r.get<StepSequencer>("beat").set_playhead(2); });
        c.operate("beat-kick-3", {.op = Op::Flip, .on = true}), c.operate("beat-kick-3", {.op = Op::Flip}), c.turn(2), c.press(), c.turn(-1), c.press(), c.operate("beat-length", {.op = Op::Set, .value = 9}), c.operate("beat-length", {.op = Op::Nudge, .delta = 1});
    }
    {
        Case c(all, "notes_in_a_roll", {23, 86, 90}, "A press takes a note: first where it is, then how high, then how long. One that is shortened to nothing is gone once it is let go of, and can come back until then. The last place adds one after the last, and holds it. Each keeps its id when others come and go");
        c.r.page({}, [&] { c.r.add(PianoRollOptions{.label = "Bass", .notes = {{"a", 48, 0, 1}, {"b", 50, 1, 0.5f}}, .length = 4, .snap = 0.5f, .on_change = c.hear("bass", "on_change")}), next(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(1), c.press(), c.turn(1), c.press(), c.turn(-1), c.press(), c.turn(1), c.press(), c.press(), c.press(), c.turn(-1), c.turn(1), c.turn(-1), c.press();
        c.turn(1), c.press(), c.back();
        c.operate("bass-add", {.option = "C#3 3 0.5"}), c.operate("bass-add", {.option = "C#3"}), c.operate("bass-add", {.option = "H3 1"}), c.operate("bass-remove", {.option = "a"}), c.operate("bass-remove", {.option = "a"}), c.operate("bass-remove", {});
    }
    {
        Case c(all, "clips_that_ask", {16, 91}, "A press asks for a clip to play or to stop, and what shows is what the app says. It is on also while it waits, so another press takes that back. One that comes late changes nothing. What is empty isn't offered");
        c.r.page({}, [&] { c.r.add(ClipGridOptions{.label = "Set", .tracks = {{"", "Drums"}, {"", "Bass"}}, .scenes = {{"", "Intro"}}, .clips = {{"drums", "intro", "Break"}}, .on_clip = c.hear("set", "on_clip"), .on_scene = c.hear("set", "on_scene")}), next(c); });
        c.start();
        const auto say = [&](const char *state, ClipState is) { c.call("set", "set_state", std::string("\"drums\",\"intro\",\"") + state + "\"", [&, is] { c.r.get<ClipGrid>("set").set_state("drums", "intro", is); }); };
        c.turn(1), c.press(), say("queued", ClipState::Queued), c.press(), say("playing", ClipState::Playing), c.operate("set-drums-intro", {.op = Op::Flip, .on = true}), c.operate("set-drums-intro", {}), c.operate("set-drums-intro", {.op = Op::Flip, .on = false}), c.turn(1), c.press(), c.turn(1), c.press(), c.operate("set-scene-intro", {});
    }
    {
        Case c(all, "a_scale_by_its_wheels", {80, 86}, "The whole is an action that takes both at once, and it alone says what a form knows");
        c.r.page({}, [&] { c.r.add(ScaleChooserOptions{.label = "Scale", .root = 11, .modes = {"major", "minor", "dorian"}, .on_change = c.hear("scale", "on_change"), .changed = true}), next(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(1), c.press(), c.turn(1), c.press(), c.turn(1), c.operate("scale", {.op = Op::Set, .option = "Bb dorian"}), c.operate("scale", {.option = "Bb blues"}), c.operate("scale", {}), c.operate("scale-mode", {.op = Op::Select, .option = "major"});
    }
    {
        Case c(all, "a_strip_and_its_parts", {86, 92}, "Each part keeps an id of its own, and the dial goes from above. A meter is only to look at");
        c.r.page({}, [&] { c.r.add(MixerStripOptions{.label = "Drums", .left = -12, .right = -9, .on_level = c.hear("drums", "on_level"), .on_pan = c.hear("drums", "on_pan"), .on_mute = c.hear("drums", "on_mute")}), next(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(-1), c.press(), c.turn(1), c.press(), c.turn(1), c.operate("drums-mute", {.op = Op::Flip, .on = false}), c.operate("drums-level", {.op = Op::Set, .value = -10});
        c.call("drums", "set_mute", "true", [&] { c.r.get<MixerStrip>("drums").set_mute(true); });
    }
    {
        Case c(all, "tapping_the_tempo", {85, 93}, "Each tap comes with its time, from who heard it. From the second one on the tempo is what comes of them, and after a pause of more than two seconds they begin anew. How long the steps here take has nothing to do with it");
        c.r.page({}, [&] { c.r.add(TransportOptions{.tempo = 100, .on_tempo = c.hear("player", "on_tempo"), .position = 0, .loop_from = 0, .loop_to = 1920, .on_loop_ends = c.hear("player", "on_loop_ends")}), next(c); });
        c.own_values();
        c.start();
        for (const int at : {1000, 1500, 2000, 2520, 9000, 9400}) {
            c.call("player", "tap", std::to_string(at), [&] { c.r.get<Transport>("player").tap(at); });
        }
        c.set("player", "position", "4440", [&] { c.r.get<Transport>("player").set_position(4440); });
        c.operate("player-loop-from", {.op = Op::Nudge, .delta = 9}), c.operate("player-loop-from", {.op = Op::Nudge, .delta = 1}), c.turn(1), c.turn(1), c.press(), c.turn(-1);
    }
    {
        Case c(all, "a_spring_that_lets_go", {85, 94}, "It goes back when it is let go of, by a press, by back, or because it can't be used any more, and not after a while. What others set stays");
        c.r.page({}, [&] { c.r.add(FaderOptions{.label = "Bend", .value = 0, .min = -100, .max = 100, .sprung = true, .on_change = c.hear("bend", "on_change")}), next(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(5), c.wait(20000), c.press(), c.press(), c.turn(-5), c.back(), c.operate("bend", {.op = Op::Set, .value = 30}), c.press(), c.turn(1);
        c.set("bend", "disabled", "true", [&] { c.r.get<Fader>("bend").set_enabled(false); });
    }
    {
        Case c(all, "a_fader_that_has_to_catch_up", {95}, "`pickup` is where the control in the hand stands. The value follows it from where it reaches the value or goes past it on. Until then it changes nothing, and `control` says where it is. After another value from elsewhere it has to catch up again");
        c.r.page({}, [&] { c.r.add(FaderOptions{.label = "Volume", .value = 70, .pickup = 20, .on_change = c.hear("volume", "on_change")}), next(c); });
        c.own_values();
        c.start();
        const auto at = [&](float to) { c.set("volume", "pickup", std::to_string(static_cast<int>(to)), [&, to] { c.r.get<Fader>("volume").control_at(to); }); };
        at(69), at(73), at(40);
        c.set("volume", "value", "10", [&] { c.r.get<Fader>("volume").set_value(10); });
        at(12), at(9), c.operate("volume", {.op = Op::Set, .value = 90}), at(10), c.turn(1), c.press(), c.turn(-1);
        c.set("volume", "pickup", "null", [&] { c.r.get<Fader>("volume").control_at({}); });
    }
    {
        Case c(all, "a_lit_pad_by_a_crown", {21, 76, 97}, "Such a dial has no two ends of a press. A tap beside all controls takes the pad, as if it were held down, and turning changes its amount. The next tap lets go of it, and switches it if nothing was turned", true);
        c.r.page({}, [&] { c.r.add(CellOptions{.label = "Kick", .amount = 0.5f, .step = 0.1f, .on_change = c.hear("kick", "on_change"), .on_amount = c.hear("kick", "on_amount")}), c.r.add(ButtonOptions{.label = "Next", .on_press = c.hear("next", "on_press")}); });
        c.own_values();
        c.start();
        c.turn(1), c.tap_beside(), c.turn(2), c.wait(10000), c.tap_beside(), c.tap_beside(), c.tap_beside(), c.turn(1), c.tap_beside();
    }
    {
        Case c(all, "waiting_to_be_assigned", {85, 96}, "Others see that it waits, and it can be used as before. It ends when it is assigned, or when the app says so, and never by itself");
        c.r.page({}, [&] { c.r.add(SliderOptions{.label = "Cutoff", .value = 40, .on_change = c.hear("cutoff", "on_change"), .learning = true}), next(c); });
        c.own_values();
        c.start();
        c.wait(60000), c.operate("cutoff", {.op = Op::Set, .value = 50});
        c.call("cutoff", "assign", "\"CC 74\"", [&] { c.r.get<Slider>("cutoff").assign("CC 74"); });
        c.set("cutoff", "learning", "true", [&] { c.r.get<Slider>("cutoff").set_learning(true); });
        c.set("cutoff", "learning", "false", [&] { c.r.get<Slider>("cutoff").set_learning(false); });
    }
    {
        Case c(all, "a_mark_that_somebody_puts_out", {91, 92}, "The button asks, and the mark is out once the app says so");
        c.r.page({}, [&] { c.r.add(StereoMeterOptions{.label = "Out", .left = -3, .clip_left = true, .on_clear = c.hear("out", "on_clear")}), next(c); });
        c.start();
        c.turn(1), c.press(), c.operate("out-clear", {});
        c.call("out", "set_clip", "false,false", [&] { c.r.get<StereoMeter>("out").set_clip(false, false); });
    }
}

// What the second review of the original found: decisions 101 and on
static void what_the_review_found(Json &all)
{
    const auto next = [](Case &c) { c.r.add(ButtonOptions{.label = "Next", .on_press = c.hear("next", "on_press")}); };
    {
        Case c(all, "a_spring_that_opens_something", {94, 101}, "What a callback does counts from then on. The dial lets go of the spring, and the app opens a dialog as soon as it hears of that: the dial is on what is open, and what it was on its way to isn't done");
        c.r.page({}, [&] { c.r.add(FaderOptions{.label = "Bend", .value = 0, .min = -100, .max = 100, .sprung = true, .on_change = c.hear("bend", "on_change")}), next(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(5);
        c.inside_open([&] { c.r.add(DialogOptions{.title = "Back", .buttons = {{.label = "Ok", .on_press = c.hear("ok", "on_press")}}}); });
        c.press(), c.press(), c.turn(1), c.turn(-1);
        c.press(), c.turn(5);
        c.inside_open([&] { c.r.add(DialogOptions{.title = "Back", .buttons = {{.label = "Ok", .on_press = c.hear("ok", "on_press")}}}); });
        c.finger("next", 0, true);
        c.finger("next", 0, false);
    }
    {
        Case c(all, "a_callback_takes_all_away", {101}, "A callback may take away anything, also what calls it and all that is around it");
        c.r.page({}, [&] { c.r.add(FaderOptions{.label = "Bend", .value = 0, .min = -100, .max = 100, .sprung = true, .on_change = c.hear("bend", "on_change")}), next(c); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(5);
        c.inside("{\"remove\":\"page\"}", [&] { c.r.find("page")->remove(); });
        c.press(), c.turn(1);
    }
    for (const char *how : {"covered", "hidden", "disabled"}) {
        const std::string what = how;
        Case c(all, ("a_finger_and_what_is_" + what).c_str(), {3, 43, 102}, what == "covered" ? "A finger holds the button, and something opens over it. Nothing is held any more, also once that is closed again: the finger has to come down anew" : what == "hidden" ? "The same if it is hidden meanwhile" : "The same if it is disabled meanwhile");
        c.r.page({}, [&] { c.r.add(HoldToConfirmOptions{.label = "Erase", .ms = 5000, .on_confirm = c.hear("erase", "on_confirm")}), next(c); });
        c.start();
        c.finger("erase", 0, true);
        if (what == "covered") {
            c.add([&] { c.r.add(DialogOptions{.title = "Low battery", .buttons = {{.label = "Ok"}}}); });
        } else {
            c.set("erase", how, "true", [&] { what == "hidden" ? c.r.find("erase")->set_hidden(true) : c.r.find("erase")->set_enabled(false); });
        }
        c.wait(10000);
        if (what == "covered") {
            c.back();
        } else {
            c.set("erase", how, "false", [&] { what == "hidden" ? c.r.find("erase")->set_hidden(false) : c.r.find("erase")->set_enabled(true); });
        }
        c.wait(10000), c.finger("erase", 0, false), c.finger("erase", 0, true), c.wait(10000), c.finger("erase", 0, false);
    }
    {
        Case c(all, "held_by_the_times_it_was", {43, 103}, "How long it was held lies between when it went down and when it came up, as who saw that says: `at`. A program that was busy meanwhile hears of both late, and a short press stays a short one. One that was long enough confirms, also if nobody drew the ring");
        c.r.page({}, [&] { c.r.add(HoldToConfirmOptions{.label = "Erase", .ms = 5000, .on_confirm = c.hear("erase", "on_confirm")}), next(c); });
        c.start();
        c.turn(1), c.press_down(0), c.stall(20000), c.press_up(60), c.press_down(30000), c.press_up(34999), c.press_down(40000), c.press_up(45000), c.press_down(50000), c.stall(20000), c.press_up(56000);
    }
    {
        Case c(all, "a_drag_that_is_covered", {101, 102}, "Something opens over a slider while a finger drags it. The value stays what it was then, the dial is on what is open, and the rest of the drag is for nobody");
        c.r.page({}, [&] { c.r.add(SliderOptions{.label = "Volume", .value = 0, .on_change = c.hear("volume", "on_change")}), next(c); });
        c.own_values();
        c.start();
        c.pull("volume", 0.05f, false);
        c.add([&] { c.r.add(DialogOptions{.title = "Too loud", .buttons = {{.label = "Ok"}}}); });
        c.pull("volume", 0.9f, false), c.turn(1), c.pull("volume", 0.5f, true), c.back(), c.turn(1);
    }
    {
        Case c(all, "a_slide_that_was_interrupted", {43, 62, 102}, "It begins again from its start. What the finger had done before counts for nothing, and neither does the rest of its way");
        c.r.page({}, [&] { c.r.add(SlideToConfirmOptions{.label = "Power off", .on_confirm = c.hear("power-off", "on_confirm")}), next(c); });
        c.slide("power-off");
        c.start();
        c.pull("power-off", 0.7f, false);
        c.set("power-off", "disabled", "true", [&] { c.r.find("power-off")->set_enabled(false); });
        c.set("power-off", "disabled", "false", [&] { c.r.find("power-off")->set_enabled(true); });
        c.pull("power-off", 1, true), c.pull("power-off", 0.5f, true), c.pull("power-off", 1, true);
    }
    {
        Case c(all, "what_is_disabled_has_nothing_open", {3, 104}, "A select's list, a field's keys and a picker are closed when what opened them is disabled, hidden or gone. Nothing is picked or typed there any more");
        c.r.page({}, [&] {
            c.r.add(SelectOptions{.label = "Sort", .choices = {{"name", "Name"}, {"size", "Size"}}, .on_change = c.hear("sort", "on_change")});
            c.r.add(TextFieldOptions{.label = "Name", .value = "Ada", .on_change = c.hear("name", "on_change")});
            c.r.add(ColorWellOptions{.label = "Lamp", .value = "#336699", .on_change = c.hear("lamp", "on_change")});
            next(c);
        });
        c.own_values();
        c.start();
        c.operate("sort", {});
        c.set("sort", "disabled", "true", [&] { c.r.find("sort")->set_enabled(false); });
        c.turn(1), c.press(), c.back();
        c.finger("name", 0, true), c.finger("name", 0, false);
        c.set("name", "hidden", "true", [&] { c.r.find("name")->set_hidden(true); });
        c.operate("lamp", {}), c.remove("lamp"), c.back();
    }
    {
        Case c(all, "drags_dont_go_by_how_fast", {14, 105}, "Where a finger lets go says which row it is, the nearest one. Whether it rested before makes no difference, and neither does how fast it was");
        c.r.page({}, [&] {
            c.r.add(WheelOptions{.label = "Letter", .items = {"a", "b", "c", "d", "e", "f", "g", "h", "i", "j"}, .chosen = 2, .on_change = c.hear("letter", "on_change")});
        });
        c.own_values();
        c.start();
        c.rows("letter", 2.3f, 0), c.rows("letter", 2.3f, 1000), c.rows("letter", -1.6f, 0), c.rows("letter", -1.6f, 1000);
        c.set("letter", "chosen", "0", [&] { c.r.get<Wheel>("letter").choose(0); });
        c.rows("letter", -3, 0);
    }
    {
        Case c(all, "a_list_doesnt_go_by_how_fast", {14, 105}, "The same for a list. on_focus says where it came to rest");
        std::vector<ListItem> rooms;
        for (int i = 1; i <= 9; i++) {
            rooms.push_back({.label = "Room " + std::to_string(i)});
        }
        c.r.add(ListOptions{.title = "Rooms", .on_focus = c.hear("rooms", "on_focus")}, std::move(rooms));
        c.own_values();
        c.start();
        c.rows("rooms", 2.3f, 0), c.rows("rooms", 2.3f, 1000), c.rows("rooms", -1.6f, 0), c.rows("rooms", -1.6f, 1000);
    }
    {
        Case c(all, "what_isnt_a_number", {7, 57, 107}, "An app that says what isn't a number changes nothing. It never becomes one of the ends");
        c.r.page({}, [&] { c.r.add(SliderOptions{.label = "Heating", .value = 20, .min = 5, .max = 30, .on_change = c.hear("heating", "on_change")}), c.r.add(StepperOptions{.label = "Weight", .value = 4, .on_change = NOTHING}), c.r.add(PadOptions{.label = "Place", .x = 10, .y = 20, .on_change = NOTHING}); });
        c.own_values();
        c.start();
        c.set("heating", "value", "\"nan\"", [&] { c.r.get<Slider>("heating").set_value(NAN); });
        c.set("heating", "value", "\"infinity\"", [&] { c.r.get<Slider>("heating").set_value(INFINITY); });
        c.set("weight", "value", "\"nan\"", [&] { c.r.get<Stepper>("weight").set_value(NAN); });
        c.set("place", "x", "\"nan\"", [&] { c.r.get<Pad>("place").set(NAN, 20); });
        c.operate("heating", {.op = Op::Set, .value = NAN}), c.operate("place-x", {.op = Op::Set, .value = INFINITY});
    }
    {
        Case c(all, "a_dialog_from_a_dialog", {5, 109}, "One that a button of another one opens has the ids that it always has: those of the one that closes are free at once");
        c.r.page({}, [&] { next(c); });
        const auto ask = [&](const char *title) { c.r.add(DialogOptions{.title = title, .buttons = {{.label = "Cancel", .on_press = c.hear("cancel", "on_press")}, {.label = "Ok", .on_press = c.hear("ok", "on_press")}}}); };
        c.start();
        c.add([&] { ask("Delete it?"); });
        c.inside_open([&] { ask("Really?"); });
        c.operate("ok", {}), c.operate("ok", {});
    }
    {
        Case c(all, "a_toast_under_a_finger", {11, 110}, "One with something to press stays while a finger is on it, however long, and is used when that comes up. A new one waits");
        c.r.page({}, [&] { c.r.add(ButtonOptions{.label = "Under", .on_press = NOTHING}); });
        c.r.add(ToastOptions{.text = "Deleted", .action = "Undo", .on_action = c.hear("undo", "on_action"), .ms = 5000});
        c.start();
        c.finger("undo", 0, true), c.wait(20000);
        c.add([&] { c.r.add(ToastOptions{.text = "Saved", .action = "Open", .on_action = NOTHING, .ms = 5000}); });
        c.wait(20000), c.finger("undo", 0, false), c.wait(10000);
    }
    {
        Case c(all, "a_toast_that_says_something_else", {61, 81, 110}, "What to press there gives the same toast other words. Its time begins again, and it doesn't go because it was pressed");
        c.r.page({}, [&] { c.r.add(ButtonOptions{.label = "Under", .on_press = NOTHING}); });
        c.r.add(ToastOptions{.text = "Deleted", .id = "notice", .action = "Undo", .on_action = c.hear("notice", "on_action"), .ms = 5000});
        c.start();
        c.inside("{\"set\":{\"id\":\"notice\",\"option\":\"action\",\"to\":\"Redo\"}}", [&] { c.r.get<Toast>("notice").set({.text = "Deleted", .action = "Redo", .on_action = c.hear("notice", "on_action"), .ms = 5000}); });
        c.operate("notice", {}), c.operate("notice", {}), c.wait(10000);
    }
    {
        Case c(all, "a_secret_nobody_can_count", {52, 111}, "`noticed` says whether others could notice anything. They hear that there is something in the field now, and nothing of the letters after that, nor what it is elsewhere");
        c.r.page({}, [&] { c.r.add(SecretFieldOptions{.label = "Password", .on_change = c.hear("password", "on_change"), .now = "hunter2"}), next(c); });
        c.own_values();
        c.start();
        c.turn(1), c.quiet();
        const auto type = [&](const char *letter) { c.key("password", "type", Json::quoted(letter), [&, letter] { c.r.get<SecretField>("password").enter(letter); }); };
        type("a"), type("b"), type("c");
        c.key("password", "backspace", "1", [&] { c.r.get<SecretField>("password").erase(); });
        c.key("password", "paste", "\"xyz\"", [&] { c.r.get<SecretField>("password").paste("xyz"); });
        c.key("password", "backspace", "5", [&] { for (int i = 0; i < 5; i++) { c.r.get<SecretField>("password").erase(); } });
    }
    {
        Case c(all, "a_value_between_two_steps", {72, 112}, "What somebody sends or the app says is taken as it is, also between two steps. `at` is the nearest one, and a turn goes on from there. A step with a mark has the very value of that. What it is put back to is as the app said it, too");
        c.r.page({}, [&] { c.r.add(SliderOptions{.label = "Cutoff", .value = 440, .min = 20, .max = 20000, .unit = "Hz", .on_change = c.hear("cutoff", "on_change"), .marks = {{1000, "1k"}}, .scale = ScaleKind::Log, .default_value = 700}), next(c); });
        c.own_values();
        c.start();
        c.operate("cutoff", {.op = Op::Nudge, .delta = 1}), c.operate("cutoff", {.op = Op::Set, .value = 441.3f}), c.turn(1), c.press(), c.turn(-1), c.operate("cutoff", {.op = Op::Set, .at = 112}), c.turn(1), c.turn(1), c.turn(1);
        c.set("cutoff", "value", "8000", [&] { c.r.get<Slider>("cutoff").set_value(8000); });
        c.call("cutoff", "reset", "", [&] { c.r.get<Slider>("cutoff").reset(); });
    }
    {
        Case c(all, "what_nobody_named", {37, 114}, "What has no label is called by what it is to others. Ids are made from none of these words");
        c.r.page({}, [&] {
            c.r.add(SliderOptions{.on_change = NOTHING}), c.r.add(SwitchOptions{.on_change = NOTHING}), c.r.add(SegmentedOptions{.choices = {{"a", "A"}, {"b", "B"}}, .on_change = NOTHING});
            c.r.add(ButtonOptions{.icon = &icons::plus, .on_press = NOTHING}), c.r.add(RangeSliderOptions{.id = "between", .on_change = NOTHING});
        });
        c.own_values();
        c.start();
    }
    {
        Case c(all, "nothing_new_goes_by_time", {14, 115}, "What is held stays held, however long nobody turns, and a fast turn goes no further than a slow one");
        c.r.page({}, [&] { c.r.add(FaderOptions{.label = "Level", .value = 0, .max = 1000, .on_change = c.hear("level", "on_change")}), c.r.add(DatePickerOptions{.label = "Day", .value = "2026-12-24", .on_change = c.hear("day", "on_change")}); });
        c.own_values();
        c.start();
        c.turn(1), c.press(), c.turn(1), c.wait(60000), c.turn(1), c.press(), c.turn(1), c.press(), c.wait(60000), c.turn(1);
    }
}

#include "stage_ninth.hpp"
#include "stage_tenth.hpp"
#include "stage_eleventh.hpp"
#include "stage_thirteenth.hpp"
#include "stage_fourteenth.hpp"
#include "stage_fifteenth.hpp"
#include "stage_sixteenth.hpp"
#include "stage_seventeenth.hpp"
#include "stage_eighteenth.hpp"

int main(int, char **arguments)
{
    sim::start(466, 466, arguments[1]);
    static const Fonts all_fonts(sim::font(TEXT_SIZES[0]), sim::font(TEXT_SIZES[1]), sim::font(TEXT_SIZES[2]), sim::font(TEXT_SIZES[3]));
    fonts = &all_fonts;
    Json all;
    all.out = "{\"about\":\"stage\",\"generated_by\":\"lvgl/test/run.sh stage\",\"cases\":[";
    focus_and_holding(all);
    ids_and_keys(all);
    what_comes_from_outside(all);
    lists_and_notices(all);
    choices_and_values(all);
    mended_in_the_fourth_round(all);
    points_and_rows(all);
    lines_that_arrive(all);
    more_to_choose_with(all);
    what_cant_be_undone(all);
    days_and_orders(all);
    what_sensors_can_be_told(all);
    missing_until_the_sixth_round(all);
    on_a_panel(all);
    sound_and_midi(all);
    what_the_review_found(all);
    ninth_round(all);
    tenth_round(all);
    eleventh_round(all);
    thirteenth_round(all);
    fourteenth_round(all);
    fifteenth_round(all);
    sixteenth_round(all);
    seventeenth_round(all);
    eighteenth_round(all);
    all.out += "]}";
    puts(all.out.c_str());
    return 0;
}
