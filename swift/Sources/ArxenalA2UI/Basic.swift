import Arxenal

/// What stands for a component of A2UI's basic catalog: catalogue/a2ui/README.md, "The basic catalog".
extension A2UIRenderer {
    func basic(_ one: Shown, _ depth: Int, _ making: Making) -> [A2UIEntry] {
        let surface = making.surface, raw = one.said.raw, id = one.said.id, own = surface.own[one.key]

        func words(_ key: String) -> String? { string(raw[key], "\(id).\(key)", one, making) }
        func now(_ key: String, _ kind: Property.Kind) -> Json? { own?[key] ?? value(raw[key], Property(key, kind), "\(id).\(key)", key, one, making)?.json }
        func then(_ doing: @escaping @MainActor ([Json]) -> Void) -> Callback { { [weak self] given in self?.person(one, on: surface) { doing(given) } } }
        func keep(_ key: String, _ made: @escaping (Json) -> Json = { $0 }) -> Callback {
            then { [weak self] given in self?.keep(one, surface, key, raw[key], made(given.first ?? .null)) }
        }
        func make(_ component: String, _ options: [(String, Json?)], part: String = "", _ calls: [String: Callback] = [:]) -> A2UIEntry {
            var entry = A2UIEntry(component, key: part.isEmpty ? one.key : "\(one.key)/\(part)", edition: one.said.edition)
            if Tables.shared.components[component]?.hasID == true { entry.options["id"] = .string(one.place.id(id) + (part.isEmpty ? "" : "-" + part)) }
            for (name, value) in options { if let value { entry.options[name] = value } }
            for (name, call) in calls {
                entry.options[name] = true
                entry.calls[name] = call
            }
            return entry
        }
        func holding(_ component: String, _ children: [A2UIEntry], part: String = "") -> A2UIEntry {
            var entry = make(component, [], part: part)
            entry.children = children
            return entry
        }
        func child(_ key: String, of fields: Json? = nil) -> [A2UIEntry] { ((fields ?? .object(raw))[key]?.text).map { build($0, one.place, depth + 1, making) } ?? [] }
        func children() -> [A2UIEntry] { inside(raw["children"], one, depth, making, "\(id).children") }
        func named(_ entry: A2UIEntry) -> A2UIEntry {
            var entry = entry
            name(&entry, one, making)
            return entry
        }
        func checked(_ entries: [A2UIEntry]) -> [A2UIEntry] { entries + self.words(of: check(one, surface, making), one) }

        switch one.said.name {
        case "Text":
            let (text, isTitle) = Marks.off(words("text") ?? ""), isSmall = raw["variant"]?.text == "caption"
            return [make("text", [("text", .string(text)), ("muted", isSmall ? true : nil), ("title", isTitle && !isSmall ? true : nil)])]
        case "Icon":
            let (icon, text) = icon(raw["name"], one, making)
            return text.isEmpty ? [] : [named(make("avatar", [("name", .string(text)), ("icon", icon.map(Json.string))]))]
        case "Image":
            let isSmall = ["icon", "avatar"].contains(raw["variant"]?.text), picture = value(raw["url"], Property("url", .picture), "\(id).url", "url", one, making)?.json
            return [named(make("avatar", [("name", .string(words("description") ?? "")), ("picture", picture), ("size", isSmall ? nil : .string("large"))]))]
        case "Video": return [make("text", [("text", .string(functions.words["no_video"] ?? "")), ("muted", true)])]
        case "AudioPlayer":
            let label = words("description") ?? ""
            return (label.isEmpty ? [] : [make("text", [("text", .string(label))], part: "label")]) + [make("text", [("text", .string(functions.words["no_sound"] ?? "")), ("muted", true)])]
        case "Divider": return raw["axis"]?.text == "vertical" ? [] : [make("divider", [])]
        case "Row": return [holding("in_a_row", children())]
        case "Column", "List":
            let isAcross = raw["direction"]?.text == "horizontal"
            return [holding(isAcross ? "in_a_row" : id == "root" ? "page" : "in_a_column", children())]
        case "Card": return [holding("card", child("child"))]
        case "Tabs":
            let tabs = raw["tabs"]?.list ?? [], at = min(Int(own?["chosen"]?.number ?? 0), tabs.count - 1)
            let choices = tabs.enumerated().map { index, tab in Json.object(["label": .string(string(tab["title"], "\(id).tabs.\(index).title", one, making) ?? "")]) }
            let bar = named(make("tabs", [("choices", .array(choices)), ("chosen", .number(Double(at)))], part: "tabs", ["on_change": keep("chosen")]))
            return [holding("in_a_column", [bar] + child("child", of: tabs[at]))]
        case "Modal":
            func opens(_ isOpen: Bool) -> Callback { then { [weak self] _ in self?.keep(one, surface, "open", nil, .bool(isOpen)) } }
            var trigger = child("trigger")
            if let first = trigger.first {
                trigger[0] = opener(first, on: surface, opens(true)) { text, icon in
                    make("button", [("label", .string(text)), ("icon", icon.map(Json.string)), ("variant", .string("soft")), ("tone", .string("neutral"))], part: "open", ["on_press": opens(true)])
                }
            }
            guard own?["open"]?.isTrue == true else { return trigger }
            var sheet = make("sheet", [], part: "sheet", ["on_closed": opens(false)])
            sheet.children = child("content")
            return trigger + [sheet]
        case "Button":
            let content = child("child").first, (text, icon) = Self.words(in: content), isOnlyIcon = icon != nil && content?.component == "avatar"
            let look: [(String, Json?)] = switch raw["variant"]?.text {
            case "primary": [("variant", .string("solid")), ("primary", isOnlyIcon ? nil : true)]
            case "borderless": [("variant", .string("ghost")), ("tone", isOnlyIcon ? nil : .string("neutral"))]
            default: [("variant", .string("soft")), ("tone", isOnlyIcon ? nil : .string("neutral"))]
            }
            let why = check(one, surface, making), press = then { [weak self] _ in self?.act(one, on: surface, raw["action"] ?? .null) }
            let all = [("label", .string(text)), ("icon", icon.map(Json.string))] + look + [("disabled", why == nil ? nil : true), ("why_disabled", why.map(Json.string))]
            return [named(make(isOnlyIcon ? "icon_button" : "button", all, ["on_press": press]))]
        case "TextField":
            let isSecret = raw["variant"]?.text == "obscured"
            if isSecret, let path = raw["value"]?["@path"]?.text, let way = try? way(to: path, in: one.place.scope) { surface.secrets.insert(way) }
            let text = own?["value"] ?? value(raw["value"], Property("value", .string), "\(id).value", "value", one, making, sees: isSecret ? .all : .nothing)?.json
            let entry = named(make(isSecret ? "secret_field" : "text_field", [
                ("label", words("label").map(Json.string)), ("value", text ?? .string("")), ("placeholder", words("placeholder").map(Json.string)),
                ("kind", raw["variant"]?.text == "number" ? .string("number") : nil)
            ], ["on_change": keep("value")]))
            return raw.has("@checks") ? withChecks(entry, one, making) : [entry]
        case "CheckBox": return checked([named(make("checkbox", [("label", words("label").map(Json.string)), ("on", now("value", .bool) ?? false)], ["on_change": keep("value")]))])
        case "ChoicePicker":
            let options = (raw["options"]?.list ?? []).enumerated().map { index, option in
                (id: option["value"]?.text ?? "", label: string(option["label"], "\(id).options.\(index).label", one, making) ?? "")
            }
            let chosen = now("value", .strings)?.names ?? [], label = words("label"), isChips = raw["displayStyle"]?.text == "chips"
            if raw["variant"]?.text == "multipleSelection" {
                let each = options.enumerated().map { index, option in
                    // The value has them in the order of the options
                    make(isChips ? "chip" : "checkbox", [("label", .string(option.label)), ("on", .bool(chosen.contains(option.id)))], part: String(index + 1), ["on_change": keep("value") { isOn in
                        .array(options.map(\.id).filter { $0 == option.id ? isOn.isTrue : chosen.contains($0) }.map(Json.string))
                    }])
                }
                let above = (label ?? "").isEmpty ? [] : [make("text", [("text", label.map(Json.string)), ("muted", true)], part: "label")]
                return checked(above + (isChips ? [holding("in_a_row", each, part: "row")] : each))
            }
            let isShort = options.count <= 3 && options.allSatisfy { letters(in: $0.label) <= 12 }
            let kind = raw["filterable"]?.isTrue == true ? "combo_box" : isChips || isShort ? "segmented" : options.count <= 6 ? "radio" : "select"
            let choices = options.map { Json.object(["id": .string($0.id), "label": .string($0.label)]) }, at = options.firstIndex { chosen.contains($0.id) } ?? -1
            return checked([named(make(kind, [("label", label.map(Json.string)), ("choices", .array(choices)), ("chosen", .number(Double(at)))], ["on_change": keep("value") { index in
                .array(index.number.flatMap { Int(exactly: $0) }.flatMap { options.indices.contains($0) ? [.string(options[$0].id)] : nil } ?? [])
            }]))])
        case "Slider":
            let least = raw["min"]?.number ?? 0, most = raw["max"]?.number ?? 100, step = raw["steps"]?.number.map { (most - least) / $0 } ?? 1
            return checked([named(make("slider", [("label", words("label").map(Json.string)), ("min", .number(least)), ("max", .number(most)), ("step", .number(step)), ("value", now("value", .number) ?? .null)],
                                       ["on_change": keep("value")]))])
        case "DateTimeInput":
            var all = moment(now("value", .string)?.text ?? "", raw, [words("label"), words("min"), words("max")], { keep("value", $0) }, make)
            all[0] = named(all[0])
            return checked(all)
        default: return []
        }
    }

