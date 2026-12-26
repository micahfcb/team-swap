# Team Swap

Swap team logos until you find the hidden order.

Live at https://micahfcb.github.io/team-swap/. It is made for a phone first. On an iPhone, open it in Safari and tap **Share → Add to Home Screen** to open it full screen like an app.

It is a static site: plain HTML, CSS, and JavaScript modules with no build step and no packages. Progress is saved in the browser on this device (see "Saved data").

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page layout. The block between the `assets` markers is written by `npm run stamp`. |
| `styles.css` | All styles. Colors, type, and spacing come from the tokens at the top. |
| `js/main.js` | Starts the app. |
| `js/game.js` | The rules: shuffle, swap, count correct teams. |
| `js/teams.js` | The team lists. Edit this to add or remove teams. |
| `js/sound.js` | Short synthesized sounds. |
| `stickers/` | Team logos cut as stickers, `stickers/<league>/<id>.webp`. |
| `scripts/stickers.py` | Cuts new stickers from logo PNG files. |
| `js/store.js` | Saves and loads state under one `localStorage` key. |
| `js/shell.js` | Build label and other app plumbing. |
| `manifest.webmanifest` | Name, colors, and icons for Add to Home Screen. |
| `icons/` | `icon.svg` and the PNG icons made from it. |
| `scripts/stamp.js` | Stamps every file URL in `index.html` so phones never mix old and new files. |
| `scripts/icons.sh` | Makes the PNG icons from `icons/icon.svg` with macOS `sips`. |
| `tests/` | Node tests. `stamp.test.js` fails when a file loads without a current stamp. |

## Run locally

```sh
npm run serve    # then open http://127.0.0.1:5190 (PORT=8123 npm run serve for another port)
npm test         # unit tests and the stamp checks
```

ES modules do not load from `file://`, so always open the app through the server.

## Publish changes

The repo publishes to GitHub Pages from the `main` branch, root folder. To change the app, ask the agent:

```text
/ghp-app <the change> in team-swap
```

After editing it yourself, publish with the ghp-app script:

```sh
bash ~/.agents/skills/ghp-app/scripts/publish.sh . --message "What changed, in plain words"
```

Use the script rather than `git push`. It stamps the file URLs, runs the tests, commits with your GitHub noreply email, and waits until the live site shows the new build.

GitHub takes about a minute to publish. The app shows its build id at the bottom (for example "Build 3f9a2c1b"). When the phone shows the new id, it runs the new build. To skip the phone's 10-minute cache, open the live link with `?v=<build id>` on the end.

## Saved data

The app saves the league, the number of teams, the sound setting, the current game with the orders already tried, and the fewest swaps for each league and size. Everything lives under one `localStorage` key, `team-swap:v1`. All apps on the same `github.io` account share one storage area, so the key starts with the repo name. If storage is blocked, the app still works for the session. Safari can delete storage for sites you have not visited in 7 days, unless the app is on the Home Screen.

Team names and logos belong to their owners. This is an unofficial fan game.
