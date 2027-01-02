# Skins of one's own

Written on 2026-12-28, and brought up to date on 2027-01-02. **All six points are built**: `lvgl/desktop/skin` has the tool, also as WebAssembly, and `catalogue/README.md` how to use it and how each platform loads a skin file while it runs. What is open is at the end.

What came out otherwise than below: the tool is called `arxenal-skin`. The shapes are six and not four: filled, paper, hairline, bubble, ink and console. A line may be faint if a seed says that it only decorates, as in six of the seven skins.

## What there is

`catalogue/skins.json` has seven skins, and LVGL, web, Swift and Android all draw from it. What follows from a skin's few
values (text that can be read on a fill, a pressed fill, a faint line) is worked out once, in the C++, and written into
the file as `derived`. No platform has those rules any more.

## What is wanted

1. **A seed: a small file a person writes.** Grounds (page, card, raised), text, an accent, danger, good, warning; corner
   radius; line weight; the font and its sizes; spacing; which of the kit's shapes (filled, hairline, bubble, console).
   Everything else has a default. A seed has a light and a dark form, or one of them.
2. **A tool: `arxenal-skin make mine.json`.** It reads a seed and writes the whole skin as `skins.json` has it, for all four
   platforms at once. It is the C++ that derives, built for the desktop, so there stays one set of rules.
3. **The same as WebAssembly,** so that a page or an app can make a skin while somebody chooses a colour.
4. **It refuses what can't be read.** Text on its ground under 4.5, muted text under 3, a control's edge under 3: refused
   with which pair it was and what it measured, and with the nearest colour that would do.
5. **W3C design tokens, in and out.** The Design Tokens Community Group's format (`$value`, `$type`, groups, aliases), which
   Figma's variables and other tools write. In: a token file and a small map from token names to the seed's names become
   a seed. Out: a skin as tokens, so that a design tool has what the code has.
6. **Each platform loads a skin file at run time,** not only the seven. All four do: `load_skins()`, `loadSkins()`, `Skin.all(json:)`
   and `Skin.allFrom()`. `catalogue/cases/skin_files.json` holds them to the same result, and to refusing the same.

## What a skin can't do

- **Invent a shape.** It chooses among those the kit has. A new shape is code on four platforms.
- **Bring a font by itself.** A font has a licence and each platform bundles it its own way; LVGL needs it as a file or
   built in. A seed names a font; the app brings it. The tool says so when the named one isn't there.

## Who wins: the skin or the system

**The system, but for the accent** (330). It chooses between a skin's dark and light form, says how large text is, and with more contrast the stronger of the derived lines are used. A phone's own accent colour changes nothing, and a seed has no word for it. `catalogue/README.md` has what each platform does, and
`catalogue/cases/system.json` holds them to it. On LVGL the app has to say it, as there is no system to ask.

CI builds the WebAssembly and holds it to the tool for the desktop, if something in `lvgl/` or the workflow changed.

## Open

- **Token names:** the default ones are a guess. They were tried with one published export of 337 tokens, which has both forms in one
  file, and with the format's own test suite. What an export with one file for each mode looks like is known only from what others write.
