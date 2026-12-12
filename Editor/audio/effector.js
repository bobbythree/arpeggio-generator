// Each factory returns a private insert. A loop outside the zones stays dry.
const effects = {
    chorus: () => new Tone.Chorus(2.5, 5, 0.8).start(),
    bitCrusher: () => new Tone.BitCrusher(4),
    reverb: () => new Tone.Reverb({ decay: 2.4, preDelay: 0.025 }),
    delay: () => new Tone.FeedbackDelay('8n', 0.42),
    distortion: () => new Tone.Distortion(0.48),
    phaser: () => new Tone.Phaser({ frequency: 0.8, octaves: 4, baseFrequency: 300 }),
    vibrato: () => new Tone.Vibrato(5, 0.55),
};

export function createEffect(name) {
    const effect = effects[name]();
    effect.wet.value = name === 'distortion' ? 0.25 : 0.55;
    return effect;
}
