# The name

The kit is called **Arxenal**, since 2026-12-29. Until then it was "the kit", with names that were only there to hold a place. Its domain is `arxenal.net`.

- **Arxenal** is what a person reads: the title of an app, a heading, a sentence that gives the name.
- **`net.arxenal`** begins what has to be unique in the world: packages of Kotlin, bundle identifiers, ids of apps.
- **`arxenal`** is the word for a package, a target, a header, a tool or a file.
- **"the kit"** stays an ordinary word. "The kit's sliders" are Arxenal's sliders.
- **`arx`**, `Arx` or `ARX`, is the prefix inside of the code. It is no name: nobody reads it as a title, and no package is called that.

**Where the packages are published they go by their owner, `xlinx`:** `@xlinx/arxenal` on npm, and the group `net.xlinx` on Maven Central ([packages.md](packages.md)). The packages in the Kotlin code stay `net.arxenal`.

Nothing is published before the first release, 0.19.0, and nothing is served at an address that is used as an id.

## The rule

What somebody types to get the kit into a project says `arxenal`, on the web after the organization (`@xlinx/arxenal`), and so does what a person sees and what has to be unique. **Inside of the code the prefix is `arx`**, and keeps a `Slider` of ours apart from others: `ArxSlider`, `arx::Slider`, `.arx-slider`. It is one rule for all four platforms, and for the catalogue's files.

**Decided on 2026-12-29, in the catalogue's twelfth round** (173 in `docs/catalogue-round-2.md`). When the kit got its name earlier that day the prefix stayed `kit`. Then it was decided otherwise: names of classes and files with the prefix `Kit` have `Arx`, too. `Arxnl` and `Arxenal` were the other choices.

## What a program writes to use it

| | |
| --- | --- |
| LVGL, CMake | `add_subdirectory(<this repository>/lvgl arxenal)`, `target_link_libraries(app PRIVATE arxenal)`, `#include "arxenal/arxenal.hpp"`, `using namespace arx;` |
| LVGL, ESP-IDF | `lvgl/` copied to `components/arxenal`, `REQUIRES arxenal`, and the same `#include` |
| Web | `import { Button, Stage } from "@xlinx/arxenal"`, `import "@xlinx/arxenal/styles.css"` |
| Swift | The package at the root of this repository, with its code in `swift/`, its products `Arxenal`, `ArxenalA2UI` and `ArxenalMath`, `import Arxenal` |
| Android | `implementation(project(":arxenal"))`, `import net.arxenal.ArxSlider`, and `net.arxenal.math` from `:arxenal-math` |

## What was renamed with the name

| What | Was | Is |
| --- | --- | --- |
| Packages for the web | `@kit/web`, `@kit/web-browsers` | `@xlinx/arxenal`, `@arxenal/web-browsers` |
| CMake: target, library, project names, functions and options | `kit`, `libkit.a`, `kit_test`, `kit_add_lvgl`, `KIT_SANITIZE`, `KIT_LVGL_DIR` and so on | `arxenal`, `libarxenal.a`, `arxenal_test`, `arxenal_add_lvgl`, `ARXENAL_SANITIZE`, `ARXENAL_LVGL_DIR` |
| Headers of C++ | `kit/kit.hpp`, `kit/<any>.hpp` | `arxenal/arxenal.hpp`, `arxenal/<any>.hpp` |
| Programs | `kit-skin`, `kit-gallery`; `kit_skin_make()` for a page | `arxenal-skin`, `arxenal-gallery`; `arxenal_skin_make()` |
| Swift: package, products, modules, folders, test targets | `Kit`, `KitMath` | `Arxenal`, `ArxenalMath` |
| The gallery for Apple's systems | `KitGallery.xcodeproj`, `kit.gallery`, `kit.gallery.watch`, shown as "Kit" | `ArxenalGallery.xcodeproj`, `net.arxenal.gallery`, `net.arxenal.gallery.watch`, shown as "Arxenal" |
| Android: modules, packages, namespace | `:kit`, `:kit-math`, `dev.kit`, `dev.kit.math` | `:arxenal`, `:arxenal-math`, `net.arxenal`, `net.arxenal.math` |
| Android: the demo | `dev.kit.demo`, shown as "Kit" | `net.arxenal.demo`, shown as "Arxenal" |
| Android: resources, which share one list with those of the app | `kit_word_…`, `kit_reason_…` | `arxenal_word_…`, `arxenal_reason_…` |
| Gradle properties | `kit.catalogue`, `kit.fuzz.seed`, `kit.fuzz.steps` | `arxenal.catalogue`, `arxenal.fuzz.seed`, `arxenal.fuzz.steps` |
| Environment variables of scripts and tests | `KIT_BUILD`, `KIT_CATALOGUE`, `KIT_PICTURES`, `KIT_FROM`, `KIT_ONLY`, `KIT_SCREEN`, `KIT_ONE`, `KIT_OPEN`, `KIT_FUZZ_…` | The same with `ARXENAL_` |
| The catalog for A2UI | `a2ui/kit.catalog.json`, `https://kit.invalid/a2ui/kit.catalog.json`, "The kit" | `a2ui/arxenal.catalog.json`, `https://arxenal.net/a2ui/arxenal.catalog.json`, "Arxenal" |
| The extension in design tokens | `invalid.kit.seed` | `net.arxenal.seed` |


