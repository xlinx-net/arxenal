# Arxenal's catalogue

What Arxenal is, as data, so that LVGL, the web, Apple's systems and Android are held to the same thing. A component is described
once, here. How it is drawn inside is up to each platform.

This is the eighteenth round. [CHANGES.md](CHANGES.md) says what is new, in the order in which to bring a platform up to it.

| File | What | How it is made |
| --- | --- | --- |
| `components.json` | Every component: options, what it is to others, how the dial uses it, its operations, the parts of a field, methods | By hand, but for `operations`, `parts`, `shows`, `looks` and most of `dial`: `run.sh components` puts them in, and compares the options with the C++ headers |
| `shown_as.json` | Which component can stand for one control of xlinx, or for several that are one thing, and which of its options are looks. A small table for an engine. See "Shown as" | `uv run tools/shown_as.py`, from `components.json`. `run.sh components` does it, too |
| `skins.json` | The seven skins, in `derived` every colour that the kit makes of theirs by what is behind, and in `anywhere` those that are the same on everything | `run.sh skins` |
| `icons.json` | The icons as strokes on a grid of 24 | `run.sh icons` |
| `metrics.json` | Sizes for a few screens, the rules behind them, that for tiny screens as numbers, and the parts of components | `run.sh metrics` |
| `pages/` | Whole pages as options, the document each must give, and where the dial goes on them | `run.sh pages` |
| `cases/stage.json` | The rules of the stage as sequences: what is done, and how it is after that | `run.sh stage` |
| `cases/shown_as.json` | What an app asked for, what a device draws, and what that is told. And what comes of what somebody enters | By hand |
| `cases/skin_files.json` | What comes of a file of skins that an app reads while it runs: which are read, and what is refused, by the skin and the place in it | By hand |
| `cases/system.json` | What a system decides about a skin: whether it is the dark or the light one, and which colours are stronger for who asked for more contrast | By hand |
| `cases/cards.json` | Which playing cards there are, a shuffle that is the same for the same seed, and where the signs lie | `run.sh card_cases` |
| `cases/ids.json` | How ids come about | `run.sh ids` |
| `cases/reasons.json` | Why a value won't do: ids, and words to translate | `run.sh reasons` |
| `cases/words.json` | Everything the kit says itself: ids, words to translate, and where each is said | `run.sh words` |
| `cases/music.json`, `cases/shapes.json` | Notes, scales, levels, tempo, bars and MIDI's values; envelopes, waves and spectra. Arithmetic that needs no screen | `run.sh music_cases` |
| `cases/<component>.json` | Components with rules: what is valid, what it looks like, what the dial makes of it | `run.sh network_cases`, `colour_cases`, `entry_cases`, `date_cases` and `more_cases` |
| `cases/none.json` | A value, none, and one that nobody knows, in each of the 19 fields for a typed value. See "A value, none, and what nobody knows" | `run.sh entry_cases` |
| `cases/colour.json`, `letters.json`, `dates.json`, `series.json`, `units.json`, `gradients.json`, `qr.json` | Arithmetic that needs no screen: what goes in and what comes out. `series.json` has all about lines: scales, holes, strokes | The same |
| `cases/scales.json` | Which whole step of a range has which value: for everybody who speaks of such ranges, also outside of this kit. See below | `run.sh panel_cases` |
| `cases/ranges.json` | What a dial and a finger make of a range with marks, what is lit, and how a control in the hand takes hold (`hands`) | The same |
| `cases/drawn.json` | What a picture has to show, as numbers: the horizon, and the bar of a lit pad | The same |
| `cases/fits.json` | Whether the names of a choice fit a component, without making it. See "Does it fit?" | The same |
| `cases/measures.json`, `air.json`, `motion.json`, `places.json`, `clocks.json` | The same for what sensors measure and for the time of the day, with what was `published` and by whom | `run.sh sense_cases` |
| `a2ui/arxenal.catalog.json` | The same components as a catalog of A2UI 1.0 | `uv run tools/a2ui.py`, from `components.json` |
| `a2ui/basic.json` | Which of ours stands for which of A2UI's basic catalog | By hand |
| `a2ui/README.md`, `a2ui/renderer.json`, `a2ui/cases/` | What a renderer of A2UI does on every platform: the rules, the tables it goes by, and the cases. See "Surfaces of an agent" | By hand. What comes of a case is written by the web's test, and read by a person |
| `catalogue.schema.json` | What all these files may contain, and what each field means | By hand |
| `skin.seed.schema.json` | What a seed may contain: a skin as a person writes it. See below | By hand |
| `seeds/` | The seven skins as seeds, and `examples/`: `harbour.json` is a seed, `harbour.skin.json` the skin that comes of it, for tests that load one. `variables.*` and `modes.*` are design tokens and what comes of them | By hand, but for what `examples/` has from `arxenal-skin`: `run.sh example`. `run.sh` checks all of it |
| `NOTES.md` | What is good to know, and what is open | By hand |
| `FORM.md` | A proposal for a form. Nothing of it is built | By hand |

`run.sh` is `lvgl/test/run.sh`. `run.sh catalogue` does all of its verbs, and `run.sh check` fails if anything here isn't what they would write. It needs a C++20 compiler, CMake, Ninja and uv. It writes here, or to `catalogue/next` while there is one. `ARXENAL_CATALOGUE=/some/path` writes elsewhere. **Never change a file by hand that a program writes.**

To check them:

```sh
uv run --with check-jsonschema check-jsonschema --schemafile catalogue.schema.json \
    components.json shown_as.json skins.json icons.json metrics.json seeds/examples/harbour.skin.json pages/*.json cases/*.json a2ui/basic.json
uv run --with check-jsonschema check-jsonschema --schemafile skin.seed.schema.json seeds/*.json seeds/examples/harbour.json seeds/examples/variables.seed.json seeds/examples/modes.seed.json
uv run tools/shown_as.py --check
uv run tools/stage.py --check
uv run tools/a2ui.py --check <@a2ui/web_core>/src/v1_0/schemas
uv run a2ui/check.py <@a2ui/web_core>/src/v1_0/schemas
```

## What a platform's test does with it

1. **Every component exists**, with its options, defaults and methods, in the platform's own spelling: `on_change` is `onChange`. Besides its own
   options it has those of `common_options` that it names in `also`. A field also has `field_methods`, what names `value` has `value_methods`, what names `range` has `range_methods`, what names `sensor` has `sensor_methods`, and all have `common_methods`, as far as they make sense there.
2. **Every skin and size has these values.** Better still, read them from the files. Nobody has to port how colours are derived.
3. **Every page gives its document**, says `more`, and has the `dial` it says. See below.
4. **Every case comes out as it says**, in `stage.json` and in those of the components.
5. **Operations** answer what `operations` says.
6. **The horizon, an envelope, a meter that hangs, the keys of a piano and the notes above them are drawn as `cases/drawn.json` says, and playing cards as `signs` in `cases/cards.json`.** Look at pixels, or at the shapes that are drawn, and don't only test the function that works it out.
7. **Every case of `a2ui/cases` comes out as it says**, on a platform that renders what an agent sends.
8. **No word is written in the platform's code**, but taken from `words.json` and `reasons.json` by its id, so that all can be translated. Ids of components are never made from them.

**Numbers** have seven digits in these files, as C++ counts in floats. Compare those that aren't whole with a tolerance: a thousandth of the value, or 0.001 if that is more. Where a file says something else, such as "to half a degree", that counts. Whole numbers, texts and colours are the same or wrong.
Where `told` has more digits they count: they are as many as it takes to have the same float again. **Give an app nine digits, and not seven,** if a number goes to it as text: 29.92 inHg is 1013.20764 hPa, and 1013.208 comes back as 29.92001.

What a platform lacks goes in its `missing.json`, with the reason. It may skip a case that way, too, by its name.

## Which component is which

Data says a page anew each time something changes, so a platform has to know what is the same component as before (61):

Take what is there now and what the data says, and go through three rules in this order. What found its other half in one isn't looked at in the next:

1. **By `id`.** Two with the same `id` in the data are the same component, wherever they are and whatever else changed.
2. **By what didn't change at all.** Of those without an `id`, one that is the same in everything as one before, its kind, its options and what is in it, is that one, also if others came or went before it. Several that are alike go in their order.
3. **By kind and place.** Of those that are left, the first slider is the first slider that is left from before, and so on for each kind.

What is left after that is gone, or new. If nothing of a page is left it is another page, with another key.

`a_page_without_being_told` follows from that order. From a page of "One" and "Two" the first is taken away. By its place alone "Two" would now be what "One" was. By rule 2 it is the same as before, and what was meant for it still counts. Then all of the page goes, so the "Two" of the next page is a new one, though it looks the
same: it is compared with what is there, which is nothing.

- **Never by its words alone**, as those change and are translated.
- **It keeps its id for others**, also when that was made of its first label and the label is another by now: `a_title_that_changes`. A new one gets an id from its words as they are.
- What is in it, such as rows, choices, points and tags, goes by ids of its own (23, 28).
- **Another text in a `read_first` is another thing to read**, whether the component is the same or was made anew with that id. Its context gets another key then, so that a `confirm` with the old one is `stale_context`: `read_to_its_end` and `another_text_to_read`. Two platforms had it otherwise, and an old yes was taken for a new text.

## Pages

`options` is what is on the stage, in order: a page with `children`, or one component that has the screen to itself, and then what is open over it. An
option that isn't there has its default. What each type looks like is in the schema, at `entry`: a callback is `true`, one that gives something back is data (`as_data`, whose `type` says whether that is one number or a list), and another component is its id. An option that is `nullable` and is null is
not known, which isn't 0. One that isn't there is the same, but where it has another default: a fader without a `value` is at 0, and one whose `value` is null is one that nobody knows. **In a list of numbers that has `holes`** each of them can be null: nobody knew it then.

Then do what `after` says, if there is one, and compare:

- `affordances`: the whole document but `seq` and the number in a `key`. The order of affordances counts, that of keys doesn't.
- `groups`, in two pages, is what the app gives to who writes the document: its sections. What comes of it is in the document. See "The sections of a page".
- `more`: what the registry knows besides. Reasons by their id, as the words may be others.
- `reads`: what components that only show something say in words to who doesn't see it, and charts, a QR code, a log, lit pads and the like as well. In English, from `words.json`.
- `dial`: where turning goes, from the first to the last, as `<component id>/<number of the place>`. **This isn't always the order of the document:** now playing gives its buttons first
  and its position last, and the dial comes to the position first. `starts_at` is what has the focus when it was made.

The stage is a round one of 466 x 466. That matters for the keyboard, which has another shape on others.

## Skins of one's own

A seed is a small file with a page and an accent, and whatever else somebody wants to say. `arxenal-skin` (`lvgl/desktop/skin`) makes the whole skin of it, by the same code that writes `skins.json`:

```json
{ "v": 1, "id": "harbour", "name": "Harbour", "shape": "bubble", "dark": { "page": "#0B1F2A", "accent": "#FF9466" }, "light": { "page": "#E9F0EF", "accent": "#A83C12" } }
```

![The example in its dark and its light form, drawn by LVGL](seeds/examples/harbour.png)

```sh
arxenal-skin make seeds/examples/harbour.json -o out/      # out/harbour.json, and out/harbour.about.json
arxenal-skin check seeds/examples/harbour.json
arxenal-skin from-tokens tokens.json --map map.json -o mine.json
arxenal-skin to-tokens mine.json -o mine.tokens.json
```

- **What it makes** has the form of `skins.json`, with one skin for each form of the seed: `harbour_dark` and `harbour_light`, or `harbour` if there is only one. What that form has no place for, the font and which skin is for dark, is in
  `harbour.about.json`. A font isn't in either: the app brings it.
- **What a seed leaves out** follows from its page, its accent and its `shape`. `skin.seed.schema.json` says how. The seven in `seeds/` give exactly what `skins.json` has.
- **It refuses what can't be read**, on the page, a card and what is raised, in both forms. 4.5 need text, and what is written on the accent, danger, good and warning. 3 need muted text, the focus mark, the line, and the four colours that
  controls are filled with, as that is their edge. It names the pair, what it measured, and the nearest colour of the same hue that would do. `--force` writes it all the same, and `generated_by` in the file then says what is too weak.
- **`quiet_line`** in `details` says that the line only decorates. Then it isn't refused. Six of the seven skins have it: their lines measure from 1.3 to 3. Where a line is all there is, such as around a checkbox, the kit makes it stronger by itself
  (`outline` in `derived`). Around an outlined neutral button it stays faint.

How a platform loads one while it runs:

| | |
| --- | --- |
| LVGL | `load_skins(text)` in `arxenal/seed.hpp`, and `stage->set_skin(mine.for_dark(true)->skin())`. It takes a seed as well as what `arxenal-skin` made, and derives the colours itself |
| Web | `loadSkins(file)` gives all skins of what `JSON.parse` or an import made of the file: `<Stage skin={loadSkins(file)[0]}>`, and `[1]` for the light form |
| Swift | `Skin.all(json:)` gives all skins of the file, and `Skin(json:id:)` the one with that id, such as `harbour_dark` |
| Android | `Skin.allFrom(text)` gives all skins of the file, and `Skin.from(JsonObject)` reads one of them |

