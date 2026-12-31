#pragma once

// Surfaces, an editor of notes, cards, and what the eighth round left open: included by test_arx.cpp, after test_eighth.hpp. What the catalogue has as a case isn't here again

static uint32_t pixel(const Component &one, int x, int y)
{
    const lv_area_t area = area_of(one);
    return sim::rgb(sim::pixels[static_cast<size_t>((area.y1 + y) * sim::width + area.x1 + x)]);
}

// --- Notes that fall ----------------------------------------------------------------------------------------------

static void lanes_lie_over_their_keys()
{
    for (const int width : {354, 301, 466}) {
        for (const auto &[from, to] : std::vector<std::pair<int, int>>{{48, 72}, {61, 70}, {36, 84}}) {
            Screen screen;
            lv_obj_t *in = in_a_column(screen.root, 0);
            lv_obj_set_width(in, width), lv_obj_center(in);
            std::vector<LaneNote> notes;
            for (int note = from; note <= to; note++) {
                notes.push_back({.note = note + 12, .at = 1, .length = 1});
            }
            const auto lanes = note_lanes(in, {.notes = notes, .from = from, .to = to, .octave = 1, .height = 160});
            const auto board = keys(in, {.from = from, .to = to, .octave = 1, .height = 120});
            sim::run(50);
            CHECK(area_of(*lanes).x1 == area_of(*board).x1 && area_of(*lanes).x2 == area_of(*board).x2);
            for (size_t i = 0; i < notes.size(); i++) {
                int key = -1;
                for (int k = 0; k < board->keys(); k++) {
                    key = board->note_at(k) == notes[i].note ? k : key;
                }
                const Box note = lanes->note_box(i), its = board->stop_box(key + board->places());
                CHECK(note.x == its.x && LV_ABS(note.w - its.w) <= 2 && note.h > 0);
            }
        }
    }
}

static void lanes_go_by_the_time_they_are_given()
{
    Screen screen;
    const auto one = note_lanes(screen.column(), {.label = "Piece", .notes = {{"a", 60, 1, 1}, {"b", 64, 1, 1, LaneHand::Right}, {"c", 67, 3, 0.5f}, {"", 100, 2, 1}}, .time = 0, .shows = 4, .height = 200});
    sim::run(50);
    const Box plot = {0, 42, one->size().w, 200};
    CHECK(one->note_box(0).bottom() == plot.bottom() - 50 - 1 && one->note_box(0).y == plot.bottom() - 100 && one->note_box(0).h == one->note_box(1).h);
    CHECK(one->note_box(3).h == 0 && one->note_box(9).h == 0);  // Beyond its keys, and none at all
    CHECK(one->reads() == "Piece: then C3, E3 right hand in 1");
    sim::run(60000);
    CHECK(one->note_box(0).bottom() == plot.bottom() - 51);     // No time but the app's
    one->set_time(1.5f);
    CHECK(one->note_box(0).bottom() == plot.bottom() - 1 && one->note_box(0).h == 24 && one->set_state("a", LaneState::Due) && !one->set_state("nobody", LaneState::Due));
    CHECK(one->reads() == "Piece: now C3, then E6 in 0.5");
    one->set_time(9);
    CHECK(one->note_box(0).h == 0 && one->reads() == "Piece: now C3, no more notes");
    one->set_time(NAN), one->set_notes({{"", 60, NAN, INFINITY}, {"x", 60, 0, -1}, {"x", 61, 0, 1}});
    CHECK(one->notes()[0].at == 0 && one->notes()[0].length == 0 && one->notes()[1].length == 0 && one->notes()[1].id != one->notes()[2].id);
    CHECK(screen.registry().list().empty() && one->stops() == 0);
}

// --- Keys that bend -----------------------------------------------------------------------------------------------

static void one_finger_of_lvgl_on_a_keybed()
{
    Screen screen;
    std::vector<MpeNote> began, moved, ended;
    const auto one = mpe_keys(screen.column(), {.on_start = [&](const MpeNote &note) { began.push_back(note); }, .on_move = [&](const MpeNote &note) { moved.push_back(note); }, .on_end = [&](const MpeNote &note) { ended.push_back(note); }});
    sim::run(50);
    const lv_area_t area = area_of(*one);
    const Box from = one->stop_box(1), to = one->stop_box(1 + 12);              // C and the C above it
    sim::press(area.x1 + from.cx(), area.y1 + from.bottom() - 20);
    CHECK(began.size() == 1 && began[0].note == 48 && !began[0].pressure && began[0].velocity == 100 && began[0].channel == 2 && one->sounding().size() == 1 && fabsf(began[0].slide - 0.1f) < 0.02f);
    for (int i = 1; i <= 10; i++) {
        sim::finger.x = area.x1 + from.cx() + (to.cx() - from.cx()) * i / 10, sim::run(35);
    }
    CHECK(!moved.empty() && fabsf(moved.back().bend - 12) < 0.1f && moved.back().note == 48 && ended.empty());
    CHECK(one->reads().find("held C2 +12") != std::string::npos);
    sim::release();
    CHECK(ended.size() == 1 && ended[0].note == 48 && ended[0].lift == 64 && one->sounding().empty() && screen.stage->focused() == nullptr);
    // More than it can bend is its end, and between the keys nothing is left out
    for (int x = 0; x < one->size().w; x += 7) {
        one->finger_down({7, (static_cast<float>(x) + 0.5f) / static_cast<float>(one->size().w), 0.1f});
        CHECK(one->sounding().size() == 1);
    }
    CHECK(began.size() == ended.size() + 1);
    one->finger_up(7), one->finger_up(7);
    CHECK(began.size() == ended.size());
}

