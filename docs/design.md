# The kit everywhere, and what it still lacks

Written on 2026-12-28. What was wanted: more components for LVGL, such as IPv4 and IPv6 addresses, subnet masks and CIDRs, a very
complete set of them, and a counterpart of each on the web, Android and Swift.

State: this is the design from before the work, and says what was so then. The kit was still `sdk/kit` in another repository.

## What there is

`sdk/kit` has 55 components for LVGL 9 in C++17, six skins, a dial that moves a focus and holds a value, and a registry
that says what is on the screen as an xlinx affordance document. It has no counterpart anywhere else: the web UI and the
Apple apps of xlinx draw devices and scenes, not these components.

## What a counterpart is

The same component on another platform is the same in five ways, and free in the rest:

1. **Its name and its options.** `slider` with `label`, `value`, `min`, `max`, `step`, `unit`, in each platform's own
   spelling (`on_change` in C++, `onChange` in TypeScript and Kotlin, a closure in Swift).
2. **What it means.** The same kind of affordance (action, toggle, range, list, reading), the same id from the same
   label, the same operations. A page built from the same options gives the same affordance document on all four.
3. **How a dial uses it.** Turning moves the focus, a press uses or holds, turning changes what is held. On platforms with
   a keyboard, the arrows and Return are the dial. This is what makes them usable with one switch or one knob.
4. **Its skins.** The six skins are data: colours by role, corners, strokes, density, motion. All platforms read the same
   values.
5. **What it accepts.** For a field with rules (an address, a mask), the same texts are valid and the same ones are not.

How it is drawn inside is each platform's own: LVGL draws by hand, the web uses elements and CSS, SwiftUI and Compose use
their own views. A component should look at home on its platform and be recognisably the same thing.

## The catalogue holds them to it

`sdk/kit/catalogue/` is the contract, and the only place where a component is described once:

| File | What |
|---|---|
| `components.json` | Every component: `name`, `group`, `since`, its options (`name`, `type`, `default`, one sentence), what it `is` as an affordance, how the dial uses it (`stops`, `holds`), and its methods |
| `skins.json` | The six skins as values, written from `theme.cpp` by a small program, never by hand |
| `cases/*.json` | For components with rules: inputs and what comes of them. `ipv4.json` has texts and whether each is valid, steps of the dial and the value after them |
| `pages/*.json` | A few whole pages as options, and the affordance document that each must give |
| `catalogue.schema.json` | What the files above may contain |

Each platform has one test that reads the catalogue: every component in it exists there with those options, every case
gives that result, every page gives that document. A component that one platform lacks is listed in that platform's
`missing.json` with a reason, so the gap is written down and the test still passes; an empty `missing.json` is the goal.

## Each component is also an A2UI component

Each component also gets the metadata for A2UI. A2UI lets an agent describe a screen as data, built from
a catalog of components that the client says it has. Its 1.0 format has a schema for such a catalog
(`catalog_definition.json`: components and functions, each with a JSON Schema for its properties), and xlinx's A2UI
bridge already reads Google's basic one.

- `catalogue/a2ui/arxenal.catalog.json` is written by a program from `components.json`, never by hand: one A2UI component
  for each of ours, its options as properties, what an agent may bind to data, and which events it sends (`on_change`
  becomes an action). It is checked against A2UI's own schema in the tests.
- `catalogue/a2ui/basic.json` says which of ours stands for which component of A2UI's basic catalog (Button, Slider,
  TextField, CheckBox, and so on), so an agent that only knows the basic one still gets our components.
- Each platform's kit gets a small renderer that takes an A2UI surface and builds it from its own components. The web
  one comes first, as the libraries for it exist. On LVGL it is what lets an agent put a card on a round screen.
- What xlinx's rule says about agents holds here too: a component that changes something says so, and a text that
  has to be read before a yes is a `read_first`, whatever agent wrote the card.

## Where each lives

Decided later the same day: the kit lives in a repository of its own, and covers the web, iOS, Android and Linux. LVGL is a
target for Windows, too.

