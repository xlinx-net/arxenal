#pragma once

#include <array>
#include "choose.hpp"
#include "clocks.hpp"
#include "dates.hpp"
#include "field.hpp"
#include "sensed.hpp"

// The time of the day, days of the week, and a date as three wheels. None of it knows what time it is: an app says so
namespace arx {

struct ClockFaceOptions {
    std::string label{};
    std::string time{};                     // 10:09, or 10:09:30 for a second hand. Left out: it isn't known
    bool digits = false;                    // Otherwise it has hands
    bool twelve = false;                    // The digits, and what is read out
    int size = 0;                           // Across, with hands. 0: 240 pixels on a 466 pixel screen
    int width = FILL;
};

// It shows the time that it was given, and stands still until it gets another one
class ClockFace final : public Faced {
public:
    ClockFace(lv_obj_t *parent, ClockFaceOptions options);
    bool set(const std::string &time);      // False, and not known, if it isn't one
    bool known() const { return _known; }

protected:
    Extent face(int width) const override;
    void paint_face(Painter &p, Box box) override;
    std::string says() const override;
    std::string caption() const override;
    uint32_t caption_color() const override { return muted(); }

private:
    ClockFaceOptions _options;
    clocks::Time _time;
    bool _known;
};
Ref<ClockFace> clock(lv_obj_t *parent, ClockFaceOptions options);

struct WeekdaysOptions {
    std::string label{};
    std::string id{};                       // "weekdays" without a label
    std::vector<std::string> days{};        // Those that are on: monday to sunday, whatever language it shows
    int first_weekday = 1;                  // 0 is Sunday, 1 Monday
    int width = FILL;
    std::function<void(const std::vector<std::string> &days)> on_change{};      // From Monday on, whatever is first here
    std::vector<DisabledPart> disabled_parts{};         // "monday" to "sunday"
    std::string marked_part{};      // The same words: Component::set_marked_part()
    bool marked_part_held = false;
    std::vector<PartName> part_names{};         // What the app calls them: Component::set_part_names()
    bool changed = false;
    std::string now{};
    bool disabled = false, hidden = false, learning = false;
    std::string why_disabled{};
};

// On which days of the week. Each is a toggle: <id>-monday
class Weekdays final : public Component {
public:
    Weekdays(lv_obj_t *parent, WeekdaysOptions options);
    std::vector<std::string> days() const;  // From Monday on
    void set_days(const std::vector<std::string> &days);
    int stops() const override { return 7; }
    Box stop_box(int stop) const override;
    std::optional<PartMark> part_mark(const std::string &part) const override;
    bool can_use(int stop) const override;
    void activate(int stop) override { put(day_at(stop), !_on[static_cast<size_t>(day_at(stop))]); }
    void describe(std::vector<Affordance> &to) const override;
    const char *id_endings() const override { return "-monday -tuesday -wednesday -thursday -friday -saturday -sunday"; }

protected:
    Extent measure(int width) override;
    void paint(Painter &p) override;
    int stop_radius(int) const override;
    Result perform(const std::string &id, const Operation &operation) override;

private:
    int day_at(int stop) const { return (stop + _options.first_weekday) % 7; }      // 0 is Sunday
    void put(int day, bool on);             // From a person
    WeekdaysOptions _options;
    std::array<bool, 7> _on = {};
};
Ref<Weekdays> weekdays(lv_obj_t *parent, WeekdaysOptions options);

struct DatePickerOptions {
    std::string label{};
    std::string id{};                       // "date" without a label
    std::optional<std::string> value = "";  // 2026-12-28. Empty: none if that is allowed, or else `today`, or 1 January 2000. Nothing: nobody knows it
    bool allow_empty = false;               // There may be none: the empty text is a value like any other then, and a place below it says so at once
    DateOrder order = DateOrder::DayMonthYear;
    // The first and the last that there are. Left out: from 1900 to 2099, whatever the value is, or 200 years from the other end if that is outside of these
    std::string first{}, last{};
    std::string today{};
    int rows = 3;                           // In view
    int width = FILL;
    std::function<void(const std::string &date)> on_change{};
    std::function<void(const std::string &date)> on_done{};     // A person changed it and went elsewhere, or somebody gave a whole date
    bool changed = false;
    std::string now{};
    bool disabled = false, hidden = false, learning = false;
    std::string why_disabled{};
};

// A date on three wheels, each a list for others: <id>-day, <id>-month and <id>-year. The whole date is an action, <id>, as with a field: it says what is new about the value,
// takes a date as text, and without one it leads somebody here. It is always a day that there is. The one that was wanted comes back after a
// shorter month, and beyond the first or the last it stays on that. Where there is none, or nobody knows it, all three show --
class DatePicker final : public Component {
public:
    static constexpr int FIRST_YEAR = 1900, LAST_YEAR = 2099;           // Where nobody says others
    DatePicker(lv_obj_t *parent, DatePickerOptions options);
    std::string value() const { return _there.has() ? dates::text(_date.is) : std::string(); }
    bool set_value(const std::string &text);    // Doesn't call back, nor do the next. False, and nothing changed, if it isn't a date between the first and the last. The empty text is none, where there may be none
    bool known() const { return _there.known; }
    bool is_empty() const { return _there.is_empty(); }
    void set_unknown();
    void clear() { set_value({}); }
    void set_allow_empty(bool allow);
    NonePlace *none_place() const { return _there.has_place() ? _none.get() : nullptr; }       // Where a dial goes to say that there is none. nullptr if that can't be said now
    void describe(std::vector<Affordance> &to) const override;
    const char *id_endings() const override { return "-day -month -year"; }

protected:
    Result perform(const std::string &id, const Operation &operation) override;
    Extent measure(int width) override;
    void paint(Painter &p) override;
    void restyled() override;
    void enabled_changed() override;
    void parts_renamed() override;
    int reach() const override { return 0; }
    void changed() override { Component::changed(), _begun.is(_there.text(value()), _by_hand); }
    void come_to() override { _begun.at(_there.text(value())); }
    void gone_from() override;

private:
    Ref<Wheel> wheel_for(char part);
    std::string label_of(char part) const;  // Of its wheel
    int least(char part) const { return part == 'y' ? _first.year : 1; }
    void turned_to(char part, int value);   // By a person
    void show();
    void begin_again();                     // On what a hand begins with where there is none
    void none_by_hand();
    void say_done();
    void show_none_place();
    int head() const;
    DatePickerOptions _options;
    IsThere _there;
    Ref<NonePlace> _none;
    dates::Setting _date;
    Date _first, _last;
    std::array<Ref<Wheel>, 3> _wheels;      // In their order here
    bool _showing = false, _names = true, _by_hand = false;
    Begun _begun;
};
Ref<DatePicker> date_picker(lv_obj_t *parent, DatePickerOptions options);

} // namespace arx
