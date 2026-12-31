# For the A2UI contract, once all four platforms have the first one

Found on 2026-12-29 while Swift, Kotlin and the original were ported from `catalogue/a2ui`, and when the web's own
matcher was shown to stand still for a pattern from an agent. The web is mended (`web/CHANGES.md`). None of this was in
`catalogue/a2ui` then, as the ports were held to it as it was. **It is there since, words and cases.** What follows says what was
so before.

## Words for `catalogue/a2ui/README.md`

**In "Patterns", in place of "At most 256 letters…":**

> At most 256 letters, a text of 4096, and 5000 steps once the counts are written out. **What looks ahead counts in the
> same 5000**, once for all copies that a count makes of it. What has nothing in it is nothing, however often it is
> counted: `(?:(?:(?:){5000}){5000}){5000}` is found at once. **5000 steps at each of 4096 letters are still 20 million,
> so count what is done as well**: each step that is laid or come to at a letter, and each part of a class that is
> looked at. There are 1 million for one pattern and one text, and 2 million for all patterns together after one message
> or one thing that a person does. Patterns that go by what a person typed have 2 million of their own: else an agent
> could read by another pattern that ran out how much there was to do for what was typed. What is beyond is
> `bad_pattern`. A platform may count a little differently, so cases stay far from the limit.

**In "Lists":**

> A renderer may forget the numbers of lists that weren't shown for long, but never gives one of them again: keep the
> highest that was forgotten, and begin after it.

**In "What the agent is told":**

> What was told and then goes by what a person typed stays told, whether that was right or not. If an option that has
> to be there goes by what was typed, nothing is told of that component or of what is in it.

**In "What an agent could do with it", 3:**

> Find all places of secret fields before anything is shown: a component before the field must not show it either.

**In "What a person changes":**

> The fader of an `xyz_surface` without an id and a label is `fader-1`, not `item-1`.

## Cases

For `cases/patterns.json`, under `patterns`:

```json
{"pattern": "^(?:(?:(?:){5000}){5000}){5000}$", "found": [""], "not_found": ["a"]},
{"pattern": "^(((){5000}){5000}){5000}$", "found": [""], "not_found": ["a"]},
{"pattern": "^(?:(?:a{5000}){0}b)$", "found": ["b"], "not_found": ["a"]},
{"pattern": "(?=a{4000}|a)a", "found": ["a"], "not_found": ["b"]}
```

and under `none`: `"(?=a{2600}|a)(?=a{2600}|a)a"`.

Five sequences, recorded from the web, in `new-sequences.json` here: `a_place_that_becomes_secret`,
`told_once_whatever_was_typed`, `there_only_because_of_what_was_typed`, `faders_without_ids`,
`a_pattern_that_takes_too_long`. `check.py` was not run on them.

## What the ports said the contract leaves out

They read the web's code to fill these, which the contract was meant to make needless:

- The shapes that are only in A2UI's own schemas: the properties of the six messages, `event`, checks, `offset` of
  `@index`, the values of `live`, the types in `@accessibility` and `@metadata`.
- The dialect of patterns (escapes, classes, no look-ahead inside another), and the letters that `formatDate` knows.
- The 23 icons of the basic catalog that the kit has no picture for: only in the web's code.
- `tone` on `icon_button`: the cases want it and `components.json` has none.
- `renderer.json` has `no_sound` twice. `wheel.items` is called `list<record>` and holds texts.
- A surface is one page for its stage whatever its root becomes; a root that becomes another component keeps its key.
- `chosen` of a list is left out by the cases where nothing is chosen, and the words say it is always there.
- "In the order of the keys" means the order in the message.
- A list of numbers with one wrong entry is refused whole, though rule 162 reads as if only that entry goes.
- Whether faults beyond the limit of errors are ever told (never).
- `updateDataModel` without a path can make all of the data a number.
- A `date` from the data that is none; fractions in lists of whole numbers; `.` as a path; a stray `~`.
- That turning the dial ends the state in which the first press only shows.
- Which basic components get a column of their own.

## Where the platforms still differ

- Kotlin and Swift have the 5000 steps and no limit on work, so `a_pattern_that_takes_too_long` would fail there.
- The original counts a look-ahead once for each copy, and Kotlin allows exactly 5000 steps where the web allows 4999.
  Both from reading, not from a run.
