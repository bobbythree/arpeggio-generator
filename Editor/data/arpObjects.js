// Two alternating bars per sound. Digits index the current chord, "." rests,
// "-" holds the previous note. The first zone (null for dry) and pickup
// offset set the arranged placement. Every listed zone can trigger the part.
function part(mood, print, file, synthName, register, pattern, answer, zones, pickup = 0) {
    return {
        mood, synthName, register,
        image: `./images/prints/${print}.webp`,
        fallbackImage: `./images/${mood}/${file}`,
        patterns: [pattern, answer], zones, pickup,
    };
}

export const arpObjects = {
    sun: part('happy', 'sun', 'happy-sun.png', 'fmsynth', 'C4', '2.34.21.', '3.42.10-', ['chorus']),
    fish: part('happy', 'fish', 'happy-fish.png', 'pluckSynth', 'C4', '1.2.13.2', '1.3.2.10', ['phaser'], 1),
    rock: part('happy', 'rock', 'happy-rock.png', 'polySynth', 'C3', '0123..2.', '021.3.21', ['delay'], 2),
    pier: part('happy', 'pier', 'happy-pier.png', 'monoSynth', 'C2', '0-.20.2.', '0.020-2.', [null]),

    'cloud-02': part('sad', 'cloud', 'sad-cloud.png', 'polySynth', 'C3', '0---.2-.', '0--.1---', ['reverb', 'phaser']),
    'cloud-03': part('sad', 'rain', 'sad-cloud-02.png', 'amsynth', 'C4', '3--2.1-.', '2---1-0-', ['chorus'], 2),
    birds: part('sad', 'birds', 'sad-birds.png', 'pluckSynth', 'C4', '2..1..0.', '3.21..0.', ['delay', 'bitCrusher'], 1),
    lightning: part('sad', 'lightning', 'sad-lightning.png', 'fmsynth', 'C4', '4-.3..2.', '3--..10-', ['vibrato', 'distortion'], 3),

    man: part('angry', 'man', 'angry-man.png', 'membraneSynth', 'C2', '0.00.0.0', '0.0.0.00', [null, 'reverb']),
    face: part('angry', 'face', 'angry-face.png', 'monoSynth', 'C3', '001.0.10', '0.10012.', ['distortion', 'vibrato']),
    swear: part('angry', 'shout', 'shout.webp', 'duoSynth', 'C3', '2..1.12.', '1.2.321.', ['phaser', 'chorus'], 2),
    ember: part('angry', 'ember', 'ember.webp', 'pluckSynth', 'C3', '4.32.3.2', '3.24.321', ['bitCrusher', 'delay'], 1),

    kid: part('nostalgic', 'kid', 'nostalgic-kid.png', 'amsynth', 'C4', '2-3.21-.', '1.2-3.4-', ['reverb', 'chorus']),
    swing: part('nostalgic', 'swing', 'nostalgic-swing.png', 'pluckSynth', 'C4', '0.12.3.2', '1.23.2.1', ['vibrato'], 1),
    'tree-02': part('nostalgic', 'tree', 'nostalgic-tree.png', 'polySynth', 'C3', '0--2.1-.', '0--.2-1.', [null, 'phaser', 'distortion']),
    cassette: part('nostalgic', 'cassette', 'cassette.webp', 'fmsynth', 'C4', '3..2.1-.', '2-..1.0.', ['delay', 'bitCrusher'], 3),

    baphomet: part('spooky', 'baphomet', 'spooky-baphomet.png', 'monoSynth', 'C3', '0--.2..0', '0..2.1-.', ['reverb', 'bitCrusher']),
    skull: part('spooky', 'skull', 'spooky-skull.png', 'fmsynth', 'C4', '2.3..1.0', '3..4.2.1', ['vibrato', 'distortion'], 1),
    ouroboros: part('spooky', 'serpent', 'spooky-ouroboros.png', 'amsynth', 'C3', '012.34..', '432.10..', ['phaser'], 2),
    lantern: part('spooky', 'lantern', 'lantern.webp', 'pluckSynth', 'C4', '4..1..3.', '2.4..1..', ['delay', 'chorus'], 3),

    crystal: part('serene', 'crystal', 'serene-crystal.png', 'fmsynth', 'C4', '3-..4-..', '2--...1.', ['chorus', 'delay'], 1),
    lotus: part('serene', 'lotus', 'serene-lotus.png', 'polySynth', 'C4', '1---..2-', '2--.1---', ['phaser', 'distortion']),
    buddha: part('serene', 'buddha', 'serene-buddha.png', 'pluckSynth', 'C4', '0..2..1.', '1...2..0', ['reverb', 'bitCrusher'], 2),
    om: part('serene', 'om', 'serene-om.png', 'amsynth', 'C3', '0-------', '0---2---', [null, 'vibrato']),
};