Each also takes one skin by itself, an item of `skins` without the file around it. `seeds/examples/harbour.skin.json` is such a file. A platform's test loads both of its skins and draws something with them.

**The same file gives the same on each, or is refused by each** (329): `cases/skin_files.json`. What is read has exactly the colours and numbers of the file. What is refused is refused when it is loaded, with the id of the skin, or its number in the file if it has none, and the place that is wrong, such as `derived.surface.cards`. Nothing is guessed and nothing is mended:
a colour is `#` and six digits, a number is whole, from 0 to 100 if it is a percentage, to 65535 for what moves and to 255 for all others, and a word is one that `catalogue.schema.json` has. That goes for what can be left out as well, if it is there. A file without any skin is refused, and so is a seed, except by LVGL, which makes the skins of it.
**Who derives the colours itself, as LVGL does, doesn't look at what the file says of them:** the cases with `derived` come out there as if nothing had been changed.

**The system wins over the skin, but for the accent** (330): `cases/system.json`.

| | Who says it | What comes of it |
| --- | --- | --- |
| Dark or light | The system | Of the skins that an app gives a stage, the first of that form is used, or else the first of all. A skin is dark if white reads better than black on its page. A skin that is given alone stays |
| The size of text | The system | All text grows by it, in any skin |
| More contrast | The system | `more_contrast.as`: what is written faintly has the colour of text, and each faint line is as strong as one that has to be seen. What is in `lined` gets a line if it was only filled. A platform may do so for more boxes |
| The accent | The skin | A phone's own accent colour changes nothing |

| | Several skins | More contrast |
| --- | --- | --- |
| LVGL | `mine.for_dark(dark)`: a chip has no system to ask, so the app says it, and gives the fonts | The app says it: `stage->set_skin(stronger(skin))` |
| Web | `<Stage skin={loadSkins(file)}>` | By itself (`prefers-contrast`) |
| Swift | `StageView(skins: try Skin.all(json: text))` | By itself (Increase Contrast) |
| Android | `ArxStage(skins = Skin.allFrom(text))` | By itself since Android 14, from medium contrast on |

**A file that an older `arxenal-skin` made** (139) can lack what a later round needs, such as `cards` in `derived`. LVGL derives that itself and reads any. A platform that reads `derived` looks for all that it needs when it loads the file, and not when it draws: it refuses with the id of the skin, what is missing, and that `arxenal-skin` makes the file again.

### Design tokens

`from-tokens` and `to-tokens` go by the [Design Tokens Format Module 2025.10](https://www.designtokens.org/TR/2025.10/format/) and its [Color Module](https://www.designtokens.org/TR/2025.10/color/) of the Design Tokens Community Group:
its final report of 28 October 2025, and the latest one published as of 28 December 2026. A colour there is an object with `colorSpace` and `components`, and a dimension one with `value` and `unit`. Drafts before that had texts, such as `"#3d9bff"` and `"16px"`: those are read,
with a note, and never written.

- **Out**: `seed` has what a person wrote, `skin` all colours and sizes with what was left out, and `derived` what the kit makes of them for each ground. A derived colour that is one of the seed's is an alias of it. What the format has no type for (the shape,
  what is dragged on a track, yes or no) is in `$extensions` of `seed`, as `net.arxenal.seed`. Reading it again gives the same seed.
- **In**: aliases, `$ref` with a JSON pointer, `$extends` and `$root` are followed. Colours are converted from `srgb`, `srgb-linear`, `hsl`, `hwb`, `lab`, `lch`, `oklab`, `oklch`, `display-p3` and `xyz`; of `a98-rgb`, `prophoto-rgb` and `rec2020` the `hex` is taken, if there is
  one. A `rem` is 16 pixels. A colour that can be seen through is refused.
- **A map** says which token is what: `{ "color.border.strong": "line", "color.bg": "dark.page" }`. `$seed` in it has what no token can say, such as `shape`. `seeds/examples/variables.*` has a file, its map and the seed that comes of them.
- **Modes.** The format has none. Where one file has them all the same, in an extension such as `"$extensions": { "<whose>": { "modes": { "Dark": … } } }`, each mode with `dark` or `light` in its name is that form. `seeds/examples/modes.*` is such a file, made up, and the seed that comes of it. Where each mode is a file of its own, each gives a seed
  with one form: put `dark` and `light` of the two into one. A resolver, which only says which files go together, is refused.
- **References that are spelled otherwise** than the token, such as `{Gray.900}` for `gray.900` or `{Scale 10}` for `scale-10`, are followed if only one token can be meant, with a note.
- **`accent` isn't always one.** In some systems it is a quiet ground, and the colour of a button is `primary`. Say so in the map: `{ "primary": "accent" }`.
- **Without a map the names are guessed.** The tool says so for each, and a map wins. It was tried with one published export of a design tool's variables, of 337 tokens, and gave a seed with both forms, its font and 27 colours without a map. Others will name theirs otherwise. It leaves out words such as `color`, `semantic` and `default`, reads capitals, `/`, `-` and `_` alike, takes `dark` or `light` anywhere
  in a name as the form, and then looks for, among others:

| In a seed | Names |
| --- | --- |
| `page` | page, background, bg, background primary, canvas, body |
| `card` | card, surface, background secondary |
| `raised` | raised, elevated, background tertiary, secondary |
| `text`, `muted` | text, foreground, on background; text secondary, text muted, muted foreground |
| `accent` | accent, primary, interactive, brand. Where there is a brand and a primary, the brand is taken for the logo's |
| `danger`, `good`, `warning` | danger, error, destructive, critical; success, positive; warning, caution |
| `line`, `focus` | border, outline, divider; focus ring, ring, border focus |
| `on_accent` and the like | on primary, text on accent, primary foreground |
| `corners`, `line`, `font` | radius card, radius lg; radius button; border width; font family body, font size sm to lg |

All of them are in `guesses()` in `lvgl/desktop/skin/tokens.cpp`.

## Cases of the stage

A case makes a stage with `options`, and does its `steps` one after the other, each long after the one before: nothing goes by how fast. `inside` is what the app does in a step as soon as it is called, inside of the first callback (101): it opens something, takes something away or says something else. A test has to do it there, before the callback returns, and not
after the step. After each step:

- `focus` is what the dial is on, by component and place (from 0), and whether its mark shows. `held` says whether it is held. Both are what the stage knows. On a stage without a dial (`"stage": {"dial": "none"}`), and in a case with a mouse, `marked` says besides whether anybody sees it (201, 211).
- `marks` is which part of a component has a mark because somebody else says so (256), by the id of that component.
- `told` has every callback that was called, with what it got. None that isn't there may be called. `run.sh stage` stops at one that is called and that a case doesn't listen to, and `tools/stage.py --check` refuses a case with a press that `told` doesn't have.
- `offers` is what others get, in order, with what a field or a form says about it: `why_not`, `changed`, `now`. `another_key` means that the key of its context changed.
- `gives` is what `operate` answered, or the dial's `back`.

A `set` is the app saying what an option is now. For the `value` of a field that is so also if it isn't valid: see `holds` below. With `own_values` the component keeps what a person changes, and the
app doesn't say it again: there an app that keeps the number of what is chosen would have to say another number together with the choices. `add` puts more into a page that is there.

`press_down` and `press_up` are the two ends of a press of the dial, and `wait` lets time go by in between. With `at` they say when that was, on a clock of the case: hand that to the platform as the time of the input, and don't wait for it. `stall` puts the clock forward while nothing runs. Only `hold_to_confirm` and lit pads have a use for that, and only the first one for the time; all else is pressed when it goes down. `press` is both ends at once. `finger` is the same for a finger on one place. `drag` is a finger on a slide, by
where it goes on its way. `pull` is the same for a slider as well, and the finger can stay down (`stays`): then the next `pull` goes on with it, whatever came in between, and one that has ended already does nothing any more. Of what is told on its way only the last counts. `click` is somebody who has only that (117), on one place. `slide_off` is a finger that comes down on a place and lifts 40 pixels above the component. `way` is a finger on the way of a fader, in shares of it, and goes to all of `over` first, if that is there. `touch` is one of several fingers on a surface: give it to the same thing that your platform's events go to, and leave the pressure out where the case does. What comes of `touch` and `way` depends on whole pixels: compare shares to 0.02, bends to 0.05 and what follows from them to a hundredth of the range. `also` in a `set` are options that the app says in the same go. `rows` is a finger that pulls the rows of a wheel or a list and lifts
at once, or after it rested. `point` is a finger on any place of a component, in shares of all of it to the right and down, that may go to another one, may stay, and may be a `mouse`: leave a case with one out where there is none. `lift` is the finger coming up whatever is under it by now, and `lost` the system taking it away. **For `finger`, `pull` and `point` the program that writes the cases scrolls the component into view before the finger comes down**, if it isn't all on the screen, so a test has to do that, too. What a `view` is after a `point` depends on how wide the notes are drawn: compare it to a quarter of a beat. `tab` and `return` are a platform's own keys: skip them where there are none. `return` is Enter: a press, but for a field that says when somebody is done (274). `places` has how far the knob of an endless dial was turned. `type`, `backspace` and `paste` are a real keyboard, as in `typing` of the
component files, for the field that `into` names, wherever the dial is (313): the letter goes there, and brings the dial. `call` is the app calling a method. `refused`, by the id of a component, is the reason why what a person just did there came to nothing. In `offers`, `learning`, `assigned`, `control`, `held`, `passing` and `default` are there while they say something, `default` on a range too. A range whose `value` is null is one that nobody knows (133), and `at` is null with it; so is a toggle whose `on` is null, which a document leaves out. A reading has its `value`, a number, a text or null, and its `unit`. `takes_hold` on a range is what the app asks of all controls (152). `selected` is what a choice is set to, and `chosen` what of a list is, in the cases that are about that. `noticed` says whether anybody else could notice in this step that something had changed.

`remember_key` gives the key of now a name, and an `operate` with that `key` was made for it. `"nan"` and `"infinity"` stand for the numbers, in `options` as well: `a_first_value_that_is_no_number`. `decided` has the
numbers of the rules in `docs/catalogue-round-2.md`. The rules without a case are about one platform or can't be told as steps: 12 (keys and a screen reader), 13 (names), 15 (the tiny layout), 108 (exact values: `ranges.json` and `scales.json` have them), 144 (words that go by: `motion.json` has where they are), 207 and 264 to 270 (`shown_as.json`), 208, 209, 216, 251, 252, 261 and 263 (`a2ui/cases`), 210 and 212 to 215 (what is seen, or how it is written), 240 (what an app does with what it is told), 243, 244, 246, 248 and 249 (what is drawn, and how large), 253 (no component has such an option), 273, 288 and 324 to 327 (`shown_as.json`), 311 (a word for who hears a part), 315 and 318 (`a2ui/cases`), 317 (the cases of the components), 321 (the list of a year, in the cases that have a `date_picker`), 286 and 287 (what is seen, and what a finger gets), 289 (`fits.json`), 255 (what an app reads from the kit), 153 (how far a line spans: `series.json`), 113 (left to right) and 116 (how deep a skin may be). `skin_files.json` has 139 and 329. 134 (sections) is in the pages. Of 27 (a page that grows) only what the dial reaches is here, not its fades.

## Operations

`operate(id, operation)` is what a remote control, a voice or another program does. An operation has `op` and what belongs to it, and may have the `key` of the context it was made for.

| Op | For | With |
| --- | --- | --- |
| `invoke` | an action | nothing, or `option`: one of the list `choose_from`, or a text for a field |
| `set` | a range, a toggle, a field | `value`: a number, or 0 or 1. Or `at`: a step of a range with a scale. Or `option`: a text, and **the empty text says that there is none**, where a field may be empty (293), or a colour well, a `date_picker` or a calendar (320). A calendar is a list and takes no other `set`. Refused without any, also by a field, and with a value and a step at once |
| `flip` | a toggle | `on`: what it should be. Refused without it |
| `nudge` | a range | `delta`: steps. `no_effect` if nothing changes, at an end as well as all the way around, and while nobody knows the value |
| `move` | a list, a choice | `delta`: items |
| `select` | a list, a choice | `option`: the id of an item. Nothing: the one that the list says is focused, and `unknown_option` if it says none |
| `choose` | a choice | `option`: the id of one. `bad_args` without it, on whatever it is sent to, and then `unsupported` on what is no choice |
| `focus`, `blur` | a list, or an action with `choose_from` | `index` for a list. For an action it says that someone starts or stops choosing |
| `confirm` | an action that says `confirm` | `key`, and it is `bad_args` without one. See below |