static void a_keybed_that_goes_away()
{
    for (const int how : {0, 1, 2, 3, 4}) {
        Screen screen;
        int began = 0, ended = 0;
        lv_obj_t *in = screen.column();
        MpeKeysOptions options;
        options.on_start = [&](const MpeNote &) { began++; }, options.on_end = [&](const MpeNote &) { ended++; };
        const auto one = mpe_keys(in, options);
        const auto pads = xyz_surface(in, {.on_start = [&](const SurfaceTouch &) { began++; }, .on_end = [&](const SurfaceTouch &) { ended++; }});
        for (int i = 0; i < 10; i++) {
            one->finger_down({i, 0.05f + static_cast<float>(i) / 11, 0.2f, 0.5f}), pads->finger_down({i, 0.05f + static_cast<float>(i) / 11, 0.3f});
        }
        CHECK(began >= 18 && ended == 0);
        switch (how) {
        case 0: lv_obj_clean(screen.root); break;
        case 1: one->remove(), pads->remove(); break;
        case 2: lv_obj_add_flag(in, LV_OBJ_FLAG_HIDDEN); break;                 // By LVGL alone
        case 3: dialog(*screen.stage, {.title = "Low battery", .buttons = {{.label = "Ok"}}}); break;
        default: one->set_enabled(false), pads->set_hidden(true); break;
        }
        screen.stage->changed();
        sim::run(50);
        CHECK(ended == began);
    }
}

// --- A puck -------------------------------------------------------------------------------------------------------

static void a_puck_under_a_finger()
{
    Screen screen;
    std::string heard;
    const auto one = xy_field(screen.column(), {.label = "Timbre", .targets = {{.label = "Cutoff", .value = 20, .min = 20, .max = 20000, .unit = "Hz", .scale = ScaleKind::Log}, {.label = "Drive"}, {.label = "Pan", .value = 50, .min = -50, .max = 50}}, .on_change = [&](const std::string &what, float value) { heard += what + " " + number_text(value, 1) + "; "; }});
    sim::run(50);
    const lv_area_t area = area_of(*one);
    const Box field = one->stop_box(0);
    CHECK(one->puck().x < field.cx() && one->puck().y > field.cy() && (ids_now(screen) == std::vector<std::string>{"timbre-x", "timbre-y", "timbre-x-target", "timbre-x-target-options", "timbre-y-target", "timbre-y-target-options"}));
    CHECK(screen.find("timbre-x").together == "timbre" && screen.find("timbre-y-target").together == "timbre" && screen.find("timbre-x").steps == 200 && screen.find("timbre-x").label == "Timbre, Cutoff" && screen.find("timbre-x-target").label == "Timbre, x: Cutoff" && screen.find("timbre-y-target-options").label == "Timbre, y");
    sim::tap(area.x1 + field.cx(), area.y1 + field.cy());
    CHECK(fabsf(*one->value("cutoff") - 632.4555f) < 1 && *one->value("drive") == 50 && screen.stage->held() && one->reads() == "Timbre: Cutoff 632 Hz, Drive 50");
    CHECK(LV_ABS(one->puck().x - field.cx()) <= 2 && LV_ABS(one->puck().y - field.cy()) <= 2);
    // Another thing for y: the puck goes there, and nobody's value changes
    heard.clear();
    CHECK(one->choose("cutoff", "pan") && heard.empty() && one->puck().y < field.cy() - 50 && *one->value("pan") == 50 && !one->choose("cutoff", "cutoff") && !one->choose("cutoff", "nobody"));
    CHECK(one->set("drive", 12) && *one->value("drive") == 12 && one->puck().y < field.cy() - 50 && one->set("pan", NAN) && *one->value("pan") == 50 && !one->set("nobody", 1) && !one->value("nobody"));
    one->set_targets({{.label = "Drive", .value = 3}, {.label = "Pan", .value = 0, .min = -50, .max = 50}});
    CHECK(one->x() == "drive" && one->y() == "pan" && *one->value("drive") == 3);
    one->set_targets({{.label = "Drive", .value = 3}});
    CHECK(one->x() == "drive" && one->y().empty() && !screen.find("timbre-y").enabled && one->reads() == "Timbre: Drive 3, y not set");
    one->set_targets({});
    CHECK(one->x().empty() && one->stops() == 1);
    screen.stage->turn(3), screen.stage->press(), sim::run(50);
}

