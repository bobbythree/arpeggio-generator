import { effectAt } from '../data/scenes.js';

export const effectLabels = {
    chorus: 'Chorus', bitCrusher: 'Bitcrusher', reverb: 'Reverb',
    delay: 'Delay', distortion: 'Distortion', phaser: 'Phaser', vibrato: 'Vibrato',
};

const filters = {
    chorus: () => new PIXI.filters.BloomFilter(3),
    bitCrusher: () => new PIXI.filters.PixelateFilter(6),
    reverb: () => new PIXI.NoiseFilter(0.16),
    delay: () => new PIXI.filters.RGBSplitFilter([-5, 0], [0, 0], [5, 0]),
    distortion: () => new PIXI.filters.GlitchFilter({ slices: 6, offset: 7 }),
    phaser: () => new PIXI.filters.RGBSplitFilter([0, -4], [0, 0], [0, 4]),
    vibrato: () => new PIXI.filters.AsciiFilter(4),
};

export function updateFilter(sprite, effect) {
    if (sprite.effect === effect) return;
    sprite.filters?.forEach(filter => filter.destroy());
    sprite.filters = effect ? [filters[effect]()] : null;
    sprite.effect = effect;
}

const guides = document.querySelector('#guides');

export function showScene(scene) {
    document.querySelector('#scene').style.backgroundImage = `url("${scene.backgroundImage}")`;
    guides.replaceChildren();
    for (const { effect, x, y, width, height } of scene.effectors) {
        const area = document.createElement('div');
        area.className = 'zone';
        area.dataset.effect = effect;
        Object.assign(area.style, {
            left: x + '%', top: y + '%', width: width + '%', height: height + '%',
        });
        const label = document.createElement('span');
        label.textContent = effectLabels[effect];
        area.append(label);
        guides.append(area);
    }
}

export function highlight(scene, position) {
    const effect = position && effectAt(scene, position.x, position.y);
    for (const guide of guides.children) {
        guide.classList.toggle('active', guide.dataset.effect === effect);
    }
    return effect;
}

// One layer and ticker for the lifetime of the editor, including after resizes.
export function addParticles(app) {
    const layer = app.stage.addChild(new PIXI.Container());
    for (let i = 0; i < 36; i++) {
        const dot = layer.addChild(new PIXI.Sprite());
        dot.anchor.set(0.5);
        dot.u = Math.random();
        dot.v = Math.random();
        dot.alpha = Math.random() * 0.45 + 0.2;
    }
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    app.ticker.add(delta => {
        for (const dot of layer.children) {
            if (motion.matches) dot.v = (dot.v + 1 - dot.alpha * delta * 0.0006) % 1;
            dot.position.set(dot.u * app.screen.width, dot.v * app.screen.height);
        }
    });
    return scene => {
        const texture = PIXI.Texture.from(scene.particles);
        for (const dot of layer.children) {
            dot.texture = texture;
            dot.width = dot.height = 8 + dot.alpha * 12;
        }
    };
}
