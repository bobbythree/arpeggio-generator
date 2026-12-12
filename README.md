# Arpeggio

Build a one-bar loop by placing sounds in a scene. Each mood pairs artwork with a set of chords and instruments. The center of each object determines which background effect it picks up.

## Try it

From the repository root run `python3 -m http.server 8000 --bind 127.0.0.1` and open [the editor](http://127.0.0.1:8000/Editor/). The [original keyboard demo](http://127.0.0.1:8000/) is still available. The editor loads Tone.js, PixiJS and Pixi filters from CDNs and requires WebGL. Use localhost or HTTPS for AudioWorklet support.

1. Tap the sun to start a loop. Drag the fish into the water to hear Phaser. Try a cloud for Chorus or Delay. A drop outside a zone plays dry.
2. Add more sounds or move an existing one. Each drop sets the first note on the next available eighth note. The object pulses on its notes. Pausing lets you edit silently.
3. Select an object to change instrument, scale and volume together, rotate or remove it. The wheel rotates an object. With an object selected, use `+` / `-` to resize, `S` to cycle instruments and Delete or Backspace to remove.
4. Toggle **Zones** with the button or `D`. Hiding the outlines keeps the effects active. Changing mood or pressing **Clear** stops playback and discards the current loop.

## Play the scenery

Each landmark moves on its own and pulses when a sound there plays a note. A band of brighter particles moves left to right through the eight steps of the bar. Pause stops the note accents and leaves ambient motion running. The system’s reduced motion preference turns off both kinds of movement.

| Mood | Try these placements |
| --- | --- |
| Happy | Drift between the two clouds for Chorus and Delay, then dip into the waves for Phaser. |
| Sad | Use the lighthouse for Delay, the skyline for Reverb or the reflected lights for Vibrato. |
| Angry | Move from the volcano’s Distortion to the flames’ Chorus or the lava’s Phaser. |
| Nostalgic | Hang a note on the swing for Vibrato, then float up to the balloon for Delay. |
| Serene | Try the pagoda for Reverb, the pond ripples for Phaser or the moon for Chorus. |
| Spooky | Send a sound to the castle for Reverb, the ghost for Vibrato or the bats for Distortion. |

## Editing and verification

- Each mood SVG contains the base landscape and a named `<symbol>` per playable landmark. In `Editor/data/scenes.js`, use `zone(symbolId, effect, x, y, width, height, motion)`. Coordinates are percentages measured from the top left. The symbol, guide and hit test share the same bounds. Keep zones separate, use each effect once per mood and leave the center dry.
- Include a fallback color for gradient fills inside symbols and their shared shapes, e.g. `fill="url(#foam) #ecfbff"`. Check the result visually in WebKit. A missing fill can still pass geometry checks.
- Choose an ambient animation from `Editor/style.css`. Move the artwork inside the target so a resting sound never changes effects as the scene moves.
- Assign each sound a chord from `Editor/data/moods-chords.js` and an instrument from `Editor/audio/arpeggiator.js` in `Editor/data/arpObjects.js`.
- Run `node --test tests/*.test.mjs` with Node 22.7+ for the asset, timing, routing and drag checks. No package install is required.
- For a browser check, serve the project as above and run `npx @playwright/cli open http://127.0.0.1:8000/Editor/ --browser chrome` followed by `npx @playwright/cli run-code "$(cat tests/editor.browser.js)"`. This checks landmark rendering, drag placement, Web Audio output, playback accents and reduced motion in Chrome.