// --- A surface ----------------------------------------------------------------------------------------------------

static void a_surface_in_all_its_modes()
{
    Screen screen;
    std::string heard;
    const auto one = xyz_surface(screen.column(), {.label = "Pads", .mode = SurfaceMode::Drums, .on_start = [&](const SurfaceTouch &touch) { heard += touch.on + " " + std::to_string(touch.note) + "; "; }, .on_fader = [&](const std::string &id, float value) { heard += id + " " + number_text(value, 0.01f) + "; "; }});
    sim::run(50);
    // The drums fill it, and none lies over another
    CHECK(one->stops() == 8);
    int all = 0;
    for (int i = 0; i < 8; i++) {
        const Box box = one->stop_box(i);
        all += (box.w + 6) * (box.h + 6);
        tap(*one, i);
        for (int k = 0; k < i; k++) {
            const Box other = one->stop_box(k);
            CHECK(box.x >= other.right() || other.x >= box.right() || box.y >= other.bottom() || other.y >= box.bottom());
        }
    }
    CHECK(LV_ABS(all - (354 + 6) * (300 + 6)) < 3000);
    CHECK(heard == "crash 49; tom_high 50; tom_low 45; ride 51; hat 42; snare 38; hat_open 46; kick 36; ");
    heard.clear();
    one->set_mode(SurfaceMode::Faders);
    sim::run(50);
    const lv_area_t area = area_of(*one);
    const Box box = one->stop_box(2);
    sim::press(area.x1 + box.cx(), area.y1 + box.bottom() - box.h / 4);
    for (int i = 1; i <= 5; i++) {
        sim::finger.y = area.y1 + box.bottom() - box.h / 4 - box.h / 10 * i, sim::run(35);
    }
    sim::release();
    CHECK(heard.find("fader-3 -1; ") == 0 && fabsf(*one->fader("fader-3") - 0.75f) < 0.02f && *one->fader("fader-1") == 0 && !one->fader("nobody") && !one->set_fader("nobody", 1) && one->set_fader("fader-1", NAN) && *one->fader("fader-1") == 0);
    one->set_mode(SurfaceMode::Free);
    CHECK(one->stops() == 0 && !one->light("kick", true) && one->reads() == "Pads: Free");
    one->finger_down({1, NAN, 0}), one->finger_down({1, 0.5f, 2}), one->finger_down({2, 0.5f, 0.5f, NAN, INFINITY});
    CHECK(one->touches().size() == 1 && !one->touches()[0].pressure && !one->touches()[0].speed);
    // Harder is larger, and where nobody says how hard it is a ring
    const auto lit = [&](Maybe pressure) {
        one->finger_move({2, 0.5f, 0.5f, pressure});
        sim::run(50);
        const Box surface = {0, 42, 354, 300};
        const uint32_t empty = pixel(*one, 20, surface.y + 40);
        int wide = 0;
        for (int x = 60; x < 300; x++) {
            wide += alike(pixel(*one, x, surface.cy()), empty) ? 0 : 1;
        }
        return wide;
    };
    const int soft = lit(0.1f), hard = lit(0.9f), unknown = lit({});
    CHECK(soft > 20 && hard > soft + 30 && unknown < 20 && unknown > 2);
}

// --- An editor of notes -------------------------------------------------------------------------------------------

struct Editor {
    Screen screen;
    std::vector<RollEdit> edits;
    std::vector<std::string> selected;
    int changes = 0;
    Ref<PianoRoll> roll;
    explicit Editor(PianoRollOptions options)
    {
        options.label = "Lead", options.tools = true, options.velocities = true;
        options.on_change = [this](const std::vector<RollNote> &) { changes++; };
        options.on_edit = [this](const RollEdit &edit) { edits.push_back(edit); };
        options.on_select = [this](const std::vector<std::string> &ids) { selected = ids; };
        roll = piano_roll(screen.column(), std::move(options));
        sim::run(50);
    }
    lv_point_t at(int x, int y) const
    {
        const lv_area_t area = area_of(*roll);
        return {area.x1 + x, area.y1 + y};
    }
    const RollNote &note(const std::string &id) const
    {
        for (const RollNote &one : roll->notes()) {
            if (one.id == id) {
                return one;
            }
        }
        static const RollNote none;
        return none;
    }
    // By its place in it: 0 its left end, 1 its right one
    void drag(const std::string &id, float where, int dx, int dy)
    {
        const Box box = roll->note_box(id);
        const lv_point_t from = at(box.x + LV_CLAMP(0, static_cast<int>(where * static_cast<float>(box.w)), box.w - 1), box.cy());
        sim::drag(from.x, from.y, dx, dy);
    }
};

