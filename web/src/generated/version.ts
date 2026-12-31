// Written by scripts/generate.ts from ../catalogue. Change that, and run it again.

/** Which round of the catalogue the kit is of. An app that tells others what it can draw says this number, and never one of its own. */
export const catalogueVersion = 18;

/** How many items or options one of these may be given, by the catalogue's names. One that isn't here has no end of its own. Whether the names of a choice fit says `fits`. */
export const mostItems = {
  "segmented": 7,
  "radio": 256,
  "breadcrumb": 8,
  "log_view": 101,
  "tabs": 256,
  "list": 101,
  "wheel": 256,
  "radial": 8,
  "bottom_bar": 7,
  "swatches": 24,
  "card_hand": 20
} as const;

/** The components for a choice that can show that none is chosen, or that nobody knows which, and since which round. One for a choice that isn't here always shows one as chosen, as a wheel does. */
export const noneSince = {
  "segmented": 4,
  "radio": 4,
  "tabs": 4,
  "bottom_bar": 5
} as const;
