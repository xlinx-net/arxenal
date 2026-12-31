#pragma once

// An app that says no: included by test_a2ui.cpp, after set_is_made().
//
// Every component that a hand can change, as it is on a page of the catalogue, and an app that answers each callback with what is so: at once, inside of it, or once the hand is off again. What it says is what was there before, or something that is neither that nor what the hand chose. After that the component has to be one that is made from what the app said (279 to 281): what others are offered, and every pixel. And nothing that the app says may be told to it

namespace no {

// The options that a callback changes, by the table that a renderer of A2UI goes by
static std::vector<std::string> written(const a2ui::Kind &kind)
{
    std::vector<std::string> all;
    for (const a2ui::Write *write = kind.writes; write && write->on; write++) {
        for (const a2ui::Pair *put = write->into ? nullptr : write->puts; put && put->first; put++) {
            all.emplace_back(put->first);
        }
        for (const char *one : {write->into, write->toggles, write->orders}) {
            if (one) {
                all.emplace_back(one);
            }
        }
        if (write->option_named_by) {
            for (const char *mark : {"start", "loop_from", "loop_to", "end"}) {
                all.emplace_back(mark);
            }
        }
    }
    std::sort(all.begin(), all.end());
    all.erase(std::unique(all.begin(), all.end()), all.end());
    return all;
}

struct App;
struct Wire final : a2ui::Wire {
    explicit Wire(App &to) : app(&to) {}
    void tell(const std::string &call, const JsonValue &) const override;
    App *app;
};

// One component on a stage, with an app
struct App {
    App(const a2ui::Kind &of, const JsonValue &options, JsonValue answer, bool at_once) : kind(of), says(std::move(answer)), _at_once(at_once), wire(std::make_shared<Wire>(*this))
    {
        root = lv_obj_create(nullptr);
        lv_screen_load(root);
        Metrics metrics = Metrics::of(466, 466, true);
        metrics.animate = false;
        stage = Stage::create(root, {graphite(), metrics, *fonts, {}});
        beside = button(root, {.label = "Beside"});             // Somewhere else to go to
        lv_obj_align(beside->obj(), LV_ALIGN_BOTTOM_MID, 0, 0);
        a2ui::Maker maker(*stage, root, options, wire, app);
        one = a2ui::make_component(kind, maker, "");
        if (one) {
            lv_obj_center(one->obj());
        }
        if (one && std::string(kind.component) == "carousel") {
            for (const char *label : {"Hall", "Attic", "Yard"}) {
                static_cast<Carousel &>(*one).add_page(label);
            }
        }
        if (one && std::string(kind.component) == "color_picker") {     // Its app says a colour, and not its parts
            a2ui::Maker other(*stage, root, says, wire, app);
            const Ref<Component> like = a2ui::make_component(kind, other, "");
            _rgba = static_cast<ColorPicker &>(*like).rgba();
            like->remove();
        }
    }
    ~App() { wire->app = nullptr; }
    void answer()
    {
        if (!one) {
            return;
        }
        answering = true;
        a2ui::Maker maker(*stage, root, says, wire, app);
        maker.changes = written(kind);
        by_methods(maker);
        a2ui::change_component(kind, maker, *one, "");
        for (const std::string &option : maker.changes) {       // A field that writes it another way says so to the renderer, which goes by the text
            left = one && !(option == "value" && (one->typed_into() || std::string(kind.component) == "gradient_field")) ? option : left;
        }
        answering = false;
    }
    // What the renderer makes anew, as a method says something else than an option
    void by_methods(a2ui::Maker &m)
    {
        const std::string name = kind.component;
        if (name == "transport") {
            auto &c = static_cast<Transport &>(*one);
            TransportOptions o;
            m.get(says, o);
            m.changed({"playing", "record", "loop", "metronome", "tempo", "loop_from", "loop_to"});
            c.set_playing(o.playing), c.set_record(o.record), c.set_loop(o.loop), c.set_metronome(o.metronome);
            if (o.tempo) {
                c.set_tempo(*o.tempo);
            }
            if (o.loop_from && o.loop_to) {
                c.set_loop_ends(*o.loop_from, *o.loop_to);
            }
        } else if (name == "color_picker" && m.changed({"hue", "saturation", "light", "alpha"})) {
            m.changed({"saturation"}), m.changed({"light"}), m.changed({"alpha"});
            static_cast<ColorPicker &>(*one).set_rgba(_rgba);
        } else if (name == "now_playing") {
            TransportOptions buttons;
            m.read("transport", buttons);
            static_cast<NowPlaying &>(*one).set_playing(buttons.playing);
        } else if (name == "xyz_surface" && m.changed({"faders"})) {
            for (const JsonValue &fader : says.find("faders") ? says.find("faders")->items : std::vector<JsonValue>()) {
                static_cast<XyzSurface &>(*one).set_fader(fader.find("id") ? fader.find("id")->text : make_id(fader.find("label")->text), fader.find("value") ? static_cast<float>(fader.find("value")->number) : 0);
            }
        } else if (name == "accordion" && m.changed({"open"})) {
            static_cast<Accordion &>(*one).set_on(m.of("open", false));
        } else if (name == "tree" && m.changed({"open"})) {
            std::vector<std::string> open;
            m.read("open", open);
            for (const JsonValue &node : says.find("nodes")->items) {
                const JsonValue *id = node.find("id");
                const std::string called = id ? id->text : make_id(node.find("label")->text);
                static_cast<Tree &>(*one).set_open(called, std::find(open.begin(), open.end(), called) != open.end());
            }
        } else if (name == "keys" && m.changed({"octave"})) {
            static_cast<Keys &>(*one).set_octave(m.of("octave", 0));
        } else if (name == "mpe_keys" && m.changed({"octave"})) {
            static_cast<MpeKeys &>(*one).set_octave(m.of("octave", 0));
        } else if (name == "waveform" && m.changed({"start", "loop_from", "loop_to", "end"})) {
            for (const char *mark : {"start", "loop_from", "loop_to", "end"}) {
                Maybe at;
                m.read(mark, at);
                if (at) {
                    static_cast<Waveform &>(*one).set_mark(mark, *at);
                }
            }
            m.changed({"start"}), m.changed({"loop_from"}), m.changed({"loop_to"}), m.changed({"end"});
        }
    }
    void told(const std::string &call)
    {
        done_with_it += answered_it && call == "on_done";
        answered_it = answered_it || (_at_once && !answering && call == "on_change");
        times++;
        again += answering;
        if (_at_once && !answering) {
            answer();
        }
    }