static void notes_under_a_finger()
{
    Editor one({.notes = {{"a", 60, 1, 2}, {"b", 64, 4, 1, 40}}, .length = 8, .snap = 0.5f});
    const int quarter = (354 - 22) / 8, row = 230 / 25;
    one.drag("a", 0.5f, quarter, -2 * row - 2);
    CHECK(one.note("a").at == 2 && one.note("a").note == 62 && one.note("a").length == 2 && one.edits.size() == 1 && one.edits[0].ids == std::vector<std::string>{"a"} && one.edits[0].before[0].at == 1 && one.edits[0].after[0].at == 2 && one.changes >= 1 && one.selected == std::vector<std::string>{"a"});
    one.drag("a", 1, quarter / 2 + 2, 0);
    CHECK(one.note("a").at == 2 && one.note("a").length == 2.5f && one.edits.size() == 2);
    one.drag("a", 0, quarter + 2, 0);                   // The other end stays
    CHECK(one.note("a").at == 3 && one.note("a").length == 1.5f && one.edits.size() == 3);
    one.drag("a", 0, 5 * quarter, 0);                   // Past its end: nothing is left of it
    CHECK(one.roll->notes().size() == 1 && one.edits.size() == 4 && one.edits[3].after.empty() && one.edits[3].before[0].id == "a");
    // An app undoes it by the ids
    one.roll->set_notes({one.edits[3].before[0], one.note("b")});
    CHECK(one.roll->notes().size() == 2 && one.note("a").at == 3 && one.edits.size() == 4);
    // Its bar in the lane
    const lv_area_t area = area_of(*one.roll);
    const Box plot = {22, 48, 332, 230};
    const int x = plot.x + 4 * quarter, low = plot.bottom() + 6 + 60;
    sim::drag(area.x1 + x + 2, area.y1 + low - 20, 0, -25);
    CHECK(one.note("b").velocity > 85 && one.note("b").velocity < 105 && one.edits.size() == 5 && one.note("a").velocity == 100);
    // A tap where nothing is adds one, on the division before it. All until it is let go of is one edit
    sim::tap(area.x1 + plot.x + 6 * quarter + quarter / 4, area.y1 + plot.y + 3 * row + 3);
    CHECK(one.roll->notes().size() == 3 && one.edits.size() == 5 && one.screen.stage->held());
    one.screen.stage->turn(1), one.screen.stage->press(), one.screen.stage->turn(1), one.screen.stage->back();
    CHECK(one.edits.size() == 6 && one.edits[5].before.empty() && one.edits[5].after.size() == 1 && one.edits[5].after[0].at == 6.5f && one.edits[5].after[0].note == 70);
}

static void several_under_a_finger()
{
    Editor one({.notes = {{"a", 60, 0, 1}, {"b", 62, 1, 1, 60}, {"c", 64, 2, 1, 120}, {"d", 50, 6, 1}}, .length = 8, .snap = 0.5f});
    const int quarter = (354 - 22) / 8;
    tap(*one.roll, 4 + 1);                              // Select several, and then around three of them
    const Box a = one.roll->note_box("a"), c = one.roll->note_box("c");
    const lv_point_t from = one.at(a.x + 2, a.bottom() + 20);
    sim::drag(from.x, from.y, c.x + 10 - a.x, c.y - a.bottom() - 30);
    CHECK((one.selected == std::vector<std::string>{"a", "b", "c"}) && one.edits.empty());
    one.drag("c", 0.5f, quarter, 0);
    CHECK(one.note("a").at == 1 && one.note("b").at == 2 && one.note("c").at == 3 && one.note("d").at == 6 && one.edits.size() == 1 && one.edits[0].ids.size() == 3 && one.edits[0].before.size() == 3);
    one.drag("a", 0.5f, -6 * quarter, 0);               // As far as the first can: they keep their distances
    CHECK(one.note("a").at == 0 && one.note("b").at == 1 && one.note("c").at == 2);
    one.drag("b", 0.5f, 6 * quarter, 0);
    CHECK(one.note("c").at == 7 && one.note("b").at == 6 && one.note("a").at == 5 && one.note("c").length == 1);
    tap(*one.roll, 4 + 3);                              // Remove them
    CHECK(one.roll->notes().size() == 1 && one.roll->notes()[0].id == "d" && one.selected.size() == 3 && one.edits.back().before.size() == 3 && one.edits.back().after.empty());
    CHECK(one.roll->split({"d"}, 6.5f) && one.roll->notes().size() == 2 && one.roll->notes()[1].at == 6.5f && !one.roll->split({"nobody"}) && !one.roll->remove_notes({}) && !one.roll->remove_notes({"d", "nobody"}) && one.roll->notes().size() == 2);
}

