// Percentages of the displayed artwork. The same bounds place the SVG, guide and drop target.
function zone(landmark, effect, x, y, width, height, motion) {
    return { landmark, effect, x, y, width, height, motion };
}

function scene(mood, artwork, effectors) {
    return {
        name: mood,
        backgroundImage: `./images/${mood}/${artwork}.svg`,
        particles: `./images/particles/${mood}-particle.png`,
        effectors,
    };
}

export const scenes = {
    happy: scene('happy', 'lagoon', [
        zone('cumulus', 'chorus', 6, 10, 30, 28, 'drift'),
        zone('cloudbank', 'delay', 64, 10, 30, 28, 'drift'),
        zone('waves', 'phaser', 0, 66, 100, 34, 'tide'),
    ]),
    sad: scene('sad', 'storm', [
        zone('rain', 'chorus', 3, 3, 31, 31, 'drift'),
        zone('hail', 'bitCrusher', 39, 8, 22, 26, 'fall'),
        zone('lightning', 'distortion', 69, 2, 27, 36, 'glow'),
        zone('lighthouse', 'delay', 0, 36, 31, 33, 'beacon'),
        zone('skyline', 'reverb', 64, 40, 36, 29, 'glow'),
        zone('swell', 'phaser', 0, 70, 53, 30, 'tide'),
        zone('reflections', 'vibrato', 54, 70, 46, 30, 'glow'),
    ]),
    angry: scene('angry', 'caldera', [
        zone('ash', 'bitCrusher', 3, 4, 23, 28, 'rise'),
        zone('eruption', 'distortion', 30, 1, 40, 43, 'glow'),
        zone('sun', 'vibrato', 74, 3, 23, 30, 'breathe'),
        zone('spires', 'delay', 0, 35, 29, 37, 'glow'),
        zone('flames', 'chorus', 71, 41, 29, 31, 'flicker'),
        zone('lava', 'phaser', 0, 73, 61, 27, 'tide'),
        zone('cavern', 'reverb', 62, 73, 38, 27, 'glow'),
    ]),
    nostalgic: scene('nostalgic', 'meadow', [
        zone('oak', 'reverb', 0, 11, 33, 44, 'sway'),
        zone('flock', 'chorus', 36, 4, 26, 23, 'drift'),
        zone('balloon', 'delay', 71, 2, 23, 34, 'float'),
        zone('swing', 'vibrato', 9, 56, 19, 37, 'swing'),
        zone('farmhouse', 'bitCrusher', 66, 38, 34, 28, 'beacon'),
        zone('stream', 'phaser', 30, 67, 38, 33, 'glow'),
        zone('poppies', 'distortion', 69, 70, 31, 30, 'sway'),
    ]),
    serene: scene('serene', 'garden', [
        zone('cranes', 'delay', 4, 3, 28, 23, 'drift'),
        zone('moon', 'chorus', 40, 3, 22, 30, 'breathe'),
        zone('pagoda', 'reverb', 3, 27, 33, 39, 'beacon'),
        zone('bamboo', 'vibrato', 72, 6, 28, 60, 'sway'),
        zone('stones', 'bitCrusher', 0, 67, 29, 33, 'glow'),
        zone('ripples', 'phaser', 30, 67, 39, 33, 'breathe'),
        zone('lotus', 'distortion', 70, 67, 30, 33, 'float'),
    ]),
    spooky: scene('spooky', 'hollow', [
        zone('ghost', 'vibrato', 5, 4, 23, 39, 'float'),
        zone('eclipse', 'delay', 37, 2, 26, 31, 'breathe'),
        zone('bats', 'distortion', 68, 3, 29, 24, 'drift'),
        zone('graves', 'bitCrusher', 0, 48, 32, 44, 'glow'),
        zone('castle', 'reverb', 65, 28, 35, 41, 'beacon'),
        zone('cauldron', 'phaser', 35, 61, 27, 38, 'glow'),
        zone('wisps', 'chorus', 67, 70, 30, 28, 'float'),
    ]),
};

export function effectAt(scene, x, y) {
    return scene.effectors.find(zone =>
        x >= zone.x && x <= zone.x + zone.width &&
        y >= zone.y && y <= zone.y + zone.height
    )?.effect;
}
