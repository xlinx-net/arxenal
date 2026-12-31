# Working on Arxenal

For whoever changes something here, a person or an agent.

## What it is

One set of components on four platforms. `lvgl/` is the original, in C++. `web/`, `swift/` and `android/` are its ports. **`catalogue/` is
the contract:** what each component is called, its options, what it is to others, its sizes, colours and words, and the cases that
each platform's tests read. If a platform and the catalogue differ, one of them is wrong, and a test says so.

| Folder | What | More |
| --- | --- | --- |
| `catalogue/` | The contract, as JSON | `catalogue/README.md` |
| `lvgl/` | C++17 for LVGL 9, its tests, and a gallery for the desktop | `lvgl/README.md` |
| `web/` | React, `@xlinx/arxenal`. `web/browsers/` has tests in three engines | `web/README.md` |
| `swift/` | SwiftUI: `Arxenal`, `ArxenalA2UI`, `ArxenalMath`. Its manifest is `Package.swift` at the root, and there is no other | `swift/README.md` |
| `android/` | Compose: `:arxenal`, `:arxenal-a2ui`, `:arxenal-math`, and `:demo` | `android/README.md` |
| `docs/` | Working notes. `docs/catalogue-round-2.md` has every decision by its number | |

## The checks

`.github/workflows/ci.yaml` runs these on every pull request and on `main`. From the root:

```sh
# Web. Node 24 and pnpm 10. Build before the tests: one of them weighs what was built
pnpm --dir web install --frozen-lockfile
pnpm --dir web typecheck && pnpm --dir web build && pnpm --dir web test

# Swift. A Mac with Xcode 27
python3 swift/Scripts/generate.py --check
swift build
swift test

# LVGL. A C++20 compiler, CMake, Ninja and uv. It fetches LVGL, unless LVGL=/an/absolute/path names a copy
./lvgl/test/run.sh

# Kotlin. JDK 21 and the Android SDK, with ANDROID_HOME
cd android && ./gradlew :arxenal-math:test :arxenal:assembleRelease :arxenal-a2ui:assembleRelease
```

**The workflow doesn't run the tests of the Android components**, only compiles them. Run them before a commit that changes `android/` or the
catalogue: `./gradlew :arxenal:test :arxenal-a2ui:test`. Gradle leaves out what it thinks is up to date; `--rerun` after a task runs it anyway.

Run the smallest that proves a change: `swift test --filter FuzzTests`, `pnpm --dir web exec vitest run test/fuzz.test.tsx`. Say what
was run and what wasn't.

## Changing the catalogue

It changes in rounds, and `v` in `catalogue/components.json` is the number of the round.

1. The next round is made in `catalogue/next`, a whole catalogue beside the one that counts. The original comes first: `lvgl/` is changed,
   and `./lvgl/test/run.sh catalogue` writes what comes from it. While `catalogue/next` is there, `run.sh` writes there.
2. Each decision gets the next number in `docs/catalogue-round-2.md`. The `CHANGES.md` of the catalogue says what a platform does
   about them, and in which order.
3. The ports follow, one by one, and are tested against `catalogue/next`: `web/scripts/where.ts` names the folder, Swift takes
   `ARXENAL_CATALOGUE`, and Gradle `-Parxenal.catalogue=../catalogue/next`.
4. When all have it, `catalogue/next` takes the place of `catalogue/`.

What a platform lacks is in its `missing.json`, with the reason.

**Never change a file by hand that a program writes.** `catalogue/README.md` says of each file how it is made. `./lvgl/test/run.sh check` says whether
the catalogue is what the original writes. The generated sources of a port come from `swift/Scripts/generate.py` and from `pnpm generate` in `web/`.

## Commits and releases

release-please reads the commits on `main` and makes the next version of them, one for the whole repository. So the title of a pull request
follows [Conventional Commits](https://www.conventionalcommits.org): `feat:` for something new, `fix:` for something mended, `feat!:` for
what breaks an app, and `docs:`, `test:`, `ci:` or `chore:` for what no app notices. With the kit in brackets if it is about one:
`fix(web): …`. Merge it as one commit with that title.

Never change `CHANGELOG.md`, `.release-please-manifest.json` or a version by hand. The `CHANGES.md` of each kit and of the catalogue are
written by hand, as before. How a release goes is in `docs/packages.md`.

## Rules

- **Nothing goes by how long ago something happened**, unless time is the subject. Tests don't sleep: they hand in a clock.
- **No word that somebody reads is in the code.** It comes from `catalogue/cases/words.json` or `reasons.json` by its id.
- **No secrets in any file**: no keys, tokens or passwords, and no addresses of private servers. Look for them before each commit. The
  hook in `.githooks/pre-commit` does it with gitleaks, once it is switched on in a clone:

  ```sh
  brew install gitleaks
  git config core.hooksPath .githooks
  ```

- What is taken from others keeps its licence, and is named in the `THIRD_PARTY.md` beside it.