static void what_a_roll_shows()
{
    std::string viewed;
    Screen screen;
    const auto one = piano_roll(screen.column(), {.notes = {{"a", 60, 0, 1}, {"b", 61, 12, 1}}, .length = 16, .zoom = 4, .tools = true, .on_view = [&](float zoom, float view, float notes, int low) { viewed = number_text(zoom, 1) + " " + number_text(view, 0.25f) + " " + number_text(notes, 1) + " " + std::to_string(low); }});
    sim::run(50);
    CHECK(one->note_box("a").w > 60 && one->note_box("b").w == 0 && one->note_box("nobody").w == 0);
    const lv_area_t area = area_of(*one);
    sim::drag(area.x1 + 250, area.y1 + 100, -166, 0);   // Half of what shows
    CHECK(fabsf(one->view() - 2) < 0.1f && viewed.find("4 ") == 0 && one->note_box("a").w == 0);
    one->set_view(1000, -5, NAN, 500);
    CHECK(one->zoom() == 16 && one->view() == 0 && one->zoom_notes() == 1 && one->view_notes() == 48);
    one->set_view(1, 0, 5, 200);
    CHECK(one->view_notes() == 72 - 5 + 1);
    // On a page all of it shows, so a drag beside the notes is for the page
    one->set_view(1, 0, 1, 0);
    CHECK(one->note_box("a").w && one->note_box("b").w);
    // Triplets
    one->set_view(1, 0, 1, 0), one->set_snap(1.0f / 3);
    screen.registry().operate("roll-change", {.option = "a: at +1"}), screen.stage->focus(one.get(), 0, true), screen.stage->turn(1), screen.stage->turn(1), screen.stage->back();
    CHECK(fabsf(one->notes()[0].at - 5.0f / 3) < 1e-4f);
    // Of ten thousand notes every one is there, and in order
    std::vector<RollNote> many;
    for (int i = 0; i < 10000; i++) {
        many.push_back({"", 48 + i * 7 % 25, static_cast<float>((i * 37) % 64) / 4, 0.25f});
    }
    one->set_notes(many);
    CHECK(one->notes().size() == 10000 && std::is_sorted(one->notes().begin(), one->notes().end(), [](const RollNote &a, const RollNote &b) { return a.at < b.at; }) && one->notes()[0].id != one->notes()[1].id);
}

static void a_roll_whose_app_answers()
{
    // The app has the notes, and says each change again. That is still one edit, from how it was
    Screen screen;
    std::vector<RollEdit> edits;
    Ref<PianoRoll> one;
    one = piano_roll(screen.column(), {.notes = {{"a", 60, 0, 1}}, .on_change = [&](const std::vector<RollNote> &notes) { one->set_notes(notes); }, .on_edit = [&](const RollEdit &edit) { edits.push_back(edit); }});
    screen.stage->focus(one.get(), 0, true);
    screen.stage->turn(1), screen.stage->turn(1), screen.stage->back();
    CHECK(edits.size() == 1 && edits[0].before[0].at == 0 && edits[0].after[0].at == 0.5f);
    // Something else that it says meanwhile isn't the person's
    screen.stage->press(), screen.stage->turn(1);
    one->set_notes({{"a", 60, 3, 1}, {"z", 50, 0, 1}});
    screen.stage->turn(1), screen.stage->back();
    CHECK(edits.size() == 2 && edits[1].ids == std::vector<std::string>{"a"} && edits[1].before[0].at == 3 && edits[1].after[0].at == 3.25f);
    screen.stage->press(), screen.stage->back();
    CHECK(edits.size() == 2);                           // Nothing was done
}

// --- Cards --------------------------------------------------------------------------------------------------------

