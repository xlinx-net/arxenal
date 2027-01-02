# The gallery

`arxenal-gallery` shows every component in a window on macOS, Linux or Windows, with LVGL's own SDL driver. The keyboard is the
dial, and the mouse is a finger.

| Key | Does |
| --- | --- |
| Arrows | Turn the dial: right and down go on, left and up go back |
| Return | Presses it |
| Escape | Goes back: lets go of a value, closes what is open, or leaves the page |
| S | The next of the seven skins, and of those in the file after `--skin` |
| R | Switches between a round screen of 466 x 466 and a rectangular one of 800 x 480. The page starts again |

There is a page for each group of components. Those that need a screen to themselves, such as a dialog, open from the end of it.
The examples are those of the pictures in the kit's README: `../test/specimens.hpp`.

**An agent's surface** is the last of the groups: what the messages of A2UI in a file make, one message a line. It begins with `agent.jsonl`, and `--agent` names another. What goes back to the agent, such as a press with its context, is printed.

```sh
arxenal-gallery --skin ../../catalogue/seeds/examples/harbour.json --light        # A skin of one's own: skin/README.md
arxenal-gallery --show "Addresses and networks" --skin Paper --wide
arxenal-gallery --agent messages.jsonl                                            # What an agent says: one message of A2UI a line
arxenal-gallery --picture out.png --show ipv6_field --keys "right return right"       # One frame, without a window or a display
```

## Building

It needs a C++20 compiler, CMake 3.24, Ninja and SDL2. LVGL 9.5.0 is downloaded, unless `-DLVGL=/some/path` names a copy. If SDL2
is missing, CMake says what to install.

**Only macOS was built and run so far.** Linux and Windows are untested until a CI runner builds them: `ci.example.yml` is an
example of one, and never ran.

### macOS

```sh
brew install cmake ninja sdl2
cmake -S . -B build -G Ninja && cmake --build build
./build/arxenal-gallery
```

### Linux (untested)

```sh
sudo apt install g++ cmake ninja-build libsdl2-dev              # Debian, Ubuntu
sudo dnf install gcc-c++ cmake ninja-build SDL2-devel           # Fedora
cmake -S . -B build -G Ninja && cmake --build build
./build/arxenal-gallery
```

### Windows (untested)

With MSVC and vcpkg, in a developer command prompt:

```bat
vcpkg install sdl2:x64-windows
cmake -S . -B build -DCMAKE_TOOLCHAIN_FILE=%VCPKG_ROOT%\scripts\buildsystems\vcpkg.cmake
cmake --build build --config Release
build\Release\arxenal-gallery.exe
```

With MSYS2, in its UCRT64 shell:

```sh
pacman -S mingw-w64-ucrt-x86_64-{gcc,cmake,ninja,SDL2}
cmake -S . -B build -G Ninja && cmake --build build
./build/arxenal-gallery.exe
```