The project that it began in takes it from there as any other would. The first two steps of the work below began under
`sdk/kit`, and move over with their history (`git subtree split`) once they are done. Until it has a name, the repository is
called `kit`.

| Platform | Where in the new repository | With |
|---|---|---|
| LVGL | `lvgl/` | C++17 and LVGL 9, as now. This is the answer for microcontrollers, **Linux and Windows**: LVGL has its own drivers for SDL, Wayland, X11, the Linux framebuffer and DRM, and for Windows. `lvgl/desktop/` gets a small program that opens the demo of all components in a window, so that both are built and seen, not assumed |
| Web | `web/` | TypeScript and React, no other dependency; CSS variables for skins. Runs in any browser, so on Linux and Windows too |
| Apple | `swift/` | a Swift package, SwiftUI, for iOS, iPadOS, macOS, watchOS and visionOS |
| Android | `android/` | Kotlin and Jetpack Compose. **Waits** for Java and the Android SDK |
| All | `catalogue/` | the contract below |

What can be checked on a Mac: LVGL through SDL (the same code that runs on Linux), the web, and Apple. Linux and
Windows builds of `lvgl/desktop` need a CI runner of each kind to be proven; until one has built them they are "should
work", and the README says so.

## New components

The fifth round (`catalogue/next`) added what sensors say, which isn't in the lists below, and the rest of them but `marquee`: decision 68 in `catalogue-round-2.md`.

State after the catalogue's fourth round, 2026-12-28: all that is asked for under "Network", "Colour", "Text and codes" and "For what can't be undone" is built, and of the others what `catalogue/components.json` has with `since: 4`. What isn't is listed at the end of
`catalogue-round-2.md`, with the names that became others.

Asked for, and what I'd add. All of them work with a dial alone: a field is a row of parts, turning moves between the
parts, a press holds one, turning changes it.

**Network** (`network.hpp`)

