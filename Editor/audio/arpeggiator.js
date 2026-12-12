import { createEffect } from './effector.js';
import { moods } from '../data/moods-chords.js';

const instruments = {
    polySynth: () => new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle' } }),
    monoSynth: () => new Tone.MonoSynth(),
    amsynth: () => new Tone.AMSynth(),
    fmsynth: () => new Tone.FMSynth({ modulationIndex: 3 }),
    membraneSynth: () => new Tone.MembraneSynth({ octaves: 2 }),
    metalSynth: () => new Tone.MetalSynth(),
    duoSynth: () => new Tone.DuoSynth({ volume: -4 }),
    pluckSynth: () => new Tone.PluckSynth({ volume: 4 }),
};

export const synthNames = Object.keys(instruments);
export const steps = 8;
const arps = new Set();
let master;
let nextStep = 0;
let bar = 0;
let playing = false;
let generation = 0;
let bpm = 120;

// Use an absolute mapping so repeated resizing and instrument swaps don't accumulate gain.
export function volumeFor(size) {
    return -36 + 24 * size;
}

export function addArp(object, arranged = false) {
    const { chords } = moods[object.mood];
    const root = Tone.Frequency(object.register);
    const arp = {
        synthName: object.synthName,
        patterns: object.patterns,
        notes: chords.map(chord => chord.tones.map(offset => root.transpose(offset).toFrequency())),
        size: 0.5,
        startStep: arranged ? object.pickup : nextStep,
        dragging: false,
    };
    arps.add(arp);
    return arp;
}

function connect(arp) {
    arp.synth = instruments[arp.synthName]();
    arp.output = new Tone.Volume(volumeFor(arp.size)).connect(master);
    if (arp.effect) {
        arp.insert = createEffect(arp.effect);
        arp.synth.chain(arp.insert, arp.output);
    } else {
        arp.synth.connect(arp.output);
    }
}

function disconnect(arp) {
    arp.output?.dispose();
    arp.insert?.dispose();
    arp.synth?.dispose();
    arp.output = arp.insert = arp.synth = undefined;
}

export function deleteArp(arp) {
    arps.delete(arp);
    disconnect(arp);
}

export function moveArp(arp, effect, retime) {
    if (effect !== arp.effect) {
        disconnect(arp);
        arp.effect = effect;
    }
    arp.dragging = false;
    if (retime) arp.startStep = nextStep;
    if (playing && !arp.synth) connect(arp);
}

export function beginMove(arp) {
    arp.dragging = true;
    // Muting alone lets an old sustained note resume on a same-zone drop.
    disconnect(arp);
}

export function setSize(arp, size) {
    arp.size = Math.min(1, Math.max(0.2, size));
    if (arp.output && !arp.dragging) arp.output.volume.rampTo(volumeFor(arp.size), 0.03);
}

export function setSynth(arp, name) {
    disconnect(arp);
    arp.synthName = name;
    if (playing && !arp.dragging) connect(arp);
}

export function setTempo(value) {
    bpm = value;
    Tone.getTransport().bpm.value = bpm;
    for (const arp of arps) {
        if (arp.effect === 'delay' && arp.insert) arp.insert.delayTime.rampTo('8n', 0.05);
    }
}

// Only the rhythm rotates on a drop. Harmony stays on the global bar so
// layers dropped at different times still follow the same changes.
export function noteAt(arp, step, measure) {
    const pattern = arp.patterns[measure % arp.patterns.length];
    const index = (step - arp.startStep + steps) % steps;
    const frequency = arp.notes[measure][pattern[index]];
    if (frequency === undefined) return;
    let length = 1;
    while (step + length < steps && pattern[(index + length) % steps] === '-') length++;
    const velocity = step === 0 ? 0.95 : step % 2 === 0 ? 0.78 : 0.63;
    return { frequency, length, velocity };
}

// Schedule one eighth at a time. Moving an object can then retime it without
// leaving a bar of previously scheduled notes behind.
function tick(time) {
    if (!playing) return;
    const step = nextStep;
    const measure = bar;
    const attacks = new Map();
    nextStep = (step + 1) % steps;
    if (nextStep === 0) bar = (bar + 1) % 4;
    for (const arp of arps) {
        const note = noteAt(arp, step, measure);
        if (arp.dragging || note === undefined) continue;
        const duration = (note.length - 0.12) * 30 / bpm;
        arp.synth.triggerAttackRelease(note.frequency, duration, time, note.velocity);
        // A move or synth change during the scheduling lookahead discards this voice.
        attacks.set(arp.synth, note);
    }
    const current = generation;
    Tone.getDraw().schedule(() => {
        if (generation === current) onStep(step, measure, attacks);
    }, time);
}

let onStep;
export async function start(drawStep) {
    const current = ++generation;
    await Tone.start();
    if (generation !== current || playing) return;
    onStep = drawStep;
    const transport = Tone.getTransport();
    if (!master) {
        master = new Tone.Limiter(-3).toDestination();
        transport.scheduleRepeat(tick, '8n');
    }
    transport.bpm.value = bpm;
    for (const arp of arps) {
        if (!arp.dragging) connect(arp);
    }
    playing = true;
    transport.start();
}

export function stop(reset = false) {
    generation++;
    playing = false;
    if (master) Tone.getTransport().stop();
    if (reset) {
        nextStep = 0;
        bar = 0;
    }
    for (const arp of arps) disconnect(arp);
}
