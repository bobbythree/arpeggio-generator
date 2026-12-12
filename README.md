# Arpeggio

Build a one-bar loop by placing sounds in a scene. Each mood pairs artwork with a set of chords and instruments. The center of each object determines which background effect it picks up.

## Try it

From the repository root run `python3 -m http.server 8000 --bind 127.0.0.1` and open [the editor](http://127.0.0.1:8000/Editor/). The [original keyboard demo](http://127.0.0.1:8000/) is still available. The editor loads Tone.js, PixiJS and Pixi filters from CDNs and requires WebGL. Use localhost or HTTPS for AudioWorklet support.

1. Tap the sun to start a loop. Drag the fish into the water to hear Phaser. Try a cloud for Chorus or Delay. A drop outside a zone plays dry.
2. Add more sounds or move an existing one. Each drop sets the first note on the next available eighth note. The object pulses on its notes. Pausing lets you edit silently.
3. Select an object to change instrument, scale and volume together, rotate or remove it. The wheel rotates an object. With an object selected, use `+` / `-` to resize, `S` to cycle instruments and Delete or Backspace to remove.
4. Toggle **Zones** with the button or `D`. Hiding the outlines keeps the effects active. Changing mood or pressing **Clear** stops playback and discards the current loop.

## Editing and verification

- Define the rectangles in `Editor/data/scenes.js` as percentages of the displayed artwork, measured from the top left. Leave space for dry sounds. The first matching rectangle wins.
- Assign each sound a chord from `Editor/data/moods-chords.js` and an instrument from `Editor/audio/arpeggiator.js` in `Editor/data/arpObjects.js`.
- Run `node --test tests/*.test.mjs` with Node 22.7+ for the asset, timing, routing and drag checks. No package install is required.
- For a browser check, serve the project as above and run `npx @playwright/cli open http://127.0.0.1:8000/Editor/ --browser chrome` followed by `npx @playwright/cli run-code "$(cat tests/editor.browser.js)"`. This exercises the real editor and measures Web Audio output in Chrome.
