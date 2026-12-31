# Local Web Game Player (WIP)

Local Web Game Player runs compatible local HTML game exports directly in your
browser. It supports RPG Maker XP, VX, VX Ace, MV/MZ, WOLF RPG, KiriKiri, NScripter, TyranoScript, Construct 2 NW.js,
and Cocos Creator games. You can open a local
game folder or import a ZIP, then play without uploading game files to a
server.

## Demo

https://github.com/user-attachments/assets/56beacfb-855d-4bdf-87a2-8c388e0cc9b1

## Use Case

Many RPG Maker, WOLF RPG, KiriKiri, NScripter, TyranoScript, Construct 2, and Cocos Creator games are
distributed as desktop applications. This app is useful when playing web
exports on Linux or macOS through a browser.

It can also help with language study. The text overlay makes game text easier to
select with browser tools such as the Yomitan extension. Yomitan is a separate
project and is not included with this app.

## Feature Support

| Engine                 | Compatible input                                                            | Overlay and text log | Save backup  | Save import  | Engine-specific support                                                         |
| ---------------------- | --------------------------------------------------------------------------- | -------------------- | ------------ | ------------ | ------------------------------------------------------------------------------- |
| RPG Maker XP/VX/VX Ace | Web exports from [rgsstools](https://github.com/popupie/rgsstools)          | Yes                  | Yes          | Yes          | URGE WebGPU playback                                                            |
| RPG Maker MV/MZ        | Web export or extracted NW.js game                                          | Yes                  | Yes          | Yes          | Standard encrypted image/audio assets and common NW.js/Node APIs                |
| WOLF RPG               | Supports web exports from [wolftools](https://github.com/popupie/wolftools) | No                   | Yes          | Yes          | Browser Woditor playback, lazy asset loading, canvas sizing, and input handling |
| KiriKiri               | Web exports from [krkrtools](https://github.com/popupie/krkrtools)          | Yes                  | Runtime menu | Runtime menu | WebAssembly playback and positioned message text                                |
| NScripter              | Web exports from [nscriptools](https://github.com/popupie/nscriptools)      | Yes                  | Runtime menu | Runtime menu | Onscripter-Yuri WebAssembly playback, on-demand assets, and positioned text     |
| TyranoScript           | Web export or extracted desktop game, as a folder or ZIP                    | Yes                  | Yes          | Yes          | Desktop file-save configuration is redirected to browser storage                |
| Construct 2            | Web export or extracted `package.nw`                                        | Yes                  | Yes          | Yes          | Common NW.js/Node APIs                                                          |
| Cocos Creator          | Web export or extracted Electron app, as a folder or ZIP                    | Yes                  | Yes          | Yes          | Common Electron/Node APIs                                                       |

Compatibility can still vary when a game or plugin relies
on an API that the browser player does not emulate.

## Notes

- This is an unofficial player for user provided web game exports. It is not
  affiliated with or endorsed by Gotcha Gotcha Games, KADOKAWA, Degica, SmokingWOLF,
  or the TyranoScript project.
- This project is a work in progress. The source code structure, features, and supported formats may change over time. However, approach to [privacy](#privacy) will remain unchanged.
- Game saves are stored locally in your browser. Browser storage may be cleared automatically or removed by browser settings, so export your saves regularly to keep backups.

## App Flow

1. Open the app in your browser.
2. Open a folder for a large game, or import a ZIP for a smaller portable game.
3. Include the game entry point (`Game.html` for rgsstools, `index.html` for other exports).
4. Wait while the app scans the folder or imports the ZIP.
5. Select the game from the library.
6. If a session folder says `not bound`, select it and choose the
   same folder again.
7. Play the game in the player area.
8. Use Focus if the game does not receive keyboard input.
9. Use Fullscreen when you want a larger play view.
10. Use Overlay to collect game text in a readable text log.
11. Use Show to make overlay text visible on top of the game.
12. Use Guard to stop chosen keys from going into the game.
13. Download a save ZIP, or import an extracted save folder, from a game's
    options menu.

## Web Export Examples

For RPG Maker XP, VX and VX Ace, open the complete rgsstools folder or ZIP
containing `Game.html`, `Game.js`, `Game.wasm`, `urge-helper.js`, `async_mapping.js`
and `assets/`.

Other compatible web exports have an `index.html` entry point and all of the assets
needed by the game. RPG Maker MV/MZ exports usually contain folders such as
`js`, `img`, `audio`, and `data`.

Some games keep these files inside a `www` folder:

```text
GameFolder/
  www/
    index.html
    js/
    img/
    audio/
    data/
```

Other games use a flatter layout, often next to files such as `game.exe`:

```text
GameFolder/
  game.exe
  index.html
  js/
  img/
  audio/
  data/
```

TyranoScript exports commonly use this layout:

```text
GameFolder/
  index.html
  tyrano/
  data/
```

WOLF RPG games need a web export produced by [wolftools](https://github.com/popupie/wolftools).
Open the exported folder that contains `index.html`, `asset_manifest.json`, and the extracted game
assets. The player loads those assets individually as the game requests them.

KiriKiri games need a web export produced by [krkrtools](https://github.com/popupie/krkrtools).
For a combined export using shared assets, open the whole game folder or ZIP
containing both `web/` and `data/`. For a standalone export, open the export
folder containing `index.html`, `krkrz.wasm`, `browser-game.json`, and `gamedata/`.

NScripter games need a web export produced by [nscriptools](https://github.com/popupie/nscriptools).
For a combined export, open the game folder containing both `web/` and `arc/`,
or import a ZIP containing the whole game. The player opens `web/index.html`,
loads unpacked archive assets from `arc/`, and reads loose files from their
original paths. Older combined exports also work. A standalone export folder
or ZIP contains `index.html`, `onsyuri.js`, `onsyuri.wasm`, `onsyuri_index.json`,
and the exported assets.

Construct 2 NW.js exports commonly use this layout:

```text
GameFolder/
  index.html
  c2runtime.js
  data.js
  images/
  media/
```

Cocos Creator web exports commonly use this layout, sometimes nested in an
Electron application's `resources` directory:

```text
GameFolder/
  index.html
  application.js
  cocos-js/
  src/
  assets/
```

Desktop wrapper files such as Electron's `main.js`, `package.json`, and
`node_modules` are not needed for browser playback. The player automatically
uses browser storage for TyranoScript exports that were configured for desktop
file saves.

## Extracting Packaged Desktop Games

Extraction does not guarantee browser compatibility. Games that depend on
unsupported Electron or Node.js APIs may still fail. Password-encrypted archives
and DRM-protected packages are not supported. Standard RPG Maker MV/MZ encrypted
image and audio assets are supported when the export includes a usable
encryption key.

### NW.js games packaged as `package.nw`

The player does not extract `package.nw` automatically. A typical Construct 2
`package.nw` is a ZIP archive, so extract it into a new folder with an archive
tool or the command line:

```sh
unzip "/path/to/package.nw" -d "./nw_extract"
```

Open the extracted folder that directly contains `index.html`. Construct 2
exports normally also contain `c2runtime.js` and `data.js`. The player serves
the extracted images, audio, scripts, and other assets as separate files when
the game requests them; it does not load `package.nw` as one large asset.

### Electron games packaged as `app.asar`

Electron can bundle an application's source files into `app.asar`. The archive
is usually inside `Game.app/Contents/Resources` on macOS or the game's
`resources` folder on Windows. Packaged Linux applications commonly use the
same `resources` folder layout.

Extract the archive into a new folder without modifying the installed game:

```sh
pnpm dlx @electron/asar extract "/path/to/resources/app.asar" "./electron_extract"
```

The current [official `@electron/asar` CLI](https://github.com/electron/asar)
requires Node.js 22.12 or newer.

If `app.asar.unpacked` exists, copy its contents into the extracted folder while
preserving its subdirectories. Then find the folder containing a compatible web
entry point. For TyranoScript, look for `index.html`, `tyrano`, and `data`. For
RPG Maker MV or MZ, look for `index.html`, `js`, and `data`, sometimes inside a
`www` folder. Open that folder in Local Web Game Player.

### Games distributed as a packaged executable

Enigma Virtual Box can bundle a game's files into its Windows executable. The
[official `evbunpack` project](https://github.com/mos9527/evbunpack) provides a
command-line tool and prebuilt Windows releases for extracting these files.

Extract the executable into a new folder without modifying the original game:

```sh
evbunpack "/path/to/Game.exe" "./evb_extract"
```

In the extracted folder, look for the same web entry point and supporting
folders described above. The game files may be nested inside one or more
subdirectories; open the folder that directly contains `index.html`.

## Desktop API Compatibility

For extracted RPG Maker and NW.js games, the player provides
compatibility layers for common `path`, `fs`, `process`, `os`, `Buffer`,
`events`, `stream`, `util`, `url`, `querystring`, `assert`, `timers`,
`child_process`, RxJS, Lodash, Tween.js, SheetJS (`xlsx`), NW.js, and Electron
calls. CommonJS modules can also be loaded from the game folder or
`node_modules`, including packages that use a
`package.json` `main` or string `browser` entry.

## Local Setup

Install dependencies:

```sh
pnpm install
```

Start the development server:

```sh
pnpm run dev
```

Build the app:

```sh
pnpm run build
```

Preview the production build:

```sh
pnpm run preview
```

## Privacy

The app is built for your own local game files. This project does not provide
game files. Nothing is uploaded by this app or stored on a server.

This is a backendless static web app. It does not need a server database or user
accounts.

Your browser may still limit or clear storage based on its own settings. Export
your saves when you want to keep a backup outside the browser.

ZIP imports are stored in browser storage. Folder opens may be persistent when
the browser supports folder handles, or session-only when it only supports the
older folder picker.
