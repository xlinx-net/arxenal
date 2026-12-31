#pragma once

// None, what nobody knows, what is kept elsewhere, and a time of a day: included by test_arx.cpp, after test_sixteenth.hpp. What the catalogue has as a case isn't here again

// Nothing moves when there is none any more, and the two look different: by what is in the box, and across from the label
static void none_and_what_nobody_knows()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto one = ipv4_field(in, {.label = "Gateway", .value = "192.168.1.1", .allow_empty = true});
    button(in, {.label = "Next"});
    const auto look = [&] { return sim::run(300), sim::pixels; };
    const Extent size = one->size();
    const Box first = one->stop_box(0), none = one->stop_box(4);
    CHECK(one->stops() == 5 && none.right() <= size.w && none.x >= one->stop_box(3).right() && none.w >= screen.stage->theme().px(40));
    CHECK(none.w >= screen.stage->theme().control(Size::Small));
    const auto full = look();
    one->clear();
    CHECK(one->is_empty() && one->known() && one->value().empty() && one->stops() == 4 && one->is_valid() && one->aside_words() == "None" && one->size().h == size.h && one->stop_box(0).y == first.y);
    const auto empty = look();
    one->set_unknown();
    CHECK(!one->is_empty() && !one->known() && one->value().empty() && one->stops() == 2 && !one->is_valid() && one->why_not().id == "not_known" && one->aside_words() == "Not known" && one->size().h == size.h);
    const auto lost = look();
    CHECK(full != empty && empty != lost && full != lost);
    one->hold_value("192.168.1.1");
    CHECK(look() == full);
    // Both ways of saying it: `required` counts first, and takes the place away
    one->set_required(true);
    CHECK(one->stops() == 4 && !one->may_be_empty() && !one->set_value("") && one->value() == "192.168.1.1");
    one->clear();
    CHECK(one->is_empty() && one->why_not().id == "required");
    one->set_required(false), one->set_allow_empty(false);
    CHECK(one->why_not().id == "required" && !one->may_be_empty());
    one->set_allow_empty(true);
    CHECK(one->is_valid());
    // Letters go by themselves, unless somebody says it
    const auto name = text_field(in, {.label = "Name"}), sure = text_field(in, {.label = "Sure", .allow_empty = false}), maybe = text_field(in, {.label = "Maybe", .value = "a", .allow_empty = true, .validate = [](const std::string &text) { return Verdict{text.size() > 2}; }});
    CHECK(name->is_valid() && name->stops() == 1 && !name->allows_empty() && sure->why_not().id == "required" && !sure->required() && maybe->stops() == 3 && !maybe->why_not("") && maybe->why_not("ab").id == "not_valid");
    // What takes a press at the place for none isn't the keyboard
    tap(*maybe, 2);
    CHECK(maybe->is_empty() && !maybe->typing() && screen.stage->focused() == maybe.get() && screen.stage->focused_stop() == 0 && !screen.stage->held());
    // A mask that nobody knows shows what is typed, though it isn't one yet
    Screen other;
    const auto mask = mask_field(other.column(), {.label = "Mask", .value = std::nullopt});
    other.stage->focus(mask.get(), 0, true);
    const auto before = look();
    mask->enter("2");
    CHECK(look() != before && !mask->known());
    // Where the dial is on a place that is gone it stays on the last one
    const auto time = time_field(other.column(), {.label = "Bell", .value = "06:45:30"});
    other.stage->focus(time.get(), 2, true), time->hold_value("06:45");
    CHECK(time->stops() == 2 && other.stage->focused_stop() == 1);
}

static void numbers_that_can_be_none()
{
    Screen screen;
    std::vector<std::string> heard;
    FieldNumber told;
    const auto port = port_field(screen.column(), {.label = "Port", .value = FieldNumber::none(), .allow_empty = true, .on_change = [&](FieldNumber to) { told = to, heard.push_back(to.text()); }});
    CHECK(port->is_empty() && port->value().is_empty() && port->value().known() && !port->value().is_number() && port->value().text().empty());
    CHECK(port->set_value(443) && port->value() == 443 && port->value().text() == "443" && port->set_value(FieldNumber::none()) && port->is_empty() && port->set_value(FieldNumber()) && !port->known());
    screen.registry().operate("port", {.op = Op::Set, .none = true});
    CHECK(heard == std::vector<std::string>{""} && told.is_empty() && port->is_empty());
    // An app that never lets it be none takes a plain number, as before
    int plain = 0;
    const auto other = port_field(screen.column(), {.label = "Other", .value = 22, .on_change = [&](int to) { plain = to; }});
    CHECK(!other->set_value(FieldNumber::none()) && other->value() == 22 && other->set_value(0) == false);
    screen.registry().operate("other", {.op = Op::Set, .value = 80});
    CHECK(plain == 80);
    CHECK(FieldNumber(3).is(3) && !FieldNumber().is(FieldNumber::none()) && !FieldNumber(0).is(FieldNumber::none()) && FieldNumber(std::nullopt).is(FieldNumber()));
    // One that is made with nothing and may not be empty has what it has without anything
    CHECK(port_field(screen.column(), {.value = FieldNumber::none()})->value() == 80 && mac_field(screen.column(), {.value = ""})->value() == "00:00:00:00:00:00");
}