// Every card, large and turned both ways: where a sign has to be there is ink, and it stands on its head in the lower half
static void signs_of_every_card()
{
    Screen screen(graphite());
    const auto one = playing_card(screen.root, {.size = 300});
    lv_obj_center(one->obj());
    const CardColors look = card_colors(screen.stage->theme(), screen.stage->theme().colors().background.color);
    const int w = 300, h = 420;
    for (const CardFace &card : decks::deck()) {
        one->set_card(decks::code(card), true);
        sim::run(50);
        const uint32_t ink = card.is_red() ? look.red : look.black;
        const auto is_ink = [&](float x, float y) { return alike(pixel(*one, to_whole(x * static_cast<float>(w)), to_whole(y * static_cast<float>(h))), ink); };
        if (card.rank > 10) {
            CHECK(is_ink(0.5f, 0.42f) && is_ink(0.5f, 0.58f));
            continue;
        }
        const std::vector<decks::Pip> pips = decks::pips(card.rank);
        CHECK(static_cast<int>(pips.size()) == card.rank);
        const float size = (card.rank == ACE ? 0.42f : 0.185f) * static_cast<float>(w);
        for (const decks::Pip &pip : pips) {
            const float x = card_places::LEFT + pip.x * (card_places::RIGHT - card_places::LEFT), y = card_places::TOP + pip.y * (card_places::LOW - card_places::TOP), f = pip.turned ? -1.0f : 1.0f;
            const auto at = [&](float dx, float dy) { return is_ink(x + f * dx * size / static_cast<float>(w), y + f * dy * size / static_cast<float>(h)); };
            CHECK(at(0, 0) || card.suit == Suit::Clubs);
            // What tells one from another, and up from down
            switch (card.suit) {
            case Suit::Spades: CHECK(at(0, -0.36f) && at(0, 0.44f) && !at(0.3f, -0.36f) && !at(0.3f, 0.44f)); break;
            case Suit::Hearts: CHECK(at(0, 0.4f) && !at(0, -0.4f) && at(-0.23f, -0.33f) && at(0.23f, -0.33f)); break;
            case Suit::Diamonds: CHECK(at(0, 0.38f) && at(0, -0.38f) && !at(0.3f, 0.3f) && !at(-0.3f, -0.3f)); break;
            case Suit::Clubs: CHECK(at(0, -0.4f) && at(-0.35f, 0.1f) && at(0.35f, 0.1f) && at(0, 0.44f) && !at(-0.3f, -0.36f)); break;
            }
        }
        // Between them there is nothing: no card has a sign that another rank has
        for (int rank = 1; rank <= 10; rank++) {
            for (const decks::Pip &pip : decks::pips(rank)) {
                const bool mine = std::any_of(pips.begin(), pips.end(), [&](const decks::Pip &each) { return std::fabs(each.x - pip.x) < 0.3f && std::fabs(each.y - pip.y) < 0.2f; });
                const float x = card_places::LEFT + pip.x * (card_places::RIGHT - card_places::LEFT), y = card_places::TOP + pip.y * (card_places::LOW - card_places::TOP);
                CHECK(mine || card.rank == ACE || !is_ink(x, y));
            }
        }
    }
}

// The letter at the lower corner is that of the upper one, turned around: so a six is a six at both
static void corners_that_are_turned()
{
    for (int skin = 0; skin < Skins::COUNT; skin++) {
        Screen screen(Skins::at(skin));
        const auto one = playing_card(screen.root, {.size = 200});
        lv_obj_center(one->obj());
        std::vector<int> seen;
        for (const char *card : {"6S", "9S", "10H", "QD", "KC", "7C"}) {
            one->set_card(card, true);
            sim::run(50);
            const int w = 200, h = 280;
            const uint32_t face = card_colors(screen.stage->theme(), screen.stage->theme().colors().background.color).face;
            int upper = 0, lower = 0, both = 0, code = 0;
            for (int y = 18; y < 50; y++) {
                for (int x = 8; x < 46; x++) {
                    const bool a = !alike(pixel(*one, x, y), face), b = !alike(pixel(*one, w - 1 - x, h - 1 - y), face);
                    // It may be a pixel beside, as the middle of an even width is between two
                    bool near = false;
                    for (int dy = -2; dy <= 2 && a; dy++) {
                        for (int dx = -2; dx <= 2; dx++) {
                            near = near || !alike(pixel(*one, w - 1 - x + dx, h - 1 - y + dy), face);
                        }
                    }
                    upper += a, lower += b, both += near;
                    code = (code * 31 + a) & 0xFFFFFF;
                }
            }
            CHECK(upper > 60 && LV_ABS(upper - lower) <= upper / 3 && both >= upper * 9 / 10);
            seen.push_back(code);
        }
        std::sort(seen.begin(), seen.end());
        CHECK(std::adjacent_find(seen.begin(), seen.end()) == seen.end());
    }
}

static void what_lies_face_down()
{
    // Not in the document, not in what is read out, and not in what is drawn
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto one = playing_card(in, {.card = "QH", .face_up = false, .on_press = [] {}});
    const auto pile = card_pile(in, {.count = 9, .top = "QH", .size = 80, .on_press = [] {}});
    const auto hand = card_hand(in, {.cards = {{"", "QH", false}, {"", "QH", false}}, .size = 80, .on_play = [](const std::string &) {}});
    sim::run(50);
    const std::vector<uint16_t> before = sim::pixels;
    const auto all = [&] { return to_json(screen.registry(), {.app = "x", .chosen = true, .more = true}) + one->reads() + pile->reads() + hand->reads(); };
    const std::string text = all();
    for (const char *word : {"queen", "Queen", "QH", "heart"}) {
        CHECK(text.find(word) == std::string::npos);
    }
    one->set_card("2C", false), pile->set(9, "2C", false), hand->set_cards({{hand->cards()[0].id, "2C", false}, {hand->cards()[1].id, "KD", false}});
    sim::run(50);
    const std::string now = all();
    CHECK(sim::pixels == before && now.substr(now.find("affordances")) == text.substr(text.find("affordances")));
}