    // MARK: Buttons and their words

    /// What opens a modal: a button does it besides what it does, and in place of anything else there is a button with its words.
    private func opener(_ first: A2UIEntry, on surface: Surface, _ opens: @escaping Callback, _ button: (String, String?) -> A2UIEntry) -> A2UIEntry {
        guard first.component == "button" || first.component == "icon_button" else {
            let (text, icon) = Self.words(in: first)
            return button(text, icon)
        }
        var entry = first
        let pressed = first.calls["on_press"]
        entry.options["on_press"] = true
        entry.calls["on_press"] = { [weak self] given in
            pressed?(given)
            if self?.surfaces[surface.id] === surface { opens([]) }           // Its event may have changed everything
        }
        return entry
    }

    /// The words in something, for a button that has only words, and its first icon.
    private static func words(in entry: A2UIEntry?) -> (text: String, icon: String?) {
        var words: [String] = [], names: [String] = [], icon: String?
        func look(_ one: A2UIEntry) {
            let isAvatar = one.component == "avatar", said = isAvatar ? one.options["name"]?.text : one.options["text"]?.text ?? one.options["label"]?.text
            if let said, !said.isEmpty { if isAvatar { names.append(said) } else { words.append(said) } }
            icon = icon ?? one.options["icon"]?.text
            one.children?.forEach(look)
        }
        if let entry { look(entry) }
        return ((words.isEmpty ? names : words).joined(separator: " "), icon)
    }