static bool says(const std::string &all, const char *part) { return all.find(part) != std::string::npos; }

// Nobody but the app hears what is typed or the mark, and what is there is never touched by letters
static void what_is_kept_elsewhere()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    std::string typed, from;
    int times = 0;
    const auto one = unseen_field(in, {.label = "Search", .entered = true, .mark = "mark-one", .on_done = [&](const std::string &text, const std::string &of, bool) { typed = text, from = of, times++; }});
    const auto beside = text_field(in, {.label = "Name"});
    const auto document = [&] { return to_json(screen.registry(), {.app = "arx-test", .more = true}); };
    CHECK(says(document(), "Search: Entered") && !says(document(), "mark-one") && one->value().empty() && one->is_valid() && one->entered() == true);
    one->enter("h"), one->enter("i"), one->set_mark("mark-two");
    CHECK(one->value() == "hi" && one->another() && !says(document(), "\"hi\"") && !says(document(), "mark-two") && says(document(), "Search: Entered") && !says(document(), "another"));
    const int high = one->size().h;
    screen.stage->focus(beside.get(), 0);
    CHECK(times == 0 && one->value() == "hi");               // Not done with it by going elsewhere
    screen.stage->focus(one.get(), 0, true), one->enter_key();
    CHECK(times == 1 && typed == "hi" && from == "mark-one" && one->value() == "hi" && one->another());
    one->was_taken("mark-three");
    CHECK(one->value().empty() && !one->another() && one->entered() == true && one->size().h < high);
    screen.stage->focus(one.get(), 0, true), one->enter_key();
    CHECK(times == 1);                      // Nothing was typed
    // It looks like a secret that is there, and isn't one: no dots, and the word can't be taken for what is in it
    const auto secret = secret_field(in, {.label = "Search", .value = "abcdefg"});
    CHECK(secret->size().h == one->size().h && secret->stops() == 9 && one->stops() == 1);
    // The keyboard opens with nothing in it
    screen.stage->let_go();
    tap(*one, 0);
    CHECK(one->typing() && !says(document(), "Entered") && !says(document(), "keyboard"));
    screen.stage->back();
    CHECK(times == 1 && one->entered() == true);
}

static void times_of_a_day()
{
    Screen screen;
    lv_obj_t *in = screen.column();
    const auto night = time_field(in, {.label = "Quiet", .value = "23:00", .first = "22:00", .last = "06:00"});
    for (const char *time : {"00:00", "05:00", "06:00", "12:00", "22:00", "23:00"}) {
        CHECK(night->why_not(time).id == "too_early" || night->why_not(time).id == "too_late");
    }
    const auto empty = time_field(in, {.label = "Wake", .step = 1, .first = "07:30"});
    CHECK(empty->value() == "07:30:00" && empty->has_seconds());
    // In another language the halves have other words, and a letter that begins only one of them is for that
    set_words([](const std::string &id, const std::string &) { return std::string(id == "am" ? "vorm." : id == "pm" ? "nachm." : ""); });
    const auto twelve = time_field(in, {.label = "Tea", .value = "04:30", .twelve = true});
    twelve->enter("n");
    CHECK(twelve->value() == "16:30");
    twelve->enter("v");
    CHECK(twelve->value() == "04:30");
    twelve->paste("5:15 nachm.");
    CHECK(twelve->value() == "17:15");
    set_words({});
}

// What the line above the keys is called to others, also where nobody gave a label
static void the_line_above_the_keys()
{
    const auto called = [](const std::function<Component *(lv_obj_t *)> &make) {
        Screen screen;
        Component *one = make(screen.column());
        tap(*one, 0);
        const std::vector<Affordance> all = screen.registry().list();
        return all.empty() ? std::string() : all[0].label;
    };
    CHECK(called([](lv_obj_t *in) { return host_field(in, {.value = "nas"}).get(); }) == "Host: nas");
    CHECK(called([](lv_obj_t *in) { return search_field(in, {.value = "nas"}).get(); }) == "Search: nas");
    CHECK(called([](lv_obj_t *in) { return code_field(in, {}).get(); }).rfind("Code: ", 0) == 0);
    CHECK(called([](lv_obj_t *in) { return hex_field(in, {}).get(); }).rfind("Bytes: ", 0) == 0);
    CHECK(called([](lv_obj_t *in) { return text_field(in, {.label = "Room"}).get(); }) == "Room: not set");
}

// It asks a theme, with letters of any size, and there is no stage anywhere
static void it_fits_without_a_stage()
{
    const Fonts larger(sim::font(26), sim::font(33), sim::font(42), sim::font(81));
    const std::vector<Choice> all = {{.label = "Reading"}, {.label = "Films"}, {.label = "Nothing"}};
    const Metrics metrics = Metrics::of(466, 466, true);
    CHECK(Segmented::fits({.choices = all}, {graphite(), metrics, *fonts, {}}) && !Segmented::fits({.choices = all}, {graphite(), metrics, larger, {}}, 300));
}

static void seventeenth_small_and_tiny() { small_and_tiny(" time_field may_be_empty fields_not_known unseen_field "); }
