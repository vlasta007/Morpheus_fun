# 🎅 Santa_console_curtain

A fun HPE Morpheus plugin. When you open a VM **Console**, it starts hidden behind a red theater
curtain. Santa walks on stage, says *"Ho ho ho!"*, pulls the rope, and the curtain opens to show
your console. Then he waves and walks off.

![demo](docs/santa-curtain-demo.gif)

The show takes about 12 seconds, and you can change that in the plugin settings. It starts only when the console
window has finished loading. The closed curtain covers the console while it loads.
**Click or press Esc to skip it.** Typing in the console does not skip the show.

**Reduced motion:** browsers report "reduced motion" when Windows animations are off, which is common in
Remote Desktop and Chrome Remote Desktop sessions. Those users get a **calm show**: Santa fades in at
center stage and holds the rope while the curtain opens, with no walking and no snow. Turn on the
*Full animation even when the OS asks for reduced motion* setting to always get the walking Santa.

| | |
|---|---|
| Plugin code | `santa-console-curtain` |
| Provider | `GlobalUIComponentProvider` (injects a script into every Morpheus page) |
| Plugin API | `com.morpheusdata:morpheus-plugin-api:1.2.14` (change it in `gradle.properties`) |
| Min. appliance | Morpheus 8.0.0 |
| Status | v0.5.0: ✅ works on a real appliance (Console tab); Santa size is configurable |

## How it works

Morpheus has no plugin hook that replaces the console itself, so the plugin uses a
**global UI component**. It is rendered into the main layout of every page, and its script decides
when to raise the curtain:

| Mode | When | What happens |
|---|---|---|
| `page` | The page URL matches the *Console URL pattern* | Curtain covers the whole page |
| `popup` | A console link (`target=_blank` / named window) or `window.open()` with a matching URL is opened from Morpheus | The curtain is injected into the new same-origin window. This mode covers the case where the console page does not render global components. |
| `embed` | A console widget (`.xterm`, Guacamole display, noVNC canvas, console `<iframe>`) appears in a page | Curtain covers only that widget |

Morpheus uses a strict Content-Security-Policy, so the script avoids everything a CSP blocks.
It runs inside a `<script nonce="{{nonce}}">`, builds all elements with the DOM and CSSOM
(`el.style.x = …`, never `style="…"`), and animates them with the Web Animations API. It uses no
external files and no stylesheets. Santa is an inline SVG.

## Settings

Go to **Administration → Integrations → Plugins → Santa Console Curtain → Edit**:

| Setting | Default | Meaning |
|---|---|---|
| Enabled | on | Master switch |
| December only | off | Only render during December (appliance clock) |
| Console URL pattern (regex) | `(/terminal\|/console\|novnc\|guacamole\|/vnc\|/rdp\|/ssh)` | JS regex matched against the path (and query) of the page or link, to detect consoles |
| Show duration (seconds) | 12 | How long the show lasts, 4–40 seconds |
| Santa size (% of console height) | 28 | Santa's height relative to the console area, 10–70 |
| Full animation even when the OS asks for reduced motion | off | On: always show the walking Santa and snow |
| Debug logging | on | Logs `[SantaCurtain]` lines to the browser devtools console |

## First test on your appliance

1. Build or download the jar (see below), then upload it under *Administration → Integrations → Plugins → Add*.
2. Open browser **DevTools → Console** and reload Morpheus. You should see
   `[SantaCurtain] loaded v0.1.0 {url: …, consolePage: false, …}`.
3. Open a VM console (Instance → Actions → *Open Console*, or the *Console* tab).
4. Check what the log says:
   - **Curtain shown.** It worked 🎉. Turn *Debug logging* off when you are happy with it.
   - **No curtain, and no `loaded` line in the console window.** The console page does not render
     global components, and it was not opened in a way the plugin caught. Copy the console page URL
     and tell me. Usually the fix is to adjust the *Console URL pattern* setting.
   - **No curtain, but `loaded … consolePage: false` in the console window.** The URL does not match
     the pattern. Add part of the console URL to the regex.
