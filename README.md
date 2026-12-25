# Skythread

Guide a butterfly koi across five skies to bring home 50 stars. Your wake is a golden thread. Draw a loop around a star and cross your own thread to catch it. Speed helps, but the richest rewards come from choosing what to put inside a loop.

![Skythread title screen](screenshots/Menu.png)

## Launch

For the single-file version, open [Skythread.html](dist/Skythread.html) on GitHub, choose **Download raw file**, then double-click the downloaded file.

Double-click **index.html** in the extracted Skythread folder, or run this PowerShell command from that folder.

```powershell
Start-Process .\index.html
```

The standalone **Skythread.html** release works by itself. Open it directly in a modern desktop browser. Both versions run offline. Full screen and a landscape window give you the most room. No server, account, package installation or network connection is needed.

## Flight guide

| Action | Control |
| --- | --- |
| Steer | Move the pointer without holding a button, use WASD or the arrow keys, or drag on a touchscreen |
| Capture | Fly around targets and cross the bright part of your trail |
| Dash | Left click, Space or the touch Dash button |
| Pause and resume | P, Escape or the pause and resume controls |
| Restart from stage one | R or Restart run on the pause screen |
| Full screen, music and effects | Separate controls in the upper right |

The countdown begins when you move. The dotted ring shows a first loop. Your thread has a limited length, so start small. The thin lines between nearby stars suggest groups you can catch together.

Each star is worth 100 points. Each pair of stars in the same loop adds 100 points, so two together earn 300 and three earn 600. A mine costs one heart on contact with the koi's head. Trap a mine for 75 points. Trap a mine and a star together to trigger a Sunburst, worth another 100 points plus 75 per nearby mine destroyed. Loop a cyan hourglass for five seconds. A dash protects you briefly and recharges in three seconds.

Clear the target before the countdown expires. Each remaining second, rounded up, earns 10 points. You regain one heart between stages, up to three. Running out of hearts or time ends the run. Try a new flight for different formations after the first stage.

## Screenshots

| First Light | Night Bloom |
| --- | --- |
| ![Looping around a pair of stars](screenshots/First-Light.png) | ![Flying past mines at night](screenshots/Night-Bloom.png) |

[Sunburst](screenshots/Sunburst.png) · [Victory](screenshots/Victory.png) · [Portrait layout](screenshots/Portrait.png)

## Source and assets

- `index.html`, `styles.css` and `ui.js` contain the menu, help, HUD, controls and result screens.
- `game.js` contains the fixed-step simulation, steering, collisions, loop detection, scoring, stage logic and local preferences.
- `art.js` draws the articulated koi, individually animated fins, atmospheric layers, sky objects, trail, and effects with Canvas 2D.
- `audio.js` handles HTML audio playback and Web Audio sound effects.
- `assets/` contains original generated menu and sky illustrations, the instrumental soundtrack created with OpenAI Sound and encoded as MP3, and local copies of Cinzel Decorative, Cormorant Garamond and Outfit with their SIL Open Font License files.

To rebuild the bundled release after editing, run `node build.cjs dist/Skythread.html` with Node.js from this folder. No npm packages are needed. The default output without a path is `../Skythread.html`.

## Verification and limits

Chrome on Windows was used for local and offline playtests with real-time pointer and keyboard input. Accelerated browser tests used scripted steering to complete the five stages, exercise both loss conditions and verify scoring. Focused scenarios checked the hourglass, dash and Sunburst. Desktop and narrow layouts were inspected. Touchscreen hardware and other browsers were not independently tested.

Music begins after interaction. The high score and audio settings use browser-local storage where available. Storage may be separate for each file path, browser or profile. There is no mid-run save. Reloading starts at the title screen.