It answers `done`, `unsupported` (this kind doesn't do that), `unknown_affordance`, `bad_args`, `unknown_option`, `no_effect` (disabled, busy, or at its end already) or `stale_context`. Only `done` changed something, or
found it so already.

**What can't be undone** is an action with `confirm` in `more`: `hold`, `slide` or `read`, which is what a person has to do for it here. An `invoke` on it is `unsupported`. Only `confirm` does it, with the key of what somebody saw, and who sends it says that a person meant it. With
`read` there is `read_first`, all of the text: they had that before them, too. If it is another text by now, it is another key, and `stale_context`. On everything else `confirm` is `unsupported`. Without a key it is `bad_args` whatever it is sent to that
isn't disabled, `back` too. **`back` answers as every other action** (136): what an operation can't do without comes first, and then whether an action does that. `what_back_answers`.

**A slide is confirmed by reaching its end** (62), by a finger and by every dial, also one that only turns. No press is needed at the end, and a press or a tap on the handle isn't a yes. A press before the end brings it back. Letting go before the end does nothing. `slid_all_the_way`, `slid_by_a_crown` and
`slid_where_it_is_alone` have it: a tap beside all controls takes the handle on a watch, and turning to the end confirms.

**A click never confirms** (117), as it has no length, and somebody who has only that has to be able to. So a click on what is held or slid brings a second place below it, a button that says `confirm_it` with the label, "Confirm: Erase", and gives it the focus. A click or a press on that is the yes. No time takes it away; going elsewhere, beginning to hold or slide, `back`, and whatever covers, hides or disables it do. A screen reader's own click has to come this way, and so does a tap beside all controls with a dial that only turns. Others see nothing of it. `a_click_asks`, `a_question_that_goes_away`, `a_click_on_a_slide`, `held_by_a_crown`.

**`changed` and `now` are said by the whole.** A field says them with its action, not with the ranges of its parts; a select and a menu with their action, not with the list; a tree with its list, a stepper with its range, tags and a gradient with their action. Only where two
ranges are the value together, as in a range slider, a time picker, a colour picker and channels, each of them says them. So do the days of `weekdays` and the pads of a `cell_grid`, and a pad's switch and its amount. A `date_picker` says them with its action, `<id>` (80).

In `components.json`, `operations` has the answer to every operation for each affordance, also to those that it never does, by what was given. `tried` has exactly what that was, `entry` the component that got it, and `given` at the
top of the file what the words mean. `beyond the end` for a nudge is one step up while the range is at its maximum: `from` says that it was set to that first.

`dial.stops` is a number, or says what it goes by, for the component in `dial.entry`: a `code_block` has a place because `rows` is there. `counted` has numbers for a few of those: an entry as in a page, and how many places it has.

**Where that led.** After a `nudge` or a `set` that was done on a range the answer says more than `done`: `at`, the step that it is on now, if it has a scale, and `mark`, if it is on one. `led_to` has it in `stage.json`.

## Shown as: a component for one control of xlinx, or for several

An app for xlinx offers controls: a list, an action, a range, a choice, a toggle, a reading, an event. It can ask for one of them to look like a component of ours, by `shown_as`: a list as a `card_hand`, a range as a `fader`. **The control stays the truth.** What it is, what it is at and what an input does are the
control's, and a device that doesn't draw the component shows it plainly, with nothing missing.

| Where | What |
| --- | --- |
| `shows` of a component in `components.json` | `kind`: the one kind that it can stand for (174). Or `parts`: which controls it is made of, see "Several controls that are one component" below. Or `none`: why neither, in a word (176, 183). `note` says which controls of that kind it is for, if not for all, and what it doesn't draw |
| `looks` of an option there, or of a field of an item | It is looks and nothing else (175). Without it an app can't ask for it |
| `since` of every option | The catalogue that brought it (179) |
| `shown_as.json` | The same in one small file, for an engine that doesn't carry `components.json`: `components` by name with `kind`, `options`, and for a list `item`, `window` and `most`. `together` by name with `parts`, `options` and `dim`. `typed` and `without_type` by name, for a value that has a type: see "Values that have a type" below. `without_kind` has all others by their reason. An option is `bool`, a `word` of 1 to 32 letters, or a list of the words that there are |

The kind and the looks are declared in `lvgl/test/shown.hpp`. `run.sh components` refuses a component that isn't there, a kind that isn't what the component is to others, looks that can't be any, and an option without `since`.

**What a device is told** (`cases/shown_as.json`; `gets()` in `tools/shown_as.py` does it in thirty lines):

1. Nothing of it, if it didn't say that it draws that component, or if the component is of another kind, of none, or isn't there.
2. Of the options those that are in the table, are what the table says, and have a `since` that isn't after the device's `arxenal`. What doesn't fit is left out by itself, and the rest stays.
3. **`face_up: false` takes `card` away**, of an item and of a `playing_card` alike, also if the app said both.
4. For a list, how many items: see below.

**A choice** (288): `most` is how many options it takes, and `none` since when it can show that none is chosen, or that nobody knows which. **With an option more, or without one that is chosen where there is no `none`, the device gets the plain choice.** `most` is 7 for `segmented` and `bottom_bar`, as so many are still as wide as a finger needs on a round screen of 240 pixels, and 256 for the others. A device can say that it takes fewer, as for a list. Whether the names fit no engine can know: see "Does it fit?".

**A list with more items than fit** (178). `window: true` is a component that asks for the items around the focus as somebody goes through it: only `list`. It gets as many as the device says, at most `most`, of any number. All others need every item, as nobody could come to the rest of them. The device says how many it takes, `"card_hand": {"items": 20}`,
and `most` counts if it says none or more. **One item more, and the device gets the plain list**, which has a window. With fewer there are as many as there are, also none. **For `list` and `log_view` its 101 is a window, and no limit of rows**: it is how many are sent to others at once. A `list` has any number of rows, and a `log_view` as many lines as its own option `most` says.

**Who draws it** gives the component the label, the value, the ends, the unit, the icon and the items of the control, and only the looks from `shown_as`.

- **Where a component doesn't draw the label** or the value, the device writes them beside it (177). `note` says for which.
- **What it can't draw it shows plainly**: a `rating` of a range from 20 to 20000, a `sparkline` of a reading without a past.
- **A hand does what the kind takes, and nothing else**, so a component gets no callback for which the kind has no input. A tap on a card of a hand is `on_play`, which is the list's `select`.

| `none` | Why no control can look like it |
| --- | --- |
| `container` | It is for what is put into it |
| `over` | It lies over the page, or beside what it is about, and takes the hand by itself. An app can't have that by a look |
| `either` | It is one control, an action or a toggle, by an option that is no look: `row` |
| `repeats` | It is as many controls as the app has rows, steps, notes or colours |
| `one_after_another` | One of its controls is a list. That comes by itself, once somebody opened it, and not beside the others: `select`, `menu`, `transfer_list` |
| `input_only` | What a hand does there is an event: a note, a key |
| `confirms` | It asks a person to mean it. A device that doesn't draw it would do the same at one press |
| `typed` | Its value has a type of its own, such as an address, a colour or a text. A device takes it because of that type. So it is where the whole is a control that takes a text, and its parts are others: `date_field`, `scale_chooser`. Which type each has: "Values that have a type" below |
| `measured` | What it shows is measured, in a unit that it knows. A reading has any words for its unit |
| `needs_more` | It can't be drawn from what a control says: a bar without its end, a chart whose points say no number |
| `message` | Something to know in between, and no control |
| `nameless` | It has no name, so a value in it would be one of nothing |
| `decoration` | Nothing of it is said by a control |

#### Does it fit?

`fits` of `segmented`, `bottom_bar`, `tabs`, `radio` and `wheel` (289) says whether every name is seen whole in one that is so wide, by the skin, the font and the sizes of the stage, before it is made. It goes by what the component itself is laid out by, so what it says is what would be drawn. **Where it says no, the device shows the plain row**, as it does for a component that it doesn't draw: the name of the choice, the words of the option that is chosen, and the options once somebody opens it. It asks again when the options, the width, the skin or the size of the letters are others.

**What it needs is no stage that is drawn** (301), on any platform: a skin, the metrics of a screen, and what letters are measured with, in the person's own size of letters. An app has these before it shows anything, so it can ask before there is a page, on another thread if the platform allows that, and for a screen that isn't this one. A platform that measures only with something on the screen has to have another way to measure, and never asks an app to keep an empty stage for it. The sizes are those of the screen whatever size the letters have: `letters` in a case says how much larger they are, and `wide` has it already. A platform whose controls grow with the letters hands in the sizes that it draws with.

A row of a `radio` has no icon, so one that an option has takes no room there (308).

**Never go by the number of letters:** an `i` is much narrower than a `W`, and each language has its own words.

`tabs` that don't fit are whole all the same and move sideways, so a device may draw them with a no. A `radio` has a row for each option, and `height` only matters where no page scrolls. A `wheel` takes any number, and says no only to a name that is wider than all of it.

`cases/fits.json` has how wide each name is in pixels, so that a platform with other fonts gives the same answers: hand these numbers to what your `fits` measures with.

### Several controls that are one component

An envelope is four ranges. A page of xlinx says so with `together`: what is one thing, and which component that would like to be. Each control says that it is in it, and as which `part`. **Each stays a control of its own**, with its value, its rights and its inputs, and the component has none besides.

```json
"together": [{ "id": "amp", "label": "Loudness", "shown_as": { "component": "envelope", "tone": "primary" } }],
"affordances": [{ "id": "amp_a", "kind": "range", "together": "amp", "part": "attack", "label": "Attack" }]
```

`together` in `shown_as.json` has the ten that can be asked for like that: `parts` by name, each with the `kind` that it takes, `optional: true` if the component is there without it, `since` when it is there and which ranges it takes ("Which ranges a part takes" below), `options`, which are looks as above, `writes` and `names` of each part, in `dim` since when one of its parts can be shown as not to be changed, and in `named` since when an app can say what they are called. It is a map of its own beside `components`, so whoever reads that for one control finds a `kind` in each, as before. In `components.json` each part has `of` besides: which control of the component it is, such as `<id>-attack`.

| Component | Parts, those in brackets may be missing | Looks | Writes a number of its own for, and the option for the app's words |
| --- | --- | --- | --- |
| `envelope` | `attack`, (`hold`), (`decay`), (`sustain`), (`release`): ranges | `tone` | All: a time in ms or s, or a place in percent, and the sustain in percent. `time_says`, `level_says` of a stage |
| `pad` | `x`, `y`: ranges | | Both. `says` of a target of the `xy_field` that draws it |
| `range_slider` | `low`, `high`: ranges | | Both. `low_says`, `high_says` |
| `mixer_strip` | (`pan`), `level`: ranges. (`mute`), (`solo`), (`arm`): toggles | `tone` | `level` in dB, or in `level_unit`, `pan` as 20L, C and 20R. `level_says`, `pan_says` |
| `transport` | (`previous`), (`next`), (`stop`): actions. `play`, (`record`), (`loop`), (`metronome`): toggles. (`tempo`): a range | | `tempo` in bpm, or in `tempo_unit`. `tempo_says` |
| `cell` | `on`: a toggle. `amount`: a range | `tone`, `color` | `amount` in percent, only for others and for who hears it. To see it is a bar. `amount_says` |
| `time_picker` | `hour`, `minute`, (`second`): ranges | | All, and none takes words (197) |
| `weekdays` | `monday` to `sunday`: toggles | | None |
| `channels` | `red`, `green`, `blue`, (`alpha`): ranges | | All, and the colour as text. None takes words (197) |
| `color_picker` | `hue`, (`saturation`), `light`, (`alpha`): ranges | `empty_middle` | All, and none takes words (197) |

**What a device is told** (`together` in `cases/shown_as.json`; `gets_together()` in `tools/shown_as.py`): the component, or nothing, and then it has its controls one by one, as ever.

1. **All or plain** (184). It is told of the component only if it draws that, and every control that says it is in it has a `part` that the component has, of the kind that it takes, and no part is there twice; no part is missing that has to be there; every range is one that its part takes; there are two controls or more; and they are in the same section, or in none.
2. That is decided for what this device may have. A part that is private to it is missing.
3. **A part that nobody can change now is there, and is drawn dim** (185): `disabled_parts`, with the reason that the control says (198). A device with an older catalogue than `dim` says has to do that itself.
4. The looks go by the same rules as for one control.
5. A page can have several of them, also two of the same component. Each is decided by itself.

**Who draws it:**

- **`pad` is drawn with `xy_field`** and `can_choose` off, with a target for each way, wherever the two ranges have other steps, scales or units from each other, as `pad` has one of each for both. An app writes `pad` in any case.
- **The words of a part come with `says`.** For a range with a scale a device has a place, such as 89 of 200, and the app's words for it, "5 ms", and never the milliseconds. A component that wrote a number out of that place would write a wrong one: see the last column. So it gives the part its place, and the words for the option there, as one pair: the place that is drawn, and the words for it. See "An app's own words".
- **A control with a scale and without words** gets the words that the device makes of its value and its unit: "320 Hz".
- The label of what is `together` is the component's. A `transport` and a `time_picker` don't draw it, so the device writes it above (177). The names of the parts are the component's own words, "Attack" and "S", unless the device gives it the labels of the controls: `part_names`, see "What an app calls the parts".

#### Which ranges a part takes

So that every device decides alike whether a thing can be drawn as its component (207), `shown_as.json` says it for each part that is a range, and `fits_part()` in `tools/shown_as.py` does it in fifteen lines:

| | |
| --- | --- |
| Neither of the next | Any range. With words of the app's or a scale it is a place, and then the part has to have `says`, from a catalogue that the device has |
| `ends` | The component has ends of its own: `[[0, 255]]` for red, `[[0, 359], [0, 360]]` for a hue. The control's have to be one of these pairs, without a scale and without words, as the component needs the value itself. `unit`, if it is there, has to be the control's |
| `step`, beside `ends` | The least that a hand sets there. The control's step goes into it a whole number of times, or a hand would set what the control can't be. `takes_step` in place of it: the component has an option for that, and gets the control's |
| `times`, beside `ends` | One of the control's is so much in the component: 0.01 for the `amount` of a cell, which is a share there and percent for the control |
| `same_as` | It has the ends, the step or the steps, the scale and the unit of this other part: both ends of a range slider are on one track |
| `writes` | Whether the component writes this part's value itself (258), at the latest while the part has the mark, in every layout and skin and at every size but on a tiny screen. Yes, and a device that writes the value of what is selected leaves that line out. No, and the component shows it otherwise, or only while there is room |
| `names` | The same for what the part is called (273): yes, and a device that writes the label of what is selected leaves it out there, or leaves its own line out. Only an envelope does |
| `takes_unit` | The control's unit can be given for it, since this catalogue, and is written as it is given (259). Without this and without `unit` the component writes none, or its own, and an app's has to be in its words |
| `says` | The app's own words can be given for it, since this catalogue. **With them it is a place and may have any ends**, also where `ends` is there |

`on` and all that is no range has none of these. The numbers are held to what the components offer.

What a component has besides and no part of an app can be stands in its `note`: the position and the loop's ends of a transport, the meter of a strip, how the stages of an envelope bend.

### Values that have a type

A colour, an address and a date are each one value, and none of the kinds above can say that. xlinx has a design for it: one kind `field`, whose `type` says what it holds. Since 30 December what the two disagreed about is settled (264 to 270). `typed` in `shown_as.json` is the kit's side of it, for 23 components. Six of these have a type that the design doesn't have, and that they brought themselves (324). Three more are in `without_type`, with the name of the type that they would need. All 26 are in `without_kind` under `typed` as before, as no other control can look like them. [`docs/typed-values-for-xlinx.md`](../docs/typed-values-for-xlinx.md) says what was settled, and what is left.

| Type | Written as | Component | A field's words that it goes by | Can be empty | Rows on a dial |
| --- | --- | --- | --- | --- | --- |
| `text` | `Zoë`, up to 200 code points | `text_field`, `search_field` | `max_length`, `empty` | Yes | None |
| | One that is `private` | `unseen_field` | `max_length`, `empty` | Yes | None |
| `color` | `#ff8800`, or `#ff880080` with `alpha` | `color_field` | `alpha`, `empty` | Yes | Those of `color_picker` |
| | | `color_well` | `alpha`, `empty` | Since 18, where the field says `empty` | The same |
| `date` | `2026-12-28` | `date_field` | `first`, `last`, `empty` | Yes | Its parts |
| | | `date_picker`, `calendar` | `first`, `last`, `empty` | Since 18, where the field says `empty` | |
| `time` | `06:45`, `06:45:30` | `time_field` | `first`, `last`, `step`, `empty` | Yes | Those of `time_picker`, with `second` if it has seconds |
| | | `clock`, which only shows it | | As one that nobody knows | The same |
| `duration` | `1:30:00` | `duration_field` | `min`, `max`, `step`, `empty` | Yes | Its parts |
| `ipv4` | `192.168.1.5` | `ipv4_field` | `kind`, `empty` | Yes | Its parts |
| `ipv6`, `cidr`, `mac` | `fe80::1`, `10.0.0.7/8`, `00:1a:2b:3c:4d:5e` | `ipv6_field`, `cidr_field`, `mac_field` | `empty` | Yes | None |
| `host` | `nas.home.arpa` | `host_field` | `empty` | Yes | None |
| `port` | `8443` | `port_field` | `empty` | Yes | Its parts |
| `prefix` | `24` | `prefix_field` | `version`, 4 or 6, `empty` | Yes | Its part |
| `mask` | `255.255.255.0` | `mask_field` | `empty` | Yes | Its part: `choices` has the text for each number |
| `date_range` | `2026-12-24/2026-12-31` | `date_range` | `first`, `last`, `empty` | Yes | Its parts |
| `bytes` | `c0dec0de` | `hex_field` | `bytes`, `empty` | Yes | None |
| `note` | `61` | `note_field` | `min`, `max`, `empty` | Yes | Its parts |
| `scale` | `C# harmonic_minor` | `scale_chooser` | None | No | None |

`without_type` (326): `secret_field` needs `secret`, `code_field` `code` and `alpha_slider` `alpha`. The first two wait for a decision about secrets, and `alpha` is a part of a colour.

**A private text** (325) is `{"type": "text", "private": true, "mark": "m1"}`. The app never says the value, and an engine that gets one all the same doesn't pass it on. The `mark` is another text each time that the value is set. A device gives it back as `from`, and neither shows it nor writes it down. `"value": ""` says that there is none. Without a value and without a mark nobody knows. A device without a keyboard has only the app's words.

**A value of a type is a text, always** (264): in the state, in `set`, in `from` and in `fill`, also a port and a length of time. Two are the same if their texts are. The kit's own `duration_field` has seconds, and its `port_field` a number: `gives` in `components.json` says so, and who sends the value writes it as `form` says. A length of time has its hours without a zero before them and as many as it takes, `100:00:00`, then minutes and seconds with two digits.

**What will do** is in `limits`, and each word has the form of the value (265, 266, 268):

| | |
| --- | --- |
| `first`, `last`, `min`, `max` | A value of the type: `2026-12-01`, `8:00:00`. A number is none |
| `step` | A number of the smallest unit of the type. A length of time with 60 is one of whole minutes, and only with whole minutes may its seconds be left out. Since catalogue 18 the field has every step of which so many go into a minute or an hour (323): `more`, with a `since` of its own. It is drawn for no other. On an older device 60 is `seconds: false`. **A time of a day** goes by the same two: with 60 it has no seconds, with 1 it has them, and a value that is written the other way isn't for the field. Without a step the value says which |
| `first` after `last` | Of a time that would be a night, and there is none (296): the limits are of one day, and no `time_field` is drawn for these. An app has two fields for it |
| `kind` of an address | `any`, `host` or `private`. Nothing said is `any` |
| `version` of a prefix | 4, which goes to 32, or 6, which goes to 128. Nothing said is 4 |
| `bytes`, `max_length` | How many. Of bytes there are always as many, and without the word as many as the value has |
| `empty` | `true`: there may be none, and `allow_empty` of a field of the kit is made from it (290). Without it nobody offers that. Then `allow_empty` is false, and a field that has nothing yet is `required` besides, so that it can begin like that |

| Of each in `typed` | |
| --- | --- |
| `form` | A regular expression for all of the text. What isn't written like this is no value. What is may still be none, such as `2026-02-30`: only the component knows |
| `least`, `most`, `most_letters` | What the component can hold by itself, whatever the app says. Numbers go by how large they are |
| `takes` | The words that a field can have beside its value, each with `type` and `since`. `value` is one of the field's type, as text. In `components.json` it is the option that takes each: `not` is one that is on where the field hasn't got the word, such as `seconds` for a `step` of 60. `before` is an older option that said the same the other way round: a text could be empty before there was `allow_empty`, so its `since` is from then |
| `empty`, `unknown` | It can show that there is none. And since when it can show that nobody knows it, as something else than none (300). Without `unknown` it can't, and isn't drawn for a field without a value |
| `edits`, `shows` | A person can change it there, and it says what it is. A `clock` only shows. A secret never does |
| `rows` | What a device with only a dial can have in its place: `parts`, the numbers in the component's `parts` in `components.json`, or a component of `together`. Left out: it can only be read there |
| `only_if` | It is for a field that has this word and for no other, and no other component is for such a field: `private` |
| `begins_with_one` | A picker without `empty` begins with a value of its own, black or today. So it isn't for a field whose value is the empty text and that may not stay like that, and neither for a value before `first` or after `last`: it would show another one (327) |
| `without_first`, `without_last` | How far it goes where the field doesn't say `first` or `last`: a `date_picker` from 1900 to 2099 |
| `ends` | How `first` and `last` are written, where that isn't `form` |
| `options`, `since` | As above. The only look of all 23 is `digits` of a `clock` |

It is declared in `typed()` in `lvgl/test/shown.hpp`. `run.sh components` refuses one that is `typed` and isn't there, or whose options say something else. `run.sh` makes each component and tries its ends, its letters and whether it can be empty.

**What a device is told** (`typed` in `cases/shown_as.json`; `gets_typed()` in `tools/shown_as.py`):

1. **Of a type that isn't in `typed` it hears the app's words and nothing else**, never the value. It could be a secret (224).
2. A device says which types somebody can enter there as a whole: `enters`. It gets the type, the value and the limits, also if nobody asked for a look. Which component it draws is its own to choose.
3. Any other has a plain row with the app's words, or the value. Where there are `rows` a press opens them, for a time with seconds only if the table has a part for these (270). Where there are none it can be read, and the device writes where it can be entered.
4. A component that was asked for is told only if the device draws it, it is of that type, it knows every word that the field has, and it can hold the value and its limits. A value that is left out, or null, is one that nobody knows, and `""` is none: each needs a component that can show just that, in a catalogue that isn't newer than the device's. **If the device takes the type, a component that only shows it is left out** (222).
5. Nothing is mended on the way. `red` as a colour goes on as `red`, and no component of ours is told for it.

**Who draws it** makes the component with those limits, gives it the value, and looks whether that is what it has then. If it has another one, or says why it won't do, that is what a person has to see, and never the other value. Also:

- `max_length` of a `text`, and 200 without one. `days` of a `duration_field` if `max` is more than `99:59:59`, and `step` as it is. `family` of a `prefix_field` is `v6` if `version` is 6. `allow_empty` by `empty`, and `required` where there may be none and there is none yet. `step` of a `time_field` is that of the field, or else 1 if the value has seconds and 60 if it hasn't.
- `on_done` says when to send it: see "When a person is done". Until then what is there is the device's own.
- The order of a date, 12 or 24 hours and what a week begins with are the person's, and no app can ask for them.

**What comes of what somebody enters** (`entered` in the same file: `kit` is held by `lvgl/test/test_typed.cpp`, and `engine` by `comes_of()` in `tools/shown_as.py`):

| | |
| --- | --- |
| It is a value | The kit writes it in the one way that there is on the wire. It is sent with `from`, the value that the person began with |
| It is none | The kit says why, by an id of `reasons.json`. Nothing is sent. A `clock` has no reason to give: `why` is null |
| It is another one by now | The app refuses it with `op.value_changed`. What was typed stays, and `now` says what is so. Whoever sends it again has seen that, and `from` is that value then. **No time decides it** (225, 226) |
| It is so already | That is a success, and there is nothing to send |
| It is turned with `live` | No `from`, as the step before changed the value. It names its view, as every turn does (227) |
| It is half typed | It stays in the device, and nobody else hears of it (228) |
| It is in a form | `from` is what the form shows, and it changes only the form (230) |
| It is empty | Only with `empty` it is a value, and then it is one like any other |
| A device sends whatever was typed | The engine refuses what isn't written in the form of the type, what is empty without `empty`, and a text of more than 200 code points, and the app all else that won't do: `op.bad_args` |

## What is set, and what it is put back to

**A choice** (121) is several things of which one is what is set: `options` with all of them, `selected` with the id of one or null, and `default` if somebody said what it is put back to. There are always all of them, up to 256, also where a list would send a part around the focus (138): `a_choice_among_many`. More than that is a list. A list is what is gone through, such as rows and a calendar. A platform tells a screen reader the same: a choice is a group of radio buttons, or tabs.

**Which one is chosen when the choices change** (304) goes by how it was said. An app that calls a method with other choices has said an id: what was chosen stays chosen wherever it is by now. If it is gone none is, and none is when it comes back, as nobody chose it anew. An app or an agent that says all options again has said a number, `chosen`, beside the choices, and that one is chosen, or none while there are fewer. `choices_that_come_back`, and `choices_taken_away_and_given_back` in `a2ui/cases/families.json`.

**`default`** is in the state of a toggle, a choice and a range (120). Options say it as `reset_to`, and a range as `default_value`. **`passing`** on a toggle or a range says that it is of the moment. What springs back is so by itself, and so is the position in a song.

## Several things that are one

An envelope is a range for each stage to others, and a grid a toggle and a range for each pad. So that nobody has to guess what belongs together, each of them has `together` in `more` (86): the id of the component, and nothing to read. **It was `group` until the eighth round.** That word is for a section of a page now, which is another matter: see below.

An affordance is never a component of its own because of that: `filter-decay` is part of `filter`, is disabled and hidden with it, and goes when it goes.

## The sections of a page

A page with a filter, an amplifier and an echo has three sections, and a device with few controls looks at one of them. That is `groups` in the document and `group` on each affordance (134), as xlinx has it. No component knows it, only the app, so **the app gives it to who writes the document**, and nowhere else: `groups` in `pages/sections.json` is a list of `{id, label, has}`, and `has` says for each id what it is called there.

```json
{ "id": "filter", "label": "Filter", "has": { "cutoff": "Cutoff", "filter-envelope-attack": "Attack" } }
```

- **In the document it has its bare name**, "Cutoff", as the section stands beside it. On the page, for a screen reader and in the registry it stays "Filter, Cutoff", as whoever hears it there has nothing else to go by.
- **A section of which nothing is there is left out**, such as one whose controls are hidden, or all of them while a dialog is open: `sections_covered`. So is what it names and isn't there. Without any section left there is no `groups`.
- What is in no section says no `group`, and is there whichever a device looks at. One that several name is in the last of them.
- A bare name that is empty leaves the whole one, and a section without a label is called by its id. Ids are cut as all are (106).
- `together` never goes across two sections: a component is in one with all that it has. The kit doesn't look after that.
- Nothing changes without `groups`.

## How a control in the hand takes hold

A fader or a knob without a motor stands somewhere else than the value after every change of the app. `pickup` is where it stands, for `fader` and `dial`, and `control_at()` for `mixer_strip` as well. **`takes_hold` says from when on it has the value** (130). The rule is xlinx's, word for word, so that a fader does the same on the kit alone and behind an engine. `hands` in `cases/ranges.json` has it without a screen: do that first.

| | |
| --- | --- |
| `pickup` | From where it reaches the value or goes past it on. Two places with the value between them are past it |
| `jump` | At once. The value goes to where it is |
| `scaled` | At once. The value goes by a share of the way that is left |

It reaches the value when both are on the same step. That takes hold with each of the three, and sets nothing: a value between two steps counts as its nearest one, stays as it is, and nobody is called (146). `a_control_that_comes_to_a_value_between_two_steps`.

**At once** (131) is when a hand has moved it 0.02 of its way, on either side, from where it was when it last held nothing. That place is:

- the first one that anybody says: hardware says where it stands when it is plugged in,
- where it lost the value, because the app, somebody else or a finger on the screen set another one, or the range is another,
- where it was moved to while the component was disabled, hidden or covered, by itself or with what it is in (148, 150), which changes nothing,
- **while the way is `pickup`, and the value is known, wherever it is moved to.** So another `takes_hold` counts from then on. Without this one that only trembles sets a value as soon as the way changes.

It is a distance and never a time. Allow a hundred thousandth, as 0.52 less 0.5 isn't quite 0.02 in every kind of number.

**`scaled`** (132): taken at `a` while the value was at `v`, both in shares of the way, it means at `p`

    v + (1 - v) * (p - a) / (1 - a)     above a
    v * p / a                           below a

`a` is the place that it was counted from, and not the one that it had reached by then. So there is one bend, and the same place gives the same value again. At 0 or at 1, if that isn't `a`, the bend goes, and from then on the value is where the control is. It is of the way and not of the value: on a scale go by the shares of that, and then to the nearest step.

**What shows** is for `pickup` alone, and only while it doesn't have the value: the hollow cap, the arrow, `control` for others, and `control_up` and `control_down` in words. With the other two nothing says where the control is, as it has to go nowhere. A finger can only drag a hollow cap that is there: without one it drags the value (`a_finger_without_a_hollow_cap`). **Which of the two it drags is settled when it comes down**, and stays so until it lifts (145): `a_finger_that_turns_back`.

While it has the value and trembles within a step nothing is told. It keeps the value when the app says the same step again, when it says that nobody knows it, and when `takes_hold` becomes another.

Others don't get this `takes_hold`: it is about the app's own hardware. **`must_reach`** is what an app asks of all controls (152): a jump would do harm, as with a heater. Then the document has `takes_hold: "pickup"` in the state of the range, as xlinx has it, and the control in the hand here has to reach the value, too, whatever its `takes_hold` says. There is no option to ask for less care, and
none of it counts while nobody knows the value. `what_has_to_be_reached`.

## An app's own words

Who draws an app's controls without knowing what they are has a place, such as step 89 of 200, and the app's words for that, "5 ms". So each number that a component writes can be the app's (189 to 197).

| Component | Options | For |
| --- | --- | --- |
| `slider`, `fader`, `dial`, `number` | `says`, and `only_says` | Its value |
| `envelope` | `time_says`, `level_says` of a stage | How long it is, and its level. A curve has none |
| `range_slider` | `low_says`, `high_says` | Either end |
| `xy_field` | `says` of a target | Its value, on whichever axis it is |
| `mixer_strip` | `level_says`, `pan_says` | |
| `transport` | `tempo_says` | |
| `cell` | `amount_says` | Its amount, for others and for who hears it: to see it is a bar |

- **Each text is for one value** (190), and both are said as one pair: the value that is drawn, and the words to show for it. As data that is a list of `{value, text}`, else a function. Equal is within a millionth of the value, or 0.000001 if that is more. Compare the value that is held, before anything is rounded for the document. **A value beyond an end is that end, and so is that of a text** (241): an app that says 120 with "far" where 100 is the end has said one pair, and gets both. Of two texts for one value the first counts.
- **Three things that aren't the same** (191): no words, which is null or an option that isn't there, and the kit writes its number; words but none for this value, and then **nothing is written**; and an empty list, which is words with none for any. For others `says` is the text, or `""` for the second, and isn't there for the first. Who hears it hears `not_known` for the second, and never the number, nor the percentage that a platform's own slider reads out by itself.
- `says` of a control alone writes the number where it has none, as a dial with three names needs. With `only_says` it is as for a part (196).
- **Words that are behind** are the device's to show. While a hand is ahead of the app a device may go on showing the last words with `~` before them, if its protocol says so: it hands in that text for the value that is drawn. The kit writes nothing only where nobody gives it a text.
- `time_picker`, `channels` and `color_picker` have none (197): what they draw and write is the value itself, and every app means the same by it.

The page `places` has all of these.

**A place in the kit's own terms** (191 to 195), for who has no words either:

- A stage of an envelope has a `place` from 0 to 1 in place of its `time`, with `steps` of its own, 200 if it doesn't say so, and a `default_place`. It is written in percent. To others it is a range from 0 to 1 with `steps` and `at`, and `on_change` says `place`. `level_steps` is the same for its level.
- With `level_steps` the level of a `mixer_strip` is a place between `min` and `max`: no dB, no mark at 0, and nothing to put it back to. Its pan goes from `pan_min` to `pan_max` by `pan_step`, and `pan_middle` is where the dial stops, where what is lit begins and what is written as C.
- With `tempo_says` the tempo has no unit for others, and how long it took to come to a position isn't worked out from it. It may begin anywhere then, 0 or below. **Without them it is 1 at least** (242), whatever `slowest` says.

## One part that can't be changed

`disabled_parts` of the ten that are `together`, and of an `xy_field`, by the names that `shown_as.json` has: `[{"part": "tempo", "why": "Follows the clock"}]` (198). `set_disabled_parts` says all of them anew. An envelope also has `attack-level` and `attack-curve` for those, and an `xy_field` the ids of its targets. A name that the component hasn't counts for nothing. The page `parts` has one of each. **A part is called what its id ends with** (231), with hyphens: `loop-from` of a transport.

- The part is dim. Its reason is `why_disabled` of what others get and is told to a screen reader, and it isn't drawn (as everywhere). What others do to it is `no_effect`. **The app can still change it**, and the component doesn't jump when it does.
- The dial passes it by. A place with several values, such as an end of an envelope or both ends of a slider, is there as long as one of them can be changed, and a press begins with the first that can. What is held then lets go, and the dial stays on the component.
- A finger on it does nothing. **Where one finger is for two values, only the other one moves:** a pad goes up and down and not to the side. On the square of a colour picker the finger has that other way, and the dial goes on with it (245); a press of the dial begins with the first part of all that can.
- **A part that goes dim under a finger isn't the finger's any more** (237): what the app has said of it meanwhile is so at once. A finger that had two goes on with the other one, and holds that. One that has nothing left is lost until it comes down anew, and never takes what is beside it instead.
- **"Tap" beside a tempo** that can't be changed is dim with it, and the dial passes it by (232). It has no name of its own.
- **`on` of a pad is what a press is for** (234). A momentary one, which has nothing else, can't be pressed or held while that is dim, by nobody, and one that is held then lets go without having been pressed.
- **With two colours** what is dim is seen by gaps. A line of a pixel or two gets them along itself (243), as rows of them would hide all of it or none. What is dim may be seen through, so that a bar shows faintly behind a handle (244); only what is put together of many pieces is drawn whole first.
- **A whole colour that would change a part that is dim is `no_effect`** (199), typed or sent, and one that leaves it as it is, is done.
- While all of the component is disabled each part says its own reason first, and then that from around it (200).

## What an app calls the parts

`part_names` of the ten that are `together` and of an `xy_field` (271 to 273): `[{"part": "sustain", "name": "Halten"}]`, by the words that `disabled_parts` has. `set_part_names` says all of them anew. The page `part_names` has one of each.

| | What is written | What others and who hears it get |
| --- | --- | --- |
| The part isn't in the list | The kit's word | The same |
| It has a `name` | That | That, wherever the kit's word would be: "Amp, Halten" |
| Its `name` is empty or left out | Nothing. So a device that writes it beside the component does it alone: "70%" | The kit's word |

- **Where only a letter stands for a part** it is the first letter of its name, or `letter`: on the switches of a strip, on the days, before a track, and below an envelope that has no room for names. Say `letter` where two would have the same, such as "Stumm" and "Solo". It stays where the name is left out, as it says which part that is.
- Ids don't change, and neither do the words that an app is told, such as `attack` in `on_change`.
- It goes before the `label` of an envelope's stage or of a target. `attack-level` and `attack-curve` can have names, too.
- `on` of a `cell` has no word of the kit's: it is called what the whole is called, and with a name "Echo, an".
- While the dial holds a part of a `color_picker` its name is in the middle, or below a square. Left out, only the number is.

`parts_by_the_apps_names`.

## When a person is done

`on_done` of the 19 components for a value with a type: `time_field`, `ipv4_field`, `ipv6_field`, `cidr_field`, `mac_field`, `host_field`, `port_field`, `color_field`, `color_well`, `date_field`, `date_picker`, `calendar`, `duration_field`, and since the eighteenth round `prefix_field`, `mask_field`, `hex_field`, `date_range`, `note_field` and `scale_chooser` (274 to 277, 328). It has what `on_change` has, without `valid`. **`on_change` is called as before**, and before it.

| | |
| --- | --- |
| **The focus goes elsewhere** | Told if the value will do, and is another than when the focus came, or than what the app has said since. An app that says back what it was told changes nothing about that. `date_picker` has wheels: from one of them to the next isn't elsewhere. It is told before what was gone to hears anything |
| **Enter** on a keyboard that is really there | While a part is held, and in a host always. Told if the value will do, also if it is no other: somebody means it. Then what is held lets go. If it won't do nobody is told and it stays held. While nothing is held it is a press |
| **The keyboard on the screen** | Its own key for it, in a `host_field` and a `hex_field`. And a press on the free place after the last letter |
| **A picker that opens**, that of a `color_well` | Told when it closes, however that is, if the colour is another than when it opened |
| **The place for none** is pressed or tapped | Told, as that is all of a value in one go (291). `text_field` and the like, and `code_field`, tell it as well, if they have that place |
| **Others give all of it at once** | `set` or `invoke` with a text, a number for a port, the id of a day. Told in any case, as they said it |
| A part lets go, a day is tapped, a wheel rests, something is pasted, others turn one part | Not told, as another may follow |
| It is disabled, hidden, covered or gone | Not told (235). What was changed was told by `on_change` |

- **No time is in it.** Who has only one field on a page and only a dial never goes elsewhere: a device puts a row "Set to" below it.
- `text_field`, `secret_field` and `search_field` aren't told by going elsewhere (277). `code_field` is done when it is full, as before. Tags and a gradient have no `on_done`.
- **What is half typed is given to nobody** (328). A mask, and a year of fewer than four digits, are seen while they are typed, and until they are whole the field has the value from before. Enter gives neither: it says `incomplete`, and the part stays held. Going elsewhere leaves what was there. `half_a_value_isnt_done_with`.
- Remember the value as the focus comes, and compare it as text when it goes. Where the app has the value, what it says is where a person begins from, unless that is what the field shows already.

The cases that begin with `done_`. `done_with_all_that_have_a_type` has the six.

## A hand that is ahead of the app

An app that is somewhere else answers late. While a finger drags from 20 to 80 it still says 35, and a thumb that went back there would jump under the finger. So, for everything that can be dragged (203, 204):

1. **From the moment that a finger moves a part until it lifts, that part goes by the finger.** What the app says of it waits. Other parts don't wait: the lower end of a range is as the app says while the finger has the upper one.
2. **Only the last that waits counts, once the finger is up**, and it counts then in one go, without a callback.
3. **What the app said before it was told something newer is out of date**, and is dropped. So each `on_change` of a drag empties what waits.
4. When the finger lifts, is taken away (102), or what it is on is hidden, disabled, covered or gone, the rule ends.
5. **A dial isn't ahead**, as it says one step more and not where. What the app says is so at once and the next step goes on from there. The amount of a pad that is held down and turned waits all the same, as a hand is on it: **from the first step that it turns** (233), and not from the press.

No time is in any of it: not in how long the app takes, nor in how long the finger rests. A finger that is down and has moved nothing has nothing.

- **Which part** is as in the table of parts: an end, an axis, a stage of an envelope with its level, a mark of a waveform, a fader of a surface. In an address or another field with steps a drag is as a dial. A list in an order, the notes of a roll and the stops of a gradient wait as a whole, as one that goes away would move the others (247). **What is seen of a roll is a part of its own** (250): while a finger moves the view what the app says of that waits, and what it says of the notes doesn't.
- `channels` and `color_picker` have one colour for all parts. What the app says of the others counts at once, and that of the part under the finger waits. Where it says the colour that it was just told there is nothing to do.
- A component that shows what the app says, as a controlled one does on some platforms, needs the same: it draws the finger's value while the finger is down, and the app's again after it. If the app then says nothing, the app didn't agree, and the value goes back there. Where the component keeps the value itself it stays (`own_values`). `an_app_that_answers_late`.
- **An app that says a value all the time says what it was told right away** (240), or says no: see below. A component can't tell whether a value that comes again was said anew or is the one from before, so an app that answers later is seen to go back for that long.

### An app that says no

To say no is to say what is so (279 to 283): the value from before, or another one. Where a component keeps its value, nothing goes back by itself, and without a word from the app the hand's value stays. Where it shows what the app passes, saying nothing is a no.

1. **Inside of the callback or later, both are fine.** What the app sets there tells nobody a second time, and what is drawn and offered after that is what was set. So a component calls back last, or asks afterwards what is so.
2. **While the finger is down its value shows.** The no waits as everything does that the app says of that part, and counts once the finger is up, unless the app was told of something newer since. So the app says no to each callback that it doesn't want, and no order of messages can make another value of it.
3. **A dial, a press, a key and others** have no such time. There it is so at once.
4. **What the app was told of is `done`** to who asked for it from outside.
5. **What the app answers is its own.** `on_done` isn't told of it when the focus goes elsewhere, nor after a whole value from outside. Enter is, as somebody means what is there. Of two callbacks for one act, `on_change` and `on_time`, both have what the hand chose.
6. **What comes back is the one that it was**, by its id.

7. **An app may take a change and take it back later** (303). It says the new value, and at some time the old one: that is a value like any other, nobody is told of it, and the next step goes on from there.

`taken_and_taken_back`, `an_app_that_wont_have_none`, `an_app_that_says_no`, `an_app_that_says_no_later`, `no_while_a_finger_is_down`, `no_isnt_done_with`, `two_callbacks_and_a_no`, `a_color_that_was_taken_away`. No case can have all of them, so write a program: `CHANGES.md` says how.

**How a finger ends** when it doesn't lift:

| | |
| --- | --- |
| The component is gone (235) | The finger is for nobody until it comes down anew, and nothing is held. What is gone tells nobody anything: no value, and not that a spring goes back. Only what began has its end, a note, a touch or a hold (118). What waited is done to nobody. Where the app has the state in its own hands, what it said last is in that. `a_control_that_goes_under_a_finger` |
| The system takes it (236), or something covers, hides or disables the component (102) | A value stays what it was then, what waited counts, a spring goes back and says so, and what is decided only at the end isn't done. `a_finger_that_is_taken_away` |

Do the first of these after the platform has finished what it was in the middle of, such as a layout: telling an app in there ended one.

**Units** (259): `tempo_unit` of a `transport` and `level_unit` of a `mixer_strip` are what stands after the number, as the app gives it, and what others get. Empty is none, and null the kit's own: bpm, which is a word, and dB. They change what is written and nothing else. Everything else that has a value of any kind has a `unit`, and what is always percent, degrees or milliseconds says that itself. The page `units`.

## Without a dial, and in a part of a page

**`dial: "none"` of a stage** is for a phone or a mouse (201). A touch still gives the focus and holds, for a screen reader and for keys, and nothing shows that. The first key shows it, from where the last touch was, and the next touch hides it. What letters go into shows that it has the focus in any case (239): every field but a gradient, which only takes what is pasted. `a_field_where_nothing_turns`. A gallery of one skin with and without it has to look the same after a drag. And **nothing waits for a dial** (202): the first tap on a stop of a gradient opens its colour, `back` closes what is open in one go, a tiny screen can be touched.

**A pointer that is a mouse** leaves no mark after a drag, with a dial as well (211): what it did is seen, and whoever turns the dial after that sees where it goes on. A click leaves it, as it chose what the dial is for. What is held is held.

**`part_of_page`** is for one control on a stage of its own in a page of something else (210). A stage that is lower than 128 is a tiny screen otherwise, with a tiny screen's fonts and sizes. This one has the sizes of the screen that its page is on, which is the window where there are windows (249): the platform takes them from there, and the stage's own width and height only say how much room there is. It isn't round. `parts_of_pages` in `metrics.json` has the numbers.

**The frame of the focus is never cut** (212). It lies around a component, 4 beyond it. Where less room is left between the component and the edge of its stage it is drawn as far in as it has to be, on all four sides, so that none is missing and it stays even. **With two colours** white on a white edge is nothing. So there it lies inside of the edge, on a dark line of its own (243).

**A value is never cut** (286) where all of it can't be reached, and the name gives way first: `row` in the `rules` of `metrics.json`. The letters after which it may go on in the next line are `signs` there (302). A host that is longer than its field is cut there, as the dial goes through all of it.

**What takes a finger is as large as the smallest control** (287), however small it is drawn: `finger` in the same `rules`.

**Every size is whole** (248): each is rounded to a pixel, or to what the platform counts in, before anything is worked out from it. So a column on a screen of 390 is 354, with a pad of 18, and not 353.18. A platform that lays things out in fractions rounds the sizes, and not only what comes of them. **A control's height is rounded down** once the skin's density is in it (302): `control` in the `rules` of `metrics.json`. Two cases of `fits.json` find that.

## In somebody else's scene

A device can draw one of our components in a scene that has more in it, a dial that the scene goes by, and an engine that says what is selected. It needs three things of the kit for that, and none of them is a function.

**`lets_through`** of a `dial`, a `radial` and a `card_hand` (254): a finger that comes down where nothing of it is, isn't for it but for what is behind. Of a dial its ring is there, from 0.68 of its half to its edge and no further, all the way around and also where it is open: a finger that just misses it, in a corner of its box, is for what is behind; an endless one is a knob, so all of its circle is. Of the others it is their items and their cards. What a finger began on stays with it, wherever it goes. If nothing else is behind, it is a tap beside all controls. The dial and others don't notice. All other components fill their box. `only_where_it_is_drawn`.

**`marked_part`** and `marked_part_held` of the ten that are `together` and of an `xy_field` (256): this part has the mark of the dial, by the name that `shown_as.json` and `disabled_parts` have for it, and of an `xy_field` the id of a target. `set_marked_part(part, held)` says both.

- **It is only drawn.** The stage's own focus and what that holds stay, no value is another, nobody is told, and others can't notice it. It is drawn on every stage, also on one without a dial and one whose dial only turns. While a part is marked the component draws no other mark. Empty, or a name that it hasn't, takes it away. A part that is dim can have it, too.
- **It goes by the part and not by a place of the dial**, as one place can be for two. For `x` and `y` it lies around the line that each goes along, for `on` around the pad and for `amount` around its bar. Of everything else it is where the dial's own mark for that part is. The two ways of a square of colours are as `x` and `y`. A title that says the value of what the dial is on, as that of an envelope, says that of this part.
- An app that draws its `pad` with an `xy_field` gives the targets the ids `x` and `y`, and then has the same names in both.
- An agent can't say it: a person goes by that mark when they press. `agents` of an option in `components.json` is false for what isn't in A2UI's catalog.

`a_part_that_somebody_else_marks`, `marked_and_turned`.

**What is written twice.** The device writes the label of what is `together` where the component doesn't (177), and the value of what is selected unless `writes` says that the component does. A ring of a `color_picker` writes the name in its middle only if it is there as a whole, in one line or two (257), so nobody can count on it: a device that writes the name itself gives it `empty_middle`.

**Which round the kit is of, and how many items a list may have** (255), an app reads from the kit and never writes down itself: it is what a device tells an engine, as `arxenal` and `items`. In C++ that is `CATALOGUE_VERSION`, from which the `v` of all files is written, and `CardHand::MOST` and the like. A platform makes both from the files here when it makes the rest.

## A value, none, and what nobody knows

Three things can be so in a field, and no two of them are the same (290 to 294). Each of the 19 fields for a typed value has all three, by the same words:

| | A value | None | Nobody knows |
| --- | --- | --- | --- |
| `value` | The text, or the number | The empty text, **also where it is a number otherwise** | Null |
| Methods | `known()` | `known()`, `is_empty()` | Neither |
| In the box | The value | Hyphens in each part, or the prompt | `--`, as one place |
| Across from its label | What follows from it | "None", if `allow_empty` says that there may be none | "Not known" |
| To others | "Day: 2026-12-28". One that is a range has its number | "Day: not set". A range has null for its `value`, and "not set" in `says` | "Day: not known". A range has null and no `says`, and so has each part |
| `why_not` | What is wrong with it | `required`, if there has to be something | `not_known`, always |
| A dial and `nudge` | One step on | A hand begins with what the field begins with. `nudge` of a range that is null does nothing | Nothing: nobody knows what one more would be |
| What is given over | It | `""` | Nothing. It isn't valid, so neither Enter nor going elsewhere tells anybody |

**`allow_empty` is the one word for whether there may be none** (290), and what an engine's `limits.empty` becomes. `date_field`, `date_range`, `ipv4_field` and `host_field` had it. `required` stays, as the mark that a form shows and that others hear: with it there may be none on the way, and that isn't valid. If somebody says both, `required` counts.

- `text_field`, `secret_field`, `search_field`, `code_field` and `unseen_field` could always be empty. With `allow_empty` null, which is the default, they are as they were: empty is valid unless it is `required`, and there is no place for it. False is "there has to be something", and true gives them the place.
- `tag_field` and `gradient_field` haven't got it: no tags are none, by `required`, and a gradient always has two colours. Neither can be unknown: `set_unknown()` does nothing there, and `clear()` takes tags away (312). `alpha_slider` and `scale_chooser` always show something. `color_well`, `date_picker` and `calendar` have it since the eighteenth round: see below.
- **`valid` in a callback is what `is_valid()` says** (316), so it is true for none where there may be none.
- **The reason for the empty text is `required`, everywhere** (317), also in the arithmetic for colours.

**A place of its own says none, at once** (291, 292), and it is the same in every field. It comes after the last part, at the right end of the box, with a cross, `none` in the `rules` of `metrics.json`. A turn comes to it like to a part. A press or a tap there holds nothing: there is none, `on_change` and `on_done` are told, and the dial is on the first part, so the next press begins a value. While there is none the place isn't there, and its room stays. Not a step before the first value: a value of several parts has no first one, and who turns past the end of one part doesn't mean to lose all of it. A platform's own screen reader gets it as a button, called by `label_and_part` with `none`: "Port, None".

**Nobody is taken to that place, or to the eye of a secret** (310). Both come after the letters, so their number is another one with each letter more or less. Remember which of the three the dial is on: a part of the value, the eye, or none. With fewer letters it is on the last part. Who is on the eye or on the place for none stays on it, and is on the last part if it goes. `nobody_is_taken_to_none`, `none_goes_and_comes_back`.

**Who says a part of a date that there isn't** says what that part is to be, and the others are those of `today` (314). `a_part_said_into_an_empty_date`.

**What sets one that nobody knows** is what says all of a value or begins one: the app, others with a text or a number, a letter on a keyboard, which begins as an empty field does, and the place for none, if there may be none.

`cases/none.json` has all of it for each field. `places` is how many the dial has at the start. `none_by_the_dial`, `none_by_a_finger`, `none_said_by_others`, `a_field_that_nobody_knows`, `an_app_that_wont_have_none`.

### Three pickers

`color_well`, `date_picker` and `calendar` have the same three, by the same words (319, 320). Where there may not be none the empty text is as nothing said, and there is no `required`: who needs a value that is still missing draws the field.

| | `color_well` | `date_picker` | `calendar` |
| --- | --- | --- | --- |
| None is said at | The end of the row, 48 wide as in a field | A row below the wheels, 48 high, with a cross and the word `none` | The last five places of the sixth week, where no day ever is, with the same |
| The dial has | A place after its own | The place `<id>-none` after the wheels | The place `<id>-none` after the days |
| None looks like | An empty swatch | `--` on each wheel. `none` across from the label, or below without one | The month of `today` without a chosen day, and `none` where the place was |
| Nobody knows it | An empty swatch with `--` in it | `--` on each wheel, and `not_known` across from the label | The same month, with `not_known` in place of the weekdays, and no arrows |
| A hand begins with | Black | `today`, as far as `first` and `last` let it | The same |
| Others hear | "Lamp: not set", "Lamp: not known" | The same, and no option of a wheel is selected | The same after the label of the list, and no day is chosen |

- After that press the dial is on the first place that there is: the well, the first wheel, the days. `on_change` and `on_done` are told.
- **Unknown, a step does nothing**, on a wheel, among the days and by the arrows, and `move` is `no_effect`. A tap on a day, an item by its id and `focus` on a day say which one, and set it. A finger can't pull a wheel that nobody knows.
- **Opening the picker of a well sets nothing.** It shows black, as a `color_picker` can't show none, and the first thing that is set there counts, also if that is black.
- Others say none with `set` and the empty text, also to a calendar.

`a_well_without_a_color`, `a_day_on_wheels_that_can_be_none`, `a_month_without_a_day`, `pickers_that_nobody_knows`. The pages `picked_or_none` and `picked_or_unknown`.

**A calendar has `first` and `last`** (322): `a_calendar_with_a_first_and_a_last_day`. **The years of a `date_picker` go by the same two, and never by the value** (321).

## A length of time in steps

`step` of a `duration_field` (323), in seconds: 1, 2, 3, 4, 5, 6, 10, 12, 15, 20 or 30, or so many minutes. Any other is 1.

- The last part goes by it: with 300 the minutes are 0, 5 and so on to 55, and around. The others go by one. From between two steps a turn goes to the next one that way.
- With whole minutes there is no part for seconds, and `1:30` is an hour and a half. `seconds: false` is as a step of 60.
- A length between two steps is shown, and won't do: `between_steps`. A person may be typing. Others get `step` with the range of that part, and `set` between two is `bad_args`.

`a_length_of_time_in_steps`.

## A time of a day

`time_field` takes one as one typed value (295, 296), beside `time_picker`, which has it as wheels and is several controls.

- **Seconds never come or go.** `06:45` and `06:45:00` are two values. A value with seconds has a part for them, whatever `step` says, and one without has none; neither a hand nor a paste changes that. `step` says it while there is no value: 60 is without, and 1 is with. With 1 a time without seconds isn't a time, as the field would have to make them up.
- **`first` and `last` are of one day.** One before is `too_early`, one after `too_late`, and it stays in the field as somebody may be on the way. With `first` after `last` no time will do: a night from 22:00 to 06:00 isn't one time, and is two fields, one for each end.
- `not_a_time` is the reason for all that is no time: `24:00`, `noon`, one with seconds where there are none, and the other way round.
- **`twelve` is the person's**, and nothing that an app may ask for. Hours are 12, 1 to 11, and AM or PM is a part after all others, in the words `am` and `pm`. Who hears that part gets `part_half` for its name (311): "Wake, AM or PM". An A or a P on a keyboard says it from any part, or the letter that begins only one of the two words. What is given back is `18:45` all the same, and so are the hours that others get.

## What is kept elsewhere

`unseen_field` is for a text that is kept elsewhere and never comes to the screen (297): a search that isn't for keeping, or something that only its app has. It isn't an option of `text_field`, as nearly every option and method of that one says or takes the value, and with a switch for this each would mean something else, and a platform could tell the value by mistake. It is no `secret_field` either: that one has what is typed and hides it, and this one hasn't got it.

| | `secret_field` | `unseen_field` |
| --- | --- | --- |
| What is there | Dots, one for each letter | The word "Entered", `entered` in `words.json` |
| At the end of the box | An eye, which is a place for the dial | A lock, which is only drawn |
| What is typed | Dots, or what the eye shows | Can be read while it is there |
| A letter that is typed | Goes in where the caret is | Begins a new text. What is there is replaced, never edited |
| Others hear | "Password: set" | "Search: Entered", and "Search: not set" for none |

1. **The app says `entered` and a `mark`.** The mark is any text that is another each time that the value is set, also to the same. It is in no word, no document and no picture, on any platform: it only goes back to the app.
2. **What is typed is `value`**, and only that. `on_change` tells it letter by letter, for who keeps it. It is told to nobody else, and others can't set it.
3. **`on_done` has the new text, and `from`**, the mark of the one that was there when somebody began (298, 299). None is the empty text, with `from` as well. With nothing typed Enter gives nothing: what is there stays.
4. **What was typed stays after that**, as the app may refuse it. Once it has it the app says so: `value` empty, `entered` true and the new mark, or `was_taken(mark)` for all three.
5. **If the mark is another one than when somebody began**, "There is another one by now" stands below the box, `another_by_now` in `reasons.json`, until what was typed is gone. `another()` says it. While nothing is typed there is nothing to say: the word is as true as before.
6. **The same press after a refusal counts for the one that the app said since** (226): the first `from` is what they began with, and the next one what they have been told of. No time is in it.

`cases/unseen_field.json` has marks, texts and Enter in turn, with whether it says `another` after each and the `from` of each `on_done`. `something_that_never_comes_here`, `another_one_by_now`, `none_in_place_of_what_is_kept`.

## A value that nobody knows

`value` of `fader`, `dial`, `slider`, `number` and `stepper`, `level` of `mixer_strip` and `on` of `toggle` can be null (133, 151), such as that of a machine that hasn't answered yet. That is not 0 and not off, and neither is a first value that isn't a number (147). `a_value_that_nobody_knows` and `what_else_nobody_knows` have all of it:

- It shows as `--`, with nothing lit and no cap or thumb. In words it is `not_known`.
- It stays a range, and its `value` in the document is null, and `at` too. It has no `says`. A toggle stays one, and its `on` isn't in the document.
- **What says where to sets it:** others, a finger on its way, `reset()`, and a flip with `on`. **What only says one step more, or the other way than it is, does nothing:** a turn, a nudge, a plus and a minus, and a press on a toggle. A nudge is `no_effect`.
- A stepper can still be shown in another unit. Its `on_change` gets null and the unit then.
- A control in the hand takes hold at once, whatever `takes_hold` says. What it sets is told also if it is the lowest value.
- One that springs doesn't go back while nobody has set it.

## Lines, holes and readings

- **Null in a chart is a hole** (140): nobody knew the value then. No line goes through it, it is in no scale, and nothing is drawn there. A value alone between two holes is a dot. `pieces` in `cases/series.json` has what a line is drawn through.
- **A hole is a point as any other** (141): the dial goes to it, and it says `not_known`. Of all of them `reads()` counts those that are known, and beside them the holes, `points_unknown`. If the last one is a hole then `not_known` stands for the last value. With only holes it is `not_known`, and without any points `no_points`. `a_chart_with_holes`.
- **Several lines** (142) have a name each, which stands below with a piece of the line, and with the value at the point that the chart is on. `strokes` says how they are drawn, and the colours are those of a donut, in the same order. To others it is one list of points, and each has the value of every line: `several_lines_in_a_chart`.
- **What hardly changes looks so** (153), if somebody says the smallest step of the values, `least_step`: a line never spans less than ten of these, around the middle of what is known. 21.0 to 21.1 in steps of 0.1 is drawn between 0.45 and 0.55 of the height, and 15 to 25 fills it. Without that option all is as before, and it is never guessed. `spans` has it. For a chart with a scale beside it take the two
  ends of the span as if they were values, and make the scale of that.
- **A `reading`** (143) is a value to look at, as xlinx has it: `value`, a number, a text or null, and `unit`. It is offered to others, who can do nothing with it, and the dial passes it by. Its `past` is only drawn and read out, and isn't in the document: xlinx's engine keeps one itself. Where not all fit the newest are drawn, and none are left out in between: `newest`.

**When to take which:** a `reading` for a value in a list of them, and wherever others are to get it. The component of a sensor if there is one, as it knows its units, its zones and its picture. A `stat` for one large number, a `gauge` for one on a scale. They all stay as they were, and offer nothing.

**Words that go by** (144): a `marquee` moves only while its words are too long for their place, and stands still if the system or the skin wants less motion, or the app says so. Then the words are cut with an ellipsis. Who doesn't see them hears all of them, once, and never a part. Where they are follows from a clock that is given, `gone_by` in `cases/motion.json`, and nothing else follows from that.

## What is played, and what keeps time

- **A note goes straight to the app** (84), by a callback, when it begins and when it ends. It is no affordance and no operation, as a document has what is so and not what happened. Each note that began ends exactly once, and as the note that it was: also if the octave is another by then, or the keys were disabled, hidden or taken away. If the component itself is deleted, the end is told right after that, and not in the middle of it (118): `keys_that_are_taken_away`.
- **Nothing in the kit keeps time** (85). `playhead`, `position`, the levels of a meter, its peaks and its marks for too loud are what the app said last. To tap a tempo, the caller says when each tap was. A test hands in the moments, and never sleeps.
- **What only asks shows only what the app says** (91): the clips of a `clip_grid`, and `on_clear` of a `stereo_meter`.

## Fingers, and how hard they press

`mpe_keys` and `xyz_surface` take any number of fingers (125, 127): each has the platform's own number until it is gone, where it is from 0 to 1, to the right and up, and its pressure **if the hardware has one**. Many screens don't, and some report a constant, such as 0.5 of a mouse on the web. Then it is null, and that isn't 0. Only the platform can know that, so it decides. A finger that the
system takes away, for a gesture of its own, has ended. LVGL has one finger and no pressure, so there it is `-1`, and the dial is `-2`.

Work the bend out with `fingers` in `music.json` as it says, from where the finger came down. Don't smooth it.

## Playing cards

A code is `QH`, `10S`, `JOKER` or `JOKER-RED`, in any language, and `card_name` in `words.json` says it. **One that lies face down is a card also without a code** (205), as whoever passes a hand on takes that away: it has its back and is `card_down`, on every skin. Without a code and face up, or with one that nothing has, it is a place for a card, and so is a pile with none. Draw the signs at the places in `cards.json`, and those of the lower half, and the lower corner, turned around. **A 6 and a 9 are told apart by that alone**, so look at every rank. Suits are told by their shapes. Which card lies face down is in no document, no word and no id, and a platform
that puts it into its own tree of the page, such as an attribute, has told it as well.

**An id that goes along with a card tells where it went** (135). So cards without ids of the app's keep the kit's as long as they lie in their order. Look at those that lie face down now or did before: if any two of them have changed places, all of them get new ids, and what was picked among them isn't any more. Those that lie face up before and after keep theirs wherever they go. `a_hand_that_is_shuffled`. An app that gives ids has to do that itself.

`shuffled` holds a platform to the same shuffle for the same seed: whole numbers of 32 bits without a sign.

## Cases of music and shapes

`music.json`: `published` beside a result is what a table elsewhere has, which the result was held to. `scaled` takes 32 bits without a sign, so a platform whose whole numbers have a sign needs wider ones. `taps`: each list begins anew. `notes` has the names for both conventions: MIDI's note 60 is C3 with `middle_c` as `c3`, which is the default, and C4 with
the other one.

`boards` has where keys lie, for `keys`, `note_lanes` and `mpe_keys` alike, so that what falls is over its key. `mpe` has the zones, the bytes, which channel a note gets, and what a finger makes of a bend and a slide. Its zones are the examples of the MIDI Association's own document. Table 4 there calls 8363 a quarter tone; by its own formula it is a semitone at 48, and that is how it is here.

`shapes.json`: `spans` is where each stage of an envelope is drawn, in shares of the picture. `columns` is what is drawn of a buffer, the lowest and the highest in each. `bends` is the curve of a stage.

## Ranges with a scale, and `cases/scales.json`

A filter goes from 20 Hz to 20 kHz, and even steps can't be used by hand there. So a range can have a scale. Then it has a whole number of `steps`, and is `at` one of them, from 0 to `steps`. **That number says where it is, and no float does.** Drawing goes by `at / steps`, a dial and a `nudge` by k go to `at + k`, held between 0 and
`steps`, and the `value` is that of the step then, in its real unit. It has no `step`. This is how xlinx's protocol says it, too.

**What somebody sends or an app says is taken as it is, also between two steps** (112): 440 Hz stays 440 Hz, `at` is the nearest step, and the next turn goes on from there. So a platform keeps the value, and works out `at`. The same goes for a default. `a_value_between_two_steps`.

**A mark by its value is on the nearest step, and that step has this very value** in place of the one that the scale gives: with a mark at 1000 Hz it is 1000 and not 990.9. The first and the last step are always `min` and `max`.

| `scale` | |
| --- | --- |
| `"even"` | As far from one value to the next everywhere |
| `"log"` | Ten times as much is as far everywhere. Only with `min` above 0 |
| `[{"at": 0, "value": -60}, {"at": 0.8, "value": 0}, {"at": 1, "value": 6}]` | Straight between these. `at` is a share of the way, the first exactly 0 and the last exactly 1. They rise in both, and the first and the last value are `min` and `max` |

If nobody says how many steps there are it is 200. `value_at(scale, steps, at)` and `at_of(scale, steps, value)` are all it takes:

- share = at / steps. even: min + (max - min) * share. log: min * (max / min) ^ share. Points: straight between the two around it.
- The other way: the share of a value, times `steps`, to the nearest whole number. **In the middle it is the lower one.** Work it out as ceil(share * steps - 0.5 - 0.00001). The last bit is there as the middle often is a number that nobody can write exactly. What is beyond an end is that end.
- **What is written** is as exact as it takes to tell it from the next step, or from the one before at the end (112). With `apart` as the distance of the two, it has ceil(-log10(apart)) digits after the point, at least 0 and at most 6, and then no zeros at its end. It is rounded as everything is (69). So a cutoff has 20.7 Hz, 8148 Hz and 1000 Hz. The option `step`
  says nothing there.

**To hold a program to it that isn't one of the kit's platforms**, read `cases/scales.json` and nothing else of this directory:

1. For each of `scales`, and in it for each of `ways`: `value_at` of every step from 0 to `steps` is as there, to `tolerance` times the larger one of |min| and |max|. `at_of` of that value is that step again, exactly.
2. `at_of.values`: each value gives that step, exactly, for `at_of.steps` steps. Those with `tie` are in the middle between two.
3. `nudged.from`: so many steps `by` from `at`, at both ends as well.
4. `written`, if the program writes values itself, each with `unit`. Otherwise leave it out.
5. `not_a_scale` has what can't be one. The kit takes an even scale in its place; a program that is given it by somebody else may as well refuse it.
6. `steps_if_nobody_says` and `tie` are what the texts above say, so that a test fails if that changes.

Numbers are in seven to nine digits: read them as doubles. **Marks** are `{at, word}` on a range with a scale and `{value, word}` on one without. An app may give a value in place of `at`, and the kit finds its step.

## Marks

A dial that is held stops on a mark (71). In `ranges.json`, `turned` has it, and this is all there is to it: remember in which direction the dial came to the mark, and drop the next step in that direction. Forget it with that step, with any step back, when another value comes from somewhere else, and when the dial lets go. If a
turn has several steps, go through them one by one. A slider from -2 with a mark at 0 goes to -1, 0, 0, 1, whether that were four turns or one.

A mark that lies between two steps goes to the nearest one. On a scale the step then has the value of the mark (112).

**A value on a step is exactly the number that somebody would write for it** (108), without a scale as well. Don't add steps up, and don't make it from two sums: count whole steps, from 0 where 0 is on one, and multiply once. -2 and twenty steps of 0.1 are 0, and not 2.98e-08.

## A component of an app's own

What an app draws itself has to be able to be one of the kit's to the stage: reached by the dial, and known to others (79). A platform exports what that takes, under names of its own, and has one such component in its tests. This is the contract:

1. **It is on a stage and has an id.** Given, or made from its label; the stage makes it differ from others. What it adds for its parts it says beforehand.
2. **Places for the dial**: how many, where each is for the mark and for a finger, and what a press on one does. If it has a value: that a press holds it, and what a turn does then. What is held lets go when the stage says so.
3. **What it is to others**: a list of affordances with `id`, `label`, `kind` and state, asked for anew each time, and one function that does an operation and answers with a result. It refuses what makes no sense and changes nothing then. The registry checks before: the key, whether it is disabled, and numbers that aren't any.
4. **What it says when something changes**: once to be drawn again, and once to the registry. The callback to the app comes last, as that may take the component away.
5. **It never decides by time or by a number in a row.** An id says which part is meant. If it has to be held for a while it goes by the two moments of the press (103).
6. **It asks after each call into the app, or into the stage, whether it is still there** and can be used, and does nothing more if not (101). A drag that is taken from it comes to it as cancelled (102).
7. **Disabled, hidden, in something that is one of these (148), and with another skin**, it does as all do: the first two are the stage's, and colours and sizes come from the theme.

In C++ that is a class made from `Component`: `lvgl/README.md` has it, with an example. Web's `define` and `Control`, and what Swift and Android have in their place, need to be public.

## Cases of components

`valid` and `invalid` are given as a text. One that is invalid is refused, changes nothing, and has the reason `why`. `shown` says how a value looks. In `dial` the dial begins on the
first place of the component, with another control after it. `with` has the same with other options, besides those of the file. `says` is what follows from a value, under names that are methods or options of the component.

`holds`: the app says that this is in a field, where `before` was in it. It `has` that then, as far as it can show it, and if it won't do, the reason is `why`. A field for text shows any text. One of parts shows what its
parts can say, such as an address of the wrong kind, and otherwise keeps what it had. This is what a bound `value` does, and a starting one; `set_value()` and others are refused as `invalid` says. **What a field can't show at all** (305), such as note 100000 or a length of time below nothing, changes nothing when an app says it by `hold_value()`. Who says all options anew, as an agent does, has made another field then: it begins as without a value. So it is with a colour that no swatch has: none is chosen (315). `a_value_that_cant_be_shown`.

`asides`: the words across from its label, in English, with the dial on the place `on` or elsewhere, and made with `options` besides those of the file.

`typing`: what a real keyboard makes of a field, with the dial on the place `at`. For a platform that lets one type into them, and in fields for text for pasting only:

- A part is full once nothing more fits after what was typed: 26, 0 and 192 in an address, four digits in a group, one in a box of a code. Then the next one is held.
- A letter that doesn't fit after what was typed goes to the next part: 256 is 25 and 6. One that is nothing for any part is left out.
- A point, a colon, a hyphen, a slash or a space goes on to the next part, or to the prefix. Right after a part that was full by itself it does nothing, as that has happened already, and neither does it where nothing was
  typed yet.
- A year counts once it has four digits. Until then the field shows what was typed, and has the year it had. Taking away a year's digits changes nothing, and a day or a month that is emptied is 1.
- In `tag_field` typing goes to the last place, wherever the dial was. A comma adds what was typed, and so does a press. Backspace takes away the last letter of that, or else the last tag. What is pasted is added, all of it or none.
- What was typed since the dial came is also taken as a whole, if it has a `::` or a `/` in it: `fe80::1`, and a network of the other family.
- Backspace takes away the last letter that was typed here, or else empties the part: 0, or nothing in a box. If there is nothing left to take away it goes to the part before, which the next one empties. In a code it empties that at once.
- **A text that is pasted is taken whole or not at all,** without the spaces around it, wherever the dial is, and then the dial stays. If it isn't a value of the field nothing changes, nothing is called back, and the field says `why`:
  `refused()`, drawn across from the label like a reason for a wrong value. That goes away with whatever happens next in the field. What is in it is as good as before, so `is_valid()` doesn't change. Only spaces are nothing pasted.
- In a field for text (`text_field`, `secret_field`, `search_field`, `host_field`) what is pasted goes in where the caret is, and what the field would have in it then has to be a value: too long is refused, and not cut off. Then the caret is
  behind it. It is one change, so `on_change` is called once.

`colour.json`: `valid` texts with what they are and how they are written; `spaces`, a colour as HSV and HSL, to three digits; `from`, those parts as colours; `over`, what is seen of a colour on a ground; `ink_on`,
what to write with; `percent`, an alpha as a byte. `letters.json`: `says`, how a text falls into letters; `turned`, what a wheel gives; `found`, whether a search finds something.

`network_row.json`: for some options how many bars are lit, how many places it has for the dial, and what others get, or null.

`measures.json`: `quantities`, the units with their factors; `shown`, how a value is written in each; `rounded`, `among` and `changes`, what follows from a number, from zones and from samples; `ages`; and `zones`, the defaults of each component. `air.json`, `motion.json`, `places.json` and `clocks.json` say in the
schema what each list has. `gives` is what the kit works out, and `published` what somebody else says of the same, so that it is known to be right and not only the same everywhere.

**What is set is what would be made** (262). After any change of its options, and after whatever a person did, a component offers what one does that is made from the same options. An empty list is as one that is left out: an `envelope` without stages has the four of an ordinary one, and an `xyz_surface` without faders four of them. Say names and structure before what goes by them, such as the rows of a grid before its cells. **Of two records for the same pad or step the first counts** (260). **It is so with any other value as well** (285), also one beyond the ends: a choice that isn't there chooses none, and in a wheel, a carousel and a chart it is the nearest end, or the last. The best test is a program: for each component of the pages every option taken away and put back, each list emptied, each number, switch and choice set to others, also those that nobody had said, every operation done, and each time what is offered and what is drawn compared with a new one. It found nine faults in the original, and with other values and pictures faults in 29 components.

## What sensors say

Everything with `sensor` in its `also` shows what an app hands in. It never asks a sensor, a clock or a radio.

- **Not known** (57) is a state: null in the data, `--` in place of the number, no hand, bubble or mark on the picture, and `not_known` in words. Test it for each: a first version that shows 0 is wrong.
- **Units** (58, 69): what comes in is in the first unit. `written` in another it is rounded to its step first, and then has as many digits as the step. A change of pressure is written ten times as exact as the pressure: 0.003 inHg. Zones go by the value rounded in the first unit, but for a thermometer: there by the one that is written (70).
- **Zones** (59): `from` is in one and `to` isn't. What is beyond all of them belongs to the nearest. A `word` is looked up in `words.json`, and is the app's own words if there is none with that id. Words of sensors begin with a small letter there, and with a capital where they stand alone on the screen.
- **Buttons** (60): `<id>-zero` and the like are parts of the component. They are disabled with it.
- **Beside `reads()`** nothing is told to others. The defaults are of these: humidity of the U.S. Environmental Protection Agency on mould in homes, with words of the kit; carbon dioxide of the German environment agency, 2008, for the moment; particles of the World Health Organization, 2021, for the mean of 24 hours; the VOC index of
  Sensirion; light of Microsoft's table for light sensors; the UV index of the World Health Organization, 2002; the wind of the Beaufort scale in WMO-No. 8, chapter 5, 10 m above the ground; the change of pressure of the British Met Office, which gives no number for steady. All colours, and the battery's limits, are the kit's own.
- **Two notes** below a picture stand beside each other, or below each other if they don't fit.

## Surfaces of an agent

An agent can describe a page as messages of A2UI, with the components of our catalog or with those of A2UI's basic one. [a2ui/README.md](a2ui/README.md) is all that a platform needs to render them (154 to 172): what the specification says and where that was read, the rules, what an agent could do with it and what is done about that, and in which order to build it. `a2ui/renderer.json` has the tables: which callback changes
which option, what stands for each component of the basic catalog, the functions, the limits, and the words of each error. `a2ui/cases/` has 111 sequences of messages and of what a person does, 94 calls of functions, and 39 patterns with 41 that can't be read.

A platform that doesn't render them yet says so in its `missing.json`.

## Words

`words.json` has everything that the kit says itself, on the screen or to others, and `reasons.json` why a value won't do. What an app gives is the app's.

- The `id` stays. `words` are English, with a name in braces where a value goes: `Group {n} of {all}`. `values` lists the names. A translation may have them in another order.
- **Plurals:** `{n}` is what is counted. If `one` is there it is said for 1, and `words` for everything else, 0 too. That is English. Other languages have other forms, and which one a number takes is for the platform's own rules: string
  resources on Android, a String Catalog on Apple's systems, `Intl.PluralRules` on the web. A count can be something else than a number, such as `2^64`: then ask the rules about `for_many`, which is 100, and put the count itself into the words.
- `read_out` marks those that only somebody hears who doesn't see the screen. The kit in C++ says some of these in `reads()`.
- **What stands between two parts is a word, too.** Parts of one thing are put together with `joined` ("{before}, {after}"), from the first on, and those that are empty are left out: "Outside, 7°, +2" is `joined` of `joined` of the first two and the last. Sentences are put together
  with `sentences`, or with `sentences_after_a_mark` if the first ends with a `.`, `!`, `?` or `:` of its own: "Delete it? It is gone from everywhere". So no comma and no full stop is in a platform's code.
- `filled_in` has what comes of a few, also with braces in what is put in.
- Options with a word as their default (`hint` of select, `placeholder` of search_field) have the English one in `components.json`. Left out by an app, it is that of `words.json` in its language.
- **The name of a field is its label, or else the word for its kind** (284): Text, Password, Search, Address and so on, which are in `words.json`. What it holds comes after that, "Room: Attic". What it shows while there is nothing in it is no name and no value, and a value alone is no name. A field of the system that a platform puts into its own is called the same: many systems take a prompt for a name, or leave the name out once there is a prompt. `a_field_with_a_prompt_has_a_name` has what others get. What a screen reader gets each platform checks in its own way.
- **A prompt is heard as a hint** (307): after the name and the value, only while there is nothing in the field, and as what the platform has for that. Others in a document don't get it, as it says nothing of the field.
- **The line above the kit's own keyboard is called what its field is called** (306): by its label, or by the word for its kind, "Host: nas". `the_line_above_the_keys`.
- **What has no label** (114) is called `button`, `switch`, `value` or `choices` to others, by its kind. Where a platform names a whole that is several things to others, such as a transport, weekdays or a calendar, it takes the label that the app gives, and else that of its first part, or one of these four.
- **From left to right** (113): words follow their script, and nothing else is ever mirrored. A platform sets its stage to run from left to right, whatever the page or the app around it does.
- The ranks on a card are words (`rank_short_ace`, `rank_short_jack` and so on), so a German one can have a B, a D and a K.
- The names of services at a port (`port_field.json`) aren't in there: they are names. `parts` in `components.json` say which word their label is, and in `with` what goes into it: a text, or another word as `{"word": "part_red"}`.
