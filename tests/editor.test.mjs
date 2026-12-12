import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { arpObjects } from '../Editor/data/arpObjects.js';
import { moods } from '../Editor/data/moods-chords.js';
import { effectAt, scenes } from '../Editor/data/scenes.js';
import { enableDrag } from '../Editor/utils/drag.js';
import * as audio from '../Editor/audio/arpeggiator.js';

test('each sound has a playable chord, image and instrument in its mood', () => {
    const assetExists = path => existsSync(new URL('../Editor/' + path, import.meta.url));
    for (const [name, scene] of Object.entries(scenes)) {
        assert.ok(assetExists(scene.backgroundImage) && assetExists(scene.particles));
        const sounds = Object.values(arpObjects).filter(sound => sound.mood === name);
        assert.ok(new Set(sounds.map(sound => sound.synthName)).size > 1);
        for (const sound of sounds) {
            const intervals = moods[name][sound.chordName].chordIntervalsSemiTones;
            assert.ok(intervals.length > 0 && intervals.length <= audio.steps);
            assert.ok(audio.synthNames.includes(sound.synthName));
            assert.ok(assetExists(sound.image));
        }
    }
});

test('every effect has its own landmark with an unambiguous drop target', () => {
    const effects = ['bitCrusher', 'chorus', 'delay', 'distortion', 'phaser', 'reverb', 'vibrato'];
    for (const [mood, { effectors, backgroundImage }] of Object.entries(scenes)) {
        const art = readFileSync(new URL('../Editor/' + backgroundImage, import.meta.url), 'utf8');
        assert.deepEqual(effectors.map(area => area.effect).sort(),
            mood === 'happy' ? ['chorus', 'delay', 'phaser'] : effects);
        assert.equal(new Set(effectors.map(area => area.landmark)).size, effectors.length);
        for (const [index, area] of effectors.entries()) {
            const { landmark, x, y, width, height } = area;
            assert.match(art, new RegExp(`<symbol [^>]*id="${landmark}"`));
            assert.ok(width > 0 && height > 0 && x >= 0 && y >= 0 && x + width <= 100 && y + height <= 100);
            for (const other of effectors.slice(index + 1)) {
                assert.ok(x + width < other.x || other.x + other.width < x ||
                    y + height < other.y || other.y + other.height < y,
                `${mood} overlaps ${landmark} and ${other.landmark}`);
            }
        }
    }
});

test('landmark fills stay visible if the browser cannot resolve an external SVG paint server', () => {
    for (const { backgroundImage } of Object.values(scenes)) {
        const art = readFileSync(new URL('../Editor/' + backgroundImage, import.meta.url), 'utf8');
        // WebKit can report a nonempty bounding box even when the fill disappears.
        for (const [block] of art.matchAll(/<(defs|symbol)\b[^>]*>[\s\S]*?<\/\1>/g)) {
            assert.doesNotMatch(block, /fill="url\(#[^)]+\)"/, backgroundImage);
        }
    }
});

test('zone boundaries follow the artwork, including both ends of the ocean', () => {
    for (const scene of Object.values(scenes)) {
        assert.equal(effectAt(scene, 50, 50), undefined);
        for (const { x, y, width, height, effect } of scene.effectors) {
            assert.equal(effectAt(scene, x, y), effect);
            assert.equal(effectAt(scene, x + width, y + height), effect);
        }
    }
    assert.equal(effectAt(scenes.happy, 2, 65.99), undefined);
    assert.equal(effectAt(scenes.happy, 98, 66), 'phaser');
});

test('only the captured pointer moves and releases the original target', () => {
    const surface = new EventTarget();
    let captured;
    surface.setPointerCapture = id => captured = id;
    const events = [];
    enableDrag(surface, {
        pick: e => e.clientX,
        begin: target => events.push(['start', target]),
        move: target => events.push(['move', target]),
        end: (target, event, moved, cancelled) => events.push(['end', target, moved, cancelled]),
    });
    function send(type, clientX, pointerId = 1) {
        surface.dispatchEvent(Object.assign(new Event(type), {
            pointerId, clientX, clientY: 0, isPrimary: true, button: 0,
        }));
    }
    send('pointerdown', 10);
    assert.equal(captured, 1);
    send('pointermove', 12);
    send('pointermove', 100);
    send('pointerup', 100, 2);
    send('pointerup', 100);
    send('lostpointercapture', 100);
    send('pointerdown', 20);
    send('pointercancel', 20);
    assert.deepEqual(events, [
        ['start', 10], ['move', 10], ['end', 10, true, false], ['end', 20, false, true],
    ]);
});

test('each arp owns one signal path and retimes independently across the bar', async t => {
    let tick;
    const transport = {
        bpm: {}, scheduleRepeat: fn => tick = fn, start() {}, stop() {},
    };
    class Node {
        wet = {};
        played = [];
        constructor(value) { this.volume = { value, rampTo(n) { this.value = n; } }; }
        toDestination() { return this; }
        connect(node) { this.path = [node]; return this; }
        chain(...nodes) { this.path = nodes; }
        triggerAttackRelease(note) { this.played.push(note); }
        dispose() { this.disposed = true; }
    }
    globalThis.Tone = {
        Frequency: () => ({ transpose: n => ({ toFrequency: () => n }) }),
        start() {}, getTransport: () => transport, getDraw: () => ({ schedule: fn => fn() }),
        Volume: Node, Limiter: Node, PolySynth: Node, FMSynth: Node, FeedbackDelay: Node,
    };
    t.after(() => { delete globalThis.Tone; });

    const first = audio.addArp(arpObjects.rock);
    const second = audio.addArp(arpObjects.sun);
    audio.moveArp(first, 'delay', true);
    audio.moveArp(second, 'delay', true);
    await audio.start(() => {});
    assert.notEqual(first.insert, second.insert);
    assert.deepEqual(first.synth.path, [first.insert, first.output]);
    for (let i = 0; i < 7; i++) tick(i);
    assert.deepEqual(first.synth.played, [0, 4, 7, 12]);

    audio.setSize(first, 20);
    assert.equal(first.size, 1);
    audio.setSize(first, 0.5);
    audio.setSynth(first, 'fmsynth');
    assert.equal(first.output.volume.value, audio.volumeFor(0.5));
    assert.deepEqual(first.synth.path, [first.insert, first.output]);
    const insert = first.insert;
    audio.beginMove(first);
    assert.ok(first.output.mute);
    audio.moveArp(first, undefined, true);
    assert.ok(insert.disposed);
    assert.deepEqual(first.synth.path, [first.output]);
    assert.equal(first.startStep, 7);
    tick(7);
    tick(8);
    assert.deepEqual(first.synth.played, [0, 4]);
    assert.equal(second.startStep, 0);
    assert.equal(second.insert.disposed, undefined);

    const output = second.output;
    audio.deleteArp(second);
    assert.ok(output.disposed);
    audio.stop(true);
    assert.equal(first.synth, undefined);
    const pending = audio.start(() => {});
    audio.stop(true);
    await pending;
    assert.equal(first.synth, undefined);
    audio.deleteArp(first);
});