    const a2ui::Kind &kind;
    const JsonValue says;
    const bool _at_once;
    a2ui::App app{};
    std::shared_ptr<Wire> wire;
    lv_obj_t *root;
    Ref<Stage> stage;
    Ref<Button> beside;
    Ref<Component> one;
    uint32_t _rgba = 0;
    bool answering = false;
    bool answered_it = false;
    int times = 0, again = 0, done_with_it = 0; // The last: told to be done with what the app itself had answered
    Result answered = Result::Done;             // To who asked for it
    std::string left;                           // An option that there is no way to say
};

void Wire::tell(const std::string &call, const JsonValue &) const
{
    if (app) {
        app->told(call);
    }
}

struct Try {
    std::string name;
    std::function<void(App &)> does;
};

static lv_point_t on_screen(const Component &one, const Box &box, float x, float y)
{
    lv_obj_update_layout(one.obj());
    lv_area_t area;
    lv_obj_get_coords(one.obj(), &area);
    return {area.x1 + box.x + static_cast<int>(static_cast<float>(box.w) * x), area.y1 + box.y + static_cast<int>(static_cast<float>(box.h) * y)};
}

// What an app says that knows better than both: each option that a callback changes with something else in it
static JsonValue others(const a2ui::Kind &kind, const JsonValue &options)
{
    static const std::map<std::string, const char *> texts = {{"ipv4_field", "10.9.8.7"}, {"ipv6_field", "fe80::7"}, {"cidr_field", "10.9.0.0/16"}, {"mask_field", "255.255.0.0"}, {"mac_field", "02:00:00:00:00:07"}, {"host_field", "nas.home.arpa"}, {"color_field", "#336697"},
        {"channels", "#336697"}, {"color_well", "#336697"}, {"gradient_field", "#112233, #445566"}, {"text_field", "Anna"}, {"secret_field", "horse"}, {"unseen_field", "harbour"}, {"time_field", "07:15"}, {"search_field", "Anna"}, {"code_field", "8822"}, {"hex_field", "010203040506"}, {"date_field", "2026-11-05"}, {"date_picker", "2027-03-17"}, {"calendar", "2027-04-07"}, {"date_range", "2026-11-05/2026-11-07"}};
    JsonValue all = options;
    const auto text = texts.find(kind.component);
    for (const std::string &option : written(kind)) {
        const JsonValue *is = options.find(option);
        if (is && is->is(JsonKind::Bool)) {
            all.at(option) = !is->on;
        } else if (is && is->is(JsonKind::Number)) {
            all.at(option) = is->number + (is->number < 2 ? 1 : -1);
        } else if (text != texts.end() && (option == "value" || option == "date")) {
            const JsonValue *step = options.find("step");           // A time without seconds is none where they are asked for
            a2ui::erase(all, option), all.add(option, std::string(text->second) + (std::string(kind.component) == "time_field" && step && step->number < 60 ? ":09" : ""));
        }
    }
    return all;
}

// All that a hand and others can do to it, each by itself
static std::vector<Try> tries(App &like)
{
    std::vector<Try> all;
    for (const Affordance &one : like.stage->registry().list()) {
        const auto add = [&](const std::string &name, Operation op) {
            all.push_back({one.id + " " + name, [id = one.id, op](App &to) { to.answered = to.stage->registry().operate(id, op); }});
        };
        if (like.one->typed_into() || a2ui::option_of(like.kind, "allow_empty")) {
            add("none", {.op = Op::Set, .none = true});
        }
        if (one.kind == Kind::Range) {
            for (const float at : {0.0f, 0.3f, 1.0f}) {
                add("set " + std::to_string(at), {.op = Op::Set, .value = one.min + (one.max - one.min) * at});
            }
            add("nudge -1", {.op = Op::Nudge, .delta = -1}), add("nudge 1", {.op = Op::Nudge, .delta = 1});
        } else if (one.kind == Kind::Toggle) {
            add("flip", {.op = Op::Flip, .on = !one.on});
        } else {
            for (const Item &item : one.items) {
                add("choose " + item.id, {.op = is_choice(one) ? Op::Choose : Op::Select, .option = item.id});
            }
            for (const char *list : {"choices", "items"}) {         // What it opens to choose from
                const JsonValue *choices = like.says.find(list);
                for (size_t i = 0; choices && i < choices->items.size(); i++) {
                    const JsonValue *id = choices->items[i].find("id"), *label = choices->items[i].find("label");
                    add("choose the one with the number " + std::to_string(i), {.op = Op::Invoke, .option = id ? id->text : label ? make_id(label->text) : ""});
                }
            }
            for (const char *text : {"", "7", "2026-12-24", "#336698", "10.1.2.3", "fe80::1", "10.0.0.0/8", "Zoe", "12:34:56:78:9a:bc", "C#3", "255.255.0.0", "5:00"}) {
                add(std::string("invoke ") + text, {.op = Op::Invoke, .option = text});
            }
        }
    }
    const int stops = std::min(like.one->stops(), 24);
    for (int i = 0; i < stops; i++) {
        const std::string at = "stop " + std::to_string(i);
        all.push_back({at + " pressed", [i](App &to) { to.stage->focus(to.one.get(), i), to.stage->press(); }});
        for (const int steps : {1, -1, 2}) {
            all.push_back({at + " pressed, and another one of what opens by " + std::to_string(steps), [i, steps](App &to) { to.stage->focus(to.one.get(), i), to.stage->press(), sim::run(30), to.stage->turn(steps), sim::run(30), to.stage->press(), sim::run(30); }});
        }
        for (const int steps : {1, -2}) {
            all.push_back({at + " held and turned by " + std::to_string(steps), [i, steps](App &to) { to.stage->focus(to.one.get(), i, true), to.stage->turn(steps); }});
            all.push_back({at + " held, the next part, and turned by " + std::to_string(steps), [i, steps](App &to) { to.stage->focus(to.one.get(), i, true), to.stage->press(), to.stage->held() ? to.stage->turn(steps) : void(); }});
            all.push_back({at + " turned while it is down by " + std::to_string(steps), [i, steps](App &to) { to.stage->focus(to.one.get(), i), to.stage->press_down(), to.stage->turn(steps), to.stage->press_up(); }});
        }
        if (auto *field = like.one->typed_into() ? static_cast<Field *>(like.one.get()) : nullptr) {
            (void)field;
            for (const char *text : {"1", "a"}) {
                all.push_back({at + " typed " + text, [i, text](App &to) { to.stage->focus(to.one.get(), i, true), static_cast<Field &>(*to.one).enter(text); }});
            }
            all.push_back({at + " erased", [i](App &to) { to.stage->focus(to.one.get(), i, true), static_cast<Field &>(*to.one).erase(); }});
            all.push_back({at + " typed, and Enter", [i](App &to) { to.stage->focus(to.one.get(), i, true), static_cast<Field &>(*to.one).enter("1"), to.stage->enter(); }});
        }
        for (const auto &[x, y] : {std::pair(0.5f, 0.5f), {0.1f, 0.3f}, {0.9f, 0.7f}}) {
            const std::string where = at + " at " + std::to_string(static_cast<int>(x * 100)) + ", " + std::to_string(static_cast<int>(y * 100));
            all.push_back({where + " tapped", [i, x = x, y = y](App &to) {
                const lv_point_t point = on_screen(*to.one, to.one->stop_box(i), x, y);
                sim::tap(point.x, point.y);
            }});
            for (const auto &[dx, dy] : {std::pair(70, 0), {-70, 0}, {0, 70}, {0, -70}, {60, -60}}) {
                if (x != 0.5f && dx != 0 && dy == 0) {
                    continue;
                }
                all.push_back({where + " dragged by " + std::to_string(dx) + ", " + std::to_string(dy), [i, x = x, y = y, dx = dx, dy = dy](App &to) {
                    const lv_point_t point = on_screen(*to.one, to.one->stop_box(i), x, y);
                    sim::drag(point.x, point.y, dx, dy, 60);
                }});
            }
        }
    }
    return all;
}

static std::vector<uint16_t> picture()
{
    lv_obj_invalidate(lv_screen_active()), sim::run(30);
    return sim::pixels;
}

// What one is that is made from that
struct Made {
    JsonValue offers;
    std::vector<uint16_t> picture;
};
static Made made_from(const a2ui::Kind &kind, const JsonValue &options)
{
    App made(kind, options, options, false);
    sim::run(30);
    made.stage->turn_to(made.one.get(), 0);
    sim::run(30);
    const Made all = {offered(*made.stage), picture()};
    lv_obj_t *const root = made.root;
    lv_screen_load(lv_obj_create(nullptr));
    lv_obj_delete(root);
    return all;
}

} // namespace no