| Component | What |
|---|---|
| `ipv4_field` | Four parts of 0 to 255. Options: `value`, `allow_empty`, and what kind is wanted (any, a host's, private only) |
| `ipv6_field` | Eight groups of four hex digits, shown shortened (`::`) when not held |
| `prefix_field` | A prefix length, 0 to 32 or 0 to 128, shown as `/24` and as the mask it stands for |
| `mask_field` | A subnet mask that can only be a valid one: turning goes through the 33 that exist |
| `cidr_field` | An address with its prefix, `192.168.1.0/24`. Says the network, the first and last host and how many there are |
| `port_field` | 1 to 65535, with the names of well-known ones if wanted |
| `mac_field` | Six bytes in hex, with either separator |
| `host_field` | A host name or an address, checked as either |
| `signal` | Bars for the strength of a connection, from dBm or a share |
| `network_row` | A Wi-Fi network in a list: name, bars, lock, whether it is the one in use |

**Colour** (`colour.hpp`). Asked for: colour pickers, and fields for a colour in hex with an alpha channel. The
picker that is there sets a hue and how light it is, for a lamp: no saturation, no alpha, no way to type a colour.

| Component | What |
|---|---|
| `color_field` | A colour as text: `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, with a swatch of it over a chequered ground so that the alpha shows. By dial each hex digit is a part, as in the address fields. An option says whether alpha is wanted |
| `color_picker` (grown) | Gains saturation, an optional alpha, and a choice of how it is laid out: the ring that is there, a square of saturation and value with a hue bar, or three sliders. The lamp's two-value form stays the default, so nothing that uses it changes |
| `alpha_slider` | A track from clear to the colour, over the chequered ground |
| `channels` | Sliders for a colour's parts, as RGB, HSV or HSL, each with its number |
| `swatches` | A few colours to choose from, and the last ones that were used |
| `color_well` | A small swatch in a row that opens a picker in a sheet: what a settings page uses |
| `gradient_field` | Two or more colours along a line, each stop movable. After the others |

The arithmetic (parsing and writing the texts, RGB to HSV and HSL and back, mixing over a ground for the swatch) goes
into `kit::colour` without LVGL, as `kit::net` did, with a case file that every platform is held to: the same text
gives the same colour everywhere, and a round trip changes nothing.

**Text and codes** (`entry.hpp`). The kit says today that it has no text input beyond the keypad. That is its largest gap.

| Component | What |
|---|---|
| `text_field` | One line of text. By touch a keyboard, by dial a wheel of characters for the place that is held |
| `keyboard` | Letters, numbers and signs on the screen, in layouts that a round screen can hold |
| `secret_field` | A password: hidden, with "show" |
| `code_field` | Boxes for a code of n digits, such as a pairing code |
| `search_field` | A text field that narrows a list as it is typed |
| `hex_field` | Bytes in hex, of a set length: keys, colours, addresses |

**Dates and time** (`pickers.hpp`)

| Component | What |
|---|---|
| `date_picker` | Day, month and year as wheels; the calendar that is there stays for a month's view |
| `duration_picker` | Hours, minutes and seconds |
| `date_range` | From and until |
| `weekdays` | Which days of the week |
| `countdown` | A ring that runs down, with its time |
| `clock` | A face with hands, or digits |

**Values** (`values.hpp`, `display.hpp`)

| Component | What |
|---|---|
| `stepper` | Minus and plus beside a value, for whoever can't hold |
| `level` | A meter that moves by itself: sound, load |
| `battery` | Charge, and whether it is charging |
| `pad` | Two values at once on a square: a position, pan and tilt |
| `compass` | A heading |
| `bar_chart`, `line_chart`, `donut` | Small charts from a list of numbers |
| `usage_bar` | One bar in parts: what fills a disk |
| `unit_field` | A number with a unit that can be changed (°C and °F, m and ft), which converts |

**Showing things** (`display.hpp`)

| Component | What |
|---|---|
| `qr_code` | For pairing and addresses |
| `key_values` | Names and their values in two columns |
| `log_view` | Lines that come in, the newest in view |
| `code_block` | Text in a fixed-width font, scrolled |
| `status_dot` | A dot with a colour and a word |
| `marquee` | Text too long for its place, which moves |
| `tag_list` | Several chips that wrap |
| `banner` | A notice across the top that stays until it is dismissed |

**Choosing and moving** (`choose.hpp`)

| Component | What |
|---|---|
| `tree` | A list with levels that open |
| `multi_select` | A list of which several can be chosen |
| `reorder_list` | A list whose items can be moved |
| `pager` | Earlier and later pages of something long |
| `bottom_bar` | The few places of an app, at the bottom |
| `drawer` | A list of places that comes in from the side |

**For what can't be undone** (`overlay.hpp`)

| Component | What |
|---|---|
| `hold_to_confirm` | A button that has to be held until its ring is full |
| `slide_to_confirm` | A handle that has to be dragged across; by dial, turned all the way |
| `pin_pad` | A code to get in, with a lockout that is counted and not timed |
| `read_first` | A text that has to be scrolled to its end before its buttons count. Says `read_first` to xlinx |

## Order of work

1. The catalogue for the 55 that exist, written from the headers and the README, with the skins as data.
2. The new LVGL components, network first, each with its case file, its picture and its size.
3. Web and Apple: the stage, the skins, the dial's focus and the registry first; then the components group by group, held
   by the catalogue.
4. Android, once there is a toolchain.

## Rules that hold

- Nothing depends on how long ago something happened, as in xlinx. The kit's "8 seconds without a turn" for letting go of
  a held value is an old exception that this work doesn't widen; new components let go by a press, `back()` or a tap beside.
- No library or font without its licence. The kit is Apache-2.0, and what is added stays that.
- Sizes are measured and written beside each LVGL component, as now.
- Nothing is published: no package registry, no store.

## Open

- Java and the Android command-line tools, for Android.
- React for the web kit, or plain custom elements that any framework can use? Proposed: React first, as xlinx's UIs are.
- Should xlinx's own web UI and Apple apps be rebuilt on these kits later? Not part of this work.