static void a_hand_under_a_finger()
{
    Screen screen;
    std::string played;
    std::vector<HandCard> cards;
    for (const CardFace &card : decks::shuffle(decks::deck(), 7)) {
        cards.size() < 9 ? cards.push_back({"", decks::code(card)}) : void();
    }
    const auto one = card_hand(screen.column(), {.cards = cards, .on_play = [&](const std::string &id) { played = id; }});
    sim::run(50);
    const lv_area_t area = area_of(*one);
    for (int i = 0; i < one->stops(); i++) {            // What can be seen of each, near its upper left corner, is it
        const CardHand::Lies at = one->lies(i);
        const float turned = at.turned / 57.29578f, dx = -0.42f * 110, dy = -0.3f * 154;
        const int x = to_whole(at.x + dx * cosf(turned) - dy * sinf(turned)), y = to_whole(at.y + dx * sinf(turned) + dy * cosf(turned));
        CHECK(one->under(x, y) == i);
        sim::tap(area.x1 + x, area.y1 + y);
        CHECK(played == one->cards()[static_cast<size_t>(i)].id && screen.stage->focused_stop() == i);
        CHECK(x >= 0 && x < one->size().w && y >= 0 && y < one->size().h);
    }
    CHECK(one->under(2, 2) == -1);
    // However many there are, all of them are in it, and in their order
    for (const int count : {0, 1, 2, 5, 13, 52}) {
        for (const bool fan : {true, false}) {
            std::vector<HandCard> some;
            for (int i = 0; i < count; i++) {
                some.push_back({"", decks::code(decks::deck()[static_cast<size_t>(i)])});
            }
            const auto other = card_hand(screen.root, {.cards = some, .fan = fan, .width = 354});
            for (int i = 0; i < count; i++) {
                const CardHand::Lies at = other->lies(i);
                CHECK(at.x >= 54 && at.x <= 354 - 54 && (i == 0 || at.x > other->lies(i - 1).x) && (fan || at.turned == 0));
            }
            sim::run(20);
            other->remove();
        }
    }
}

// --- What the eighth round left -----------------------------------------------------------------------------------

static void owed_ends()
{
    // Whatever way the keys go, and whatever is gone with them
    for (const int how : {0, 1, 2, 3}) {
        Screen screen;
        std::vector<std::pair<int, bool>> heard;
        lv_obj_t *in = screen.column();
        const auto one = keys(in, {.on_note = [&, big = std::string(100, 'x')](int note, int, bool on) { heard.push_back({note, on && big.size() == 100}); }});
        screen.stage->focus(one.get(), 1), screen.stage->press_down();
        CHECK(heard.size() == 1);
        how == 0 ? one->remove() : how == 1 ? lv_obj_delete(in) : how == 2 ? lv_obj_clean(screen.root) : void(one->set_hidden(true));
        CHECK(how == 3 || heard.size() == 1);           // Not while LVGL is in the middle of it
        sim::run(20);
        CHECK(heard.size() == 2 && heard[1].first == heard[0].first && !heard[1].second);
        sim::run(200);
        CHECK(heard.size() == 2);
    }
}

static void other_sizes_of_pads()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto one = cell(in, {.label = "A", .size = 40, .width = 72, .height = 30}), other = cell(in, {.label = "B", .size = 40});
    const auto small = chip(in, {.label = "On", .width = 120}), as_wide = chip(in, {.label = "On"});
    const auto steps = step_sequencer(in, {.steps = 8, .gap = 20}), usual = step_sequencer(in, {.steps = 8});
    sim::run(50);
    CHECK(one->size().w == 72 && one->size().h == 30 && other->size().w == 40 && other->size().h == 40 && small->size().w == 120 && as_wide->size().w < 100);
    CHECK(steps->stop_box(1).x - steps->stop_box(0).right() == 20 && usual->stop_box(1).x - usual->stop_box(0).right() == 5);
    // The ring of one that is held is seen on its light, whatever colour that has
    for (int i = 0; i < Skins::COUNT; i++) {
        const Theme theme = {Skins::at(i), Metrics::of(466, 466, true), *fonts, {}};
        for (const Tone tone : {Tone::Primary, Tone::Neutral, Tone::Success, Tone::Warning, Tone::Danger}) {
            const uint32_t behind = theme.colors().background.color, fill = cell_colors(theme, tone_color(theme, tone), true, 1, behind).fill;
            CHECK(theme.skin.one_bit() || contrast(cell_ring(theme, fill), fill) >= 2.95f);
            for (const uint32_t ground : {theme.colors().background.color, theme.colors().surface.color, theme.colors().raised.color}) {
                const CapLook cap = cap_look(theme, theme.tone(tone).color, ground);
                CHECK(contrast(cap.fill, ground) >= 2.95f || contrast(cap.edge, ground) >= 2.95f);
            }
        }
    }
}

