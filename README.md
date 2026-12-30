**English** · [Español](README.es.md)

# ZX-V for Visual Studio Code

Program [ZX-V](https://zx-v.org/) from VS Code: both
BASICs with colours and snippets, build and run with the ZX-V tools, the
emulator inside the editor and C and assembly debugging with GDB.

![A ROM BASIC program running in the emulator panel, next to its code](images/screenshots/emulator.en.png)

The extension does not bundle the tools: it uses the ones you have installed
(a [ZX-V release](https://github.com/cronomantic/ZX-V/releases), the SDK, the
RISC-V compiler, `zxbc`). It only carries the emulator web core, taken from
the release.

## What it does

### Both BASICs

`.bas` files can be in two different BASICs, and the extension tells them
apart:

| Language | What it is |
|---|---|
| **ZX-V BASIC** (`zxv-basic`) | The machine ROM BASIC, with line numbers. It is loaded as it is with `LOAD`. |
| **ZX Basic** (`zxv-zxbasic`) | Boriel's compiler with the ZX-V target (`zxbc --arch=zxv`) and the `zxv.bas` library. It builds a `.zxv`. |

When a `.bas` is opened, its language comes from, in this order:

1. `files.associations`, if you map it to `zxv-basic` or `zxv-zxbasic` (for
   globs: `"**/zxbasic/**/*.bas": "zxv-zxbasic"`);
2. what you chose for that file with **ZX-V: Choose the BASIC dialect** (or
   by changing the language in the status bar);
3. the folder setting `zxv.basicDialect` (`auto`, `zxv-basic` or `zxv-zxbasic`);
4. in `auto`, the content: almost every line numbered is the ROM BASIC;
   `#include`, `SUB`, `DIM x AS ...`, `ASM`, `DO`... is ZX Basic;
   `DEF PROC` and `@name` labels, the ROM one.

Each one has its grammar, snippets and language configuration (comments,
brackets, folding). The grammars are **not written by hand**:
`scripts/gen-grammars.mjs` generates them from the sources:

- the ROM BASIC: the keywords as the tokenizer sees them, from
  `check_keywords()` in the `zxv-check.js` of a ZX-V release (0.7.1 or
  later; the one `npm run web` puts in `media/web`), and the keyword index of
  the reference
  (`docs/{en,es}/basic/reference.md`). As on the machine, the ZX-V
  statements (`MODE`, `SPRITE`...) are only recognised at the start of a
  statement, and no keyword inside a name;
- ZX Basic: the `zxbc` keywords (`src/zxbc/keywords.py`), its directives and
  the `zxv.bas` commands of the
  [fork with the zxv target](https://github.com/cronomantic/zxbasic/tree/zxv).

The ROM BASIC snippets number their lines after the ones around them (in
tens if they fit): type `30 for` and pick the snippet.

**Help on hover.** In the ROM BASIC, over a keyword (also `GOTO`,
`DEF PROC` or a `@name` label) you get its syntax, the first paragraph of
its reference entry and a link to the whole entry, in English or Spanish
after the VS Code language. `gen-grammars.mjs` takes it from
`docs/{en,es}/basic/reference.md`. In ZX Basic, over a `zxv.bas` command
you get its signature and description (in English, the library's).

![Help on hover over SPRITE: syntax, description and link to the reference](images/screenshots/hover.en.png)

**Errors as you type.** In the ROM BASIC, each line is checked as `LOAD`
reads it (the same tokenizer and the same check as the machine editor when
you press Enter), with the ROM BASIC itself compiled to WebAssembly:
`zxv-check.js`, in `zxv-web.zip` since ZX-V 0.6.2 (it is the `zxv-check`
command of the releases). It marks the error in place with the machine
report (`C Nonsense in BASIC`...) and warns about repeated line numbers.
Only syntax: the errors that come up when running come from `RUN`. Turn it
off with `zxv.basicCheck`.

![A syntax error marked in place and in Problems as the machine reports it](images/screenshots/errors.en.png)

> **With other ZX Basic extensions.** This extension's ZX Basic language is
> `zxv-zxbasic`, apart from the `zxbasic` of *ZX-Basic* (jsjlogin) and the
> `borielbasic` of *Boriel Basic* (rtorralba), so they live together: what
> this one adds is the ZX-V part (`zxv.bas`, RISC-V assembler, building with
> `--arch=zxv`). With `zxv.claimBasFiles` (on), `.bas` files that VS Code
> opens as Visual Basic, `zxbasic` or `borielbasic` switch to one of the ZX-V
> BASICs; turn it off if you prefer those extensions to keep theirs (and
> change the language by hand in the status bar).

### New project

**ZX-V: New project** asks for the kind, the name and where, and creates a
folder ready for F5:

| Kind | What it brings |
|---|---|
| C | `main.c`, the `Makefile` of the SDK guide (with `OPT=-Og` to debug), `launch.json` with the "ZX-V: GDB" configuration and `c_cpp_properties.json` with the SDK headers for IntelliSense. If it does not know where the SDK is, it asks (and can save it in `zxv.sdkPath`). |
| RISC-V assembly | The same as the C one, with `main.S` instead of `main.c`: a short program that calls the system routines with `ZXV_CALL`. The `Makefile` builds every `.S` in the folder (and every `.c`, if there are any: you can mix them) and links with the SDK's `zxv.ld`. |
| ZX-V ROM BASIC | `NAME.bas` with line numbers and `zxv.basicDialect` in the folder |
| ZX Basic | `NAME.bas` with `#include <zxv.bas>` and a 60 frames per second loop with double buffer |

Then it opens it (in this window, in a new one or added to the workspace)
with the main file in view.

In an assembly project, `.S` files open as **RISC-V assembly (ZX-V)**
(`zxv-asm`): colours for the instructions of the ZX-V processor, the
registers, the directives, the preprocessor and the `ZXV_` names of `zxv.h`,
and breakpoints with a click in the margin. It comes from
`files.associations` in the project's `.vscode/settings.json`: the `.S` files
of your other folders stay as they were. To use it in a folder of your own
(the SDK one, for instance), put the same in its settings:

```json
"files.associations": { "*.S": "zxv-asm" }
```

### Build and run

| Command | What it does |
|---|---|
| **ZX-V: Build** | C and assembly: `make` in the `Makefile` folder (passing `SDK=` from `zxv.sdkPath`). In the SDK, a file in `examples/NAME/` builds only `build/NAME.zxv`. ZX Basic: `zxbc --arch=zxv -o NAME.zxv`. |
| **ZX-V: Run in zxv-sdl** (F5 in ROM BASIC) | Builds if needed and opens the program in `zxv-sdl`, with its folder as SD card: `--sd FOLDER --type 'LOAD "program.zxv"'` (plus `: RUN` for a listing). |
| **ZX-V: Run in the editor** | The same, in the emulator panel. |
| **ZX-V: Run on the board** | The same, on the real machine: it sends the program and the files of its folder to the card through the board's J5 header, with a 3.3 V USB-serial adapter and `zxv-link` (ZX-V 0.10 or later; [how to connect it](https://github.com/cronomantic/ZX-V/blob/main/docs/en/hardware/firmware.md#loading-programs-from-the-pc-j5)). What is already on the card, unchanged, is not sent again. The port, `zxv.boardPort`: if empty, it is chosen the first time. |
| **ZX-V: Run on the board straight into memory** | The machine loads it from the PC and runs it, without copying anything to the card (`zxv-link run --pc`, ZX-V protocol 6). `zxv-link` keeps serving it while the machine has it open (a program with code banks reads them from it) until the program closes it or ends, or you stop it: from the notification or the status bar. Meanwhile the J5 port is busy. Other files the program loads must be on the machine. |

From the Explorer's context menu, a program that is already built runs as it
is too: a `.zxv`, a ROM BASIC program saved with `SAVE` (`.zvb`) or a
Spectrum tape (`.tap`, `.tzx`). If a `.zvb` or `.tap` was saved without
`LINE`, it starts with `GO TO 0` after `LOAD`, which keeps the variables
saved with it (`RUN` would clear them).

`gcc`, assembler, linker and `zxbc` errors go to the Problems panel (problem
matchers `$zxv-gcc`, `$zxv-ld` and `$zxbc`). There are also `"type": "zxv"` tasks for
`tasks.json`:

```json
{ "type": "zxv", "action": "make", "file": "${file}", "label": "ZX-V: make" }
{ "type": "zxv", "action": "zxbc", "file": "${file}", "label": "ZX-V: zxbc" }
{ "type": "zxv", "action": "run", "file": "${workspaceFolder}/build/game.zxv", "label": "ZX-V: play" }
```

### The board: its card and its ROM

In the explorer panel, **ZX-V: the board** shows the card (`SD:`) and the
ROM (read only) of the real machine, through the J5 header or over Wi-Fi
with a Pico 2 W (the port, `zxv.boardPort`: a `COM5` or a
`ZX-V-1A2B (192.168.0.24)`; **Choose the board** changes it). It needs ZX-V
protocol 6. With the menu of each one:

- **Run on the board** (also the ▶ button of each program): it goes into
  its folder and loads it, so it finds its files.
- **Fetch to the PC...**: to a folder, the workspace's at first. Several
  files of the same name from different folders can go each inside its
  folder.
- **Send to the board...**: files from the PC to that folder (to the root
  from the view's bar, or from the file explorer's menu). They can be
  **dropped** on the view: on a folder, or on a file or the *Empty* line to
  go to its folder.
- **New folder...**, **Rename...** and **Delete** (folders, with what is
  inside).

**Replacing and deleting ask first**: the card has no recycle bin. Before
sending, the view reads the folder again: only what you agree to is
replaced, and if the folder cannot be read nothing is sent. The calls to
`zxv-link` go one at a time, and the port is checked once (again if it
fails). Through the J5 header only one program can have the port open: if
`EXT:` or a program straight into memory is being served, the view says so
and offers to stop it. Over the network it isn't needed.

### The emulator inside the editor

A panel with the same machine as the web version (the `zxv-web.zip` core),
with its BASIC, sound, keyboard, mouse and joysticks. When you run a program,
the panel copies the program and the files of its folder (`.gfx`, `.zxm`, `.pt3`,
`.afb`, `.wav`...) to its card, loads it with `LOAD` and loads it again when you
rebuild it or save the `.bas`. The panel card is kept between sessions, and
so is the editor's key click if you turn it off in its EDIT menu (ZX-V 0.9).
With the mouse over the picture, the bar says where it points, with the
numbers to type: `AT 10,5 · x,y 43,85 · PLOT 43,90` (the row and the column in
characters, the pixel from the top and the same pixel as `PLOT` counts it,
from the bottom; ZX-V 1.1).

### Publishing on the web

**ZX-V: Publish on the web** makes the page of a single game, the one that
starts by itself without showing the BASIC ([the guide](https://github.com/cronomantic/ZX-V/blob/main/docs/en/sdk/web.md)),
with the SDK's `sdk/tools/mkweb.py` and the web core the extension carries.
It builds the program and uses the `game.json` of the project folder; the
first time it creates it with the program, the files it loads (`.gfx`,
`.zxm`, `.pt3`, `.afb`, `.wav`...) and the title, so you can change the language, the
border or the touch controls. For a game with a version in each language,
`start_en` and `title_en` in `game.json` give the program (one of its
`files`) and the title used when the page is in English (ZX-V 1.1). It leaves the page in `web/` and a
`NAME-web.zip` to upload to itch.io, and opens it in the browser if you want.

### Previews

Opening a game file shows or plays it, instead of its bytes:

| File | What you get |
|---|---|
| `.gfx` | Its sprites, tiles, maps (with their tiles, flips and the transparency of each cell), mode 7 textures and screens (`SAVE "x" SCREEN$`, with their mode, border and palette if they carry one), with the machine palette and an unsmoothed zoom |
| `.zxm`, `.pt3`, `.pt2`, `.stc`, `.asc`, `.psg`, `.mod`, `.s3m`, `.xm`, `.vgm`, `.vgz` | A player: it plays on the real machine (the web core) with `MUSIC PLAY`, `MUSIC PAUSE` and `MUSIC STOP` (`.zxm`, MOD, S3M, XM and VGM, with ZX-V 0.10 or later) |
| `.afb`, `.afx` | A button for each effect of the bank (`SFX n`) |
| `.zvb` | A ROM BASIC program saved with `SAVE`: its listing, as `LIST` shows it, its variables, the line it starts at (`LINE`) and its loading screen (`SAVE "x" LINE n SCREEN$`, in its own colours if saved after `PALETTE`). For a protected one (`SAVE "x" LINE n PROTECT`) it shows neither the listing nor the variables, like the machine: only its start line, its size and its loading screen; it still runs. **Open as a listing** puts it in a new ROM BASIC document, to edit it or save it as `.bas` |
| `.zvd` | An array saved with `SAVE "x" DATA` |
| `.scr` | A Spectrum screen (the 6,912 bytes of the Spectrum's tools, with attributes), with its colours |

![Preview of a .gfx: sprites, tiles and maps](images/screenshots/gfx.en.png)

They load again when the file is saved (from `zxv-gfx` or `zxv-tracker`,
for example). To see the bytes, **Reopen Editor With...** > Text Editor.

### Debugging C and assembly with GDB

The emulator is the GDB server (`zxv-sdl --gdb PORT`) and the debugger is the
one in Microsoft's [C/C++](https://marketplace.visualstudio.com/items?itemName=ms-vscode.cpptools)
extension. In `launch.json`:

```json
{
  "type": "zxv",
  "request": "launch",
  "name": "ZX-V: GDB",
  "program": "${workspaceFolder}/build/hello.elf"
}
```

It builds with `make`, starts `zxv-sdl` with `--gdb` and the `.zxv` next to
the `.elf`, and connects GDB (`cppdbg` with `miDebuggerServerAddress`). When
you stop, the emulator closes. To see variables step by step, build with
`-Og` (`EXTRA_CFLAGS=-Og` in `zxv.makeArgs`).

"Step Over" (F10) goes over the system calls (`zxv_cls`, `ZXV_CALL`...), which
are in the ROM: the extension gives GDB a script (`data/zxv-gdb.py`) so that
it knows how to come back from it. In assembly, start the labels inside a
routine with `.L` (`.Lloop:`): GDB takes the others for functions, and F10
gets lost when going from one to the next.

![Stopped at a breakpoint in a C program, with its local variables and call stack](images/screenshots/debug.en.png)

If you prefer to see everything, **ZX-V: Add a GDB debug configuration**
writes a plain `cppdbg` configuration to `launch.json` and its
`preLaunchTask` (the `gdb-server` task) to `tasks.json`.

**With code banks** (the ones from the ZX-V SDK's `zxvbanks.py`), several
functions share an address. If the program has them (there is a
`PROGRAM.bancos/gdb/` next to the `.elf`), the extension gives GDB the SDK's
`tools/zxvbanks-gdb.py` script, looking for it in `zxv.sdkPath` or upwards
from the `.elf`. It also puts it in the configuration it writes to
`launch.json`. With it, a breakpoint in a bank function stops only while
that bank is loaded, with its file and its variables, and the call stack
goes up to the calling function. "Step Out" returns to that function,
through the bridge. "Step Into" doesn't enter a bank function: put a
breakpoint in it. With an SDK that lacks the script, the extension warns
and GDB debugs without knowing which bank is there. See "With code banks"
in the SDK guide.

### Debugging ROM BASIC

With a ROM BASIC listing open, F5 (or the `zxv-basic` type in
`launch.json`) loads it in the emulator panel and debugs it like any other
language:

```json
{
  "type": "zxv-basic",
  "request": "launch",
  "name": "ZX-V: BASIC",
  "program": "${file}",
  "stopOnEntry": false,
  "target": "panel"
}
```

With `"target": "emulator"` it runs in `zxv-sdl` instead (`--basic-debug`,
the tools of `zxv.toolsPath`), in its own window, which closes when the
session ends; with `"target": "zxv"`, in `zxv`, the desktop app (ZX-V 0.8
or later); and with `"target": "board"`, on the real machine, through the
board's J5 header (`zxv-link serve`, ZX-V 0.10 or later), like «ZX-V: Run on
the board» (the **ZX-V: BASIC (placa)** configuration comes with it).

- **Breakpoints** on a line, or on one statement of the line (Shift+F9 or
  the inline breakpoint), with a condition (`x>10`), a hit count or a
  message (logpoints, `{expression}` inside).
- **Pause, continue and step by statements**: each `:`, `THEN` and `ELSE`
  is a step, and the editor highlights the statement about to run, not the
  whole line. *Step into* enters a `GO SUB` or a `PROC`, *step over* does
  not, *step out* runs to the `RETURN` or `END PROC`.
- **The call stack**: the `GO SUB` and `PROC` in progress.
- **The variables**: numbers, strings, `FOR` variables (with their limit,
  step and where their `FOR` is) and arrays, element by element.
- **Evaluating expressions** on hover, in Watch and in the Debug Console: the
  ROM evaluates them itself, so `FN`, `PEEK`, `SCREEN$`... work.
- **Stopping on errors**, before `ON ERROR` or the report: *Errors without
  ON ERROR* (on by default) or *All errors*, in the Breakpoints view.

While it is stopped, the machine keeps running (the screen, the keyboard),
with the music paused and the sound off; it comes back when you continue.
Stopping the session presses BREAK.

It needs a ROM with the BASIC debugger (ZX-V 0.7 or later, ZX-V spec §8.2):
in the web core of the extension for the panel, in `zxv-sdl` or `zxv` for
the emulator. With an older one, it says so and does not start. The
extension does not interpret the BASIC: it talks to the ROM through a
mailbox in memory, and the ROM evaluates, lists the variables and walks the
stack.

## Settings

| Setting | What for |
|---|---|
| `zxv.toolsPath` | The folder of a ZX-V release, with `zxv-sdl`, `zxv-cli` and `zxv-link` (otherwise, the PATH) |
| `zxv.boardPort` | The serial port of the adapter on the board's J5 header (`COM5`, `/dev/ttyUSB0`...) or, over Wi-Fi with a Pico 2 W (ZX-V 0.11), the machine's name (`ZX-V-1A2B`) or its IP: to run and debug on the board |
| `zxv.sdkPath` | The ZX-V `sdk` folder, passed to `make` as `SDK=` |
| `zxv.zxbcPath` | `zxbc.exe` from the fork release (1.19.0-zxv.4 or later), or `zxbc.py` (with `zxv.pythonPath`) |
| `zxv.gdbPath` | GDB for RISC-V (otherwise `riscv64-unknown-elf-gdb`, `riscv64-elf-gdb` or `gdb-multiarch` on the PATH) |
| `zxv.basicDialect` | `auto`, `zxv-basic` or `zxv-zxbasic`, per folder |
| `zxv.makeArgs`, `zxv.zxbcArgs`, `zxv.emulatorArgs` | More arguments for each tool. `zxv.zxbcArgs` brings `--enable-break` (Esc stops the program; it needs ZX Basic 1.19.0-zxv.4 or later, since in older ones it broke what `KEY`, `JOY`... return) and `-W150 -W170`, which hide the warnings the libraries (`zxv.bas` too) give for parameters read in ASM and for functions not called. For a loading screen in the `.zxv`, add `--loading-screen title.png` (a 256×192 or 512×384 PNG, or a `.gfx` with a screen; relative to the `.bas`; it needs a ZX Basic newer than 1.19.0-zxv.4) |
| `zxv.program` | The `.zxv` of a C project, if it cannot be guessed |
| `zxv.gdbPort` | The GDB server port (1234) |

## Installing it

It is on the VS Code Marketplace and on Open VSX: search for **ZX-V** in
the Extensions view (`cronomantic.zxv`). To try a `.vsix` you built, install
it from **Extensions > ... > Install from VSIX**, or with

```bash
code --install-extension zxv-VERSION.vsix
```

## Building it

```bash
npm install
npm run web         # the web core: copies zxv-web.zip from ../ZX-V/build/release/VERSION
npm run grammars    # the grammars: media/web/zxv-check.js, ../ZX-V/docs and ../zxbasic
npm test            # unit tests
npx vsce package    # zxv-VERSION.vsix
```

`npm run web -- --from PATH` uses another `zxv-web.zip` (or a folder with
it), and `npm run web -- --download` downloads it from the ZX-V release
named by `ZXV_VERSION` in `scripts/fetch-web.mjs`.
With one older than 0.6.2, which has no `zxv-check.js`, `npm run web --
--check PATH` adds one built separately (the `zxv-check-web` target of ZX-V
with `emcmake`); without it, the extension does not mark errors as you type.

`npm run grammars` reads from ZX-V only `docs/` (the public repository is
enough), and the keywords from `media/web/zxv-check.js`; `--zxv DIR`,
`--zxbasic DIR` and `--keywords FILE` (a `zxv-check.js` or the JSON of
`zxv-check --keywords`) take them from elsewhere.

The tests inside VS Code (`npm run test:vscode`) build and run the ZX-V
examples with the real tools; see `test/runTests.ts` for the variables
(`ZXV_TOOLS`, `ZXBC`, `PYTHON`...).

The same run takes the screenshots of this README (`images/screenshots`),
on Windows: with `ZXV_SCREENSHOTS=images/screenshots` and
`ZXV_SCREENSHOTS_LANG` (`en` or `es`) it sets up each scene in VS Code and
captures its window. `ZXV_TEST_EXTENSIONS_DIR` must have C/C++ (for the GDB
one) and, for `es`, the Spanish language pack; the first `es` run comes out
in English, because VS Code registers the language pack too late for it.

## Publishing it

`.github/workflows/publish.yml` publishes it on the VS Code Marketplace and
Open VSX, and leaves the `.vsix` in a GitHub release, when a tag with the
`package.json` version is pushed:

```bash
git tag -a vX.Y.Z -m "zxv X.Y.Z" && git push origin main vX.Y.Z
```

Push it after the ZX-V release it uses exists (the workflow downloads its
`zxv-web.zip`), and approve the `publish` environment in Actions.

No tokens: both stores trust that workflow (trusted publishing with OIDC),
which runs in the repository's `publish` environment. It downloads the web
core from the ZX-V release that `scripts/fetch-web.mjs` names. Open VSX is
only published to with the repository variable `PUBLISH_OPENVSX = true`. It
can be re-run safely: what a store already has is skipped.

## Licence

MIT. The web core in `media/web` belongs to ZX-V, with its licences in that
folder.
