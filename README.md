# Arpeggio

Build a four-bar loop by placing sounds in a scene. Each mood has its own tempo, chord progression and four complementary parts. The center of each object determines which background effect it picks up.

## Try it

From the repository root run `python3 -m http.server 8000 --bind 127.0.0.1` and open [the editor](http://127.0.0.1:8000/Editor/). The [original keyboard demo](http://127.0.0.1:8000/) is still available. The editor loads Tone.js, PixiJS and Pixi filters from CDNs and requires WebGL. Use localhost or HTTPS for AudioWorklet support.

Press `?` or tap the **?** button for the controls and shortcuts. Press Escape or tap **×** to return to your loop. Playback continues while help is open.

1. Choose a mood and press **Play full loop** or the play button on an empty scene. The four parts start together in a suggested arrangement. The highlighted chord and eight beat lights show where you are in the phrase.
2. To start with one part, tap a sound, drag it into the landscape, or tap a landmark. An empty landmark adds its assigned sound. An occupied one selects the existing layer. You can also Tab to a landmark and press Enter or Space.
3. Move a sound to change its effect and restart its rhythm on the next available eighth note. Every layer follows the same chord changes. A drop outside the zones plays dry. Pause to edit silently.
4. Select a sound to switch instruments, rotate, remove, or change size and volume together. The wheel rotates an object. Use `+` / `-` to resize, `S` to cycle instruments and Delete or Backspace to remove.
5. Toggle **Zones** with the button or `D`. Hiding the outlines keeps the effects active. **Clear** discards the loop. Changing mood also discards the loop and loads the new tempo.

## Play the scenery

Each attack animates the sound and its landmark. Longer notes leave longer trails. Brighter particles follow the eight steps of the bar. Pause stops the accents while ambient motion continues. The system’s reduced motion preference disables both kinds of movement.

| Mood | BPM | Progression | Try this |
| --- | ---: | --- | --- |
| Happy | 120 | Cmaj9 · G6 · Am7 · Fmaj7 | Move a syncopated pluck from the cloud bank into the water. The stars give way to bubbles and Phaser. |
| Sad | 75 | Cm9 · A♭maj7 · E♭maj7 · Gm7 | Tap the lighthouse for delayed birds and add the skyline’s sustained cloud. Watch the rain splash. |
| Angry | 150 | C5 · D♭5 · Cm7 · B♭5 | Layer the volcano’s distorted riff with the ember in the ash. Sparks follow the accents. |
| Nostalgic | 95 | Cmaj7 · Am9 · Dm7 · G7 | Tap the balloon for a delayed cassette melody. Add the swing and watch the leaves fall. |
| Serene | 65 | Csus2 · F6/9 · Am7 · Gsus4 | Place a long drone under the moon and tap the pond to send ripples through the petals. |
| Spooky | 85 | Cdim7 · E♭dim7 · D♭aug · G7♭9 | Tap the eclipse to light the lantern. Add the castle’s low pulse beneath the orbiting wisps. |

## Editing and verification

- The tray, drag preview and canvas share the paper cutouts in `Editor/images/prints/`. Each part lists its original artwork as a fallback if the print fails to load.

- Each mood SVG contains the base landscape and a named `<symbol>` per playable landmark. In `Editor/data/scenes.js`, use `zone(symbolId, effect, x, y, width, height, motion)`. Coordinates are percentages measured from the top left. The symbol, guide and hit test share the same bounds. Keep zones separate, use each effect once per mood and leave the center dry.
- Include a fallback color for gradient fills inside symbols and their shared shapes, e.g. `fill="url(#foam) #ecfbff"`. Check the result visually in WebKit. A missing fill can still pass geometry checks.
- Choose an ambient animation from `Editor/style.css`. Move the artwork inside the target so a resting sound never changes effects as the scene moves.
- Set tempo and four chord voicings in `Editor/data/moods-chords.js`. Each voicing lists semitone offsets from C in the part’s register.
- Define the two alternating eight-step patterns in `Editor/data/arpObjects.js`. Digits index the current chord from zero, `.` rests and `-` extends a note up to the bar line. For example, `0---.2-.` holds the first tone for four steps, rests, plays the third tone for two steps and rests again.
- The first zone in a part’s list sets its initial position in the full loop. Use `null` for the dry center. The pickup shifts its rhythm by that many eighth notes. Each effect must appear in exactly one part’s zone list for landmark taps. Any sound can still be dragged anywhere.
- Run `node --test tests/*.test.mjs` with Node 22.7+ for the asset, timing, routing and drag checks. No package install is required.
- For a browser check, serve the project as above and run `npx @playwright/cli open http://127.0.0.1:8000/Editor/ --browser chrome` followed by `npx @playwright/cli run-code "$(cat tests/editor.browser.js)"`. This checks full arrangements, landmark taps and dragging, Web Audio output, playback accents and reduced motion. Replace `chrome` with `webkit` to exercise WebKit.