    /// The kit's icon for one of A2UI's, if it has one, and its name in words: "Shopping cart".
    private func icon(_ raw: Json?, _ one: Shown, _ making: Making) -> (icon: String?, text: String) {
        guard let raw, raw["svgPath"] == nil, let name = string(raw, "\(one.said.id).name", one, making) else { return (nil, "") }
        var words = ""
        for letter in name {
            if letter.isUppercase, words.last?.isLowercase == true || words.last?.isNumber == true { words += " " }
            words += letter.lowercased()
        }
        return (Tables.shared.icons[name], words.prefix(1).uppercased() + words.dropFirst())
    }

    // MARK: Dates and times

    private func moment(
        _ value: String, _ raw: Fields, _ said: [String?], _ keep: @escaping (@escaping (Json) -> Json) -> Callback, _ make: (String, [(String, Json?)], String, [String: Callback]) -> A2UIEntry
    ) -> [A2UIEntry] {
        let hasTime = raw["enableTime"]?.isTrue == true, hasDate = raw["enableDate"]?.isTrue == true || !hasTime, both = hasDate && hasTime
        let now = Written(value), label = said[0].map(Json.string)
        func two(_ number: Json) -> String { number.number.map { $0 < 10 ? "0\(written($0))" : written($0) } ?? "00" }
        /// The first or the last day.
        func day(_ text: String?) -> Json? { text.map { Written(String($0.unicodeScalars.prefix(10))).day }.flatMap { $0.isEmpty ? nil : .string($0) } }
        var all: [A2UIEntry] = []
        if hasDate {
            all.append(make("date_field", [("label", label), ("value", .string(now.day)), ("first", day(said[1])), ("last", day(said[2])), ("allow_empty", true)], both ? "date" : "", ["on_change": keep { text in
                let day = text.text ?? ""
                return .string(!both ? day : day.isEmpty ? "" : "\(day)T\(now.time.isEmpty ? "00:00" : now.time)\(now.after)")
            }]))
        }
        if hasTime, !hasDate {
            // A time by itself can be none, as a day can, and shows its seconds if it has some. One beside a day can't: a day without a time is no value of both, so there is always one
            let time = now.withSeconds, ends = said.dropFirst().map { $0.map { Written($0).withSeconds.time } ?? "" }, isNight = ends.allSatisfy { !$0.isEmpty } && ends[1] < ends[0]        // Nothing of one day would do then
            func end(_ text: String) -> Json? { text.isEmpty || isNight ? nil : .string(text) }
            all.append(make("time_field", [("label", label), ("value", .string(time.time)), ("first", end(ends[0])), ("last", end(ends[1])), ("allow_empty", true)], "", ["on_change": keep { text in
                let new = text.text ?? ""
                return .string(new.isEmpty ? "" : new + time.after)
            }]))
        } else if hasTime {
            all.append(make("time_picker", [("label", label), ("hour", .number(now.hour)), ("minute", .number(now.minute)), ("step", .number(1))], "time", ["on_change": { given in
                let time = given.count > 1 ? "\(two(given[0])):\(two(given[1]))" : "00:00"
                // While there is no day, a time makes no value
                keep { _ in .string(now.day.isEmpty ? "" : "\(now.day)T\(time)\(now.after)") }([])
            }]))
        }
        return all
    }