static void sliding_off()
{
    Screen screen;
    int pressed = 0, typed = 0;
    lv_obj_t *in = screen.column();
    const auto one = button(in, {.label = "Erase", .on_press = [&] { pressed++; }});
    const auto pad = keypad(in, {.digits = 0, .secret = false});
    sim::run(50);
    const lv_point_t at = middle(*one);
    sim::press(at.x, at.y), sim::finger = {at.x, at.y - 60}, sim::run(50), sim::release();
    CHECK(!pressed);
    sim::press(at.x, at.y), sim::finger = {at.x, at.y - 60}, sim::run(50), sim::finger = {at.x + 3, at.y}, sim::run(50), sim::release();
    CHECK(pressed == 1);                                // Back on it, it is meant again
    const lv_point_t four = middle(*pad, 3), five = middle(*pad, 4);
    sim::press(four.x, four.y), sim::finger = five, sim::run(50), sim::release();
    CHECK(pad->entered().empty());                      // Neither the one nor the other
    sim::tap(five.x, five.y);
    CHECK(pad->entered() == "5" && typed == 0);
}

static void documents_say_more()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    toggle(in, {.label = "Fan", .on = true, .reset_to = false, .passing = true});
    radio(in, {.label = "Wave", .choices = {{"", "Sine"}, {"", ""}}, .chosen = -1, .reset_to = "sine"});
    slider(in, {.label = "Cutoff", .value = 1000, .min = 20, .max = 20000, .marks = {{1000, "1k"}}, .scale = ScaleKind::Log});
    slider(in, {.label = "Pan", .min = -50, .max = 50, .marks = {{0}}, .passing = true});
    const std::string all = to_json(screen.registry(), {.app = "x"});
    const auto has = [](const std::string &in, const char *what) { return in.find(what) != std::string::npos; };
    CHECK(has(all, "\"id\":\"fan\",\"kind\":\"toggle\",\"context\":\"main\",\"label\":\"Fan\",\"passing\":true,\"state\":{\"on\":true,\"default\":false}"));
    CHECK(has(all, "\"kind\":\"choice\"") && has(all, "\"options\":[{\"id\":\"sine\",\"label\":\"Sine\"},{\"id\":\"item-2\",\"label\":\"item-2\"}],\"selected\":null,\"default\":\"sine\""));
    CHECK(has(all, "\"marks\":[{\"value\":1000,\"at\":113,\"word\":\"1k\"}]") && has(all, "\"marks\":[{\"value\":0}]"));
    CHECK(!has(all, "\"group\"") && !has(to_json(screen.registry(), {.app = "x", .chosen = true, .more = true}), "\"group\""));
}

static void tiny_surfaces_and_cards()
{
    const lv_font_t *font = &lv_font_unscii_8;
    const Fonts small(font, font, font, font);
    for (const auto &[width, height] : {std::pair(128, 64), std::pair(64, 48)}) {
        sim::start(width, height, nullptr);
        for (int i = 0; i < 10; i++) {
            lv_obj_t *old = lv_screen_active(), *root = lv_obj_create(nullptr);
            lv_screen_load(root);
            lv_obj_delete(old);
            const Ref<Stage> stage = Stage::create(root, {ink(), Metrics::of(width, height, false), small, {}});
            const std::vector<HandCard> cards = {{"", "QH"}, {"", "10S"}, {"", "6D"}, {"", "JOKER"}, {"", "2C", false}};
            const Ref<Component> one = i == 0 ? Ref<Component>(note_lanes(root, {.notes = {{"", 60, 0, 1}, {"", 61, 1, 1, LaneHand::Left, LaneState::Due}, {"", 62, 1, 1, LaneHand::Left, LaneState::Hit}}, .height = 40}))
                                     : i == 1 ? Ref<Component>(mpe_keys(root, {.label = "K", .height = 36})) : i == 2 ? Ref<Component>(xy_field(root, {.targets = {{.label = "A"}, {.label = "B"}}, .size = 30})) : i == 3 ? Ref<Component>(xyz_surface(root, {.height = 40}))
                                     : i == 4 ? Ref<Component>(xyz_surface(root, {.mode = SurfaceMode::Drums, .height = 40})) : i == 5 ? Ref<Component>(xyz_surface(root, {.mode = SurfaceMode::Faders, .height = 40})) : i == 6 ? Ref<Component>(playing_card(root, {.card = "KD"}))
                                     : i == 7 ? Ref<Component>(card_hand(root, {.cards = cards})) : i == 8 ? Ref<Component>(card_pile(root, {.label = "S", .count = 30, .on_press = [] {}})) : Ref<Component>(piano_roll(root, {.notes = {{"a", 60, 0, 1}, {"b", 61, 1, 1}}, .selected = {"a"}, .velocities = true, .tools = true, .height = 20}));
            sim::run(100);
            CHECK(one->size().w <= width && one->size().h > 0);
            CHECK(std::any_of(sim::pixels.begin(), sim::pixels.end(), [](uint16_t p) { return p > 0x8000; }));
            for (int k = 0; k < 12; k++) {
                stage->turn(k % 5 == 4 ? -2 : 1), stage->press(), sim::run(20);
            }
            for (int stop = 0; one && stop < one->stops(); stop++) {
                const Box box = one->stop_box(stop);
                CHECK(box.w >= 1 && box.h >= 1);
            }
        }
    }
    sim::start(466, 466, nullptr);
}