static void an_app_that_says_no(const std::string &catalogue)
{
    part = "an app that says no";
    int count = 0, did = 0, answers = 0;
    std::set<std::string> silent, others;
    const char *only_one = getenv("ARXENAL_A2UI_TRY");      // What of the tries of a component has this in its name
    for (const auto &[name, entry] : longest_entries(catalogue)) {
        const a2ui::Kind &kind = *a2ui::component_named(name);
        if (!kind.writes || !turn_of(name) || name == "drawer") {
            continue;                           // A drawer is gone once somebody went somewhere
        }
        JsonValue entries = JsonValue::list(), options;
        entries.items.push_back(entry);
        {                                       // The options as the renderer has them
            Agent agent(*fonts, nullptr, Agent::contract());
            JsonValue message = JsonValue::object(), body = JsonValue::object();
            agent.send(message.add("version", "1.0").add("createSurface", body.add("surfaceId", "main").add("catalogId", a2ui::catalog::ARXENAL).add("components", AsSurface(entries).all)));
            CHECK(agent.sent.items.empty());
            const std::shared_ptr<const a2ui::Entries> drawn = agent.engine().drawn("main").entries;
            const a2ui::Entry &root = drawn->at(0);         // What fills no screen is in a page
            options = root.component == name || root.children.empty() ? root.options : root.children[0].options;
        }
        a2ui::erase(options, "learning"), a2ui::erase(options, "disabled"), a2ui::erase(options, "disabled_parts");
        if (name == "duration_field" || name == "note_field" || name == "prefix_field") {
            options.at("value") = name == "duration_field" ? 5400 : name == "note_field" ? 63 : 22;        // One that will do: set_value() takes no other
        }
        a2ui::each_property(kind, [&](const a2ui::Property &one) {
            if (one.option && std::string(one.option).compare(0, 3, "on_") == 0 && !options.find(one.option)) {
                options.add(one.option, true);
            }
            return true;
        });
        // As others would say it, with something for each option that a callback can change. What a list is without is said, as the kit has its own then
        if (a2ui::option_of(kind, "allow_empty")) {             // With a place for none, and that is a value like any other
            a2ui::erase(options, "allow_empty"), a2ui::erase(options, "required"), options.add("allow_empty", true);
        }
        lv_obj_t *const before = lv_screen_active();
        std::vector<no::Try> all;
        {
            no::App like(kind, options, options, false);
            CHECK(like.one);
            sim::run(50);
            all = like.one ? no::tries(like) : all;
            lv_screen_load(before), lv_obj_delete(like.root);
        }
        const JsonValue better = no::others(kind, options);
        const no::Made wanted[] = {no::made_from(kind, options), no::made_from(kind, better)};
        lv_obj_t *const blank = lv_screen_active();
        bool any = false;
        for (const no::Try &one : all) {
            if (only_one && one.name.find(only_one) == std::string::npos) {
                continue;
            }
            for (const int way : {0, 1, 2}) {
                const bool at_once = way != 1;
                const JsonValue &says = way == 2 ? better : options;
                const std::string where = name + ", " + one.name + (way == 0 ? ", no at once, " : way == 1 ? ", no afterwards, " : ", something else, ");
                no::App is(kind, options, says, at_once);
                sim::run(30);
                one.does(is);
                sim::run(30);
                CHECK(is.again == 0);
                if (is.again) {
                    printf("%swas told what it said\n", where.c_str());
                }
                any = any || is.times;
                CHECK(!is.times || is.answered == Result::Done);         // It was done, and the app heard of it. What it makes of that is another matter (280)
                if (is.times && is.answered != Result::Done) {
                    printf("%sanswered %s\n", where.c_str(), name_of(is.answered));
                }
                if (is.times && !at_once) {
                    is.answer();
                }
                if (!is.left.empty()) {
                    others.insert(name + "." + is.left);
                }
                did++, answers += is.times;
                if (is.one && is.answered_it && one.name.find("Enter") == std::string::npos && one.name.find("what opens") == std::string::npos) {      // Those are a person who means what is there
                    is.stage->let_go(), is.stage->turn_to(is.beside.get(), 0), sim::run(30);
                    CHECK(is.done_with_it == 0);        // What is there is the app's own (280)
                    if (is.done_with_it) {
                        printf("%swas done with what the app answered\n", where.c_str());
                    }
                }
                while (is.one && is.stage->registry().contexts().size() > 1 && is.stage->back()) {
                    sim::run(30);
                }
                if (is.one && is.times && is.left.empty()) {
                    is.stage->let_go(), is.stage->turn_to(is.one.get(), 0);        // Where the dial is after that is another matter
                    sim::run(30);
                    const std::vector<uint16_t> shown = no::picture();
                    const no::Made &made = wanted[way == 2];
                    const bool fine = expect(where, offered(*is.stage), made.offers);
                    // What no app is told stays as a person left it: whether a secret shows, and which tool of a roll is on. And a colour that an app says is in whole numbers, unlike the parts that it is made of
                    if (fine && one.name.find("what opens") == std::string::npos && !(name == "piano_roll" && one.name.find("while it is down") != std::string::npos) && !(name == "color_picker" && way == 2)) {
                        look_alike(shown, made.picture, where);
                    }
                }
                lv_screen_load(blank), lv_obj_delete(is.root);
            }
        }
        if (!any) {
            silent.insert(name);
        }
        count++;
    }
    printf("An app that says no: %d components, %d tries, %d callbacks answered. Nothing was told by:", count, did, answers);
    for (const std::string &one : silent) {
        printf(" %s", one.c_str());
    }
    printf(". No way to say:");
    for (const std::string &one : others) {
        printf(" %s", one.c_str());
    }
    puts("");
}
