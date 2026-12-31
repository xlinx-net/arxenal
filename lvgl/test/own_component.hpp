#pragma once

#include "arxenal/arxenal.hpp"

// A component that isn't the kit's own: the steps of a pattern, as many toggles in a row. It is the example of "A component of your own" in the README, and the stage, the dial and the registry
// treat it as they treat the kit's. Nothing here is private to the kit
class Pattern final : public arx::Component {
public:
    struct Options {
        std::string label{};
        std::string id{};
        int count = 8;
        std::vector<int> on{};                          // Those that are on, from 1
        std::function<void(int step, bool on)> on_change{};
        bool disabled = false, hidden = false;          // make_with() takes care of these
        std::string why_disabled{};
    };
    // 1. Its id, or none to make it of the label, and what it is called
    Pattern(lv_obj_t *parent, Options options) : Component(parent, options.id, options.label), _options(std::move(options)), _on(static_cast<size_t>(_options.count))
    {
        for (const int step : _options.on) {
            _on.at(static_cast<size_t>(step - 1)) = true;
        }
        set_width(arx::FILL);
        set_touchable(true);                            // It wants to hear of fingers
    }

    // 2. Where the dial stops on it, and what a press there does. A finger comes here as well, by the box that it hits
    int stops() const override { return _options.count; }
    arx::Box stop_box(int stop) const override
    {
        const int left = bounds().w * stop / _options.count, right = bounds().w * (stop + 1) / _options.count, gap = theme().metrics.tiny ? 1 : theme().px(3);
        return {left + gap, 0, right - left - 2 * gap, bounds().h};
    }
    void activate(int stop) override { put(stop, !_on[static_cast<size_t>(stop)]); }

    // 3. What it is to others, and what they can do. Never by a number alone: an id that says which one is meant
    void describe(std::vector<arx::Affordance> &to) const override
    {
        for (int i = 0; i < _options.count; i++) {
            arx::Affordance one = about(arx::Kind::Toggle);         // Its label, and whether it can be used, are in it
            one.id += "-" + std::to_string(i + 1);
            one.label += " " + std::to_string(i + 1);
            one.on = _on[static_cast<size_t>(i)];
            to.push_back(std::move(one));
        }
    }

protected:
    arx::Result perform(const std::string &which, const arx::Operation &operation) override
    {
        if (operation.op != arx::Op::Flip) {
            return arx::Result::Unsupported;
        }
        if (!operation.on) {
            return arx::Result::BadArguments;           // A flip says which way
        }
        put(std::stoi(which.substr(id().size() + 1)) - 1, *operation.on);
        return arx::Result::Done;
    }

    // 4. How large it is, and what it looks like, in colours of the theme
    arx::Extent measure(int width) override { return {width == arx::NATURAL ? theme().metrics.column() : width, theme().control(arx::Size::Small)}; }
    void paint(arx::Painter &p) override
    {
        for (int i = 0; i < _options.count; i++) {
            const uint8_t now = static_cast<uint8_t>(state() & arx::DISABLED);
            p.box(stop_box(i), stop_radius(i), arx::control_look(theme(), _on[static_cast<size_t>(i)] ? arx::Variant::Solid : arx::Variant::Outline, arx::Tone::Primary, now, behind()));
        }
    }

private:
    // 5. One place where a value changes: draw it, tell the registry, and call back last, as that may delete anything
    void put(int step, bool on)
    {
        if (_on[static_cast<size_t>(step)] != on) {
            _on[static_cast<size_t>(step)] = on;
            invalidate();
            changed();
            call(_options.on_change, step + 1, on);
        }
    }
    Options _options;
    std::vector<bool> _on;
};
inline arx::Ref<Pattern> pattern(lv_obj_t *parent, Pattern::Options options) { return arx::make_with<Pattern>(parent, std::move(options)); }
