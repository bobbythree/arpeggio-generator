import { createAtmosphere } from './atmosphere.js';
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
    vibrato: () => new PIXI.filters.GlowFilter({ distance: 8, outerStrength: 2, color: 0xff98db }),
};

export function updateFilter(sprite, effect) {
    if (sprite.effect === effect) return;
    sprite.filters?.forEach(filter => filter.destroy());
    sprite.filters = effect ? [filters[effect]()] : null;
    sprite.effect = effect;
}

const landscape = document.querySelector('#landscape');
const allowMotion = matchMedia('(prefers-reduced-motion: no-preference)');
const svgNS = 'http://www.w3.org/2000/svg';

function showScene(scene) {
    document.querySelector('#scene').style.backgroundImage = `url("${scene.backgroundImage}")`;
    landscape.replaceChildren();
    for (const { landmark, effect, x, y, width, height, motion } of scene.effectors) {
        const area = document.createElement('div');
        area.className = 'zone';
        area.dataset.effect = effect;
        Object.assign(area.style, {
            left: x + '%', top: y + '%', width: width + '%', height: height + '%',
        });
        const art = document.createElementNS(svgNS, 'svg');
        art.setAttribute('aria-hidden', 'true');
        art.classList.add(motion);
        const use = document.createElementNS(svgNS, 'use');
        use.setAttribute('href', `${scene.backgroundImage}#${landmark}`);
        art.append(use);

        const label = document.createElement('span');
        label.textContent = effectLabels[effect];
        area.append(art, label);
        landscape.append(area);
    }
}

export function highlight(scene, position) {
    const effect = position && effectAt(scene, position.x, position.y);
    for (const zone of landscape.children) {
        zone.classList.toggle('active', zone.dataset.effect === effect);
    }
    return effect;
}

// One layer and ticker for the lifetime of the editor, including after resizes.
export function createBackground(app, steps) {
    const layer = app.stage.addChild(new PIXI.Container());
    for (let i = 0; i < steps * 4; i++) {
        const dot = layer.addChild(new PIXI.Sprite());
        dot.anchor.set(0.5);
        dot.step = i % steps;
        dot.u = (dot.step + Math.random()) / steps;
        dot.v = Math.random();
        dot.strength = Math.random() * 0.35 + 0.2;
    }
    const atmosphere = createAtmosphere(app);
    let currentStep = -1;
    app.ticker.add(delta => {
        atmosphere.draw(delta / 60, allowMotion.matches);
        for (const dot of layer.children) {
            const lit = allowMotion.matches && dot.step === currentStep;
            if (dot.lit !== lit) {
                dot.lit = lit;
                dot.alpha = lit ? 1 : dot.strength;
                dot.width = dot.height = (lit ? 26 : 6) + dot.strength * 12;
            }
            if (allowMotion.matches) dot.v = (dot.v + 1 - dot.strength * delta * 0.0006) % 1;
            dot.position.set(dot.u * app.screen.width, dot.v * app.screen.height);
        }
    });
    return {
        accent: atmosphere.accent,
        show(scene) {
            atmosphere.show(scene.name);
            showScene(scene);
            const texture = PIXI.Texture.from(scene.particles);
            for (const dot of layer.children) {
                dot.texture = texture;
                dot.lit = undefined;
            }
        },
        // Reuse the audio draw callback so scene accents never run on a separate clock.
        drawStep(step, sounding) {
            currentStep = step;
            if (step < 0) atmosphere.reset();
            for (const zone of landscape.children) {
                const art = zone.querySelector('use');
                if (step < 0 || !allowMotion.matches) {
                    art.getAnimations().forEach(animation => animation.cancel());
                } else if (sounding.has(zone.dataset.effect)) {
                    art.animate([
                        { transform: 'scale(1.05)', filter: 'brightness(1.24)' },
                        { transform: 'scale(1)', filter: 'brightness(1)' },
                    ], { duration: 160, easing: 'ease-out' });
                }
            }
        },
    };
}
