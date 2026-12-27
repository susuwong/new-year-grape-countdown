# New Year Grape Countdown

A playful New Year countdown inspired by the Spanish tradition of *las doce uvas*: at midnight on New Year's Eve, eat one grape with each of the 12 chimes and make a wish for each month of the coming year.

![The five main screens: countdown, last minute, pick up your grapes, monthly wish, Happy New Year](docs/preview.png)

**Play it in your browser: [English](https://susuwong.github.io/new-year-grape-countdown/en/) · [简体中文](https://susuwong.github.io/new-year-grape-countdown/)**

## What it does

1. **Countdown.** A smiling clock counts down the days, hours, minutes and seconds to midnight on January 1. A small grape rolls around the dial as the second hand.
2. **Last 60 seconds.** A short cue plays and the seconds fill the screen. At 15 seconds it says 拿起葡萄 ("pick up your grapes"), and at 5 seconds 准备 ("get ready").
3. **Midnight.** The bell rings 12 times, once every 3 seconds. With each chime a different grape in a party hat pops up with the month and "my wish is…".
4. **Happy New Year.** All 12 grapes come back as one bunch.

The screens above show the Simplified Chinese version. The English version in `en/` has the same artwork, animation and sound, with English lettering.

## Run it

No install, server or internet connection is needed. Download the repository, keep the `dist` folder together, and open `dist/index.html` (Chinese) or `en/dist/index.html` (English) in a modern browser.

- **Turn on sound:** tap or click once. Browsers do not allow sound before that.
- **Preview the show early:** tap again while the "提前体验" ("Tap for a preview") hint is visible. Tap during the preview to skip ahead to the last 16 seconds.
- The countdown follows your device's clock and time zone.

## Package it for Xiaohongshu (RED) mini tools

The contents of `dist` are written for the offline mini tool format: `index.html` at the root, no network requests and no inline scripts. Zip the contents, not the folder itself:

```bash
cd dist && zip -r ../new-year-grape-countdown.zip .
```

Test the ZIP in the platform's simulator and on real iPhone and Android devices before submitting it for review.

## How it works

- Plain HTML, CSS and JavaScript, with no runtime dependencies.
- Every frame is calculated from the time left until midnight, so opening the page late or returning from the background always shows the right moment.
- The bell and chimes are synthesized with the Web Audio API. There are no audio files.
- Animation is reduced when the device asks for reduced motion.

| Path | Contents |
| --- | --- |
| `dist/` | The finished tool, ready to open or zip |
| `src/app.js`, `src/style.css` | Timing, animation, sound and layout |
| `src/build.py`, `src/art/` | Generates the illustrations and lettering into `dist/` |
| `en/` | The English version, with its own `src/` and `dist/` |
| `test/` | Browser test that simulates midnight |

To rebuild after a change:

```bash
pip install -r src/requirements.txt
python3 src/build.py      # Chinese
python3 en/src/build.py   # English
```

The live page is served from the `gh-pages` branch, which holds a copy of `dist/`, plus `en/dist/` as `en/`.

To run the test (about two minutes):

```bash
npm install && npx playwright install chromium
npm test
```

## Credits

The Chinese and English lettering is based on [Chiron GoRound TC](https://github.com/chiron-fonts/chiron-go-round-tc), licensed under the SIL Open Font License 1.1 (see `src/art/OFL.txt`). Two characters were redrawn in their Simplified Chinese forms.
