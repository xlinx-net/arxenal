# Arxenal

One set of 157 components for LVGL, the web, Apple's systems and Android, held to one catalogue. They work by touch, with a dial
that turns and presses, with a keyboard, and from another program.

| Folder | What |
| --- | --- |
| [`catalogue/`](catalogue/README.md) | What each component is, as data, with the cases that all four are tested against |
| [`lvgl/`](lvgl/README.md) | The original, in C++17 for LVGL 9 |
| [`web/`](web/README.md) | For React 19 |
| [`swift/`](swift/README.md) | For SwiftUI |
| [`android/`](android/README.md) | For Jetpack Compose |
| [`docs/`](docs) | Working notes. [design.md](docs/design.md) is the plan that it began with, [name.md](docs/name.md) says where the name is used, and where the short prefix `arx` |

## Use it

**Nothing is published before the first release, 0.19.0.** From then on there is `@xlinx/arxenal` on npm, `net.xlinx:arxenal` on Maven
Central, and this repository as a package for Swift: [docs/packages.md](docs/packages.md) says how to add each. Until then, or to
change something, take it from a checkout:

- **LVGL** is taken as source: ["Adding it to a project"](lvgl/README.md#adding-it-to-a-project).
- **Web:** `pnpm install` and `pnpm build` in `web/`. Then the app depends on that folder: `"@xlinx/arxenal": "link:<path to web>"` in its `package.json`.
- **Swift:** the package is this repository, with `Package.swift` at its root: [swift/README.md](swift/README.md).
- **Android:** `./gradlew publishToMavenLocal -Parxenal.version=0.19.0-local` in `android/`, and `mavenLocal()` among the app's
  repositories.

## Work on it

[AGENTS.md](AGENTS.md) has how to run the checks of each kit, and how a change of the catalogue goes. It is for people as well.

The licence is [Apache 2.0](LICENSE). What of others is in here: [lvgl/THIRD_PARTY.md](lvgl/THIRD_PARTY.md).