    /// `2026-12-24`, `18:05` or `2026-12-24T18:05`, and what stands after that, such as a zone.
    private struct Written {
        var day = "", time = "", after = "", hour = 0.0, minute = 0.0
        /// The same with its seconds in the time, if it has some: they never go without a word.
        var withSeconds: Written {
            let second = after.unicodeScalars.prefix(3)
            guard second.count == 3, second.first == ":", second.dropFirst().allSatisfy({ ("0"..."9").contains($0) }) else { return self }
            var one = self
            (one.time, one.after) = (time + String(second), String(after.unicodeScalars.dropFirst(3)))
            return one
        }

        init(_ text: String) {
            var rest = Array(text.unicodeScalars)[...]
            func take(_ form: String) -> String? {
                let form = Array(form.unicodeScalars)
                guard rest.count >= form.count, zip(rest, form).allSatisfy({ $1 == "0" ? ("0"..."9").contains($0) : $0 == $1 }) else { return nil }
                defer { rest = rest.dropFirst(form.count) }
                return String(String.UnicodeScalarView(rest.prefix(form.count)))
            }
            let day = take("0000-00-00") ?? ""
            guard !rest.isEmpty else {
                self.day = day
                return
            }
            if rest.first == "T" || rest.first == " " { rest = rest.dropFirst() }
            guard let time = take("00:00"), !rest.contains("\n") else { return }
            (self.day, self.time, after) = (day, time, String(String.UnicodeScalarView(rest)))
            (hour, minute) = (Double(time.prefix(2)) ?? 0, Double(time.suffix(2)) ?? 0)
        }
    }
}
