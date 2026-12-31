# An agent's surfaces

[A2UI](https://a2ui.org) lets an agent describe a screen as data. This is what a renderer of it does with Arxenal's components, for the web, Apple's systems, Android and LVGL alike: the rules, the tables, and cases that every
platform runs. **Whoever writes one needs this directory and `../components.json`, and never another platform's code.** The numbers in brackets are those of the rules in `docs/catalogue-round-2.md`.

| File | What | How it is made |
| --- | --- | --- |
| `arxenal.catalog.json` | All components as a catalog of A2UI 1.0, for the agent | `uv run tools/a2ui.py` |
| `basic.json` | Which of ours stands for which of A2UI's basic catalog, with the reasons | By hand |
| `renderer.json` | What a renderer goes by: what each message has, which callback changes which option, the components and functions of the basic catalog, its icons, the limits, the words, and the errors | By hand |
| `cases/*.json` but the next two | 111 sequences of messages and of what a person does, with what is there after each step | The steps by hand. What comes of them is written down by a program and was read by a person: see "To change a case" |
| `cases/functions.json`, `cases/patterns.json` | What each call gives, and what each pattern finds | The same |
| `a2ui.schema.json` | What `renderer.json` and the cases may contain | By hand |
| `check.py` | Holds the cases to A2UI's own schemas, and all of it to `a2ui.schema.json` | By hand |

```sh
uv run tools/a2ui.py --check <@a2ui/web_core>/src/v1_0/schemas
uv run a2ui/check.py <@a2ui/web_core>/src/v1_0/schemas
```

## What the specification says, and where

Read on 29 December 2026 in `@a2ui/web_core` 0.19.1 (`src/v1_0/schemas`) and in `specification/v1_0/docs/a2ui_protocol.md` of [a2ui-project/a2ui](https://github.com/a2ui-project/a2ui), "Version 1.0, Current, Last Updated: Dec 15, 2026".

| | Where |
| --- | --- |
| **From the agent** six messages, each an object with `"version": "1.0"` and exactly one of `createSurface`, `updateComponents`, `updateDataModel`, `deleteSurface`, `callRendererFunction`, `agentFunctionResponse` | `agent_to_renderer.json` |
| Making a surface that is there is `INTEGRITY_ERROR`; deleting one that isn't is nothing and no error; its data comes before its components; `components` has at least one | the same, and "createSurface", "deleteSurface" |
| **Components** are a flat list. One with the id `root` is the root, and others are named by their ids. What is named and not there is left out, as it may still come. An id is an identifier: `^[\p{XID_Start}_][\p{XID_Continue}]*$` | `common_types.json` (`ComponentId`, `ChildList`), "UI composition", "updateComponents" |
| **A value** is written there, or is `{"@path": ...}`, a JSON pointer, or `{"@call": ..., "args": ...}`. Other keys with one `@` are reserved, and `@@` stands for one | `common_types.json` (`Dynamic...`, `DataBinding`, `FunctionCall`), "Reserved Protocol Directives" |
| `{"componentId", "path"}` in place of a list of children makes one for each thing of a list. A path without a slash at its beginning is in that thing, and `@index` is its number from 0 | "Collection scopes", "The @index function" |
| **Two ways:** what a person changes is in the data at once, a place that isn't there is made, and nothing goes out by that | "Two-way binding" |
| `updateDataModel` puts a value in a place; null takes it away; without `path` it is all of the data. Slashes too many don't count | "Agent to renderer updates", "The root scope" |
| How a value becomes a text or a yes | "Common types", "`DynamicBoolean` and `CheckRule` Coercion" |
| **To the agent** four: `action`, `callAgentFunction`, `rendererFunctionResponse`, `error`. An action has `name`, `surfaceId`, `sourceComponentId`, `timestamp` and `context`, `userMessage` if one was asked for, and `catalogId` if the component is from another catalog than its surface | `renderer_to_agent.json`, "action" |
| `VALIDATION_FAILED`, `UNALLOWED_PARENT` and `UNALLOWED_CHILD` have a `path` from the body of the message, such as `/components/0/text`. All others have a `surfaceId` or a `functionCallId`, never both; `""` is for no surface | `renderer_to_agent.json`, "Standard validation error format", "error" |
| **Data along:** with `sendDataModel` the data of the surface goes beside a message, wherever the transport has a place for it | `renderer_data_model.json`, "Renderer to agent updates" |
| **Catalogs:** the renderer says which it has, the best first. A component is from its `@catalogId`, or else from that of its surface, and from none if neither says one. The same for calls | `renderer_capabilities.json`, "Mixable catalogs" |
| **Checks:** a list of conditions with messages. The first that fails counts | `common_types.json` (`CheckRule`), "Component Validation & Check Rules" |
| **Functions** of a catalog can be called by an agent only if they say so. None of the basic catalog does, and that is the default | `catalog_definition.json`, "Security Boundaries" |

## Two halves

1. **The renderer** keeps surfaces, takes messages, and gives for each surface a list of components of the kit with their options. It draws nothing, sends nothing over a network, waits for nothing and asks no clock but for the `timestamp`. It has no components in it, so all of its cases can run without a screen.
2. **The surface** draws that list on a stage, and calls the renderer back.

What goes from one to the other is the form of `pages/*.json`: `{"component": "slider", "id": "heat", "value": 21, "on_change": <callback>}`. Two of them aren't components: `in_a_row` and `in_a_column`, for things beside each other (which go to a new line where they don't fit) and below each other.

An app hands in:

- **`send(message, along)`**, called for each message to the agent, in order, after everything is as the message says. The app may hand in messages while it is called: they are taken at once, and what comes of them goes out after the rest.
- **a clock** for `timestamp`: UTC with milliseconds and a Z, `2026-12-29T12:00:00.000Z`. Nothing goes by it.
- **`allows_picture(address)`** and **`open_url(address)`**. Without them no picture is loaded and nothing is opened (169).
- `language` and `words`, for what is said to a person, and lower `limits`.

It gives `{"1.0": {"supportedCatalogIds": [ours, basic]}}` for the agent to be told, by the ids in `catalogs`. One renderer is for one agent: with two, neither's data goes along to the other.

## A message

In this order, and what fails ends it:

1. Deeper than `message_depth` or more values than `message_values`: `RECURSION_LIMIT_EXCEEDED` or `LIMIT_EXCEEDED`. Count without calling yourself, as the depth isn't known yet.
2. It is an object (`not_an_object`, path `/`), `version` is `"1.0"` (`version`, `/version`), and besides it there is exactly one key, one of the six (`kind`, `/`).
3. Its body has only what the schema names (`unknown_property`), all that it needs (`missing`), and of the right type (`wrong`). Each fault is told, first those in the order in which the keys stand in the message, then what is missing, in the order of the table. Paths begin in the body.
4. What it is about is there, or isn't: `INTEGRITY_ERROR`. An unknown `catalogId` is `CATALOG_NOT_FOUND`. A place in the data that can't be, such as one in a text, is `DATA_ERROR` (`path`), and nothing changes. `__proto__`, `constructor` and `prototype` are no names on any platform.

**Then the components, one by one in their order (166).** Each is judged by itself, against those that are there by then. **One with anything wrong in it isn't taken at all**, and is as if it hadn't been sent: what was there under that id stays, and the others are taken. So a control is as the agent said it, or it isn't there. All faults of one are told, each with its path. In this order:

1. An object, with a `component` and, if there is one, a `@catalogId` that are texts. A fault in these ends it. Then `id`.
2. Its catalog (`no_default_catalog`, `no_catalog`: `CATALOG_NOT_FOUND`), and the component in it (`no_component`).
3. Its properties, as above. Another name with an `@` is `INVALID_RESERVED_KEY`.
4. If all of that is right: whether it would be in itself, by way of those that are there (`circle`), and whether it has a `Page` in it or is one that something else has in it (`UNALLOWED_PARENT`).
5. Whether there is room: `too_many_components`, once for a message.

`@accessibility` has `label`, `description`, `live` and `hidden`; `@metadata` has `extensions`. What is in extensions is ignored.

**What each has** is in `renderer.json`: `messages` has the body of each of the six, and `pieces` what is in more than one of them. Nobody needs A2UI's schemas to write a renderer; `check.py` holds these to them.

| In `pieces` | Where |
| --- | --- |
| `every_component` | Beside what its catalog says: `id`, `component`, `@catalogId`, `@accessibility`, `@metadata` |
| `path` | `{"@path": …}`, and nothing else in it |
| `call`, `index` | `{"@call": …, "args": {…}}`. `args` has to be there, also if it is empty. `@index` has neither to have `args` nor a catalog, and its `offset`, a number, is added |
| `children_from_a_list` | In place of a list of ids |
| `event` | One of the two that an `action` can be: `{"event": {…}}` or `{"functionCall": <a call>}`, and exactly one. `context` is an object with anything in it, as deep as it goes: a path and a call count wherever they stand |
| `check` | One of `@checks`. Its `condition` is a path or a call, and nothing written there |
| `accessibility`, `metadata`, `svg` | As their names say. `live` is `off`, `polite` or `assertive` |

**The words of an error** are in `errors` of `renderer.json`, with `{name}` where something goes in, and `{what}` is one of `what`. They are part of the contract, as an agent reads them.

### Properties

Those of our catalog follow from `components.json` as in `tools/a2ui.py`: `value_format` is `valueFormat`; a callback is an action; one that gives something back is data under the name in `as_data`, and `validate` is none. `id` is A2UI's own. `count` is left out where there are items. A component with `also: field` takes `@checks`. `children: any` gives `children`, and `pages` a list of `{label, children}`. Our catalog has the groups of `also` in every component that names them.

Those of the basic catalog, and what its functions take, are in `basic` and `functions` of `renderer.json`. The types there, besides those of `components.json`:

| Type | |
| --- | --- |
| `string`, `number`, `bool`, `strings` | Written there, or a path or a call |
| `plain_string`, `plain_number`, `plain_int`, `plain_bool`, `enum` | Only written there. `least` is the lowest, or the shortest list |
| `child`, `children` | An id; a list of ids, or `componentId` and `path` |
| `plain_records` | A list of objects with `fields` |
| `checks`, `action` | As in `common_types.json` |
| `basic_icon` | A name of A2UI's, `{"svgPath": ...}`, or a path |
| `any`, `bools` | Anything; a list of what a `bool` can be |
| `components` | A list with one or more, each of which is looked at by itself |
| `object`, `args`, `values` | An object with anything in it; with what the function takes; with anything, where paths and calls count |
| `condition` | A path or a call |
| `anything` | Not looked at. In `updateDataModel` null takes the place away |
| `metadata`, `accessibility` | That of `pieces` |

Of ours, a `list<record>`, `list<float>`, `list<int>`, `list<list<string>>`, an icon and a scale can be written or have a path, and no call. Enums, widths and lists of enums are only written. A `color` that is written is `#RRGGBB` or `#RRGGBBAA`. A call is looked at as well: its catalog, its name, and its arguments as properties. `@index` is always there.

## What is shown

After every message to a surface and after everything that a person does, all of it is made anew from the components and the data. Begin at `root`, and go into what each has in it, in order:

- **Not there: nothing**, and nobody is told (158).
- **Deeper than `depth`** (the root is 1), **more than `drawn`**, or **in a second place**: nothing, and the agent is told once. The first place counts.
- **Closed by a person**: nothing (159).
- **What lies over the rest** (`over` in `components.json`) is taken out of where it stands and put after the page, in the order in which it was come to.
- **An option that has to be there and can't be worked out** leaves the whole component out until it can.
- `about` and `list`, which name another component, get the id of that one: the one in the same thing of a list if there is one, or else the one outside. Without it `about` leaves its component out, and `list` is left out.

**A page is put around it** (159) unless the root is a page, or alone one of `fills_the_screen`. If all there is is one `in_a_column`, what is in it is the page's own. Without a root there is nothing.

**The id** of a component is its id in A2UI. The stage makes ids differ as always. If the component has no `id` in `components.json` it gets none, and the platform goes by A2UI's all the same to know what is the same component as before.

**Each surface has a stage of its own** (155), and is another stage each time that it is made, with another key (157). For as long as it is there it is one page of that stage, whatever its root becomes: a root that is another component by now keeps the key. `a_root_that_becomes_another`.

### Lists

`{"componentId", "path"}` makes the component once for each thing (163). What is no list is told as `bound_wrong`, and nothing there is nothing. In it, a path without a slash is in the thing, and `@index` is its place now, from 0. The id has a hyphen and an ending: `take-x1`, and in a list in a list both, `lamp-2-1`.

- **The ending is the thing's own `id`**, if every thing in the list has one of 1 to 48 of `A-Z a-z 0-9 _ -`, or a number, and no two the same.
- **Else it is a number that stays with it.** The first time from 1 on. After that, as in `../README.md`, "Which component is which": one that is the same in everything as one before is that one, several alike in their order; then, of those that are left, the first is the first that is left; and what is still left gets the next number that was never given, for as long as the surface is there. Each list has its own numbers, also while it isn't shown.

So a press or an operation that was meant for one never takes another that came in its place. A renderer may forget the numbers of lists that weren't shown for long, but never gives one of them again: keep the highest that was forgotten, and begin after it.

**A path**: slashes too many don't count, so `//name//first/` is `/name/first`. `.` and an empty path are the thing itself in a list, and outside of one all of the data. `~0` is a `~` and `~1` a slash in a name. A `~` before anything else makes it no path: `EXPRESSION_ERROR` where it is read, and `DATA_ERROR` where something is to be put there. `odd_paths`. In a list a name is a whole number without zeros before it. Without a path, or with `/`, `updateDataModel` says all of the data, and that can be a number or a text as well: nothing is in it then.

### Values

What a path or a call gives becomes the type of the option (161):

| | |
| --- | --- |
| a text | A number as JavaScript writes it: the shortest that reads as the same number, `21.5`, `1e+21`. `true` and `false`. A list or an object as JSON without spaces |
| a number | A number, or a text that is written as one, `^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$`. Spaces around it don't count. For a whole number the nearest one, and up from the middle |
| yes or no | `"true"` in any capitals and every number but 0 are yes, `{"valid": true}` is, and everything else isn't |
| a list | A list. **Numbers in it have to be numbers**, or null where there may be holes: with one that isn't, all of the list is refused, as a line without that point would be another line. In a list of whole numbers one with a fraction is given as it is, and the component takes the nearest |
| a date | A text, whatever it says. A component that can't read it shows what it shows without one |
| a colour, an icon, one of a few, a scale | What could be written there |

- **Nothing there, or null:** the option is left out and has its default. Where it is `nullable` in `components.json`, and the agent said anything for it, it is null: nobody knows it. **Not the `value` of a field**, which has `null_for_agents: false` (309): a place where nothing is, is one that nobody has filled in yet, so the field is as without a value.
- **None is the empty text in the data** (293), also for a number that says `can_be_none`, where the field has `allowEmpty`. A person who takes it away puts the empty text there, and null, which takes the place away, is never written for that. `none_and_nothing_there`.
- **That something isn't required never says that it can be taken away** (309). `required` in a schema is what has to be said of a component, and a component that is sent again is all of it: what isn't in it any more has its default. Whether a value may be none is `allowEmpty`, and nothing else.
- **Something else:** the same, and the agent is told `bound_wrong` once.
- **Records out of the data** (162) are the data: nothing in them is a path or a call, but for an action, which is looked at then and left out if it isn't one. What else they have is ignored. What is no object is left out and told, and one without something that it needs is left out.

`@accessibility.label` is `called`: what the component is called to others and to who doesn't see it, as `name()`. **`description`, `live` and `hidden` are taken and do nothing yet.**

### What a person changes

`writes` in `renderer.json` says for each callback what it changes. **It is given to the component also if the agent has no action there**, as somebody has to keep the change; but with `only_if_said` only if the agent has an action there, or said one of the options that it changes, as the component shows something for it.

| | |
| --- | --- |
| `puts` | An option, and the argument that it is now. With `into` it is a field of a record in that list: the one whose fields in `where` are those arguments (an `id` that isn't there is made from the label, as always, and `step` is 1). If there is none: with `adds` there is one more at the end, with `where`, `adds` and this. Without it nothing is kept, but for the next |
| `without` | **The records that the component has where the list says none** (261): the four faders of a surface, the four stages of an envelope. If the list is left out, empty or nothing, and a person changes one of these, all of them are kept with that change, as with that one alone the others would be gone. With a path the whole list is put there. After that they are records as others. `faders_that_nobody_named` |
| `into`, once more | **What is kept for a record that the agent wrote is kept by its place in what the agent wrote**, and not in what is shown: one before it that was left out can still come. **What a person added has none of these places** (208): what is changed in it stays with it, also while one that the agent wrote isn't shown. `a_pad_that_a_person_adds`, `one_before_it_comes` |
| `field_named_by`, `option_named_by`, with `value` | One argument is the name of the field or of the option, and another its value |
| `in_or_out` | A list of ids: this one is in it or not, by the argument `in`. One that is new comes last |
| `orders` | A list, in the order of these ids. Each keeps all that it has, and has its id from then on |

**Of two records that fit the first is changed**, and the component shows the first as well (260). `one_pad_said_twice`.

**The component shows a person's change by itself, and nothing else that goes by it.** A record can have the value in its name: then that has to be said to the component as well (262). `a_name_that_goes_by_its_value`.

The fader of an `xyz_surface` without an id and a label is `fader-1`, not `item-1`.

**Where the option has a path the change goes there**, and in a list from the data into the thing at its place there, also if others before it were left out. Where it hasn't, the renderer keeps it with the component (160): it goes before what the agent wrote, until the agent says that component anew. In a list it goes when the thing goes.

`closes`: after that callback the component isn't there any more, until the agent says it anew. What it still tells then counts: a dialog tells `on_closed` before the button that closed it.

A callback of a component that is gone, or that the agent has said anew since, does nothing.

`now_playing` has a `transport` with options of its own: what `writes` says of `transport` is so for these as well, `transport/on_play`.

## Actions

After the change that caused it (164): `event` makes an `action`. Its `context` has what the callback tells, by the names of its arguments in A2UI's spelling, and over that what the agent wrote, worked out as deep as it goes. What isn't there is null. If something in it can't be worked out there is no action, and an `error` with `EXECUTION_ERROR`. `functionCall` works the call out, and its result goes nowhere.

- **Nobody's action isn't one.** The end of a countdown (`nobody_did`) is never told.
- **An `openUrl`** goes to the app if a person did it and the address begins with `http://` or `https://`. Else, and without an app that does it: `EXECUTION_ERROR`.
- **The data goes along** (165) with an `action`, and only then: that of all surfaces that were made with `sendDataModel`.

## Checks

The first condition that isn't yes (167). A path to an object with `valid` is that. Its message: for a call the one of the check, or else that of the function; for a path that of the data first. Without any, `check` in `words`. One that can't be worked out fails, with the check's message or else with why.

- **`text_field` and `secret_field`** get `validate`: whether a text will do if it were in the field's place in the data. In `shows` it is what that says of the text that is there.
- **All others** have the message as a `text` with `muted` below them, while it fails.
- **A button of the basic catalog** is disabled, with the message as `why_disabled`.

## The basic catalog

An agent that knows only that one still gets the kit (156). `basic.json` has the reasons. Ids of parts are the component's with a hyphen and what is in brackets here.

| | |
| --- | --- |
| `Text` | `text`, without the marks of Markdown (below). `caption` is `muted`. All of it a heading: `title` |
| `Icon` | `avatar` with `icon`, by `icons`, and as `name` the name in words: `shoppingCart` is "Shopping cart". The 23 in `icons_without_a_picture` have only those, and any other name is refused. An `svgPath` is nothing |
| `Image` | `avatar` with `picture` and `description` as `name`; `size` is `large` unless `variant` is `icon` or `avatar` |
| `Video`, `AudioPlayer` | A `text` that says so, `muted`: `no_video`, `no_sound`. Before that the `description` [label]. `basic.json` has `now_playing` for a sound: that is for a renderer that plays it, and buttons that do nothing would be worse than a word |
| `Row`, `Column`, `List` | `in_a_row`, `in_a_column`; a list that is horizontal is a row. As the root a column and a list that isn't horizontal are a `page`, with their things in it. Besides these only `Tabs` makes an `in_a_column` of its own, and chips an `in_a_row`. A `ChoicePicker` for several and a `DateTimeInput` with both are several things one after the other, where they stand |
| `Card` | `card` |
| `Tabs` | In a column: `tabs` [tabs], and below it what belongs to the one that is chosen. That one is kept here |
| `Modal` | The trigger, and while it is open a `sheet` [sheet]. A button opens it after what else it does. In place of any other trigger there is a `button` [open] with its words |
| `Divider` | `divider`, and nothing if it is vertical |
| `Button` | `button` with the words in its child, one after the other with a space between, and the first icon. Only an icon that we have: `icon_button`. Only one that we haven't: its name. `primary` is `variant: solid, primary: true` (without `primary` for an `icon_button`), `borderless` is `ghost`, else `soft`, both with `tone: neutral`. An `icon_button` has no `tone`: its variant says it |
| `TextField` | `text_field`, or `secret_field` for `obscured`. `number` is `kind: number`. Its `value` is `""` if there is none |
| `CheckBox` | `checkbox` |
| `ChoicePicker` | One of several: `combo_box` if `filterable`; else `segmented` if it is `chips`, or has at most 3 options of at most 12 letters; else `radio` up to 6; else `select`. `chosen` is the first of its options that is in the value, or -1, and the value is a list with one id. Several: a `checkbox` for each, or a `chip` in a row [row], [1], [2] and so on, below the label as a muted `text` [label], and the value has them in the order of the options |
| `Slider` | `slider`, with `step` as (max - min) / steps, or 1 |
| `DateTimeInput` | `date_field` with `allow_empty`, `first` and `last`; with only `enableTime` a `time_field` (318) with `allow_empty`, and with `first` and `last` if `min` and `max` have a time and the first isn't after the last; with both, a `date_field` [date] and a `time_picker` [time]. The value is `2026-12-24`, `18:05` or `2026-12-24T18:05`, and what stood after the minutes stays there, such as a zone. A time by itself shows its seconds if it has some, `18:05:30Z`, and what is after them stays. Taken away it is `""`, and nothing is left of what stood after it. While there is no day, a time that is set makes no value: it is `""` |

`weight`, `justify`, `align`, `fit` and `posterUrl` do nothing.

**Markdown's marks.** In each line: `# ` to `###### ` at its beginning goes; `-`, `*` or `+` with a space there becomes a bullet, `•`. Then from left to right: `[words](address)` and `![words](address)` become the words. `**`, `__`, `*`, `_` and `` ` `` go, with the next one like it, if there is something between them that neither begins nor ends with a space, and for `_` and `__` no letter or digit stands outside right beside them. What is between them is gone through as well, up to four deep, but not between backticks. If the next one like it won't do, the mark stays.

## Functions

Those of the basic catalog, and `@index`. Our own catalog has none, so on a surface with ours a call says `"catalogId"` of the basic one. A call without one is from the catalog of the surface, and never from that of the component around it. `cases/functions.json` has what each gives. All arguments are worked out before. In English:

- **`formatNumber`**: commas between thousands, and up to three digits after the point without zeros at the end, or as many as `decimals` says. From the middle away from 0. **`formatCurrency`**: `-€5.00`, `¥1,235`, and for a currency without a sign its three letters and a space that doesn't break. As many digits as the currency has.
- **`formatDate`**: the date as it is written, in whatever zone that is. A number is milliseconds since 1970, in UTC. A day that there isn't is an error. In the pattern, what stands between `'` is itself, `''` is one of them, and `YYYY` is `yyyy`. These letters mean something, the longest that fits first, and all others are themselves: `yyyy` 2026, `yy` 26, `MMMM` February, `MMM` Feb, `MM` 02, `M` 2, `EEEE` Monday, `E` Mon, `dd` 02, `d` 2, `HH` and `H` the hour to 23, `hh` and `h` the hour to 12, `mm` the minute, `ss` the second, `a` AM or PM. So `EE` is twice `E`, and a single `m`, `s` or `y` is a letter.
- **`pluralize`**: `zero`, `one` and `two` for exactly these numbers, else by the language, else `other`.
- **`length`** counts letters as code points.

**`formatString`**: only a template that is written in the component is one. What comes out of the data is words (169). **What a call in a template is given can be anything**, as nothing of it was looked at when it came: `${and(values: 1)}` is `argument`, "values of and has to be a list.", and never an end of the program. In `${...}`: a path up to a space, a comma, a bracket, a quote or a colon; a number, `true`, `false`, `null`; a text in quotes, with a backslash before a quote in it; `name(argument: expression, ...)`; or another `${...}`. `\${` is itself.

**Patterns** (170): the dialect in the specification, "The `regex` function". Its rules for what might take long are there because most programs go back and try again. **Don't take your platform's own: write one that goes through the text once with all states that could still match.** It is about 200 lines: the pattern as a tree, that as steps, and a set of steps for each place. What looks ahead is found for all places at once, by its steps the other way round, from the end of the text. Then no pattern takes long, they all mean the same everywhere, and those that the specification refuses for being slow are taken. `patterns.json`.

- **What there is**: a letter; `.`, which is no end of a line (`\n`, `\r`, U+2028, U+2029); classes `[a-z]` and `[^a-z]`, where `[]` is nothing, `[^]` everything, a `-` at an end itself, and no class can be the end of a range; `\d \D \w \W \s \S`, of which `\d` and `\w` are only ASCII and `\s` is what JavaScript has; `\t \n \v \f \r \0`, `\x41`, `\u0041`, `\u{1F600}`; a backslash before one of `^ $ \ . * + ? ( ) [ ] { } | /`, and in a class before `-` and as `\b`, a backspace; `^` and `$`, the ends of the text and of no line; `\b` and `\B`; `( )` and `(?: )`; `|`; `* + ?` and `{2}`, `{2,}`, `{2,5}`, each also with a `?` after it, which changes nothing here; `(?= )` and `(?! )`.
- **What can't be read** (`none`): any other letter after a backslash, a reference back, a group with a name, what looks behind, one look ahead in another, `*`, `+`, `?`, `{`, `}` and `]` where they stand alone, and a count of `^`, `$`, `\b` or of what looks ahead. Letters are code points, and capitals count.
- **At most 256 letters, a text of 4096, and 5000 steps** once the counts are written out, the one for its end among them: `a{4999}` is taken, and `a{5000}` isn't. A letter or a class is a step, so is each choice between two ways, each place such as `^`, and each look ahead. **What looks ahead counts in the same 5000**, once for all copies that a count makes of it. What has nothing in it is nothing, however often it is counted: `(?:(?:(?:){5000}){5000}){5000}` is found at once.
- **How much is done has an end as well** (209), as 5000 steps at each of 4096 letters are still 20 million. **It is counted alike everywhere, to the last one** (263), and `patterns.json` has it for each text:
  1. One for each step that is laid, as above, without that for the end. What looks ahead once for all its copies.
  2. At each place in the text, from before the first letter to after the last, one for each step that is come to there, each once. The end is one of them, and so are those that lead no further.
  3. At a place with a letter after it, for each letter or class that is come to as many as are **written** in it: 1 for a letter, a `.` or a `\d`; in brackets 1 for each letter, each range and each `\d` or the like. So `[a-z\d_]` is 3, `[^a]` is 1, and `[]` and `[^]` are 0. All of them, whichever fits, and whether or not the same class was asked about this letter before.
  4. The first place where the end is come to is the last. All that is come to there counts, and no letter is looked at any more. What looks ahead goes the other way round, from the last place to the first, and doesn't stop.
  5. A pattern may take all that there is. One that takes more is `bad_pattern`, and has taken what there was for it, not more. One that can't be read, or is too long, has taken nothing. A text that is longer than `matched` is looked for as an empty one, and isn't found. `email` is a pattern like any other. Who keeps what was found counts it again each time that it is asked.

  There are 1 million for one pattern and one text (`pattern_work`), and 2 million for all patterns together (`patterns_work`). **That is for one drawing of a surface, and what a person does before it has 2 million of its own** (251). With one sum for both a page could show something else after a press than after a message, though nothing on it is another, and a press could find nothing because of what was drawn long ago. What a field asks while somebody types has as much each time. What is beyond is `bad_pattern`, and the others are looked for all the same. **Patterns that go by what a person typed have 2 million of their own**: else an agent could read by another pattern that ran out how much there was to do for what was typed. If a drawing is made twice, as a place turned out to be a secret, only the last time counts. The drawing in `a_press_has_as_much_of_its_own` takes 1501352, and that in `a_press_and_other_patterns_than_the_drawing` 1661782. In `a_pattern_that_takes_all_there_is` one takes exactly a million, and one a single step more.

**Calls between the two** (170): no function here can be called by an agent, so `callRendererFunction` is always answered with `INVALID_FUNCTION_CALL`, as `rendererFunctionResponse`, or as `error` with the `functionCallId` if it was no whole call. A call of a function that the catalog hasn't is refused when it comes, so none ever goes to the agent, and an `agentFunctionResponse` is one that nobody asked for.

## What the agent is told, and what not

- What is wrong with a message: at most `errors` of them, right away.
- **What can't be worked out or shown: once, for as long as it is so** (166). Keep what was told, and tell it anew after it was right in between. What was told and then goes by what a person typed stays told, whether that was right or not. **More than `errors` of them after one message, and those beyond that are never told**, not even later when there is room: `faults_that_nobody_hears_of`. The code is `EXPRESSION_ERROR`, or as in `cases/limits.json` and `safety.json`.
- **Nothing where that goes by what a person typed** (168): if anything that was read for it is in, on or above a place where a person put something, and the agent nothing since, or a secret. An agent that asks cleverly could read it by the errors. If an option that has to be there goes by what was typed, nothing is told of that component or of what is in it. One that a person changed is there in any case, so by itself it hides nothing (253). No component of ours has such an option yet.

## What an agent could do with it

An agent, or whoever writes what it reads, may mean harm. A renderer holds to these, and an app can count on them:

1. **It never gets the focus by itself** (172). A new surface takes it from nobody. What an agent opens takes the focus only from its own surface, and the first press after that only shows where the dial is: it was meant for what was there before. Turning the dial ends that, as whoever turns it has seen what is there: `turning_is_being_there`. `a_dialog_nobody_asked_for`. What a person's own action opened is as always.
2. **It covers nothing but itself** (155), and what others operate on is on its own stage: a button `pay` of an agent is never taken for the app's.
3. **A secret goes out only by an action whose context names that very place** (168). A place is secret once a secret field was bound to it, for as long as the surface is there. Find all places of secret fields before anything is shown: a component before the field must not show it either. Not in the data that goes along, not in an object around it, not in what a function makes of it, not in what the field tells (`keeps_to_itself`), and nowhere else on the screen. Only checks may look at it. The place can be no more by then: an object that is a list or a text by now has nothing to take out. `a_secret_whose_place_is_no_more`.
4. **What a person typed goes out only with an action** (165, 168): not beside an error, and not by an address of a picture.
5. **Text is text** (169). No HTML, no link, no template out of the data. An address is opened only by the app, for a person, and only http and https. A picture is loaded only from where the app says, as whoever has the address hears of it, and may have written into it what was typed; those in the message itself (`pictures`: PNG, JPEG, GIF, WebP) are always. No sound and no video is loaded.
6. **A colour is a colour**, before it gets into a style.
7. **It ends** (171): `limits`. A platform may have lower ones: it says so in its `missing.json`, with the reason.
8. **What is confirmed is confirmed as everywhere**: `hold_to_confirm` and the like need the hold, and others the key.

What it doesn't do: an agent can still write "Password" on a plain field, or look like another app. **Show whose surface it is, outside of it.**

## Where this differs from the specification

| | |
| --- | --- |
| A slow pattern | is taken, as none is slow here |
| `sendDataModel` | "Every message": here only an `action` |
| `@index` outside of a list | `VALIDATION_FAILED` when it comes, there; here `EXPRESSION_ERROR` when it is shown, as a component may come to be in a list later |
| Agent functions | Not there: the specification lets a renderer refuse what its catalogs don't have |
| `@accessibility` | Only `label` |
| Marks in a text | Taken off, where the basic catalog has simple Markdown |
| What was typed and goes wrong | isn't told |
| Error codes of our own | `LIMIT_EXCEEDED`, `NOT_ALLOWED` |

## The cases

A case makes a renderer with what `app` says (`pictures`: beginnings of addresses that are allowed, `opens_links`, `limits`), and a round screen of 466. The clock always says `2026-12-29T12:00:00.000Z`, and the language is English. Then its `steps`:

- `send`: a message, or a list of them, one after the other. **Or `do`, on the surface `on`**: `operate` as in `../README.md`; `press` and `turn` of the dial; `remember_key`, which gives the key of now a name for a later `operate`; and `tell`, which calls the callback `call` of the component `id` with these arguments, as the component would: for what no operation does, such as each letter that is typed. `call` can lead into a list, `items/0/on_press`, and `id` is that in A2UI with its endings, also where the component has none.
- `gives`: what `operate` answered.
- `sends`: all messages to the agent in this step, in order and exactly, and beside them the `data_model` that goes along. **None if it isn't there.**
- `opened`: the addresses that went to the app. None if it isn't there.
- `another_key`: the surfaces whose context has another key than after the step before. None if it isn't there.
- `shows`: for each surface what the renderer gives, in the form of `pages/*.json`. A callback is `true`, all that are given are there, and `validate` is what it says of the text that is there. **If it isn't there it is as after the step before**, and so is `offers`. Compare all of it: a surface or a component too many is as wrong as one that is missing.
- `offers`: for each surface what its stage offers, as in `cases/stage.json`, with `chosen` for every list of which something is.

Numbers that aren't whole are compared as in `../README.md`, in `sends` as well. The order of keys in an object doesn't count.

`functions.json`: for each of `calls` a surface of the basic catalog with this `data` and one button, whose action is `{"event": {"name": "is", "context": {"is": <the call>}}}`. The button's id is `go`. Press it: `gives` is `is` in the action's context, or `error` the message of the error. `patterns.json` is for the pattern alone.

### To change a case

`cases/` are written by hand as far as the steps go. `test_a2ui <font> --record <file>` of the original, or `A2UI_RECORD=1 pnpm vitest run test/a2ui-cases.test.tsx` in `web/`, then puts in what comes of them there. **That is what this program does, and not what is right:** read every line of the difference, and run `check.py`. The first time, that is what showed most of the faults in the list at the end.

Besides the cases, **say each of `pages/*.json` as a surface**, as `as_surface()` in `tools/a2ui.py` does, and compare: the same options, and but for its ids the same document. The two with a search beside a list have no one root, `on_done` of a countdown goes, and what an app says of sections has no place in A2UI.

## To bring a platform up to it

Each step leaves something that works.

1. **Read `renderer.json` and `components.json`** into one table of properties. Test it against `arxenal.catalog.json`: the same names, and the same that are required.
2. **The data**: paths, putting in and taking away. `values.json`, `places_in_the_data`.
3. **The pattern, the functions and the expressions**: `patterns.json`, then `functions.json` once there is a button.
4. **Messages and components, and what is wrong with them**: `wrong.json`. Then `shows` of `surfaces.json`. Nothing of this needs a screen.
5. **Values, lists, and what a person changes**: `values.json`, `lists.json`, `families.json`.
6. **Draw it.** What makes a component of an entry is what a platform's test of `pages/` needs, too: one for both, in the library. Then `offers`, and the pages.
7. **Actions**, then `basic.json`, `limits.json`, `safety.json`.
8. **What only a screen shows**: a field that is bound keeps its caret, a list grows around what somebody is at, the focus stays where it is, an overlay stays on its stage.

What is easy to get wrong:

| Case | |
| --- | --- |
| `what_is_open_and_closes` | The dialog's `on_closed` comes first, the renderer takes it for gone, and the button's own action is lost |
| `things_without_ids` | The ending is the place, and a late press takes the next thing |
| `rows_from_the_data`, `a_part_of_a_list` | A record that was left out, and the change goes into the wrong one after it |
| `a_secret` | It isn't in the context, and is in the data beside it |
| `what_goes_wrong_with_what_was_typed` | The error is told after the next message, as it wasn't kept as told. It is never told while it goes by what was typed |
| `both_catalogs_on_one_surface` | A call in a component of the other catalog is looked for in that one |
| `with_its_context` | The context has the value from before the change |
| `a_wrong_type` | The agent hears it again with every message |
| `faders_that_nobody_named`, `stages_that_nobody_named` | What a person moved is gone when the surface is made the next time, or the three others are |
| `a_secret_whose_place_is_no_more` | It ends the program. The original did |
| `a_pad_that_a_person_adds`, `one_before_it_comes` | A pad is known by its number among those that show, so what a person did goes to where the agent bound another one. The web and the original both had it |
| `functions.json`, `${and(values: 1)}` | It ends the program, as only a call that is written out was looked at |
| `a_pattern_that_takes_too_long` | The steps have an end, and what is done with them has none |
| `words_and_parts` | An empty list of words is taken for none, and the kit writes its number |