5. In DevTools on any Morpheus page, run `SantaCurtain.show()` to replay the show, or
   `SantaCurtain.info()` to see what the plugin detects on that page.
6. While the show runs, the log prints `SANTA CHECK OK` or `SANTA CHECK PROBLEM` with Santa's position
   and the element on top of him. The same data is in `SantaCurtain.lastCheck`.

## Build

```bash
./gradlew shadowJar        # Windows: gradlew.bat shadowJar
# -> build/libs/santa-console-curtain-0.5.0-all.jar
```

GitHub Actions also builds the jar on every push (repo **Actions** tab → run → *Artifacts*).
Tag `Santa_console_curtain-v0.5.0` to publish a GitHub Release with the jar attached.

## Preview without Morpheus

The `preview/` folder has a fake Morpheus page and a fake console page, both behind a strict CSP:

```bash
python3 -m http.server 8000      # run inside plugins/Santa_console_curtain
# open http://localhost:8000/preview/
```

## Project layout

```
Santa_console_curtain/
├── build.gradle / gradle.properties / settings.gradle / gradlew
├── src/main/groovy/com/morpheusfun/santacurtain/
│   ├── SantaConsoleCurtainPlugin.groovy        plugin entry point and settings
│   └── SantaCurtainGlobalUIProvider.groovy     decides when to render and injects the script
├── src/main/resources/
│   ├── renderer/hbs/santaCurtain.hbs           <script nonce="{{nonce}}">…</script>
│   └── santa-curtain/santa-curtain.js          curtain, Santa, snow and console detection
├── preview/                                    local test harness (+ stress/ regression pages)
└── docs/santa-curtain-demo.gif
```

## Changelog

- **0.5.0**
  - Santa is smaller by default: 28 % of the console height, down from 45 %.
  - New setting: *Santa size (% of console height)*, from 10 to 70.
  - Confirmed working on a real appliance (Console tab, Chrome Remote Desktop).

- **0.4.0**: fixes "No Santa" in Remote Desktop sessions
  - With OS *reduced motion* on, 0.3.0 skipped the walk-in, so Santa stayed off-stage. It also shortened
    the show to about 2 s. Now those users get the calm show, with Santa visible, at the configured duration.
  - New setting: *Full animation even when the OS asks for reduced motion*.
  - In embedded mode, the curtain follows the Console tab when Morpheus shifts the page layout. If the
    console widget is removed, the curtain closes.
  - `show starts` log and `SantaCurtain.info()` now report `osReducedMotion`.

- **0.3.0**: fixes "no Santa at all"
  - The full-page stage now attaches to `<html>`, not `<body>`. When the page's `<body>` had a transform,
    the stage grew to the full page height and Santa stood below the bottom of the screen.
  - Santa, the rope, the bubble and the spotlight are placed inside the part of the stage that is visible on screen.
  - Santa's SVG is built with `createElementNS` instead of `innerHTML`, so it also works under a
    Trusted Types policy.
  - Added the `SANTA CHECK` self-test log and `SantaCurtain.lastCheck`.
  - New preview stress pages: `preview/stress/transform-console.html` and `tt-console.html`.

- **0.2.0**
  - The show is slower, about 12 s by default, and adjustable with the *Show duration* setting.
  - The show waits until the console window is loaded, visible and has a real size. Before, Santa could be placed off-screen when a popup started at size 0.
  - Santa's SVG colors and size are now set with `!important`, so Morpheus's icon CSS can't hide or shrink him.
  - Only click or Esc skips the show. Typing into the console no longer does.
  - Works with consoles inside a `<dialog>` or fullscreen element.
  - Added `SantaCurtain.info()` and more debug logging.
- **0.1.0**: first version.

## Ideas for later

- Optional sound effect (*ho ho ho* plus a drum roll), off by default
- Other seasonal shows: Easter bunny, Halloween pumpkin, a New Year's countdown
- A per-user opt-out
