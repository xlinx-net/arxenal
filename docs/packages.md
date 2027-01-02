# The packages

Three of the kits are packages. LVGL has none: it is taken as source, as [its README](../lvgl/README.md#adding-it-to-a-project) says.

**Nothing is published before the first release, which is 0.19.0.** Whether there is one is on the
[page of releases](https://github.com/xlinx-net/arxenal/releases). Until then take a kit from a checkout: [README.md](../README.md).

| | Where | Name |
| --- | --- | --- |
| Web | [npm](https://www.npmjs.com/package/@xlinx/arxenal) | `@xlinx/arxenal` |
| Swift | This repository, by its Git tags | `https://github.com/xlinx-net/arxenal`, with `Arxenal`, `ArxenalA2UI` and `ArxenalMath` |
| Kotlin | [Maven Central](https://central.sonatype.com/namespace/net.xlinx) | `net.xlinx:arxenal`, `net.xlinx:arxenal-a2ui`, `net.xlinx:arxenal-math` |

**All of them have the same version**, that of the repository: 0.19.0 of one is made from the same commit as 0.19.0 of another. Before 1.0 the
middle number goes up when something is new or breaks, and the last one when something is mended. So stay within one middle number, as below, and read
the kit's `CHANGES.md` before you take the next. The round of the catalogue is another number: `v` in `catalogue/components.json`.

## Web

```sh
npm install @xlinx/arxenal react react-dom      # Or: pnpm add
```

It needs React 19. In `package.json` a caret stays within the middle number below 1.0:

<!-- x-release-please-start-version -->
```json
"@xlinx/arxenal": "^0.20.0"
```
<!-- x-release-please-end -->

| Path | What |
| --- | --- |
| `@xlinx/arxenal` | The components |
| `@xlinx/arxenal/a2ui` | What an agent says in A2UI, drawn with them |
| `@xlinx/arxenal/net`, `/colour`, `/letters`, `/dates`, `/sensors`, `/scales`, `/music`, `/decks`, `/qr` | The arithmetic only, without React and the DOM |
| `@xlinx/arxenal/styles.css` | The styles, with all seven skins |
| `@xlinx/arxenal/base.css` | The styles without skins, for one from `@xlinx/arxenal/skins/<name>` or `@xlinx/arxenal/skins/<name>.css` |

## Swift

In Xcode: "Add Package Dependencies…", and the address of this repository. In `Package.swift`, with the products that are wanted:

<!-- x-release-please-start-version -->
```swift
dependencies: [
    .package(url: "https://github.com/xlinx-net/arxenal", from: "0.20.0")
],
targets: [
    .target(name: "App", dependencies: [
        .product(name: "Arxenal", package: "arxenal"),       // The components, for SwiftUI
        .product(name: "ArxenalA2UI", package: "arxenal"),   // What an agent says in A2UI
        .product(name: "ArxenalMath", package: "arxenal")    // The arithmetic
    ])
]
```
<!-- x-release-please-end -->

`from:` takes any later version below 1.0, also one that breaks something. `.upToNextMinor(from:)` in its place stays within the middle number.
It is a source package without dependencies. SwiftPM fetches the whole repository for it, with the other kits.

## Kotlin

`mavenCentral()` has to be among the repositories, and `google()` for Compose. In the app's `build.gradle.kts`, one of these. Each brings those below it:

<!-- x-release-please-start-version -->
```kotlin
dependencies {
    implementation("net.xlinx:arxenal-a2ui:0.20.0") // What an agent says in A2UI
    implementation("net.xlinx:arxenal:0.20.0")      // The components, for Compose
    implementation("net.xlinx:arxenal-math:0.20.0") // The arithmetic, without Android
}
```
<!-- x-release-please-end -->

The packages in the code are `net.arxenal`, as in `import net.arxenal.ArxSlider`. Only the group is `net.xlinx`.

`arxenal` and `arxenal-a2ui` need Android 8 (`minSdk` 26) and an app that is compiled with platform 37.2 or later:

```kotlin
android {
    compileSdk { version = release(37) { minorApiLevel = 2 } }
}
```

They are written in Kotlin 2.5. `arxenal-math` is a plain JAR for Java 11 or later.

To try a change in an app before it is published: `./gradlew publishToMavenLocal -Parxenal.version=0.19.0-local` in `android/`, and
`mavenLocal()` among the app's repositories. That needs no key.

## How a release happens

1. Each push to `main` runs the checks, and then [release-please](https://github.com/googleapis/release-please) reads the titles of the commits. It keeps one
   pull request open, with the next version and what goes into `CHANGELOG.md`.
2. **Merging that pull request is the release.** It makes the tag, such as `v0.19.0`, and the release on GitHub. For Swift that is all.
3. The packages for npm and for Maven Central are built from the tag. **Each upload waits for an approval** in its environment on GitHub, `npm` and
   `maven-central`.
4. What was uploaded for Maven Central waits once more, in the [Central Portal](https://central.sonatype.com/publishing/deployments), until somebody presses "Publish" there.
   What is on Maven Central can't be taken back or replaced.

All of it is in `.github/workflows/release.yaml`. From a desk Gradle refuses to publish, and npm refuses as the package is `private` in Git.

## Once, before the first release

For who owns the repository. None of this can be done by a workflow.

**On GitHub**

- The environments `npm` and `maven-central`, each with a reviewer who has to approve.
- In the settings for Actions: workflows may create pull requests. Else release-please can't open its own.
- A commit on `main` whose title begins with `feat:` or `fix:`. Without one there is nothing to release, and no pull request comes.

**On npm.** A package can only trust a workflow once it exists, so the first one is published by hand, from an account in the organization `xlinx` with two-factor
authentication. Give it a version below that of the first release, as npm takes each version only once. In a fresh clone, which is thrown away afterwards:

```sh
pnpm --dir web install --frozen-lockfile && pnpm --dir web build
cp LICENSE web/LICENSE && cd web
npm pkg delete private && npm pkg set version=0.0.1
npm login
npm publish --access public
```

Then say which workflow it trusts. That needs npm 11.15 or later:

```sh
npm trust github @xlinx/arxenal --file release.yaml --repo xlinx-net/arxenal --env npm --allow-publish
```

**Do this not more than two days before the first release:** npm forgets it if nothing was published that way within two days, and then it has to be made anew. After the
release npm advises to forbid tokens in the package's settings, under "Publishing access". See npm on [trusted publishing](https://docs.npmjs.com/trusted-publishers) and on
[`npm trust`](https://docs.npmjs.com/cli/v11/commands/npm-trust).

**On Maven Central**

1. An account on the [Central Portal](https://central.sonatype.org/register/central-portal/), and in it the namespace `net.xlinx`. It gives a word that has to be in a TXT record of
   `xlinx.net`, and then the namespace [is verified](https://central.sonatype.org/register/namespace/).
2. A [token of the Portal](https://central.sonatype.org/publish/generate-portal-token/), which is a name and a password of its own.
3. A [GPG key](https://central.sonatype.org/publish/requirements/gpg/) with a password, and its public half on a keyserver.
4. Four secrets in the environment `maven-central`:

| Secret | What |
| --- | --- |
| `ORG_GRADLE_PROJECT_mavenCentralUsername` | The name of the token |
| `ORG_GRADLE_PROJECT_mavenCentralPassword` | Its password |
| `ORG_GRADLE_PROJECT_signingInMemoryKey` | The private key: all that `gpg --export-secret-keys --armor <key id>` prints |
| `ORG_GRADLE_PROJECT_signingInMemoryKeyPassword` | The key's password |

GitHub shows their names in capitals. That changes nothing.