The package for the web was `@arxenal/web` until 2026-12-31. It is `@xlinx/arxenal` since, after the organization that it will be published under.

## What was renamed with the prefix

| What | Was | Is |
| --- | --- | --- |
| Components and types in Swift and Kotlin | `KitSlider`, `KitValue`, `KitSliderOptions` | `ArxSlider`, `ArxValue`, `ArxSliderOptions` |
| What begins with a small letter there | `.kitDisabled()`, `.kitTheme`, `rememberKitSliderState()` | `.arxDisabled()`, `.arxTheme`, `rememberArxSliderState()` |
| The namespace in C++ | `kit`, `kit::Slider` | `arx`, `arx::Slider` |
| Classes, properties, attributes and animations in CSS | `.kit-…`, `--kit-…`, `data-kit-…` | `.arx-…`, `--arx-…`, `data-arx-…` |
| The kit's own keyboard on a stage | `keyboard="kit"` on the web, `.kit` in Swift | `keyboard="arx"`, `.arx` |
| `about` in the case files | `kit::colour` | `arx::colour` |
| The key in `a2ui/basic.json` for the component that stands for one of A2UI's | `kit` | `arx` |
| Files called after a type, and the string catalogs | `KitValue.swift`, `KitWords.xcstrings`, `KitReasons.xcstrings` | `ArxValue.swift`, `ArxWords.xcstrings`, `ArxReasons.xcstrings` |
| Names inside of one file or one test | `test_kit`, `KIT_ICONS`, `kit.stage`, `kit-test`, `window.kit` in the web's demo | `test_arx`, `ARX_ICONS`, `arx.stage`, `arx-test`, `window.arx` |
| The address in the examples of QR codes | `https://kit.invalid/pair?code=1234` | `https://arx.invalid/pair?code=1234` |

The old names of both tables aren't understood any more, not even as a second way: nothing was published under them.

## What still says kit

| What | Why |
| --- | --- |
| "The kit" in a sentence, also in names of tests that are one: `typingWithTheKeyboardOfTheKit` | The ordinary word for the thing |
| "Kit" as the label of a surface with a snare and a kick, and `kit` as its id in the cases | A drum kit |
| `kit` as what somebody types into a search or puts into a QR code, in tests | Any short text would do |
| `kitchen`, `-webkit-`, `UIKit` | Other words |
| Older entries of the `CHANGES.md` and dated documents in `docs/` | They say what was so then |

**A folder with a checkout** may have any name. No program in here goes by it.

## In a checkout from before

- Android: `android/kit` and `android/kit-math` can be left behind with nothing but `build/` in them. Delete them. The demo is another app to a phone: take the old one, `dev.kit.demo`, off by hand. The same goes for the gallery on an iPhone.
- LVGL: a build folder from before has the old options and targets in its cache. Take a new one.
- Swift: `.build` of before can stay. In Xcode open the new project.
- After the prefix: the web's `pnpm generate` and `pnpm build`, and a new build folder for Swift if Xcode still looks for `Kit….swift`. An app's own CSS, and tests that look for `.kit-…`, change by hand.
- A file of design tokens that `kit-skin` wrote has its shape and such under the old key. Write it again with `arxenal-skin to-tokens`. Skins and seeds can be read as before.
