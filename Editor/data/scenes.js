// Percentages of the displayed artwork. Sprite centers and the guides use this same space.
function zone(effect, x, y, width, height) {
    return { effect, x, y, width, height };
}

function scene(mood, effectors) {
    return {
        backgroundImage: `./images/${mood}/${mood}-bg.jpg`,
        particles: `./images/particles/${mood}-particle.png`,
        effectors,
    };
}

export const scenes = {
    happy: {
        ...scene('happy', [
            zone('chorus', 6, 10, 30, 28),
            zone('delay', 64, 10, 30, 28),
            zone('phaser', 0, 66, 100, 34),
        ]),
        backgroundImage: './images/happy/lagoon.svg',
    },
    sad: scene('sad', [
        zone('chorus', 4, 6, 27, 25),
        zone('bitCrusher', 36, 6, 28, 25),
        zone('reverb', 69, 6, 27, 25),
        zone('delay', 4, 39, 27, 23),
        zone('distortion', 69, 39, 27, 23),
        zone('phaser', 4, 70, 44, 25),
        zone('vibrato', 52, 70, 44, 25),
    ]),
    angry: scene('angry', [
        zone('bitCrusher', 3, 6, 25, 26),
        zone('distortion', 34, 3, 33, 40),
        zone('vibrato', 72, 6, 25, 26),
        zone('delay', 3, 39, 25, 29),
        zone('chorus', 72, 39, 25, 29),
        zone('phaser', 3, 75, 44, 22),
        zone('reverb', 53, 75, 44, 22),
    ]),
    nostalgic: scene('nostalgic', [
        zone('reverb', 4, 6, 29, 39),
        zone('chorus', 38, 6, 25, 25),
        zone('delay', 68, 6, 28, 25),
        zone('vibrato', 4, 53, 29, 40),
        zone('bitCrusher', 68, 38, 28, 24),
        zone('phaser', 38, 69, 25, 24),
        zone('distortion', 68, 69, 28, 24),
    ]),
    serene: scene('serene', [
        zone('delay', 3, 5, 39, 20),
        zone('chorus', 48, 5, 48, 20),
        zone('reverb', 16, 29, 27, 33),
        zone('vibrato', 66, 31, 30, 28),
        zone('bitCrusher', 3, 71, 26, 24),
        zone('phaser', 34, 69, 32, 26),
        zone('distortion', 71, 71, 26, 24),
    ]),
    spooky: scene('spooky', [
        zone('vibrato', 4, 6, 25, 38),
        zone('delay', 35, 6, 30, 20),
        zone('distortion', 71, 6, 25, 38),
        zone('bitCrusher', 4, 56, 25, 38),
        zone('chorus', 71, 56, 25, 38),
        zone('reverb', 35, 60, 30, 15),
        zone('phaser', 35, 79, 30, 15),
    ]),
};

export function effectAt(scene, x, y) {
    return scene.effectors.find(zone =>
        x >= zone.x && x <= zone.x + zone.width &&
        y >= zone.y && y <= zone.y + zone.height
    )?.effect;
}
