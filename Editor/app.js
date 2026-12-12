import { scenes, effectAt } from './data/scenes.js';
import { moods } from './data/moods-chords.js';
import { arpObjects } from './data/arpObjects.js';
import * as audio from './audio/arpeggiator.js';
import { createBackground, highlight, updateFilter, effectLabels } from './utils/background.js';
import { enableDrag } from './utils/drag.js';

const byId = id => document.getElementById(id);
const scene = byId('scene');
const app = new PIXI.Application({
    width: scene.clientWidth, height: scene.clientHeight,
    backgroundAlpha: 0, autoDensity: true,
    resolution: Math.min(devicePixelRatio, 2),
});
scene.append(app.view);
const background = createBackground(app, audio.steps);
const sprites = [];
const artwork = new Map();
let mood;
let parts;
let selected;
let playing = false;
let paused = false;
let tempo = 120;

const labels = {
    'cloud-02': 'Cloud', 'cloud-03': 'Rain', 'tree-02': 'Tree',
    ouroboros: 'Serpent', swear: 'Shout',
};
const synthLabels = {
    polySynth: 'Triangle', monoSynth: 'Mono', amsynth: 'AM', fmsynth: 'FM',
    membraneSynth: 'Drum', metalSynth: 'Metal', duoSynth: 'Duo', pluckSynth: 'Pluck',
};
const title = name => labels[name] || name[0].toUpperCase() + name.slice(1);

for (const name of Object.keys(scenes)) byId('scene-selector').add(new Option(title(name), name));
for (const name of audio.synthNames) byId('synth').add(new Option(synthLabels[name], name));
for (let i = 0; i < audio.steps; i++) byId('beats').append(document.createElement('i'));

function drawStep(step, bar, attacks = new Map()) {
    [...byId('chords').children].forEach((label, i) => label.classList.toggle('current', i === bar));
    const sounding = new Set();
    [...byId('beats').children].forEach((beat, i) => beat.classList.toggle('current', i === step));
    for (const sprite of sprites) {
        const note = attacks.get(sprite.arp.synth);
        if (!note || sprite.arp.dragging) continue;
        sprite.pulse = note.velocity;
        sounding.add(sprite.effect);
        background.accent(sprite, note);
    }
    background.drawStep(step, sounding);
}

const motion = matchMedia('(prefers-reduced-motion: no-preference)');
app.ticker.add(delta => {
    for (const sprite of sprites) {
        if (sprite.pulse > 0) {
            sprite.pulse = Math.max(0, sprite.pulse - 0.09 * delta);
            sizeSprite(sprite);
        }
    }
});

function updatePlayButton() {
    byId('play').setAttribute('aria-label', playing ? 'Pause' : 'Play');
    byId('play').querySelector('path').setAttribute('d', playing
        ? 'M6 5h4v14H6ZM14 5h4v14h-4Z' : 'M7 4L20 12 7 20Z');
}

async function play() {
    playing = true;
    paused = false;
    updatePlayButton();
    byId('error').hidden = true;
    try {
        await audio.start(drawStep);
    } catch (error) {
        pause();
        byId('error').textContent = 'Audio could not start. Press Play to try again.';
        byId('error').hidden = false;
        console.error(error);
    }
}

function pause(reset = false) {
    playing = false;
    paused = !reset;
    audio.stop(reset);
    drawStep(-1);
    updatePlayButton();
}

function togglePlay() {
    if (playing) return pause();
    if (!sprites.length) {
        for (const [name, part] of parts) {
            const area = mood.effectors.find(zone => zone.effect === part.zones[0]);
            addSound(name, area ? centerOf(area) : { x: 50, y: 50 }, true);
        }
        select(null);
    }
    play();
}

function setTempo(value) {
    tempo = Math.max(60, Math.min(180, value));
    byId('bpm').textContent = tempo;
    audio.setTempo(tempo);
}

function loadArtwork(image, { image: print, fallbackImage }, src = print) {
    image.onerror = src === fallbackImage ? null : () => {
        image.onerror = null;
        image.src = fallbackImage;
    };
    image.src = src;
}

// Keep the tray image for the Pixi texture, even if a print fails to load.
function soundImage(key, object) {
    if (!artwork.has(key)) {
        const image = new Image();
        image.draggable = false;
        image.alt = '';
        loadArtwork(image, object);
        artwork.set(key, image);
    }
    return artwork.get(key);
}

function loadScene(name) {
    clearScene();
    scene.dataset.mood = name;
    mood = scenes[name];
    parts = Object.entries(arpObjects).filter(([, part]) => part.mood === name);
    background.show(mood);
    for (const zone of byId('landscape').children) {
        const effect = zone.dataset.effect;
        const sound = title(landmarkSound(effect));
        zone.setAttribute('aria-label', `${effectLabels[effect]} · ${sound}`);
        zone.setAttribute('role', 'button');
        zone.tabIndex = 0;
        zone.onclick = () => playLandmark(effect);
        zone.onkeydown = event => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            event.stopPropagation();
            if (!event.repeat) playLandmark(effect);
        };
    }
    const score = moods[name];
    setTempo(score.bpm);
    byId('chords').replaceChildren(...score.chords.map(chord => {
        const label = document.createElement('span');
        label.textContent = chord.name;
        return label;
    }));
    byId('sounds').replaceChildren();
    for (const [key, object] of parts) {
        const button = document.createElement('button');
        button.dataset.name = key;
        button.append(soundImage(key, object), title(key));
        button.title = `Add ${title(key)} · ${synthLabels[object.synthName]}`;
        button.addEventListener('click', event => {
            if (event.detail === 0) addSound(key, tapPosition());
        });
        byId('sounds').append(button);
    }
}

function clearScene() {
    cancelPalette();
    cancelMove();
    ghost.remove();
    pause(true);
    for (const sprite of sprites) destroySound(sprite);
    sprites.length = 0;
    select(null);
}

function destroySound(sprite) {
    audio.deleteArp(sprite.arp);
    updateFilter(sprite, undefined);
    sprite.destroy();
}

function removeSound() {
    cancelMove();
    sprites.splice(sprites.indexOf(selected), 1);
    destroySound(selected);
    select(null);
    if (!sprites.length) pause(true);
}

function centerOf(area) {
    return { x: area.x + area.width / 2, y: area.y + area.height / 2 };
}

function tapPosition() {
    const slots = [{ x: 50, y: 50 }, ...mood.effectors.map(centerOf)];
    return slots.find(p => !sprites.some(s => Math.hypot(s.pos.x - p.x, s.pos.y - p.y) < 8))
        ?? { x: 10 + Math.random() * 80, y: 10 + Math.random() * 80 };
}

function addSound(name, pos, arranged = false) {
    const object = arpObjects[name];
    const image = artwork.get(name);
    const sprite = new PIXI.Sprite();
    sprite.anchor.set(0.5);
    sprite.name = name;
    sprite.pos = pos;
    sprite.arp = audio.addArp(object, arranged);
    sprite.pulse = 0;
    sprites.push(sprite);
    app.stage.addChild(sprite);
    function showImage() {
        if (sprite.destroyed) return;
        sprite.texture = PIXI.Texture.from(image);
        layout(sprite);
    }
    if (image.complete && image.naturalWidth) showImage();
    else {
        layout(sprite);
        image.addEventListener('load', showImage, { once: true });
    }
    applyZone(sprite, !arranged);
    if (!arranged) {
        select(sprite);
        if (!playing && !paused) play();
    }
}

function applyZone(sprite, retime) {
    const effect = effectAt(mood, sprite.pos.x, sprite.pos.y);
    updateFilter(sprite, effect);
    audio.moveArp(sprite.arp, effect, retime);
}

function sizeSprite(sprite) {
    const base = Math.max(70, Math.min(140, app.screen.width * 0.14, app.screen.height * 0.24));
    const pulse = motion.matches ? sprite.pulse * 0.09 : 0;
    const size = base * (0.4 + sprite.arp.size * 1.2 + pulse);
    sprite.scale.set(size / Math.max(sprite.texture.width, sprite.texture.height, 1));
    sprite.diameter = size;
}

function layout(sprite) {
    sprite.position.set(sprite.pos.x * app.screen.width / 100, sprite.pos.y * app.screen.height / 100);
    sizeSprite(sprite);
    // containsPoint can run after a drop but before Pixi renders the new position.
    sprite.updateTransform();
}

// The dock can change height without a window resize, especially after loading icons.
new ResizeObserver(() => {
    app.renderer.resize(scene.clientWidth, scene.clientHeight);
    sprites.forEach(layout);
    updateRing();
}).observe(scene);

function updateRing() {
    const ring = byId('ring');
    ring.hidden = !selected;
    if (!selected) return;
    Object.assign(ring.style, {
        left: selected.pos.x + '%', top: selected.pos.y + '%',
        width: selected.diameter + 12 + 'px',
    });
}

function select(sprite) {
    selected = sprite;
    updateRing();
    byId('clear').disabled = sprites.length === 0;
    byId('arrange').hidden = sprites.length !== 0;
    if (!sprite) {
        byId('hint').querySelector('p').textContent = sprites.length
            ? 'Select a sound to edit it or drag it to another landmark.'
            : 'Tap a landmark to add a sound.';
    }
    byId('hint').hidden = !!sprite;
    byId('controls').hidden = !sprite;
    const effect = highlight(mood, sprite?.pos);
    if (!sprite) return;
    byId('selection').textContent = title(sprite.name) + ' · ' + (effectLabels[effect] || 'Dry');
    byId('synth').value = sprite.arp.synthName;
    byId('volume').textContent = Math.round(audio.volumeFor(sprite.arp.size)) + ' dB';
    byId('smaller').disabled = sprite.arp.size <= 0.2;
    byId('larger').disabled = sprite.arp.size >= 1;
}

function scale(amount) {
    audio.setSize(selected.arp, Math.round((selected.arp.size + amount) * 10) / 10);
    sizeSprite(selected);
    select(selected);
}

function pointer(event) {
    const bounds = scene.getBoundingClientRect();
    return {
        x: (event.clientX - bounds.left) * 100 / bounds.width,
        y: (event.clientY - bounds.top) * 100 / bounds.height,
    };
}

function hit(event) {
    const p = pointer(event);
    const point = new PIXI.Point(p.x * app.screen.width / 100, p.y * app.screen.height / 100);
    return sprites.findLast(sprite => sprite.containsPoint(point));
}

const ghost = document.createElement('img');
ghost.id = 'ghost';
const cancelPalette = enableDrag(byId('sounds'), {
    pick: event => event.target.closest('button')?.dataset.name,
    begin(name) {
        loadArtwork(ghost, arpObjects[name], artwork.get(name).getAttribute('src'));
        document.body.append(ghost);
    },
    move(name, event) {
        ghost.style.left = event.clientX + 'px';
        ghost.style.top = event.clientY + 'px';
        highlight(mood, pointer(event));
    },
    end(name, event, moved, cancelled) {
        ghost.remove();
        const pos = moved ? pointer(event) : tapPosition();
        if (!cancelled && pos.x >= 0 && pos.x <= 100 && pos.y >= 0 && pos.y <= 100) {
            addSound(name, pos);
        } else select(selected);
    },
});

function moveTo({ sprite, offset }, event) {
    const pos = pointer(event);
    sprite.pos = {
        x: Math.max(0, Math.min(100, pos.x + offset.x)),
        y: Math.max(0, Math.min(100, pos.y + offset.y)),
    };
    layout(sprite);
    select(sprite);
}

function landmarkSound(effect) {
    return parts.find(([, part]) => part.zones.includes(effect))[0];
}

function playLandmark(effect) {
    const existing = sprites.findLast(sprite => sprite.effect === effect);
    if (existing) return select(existing);
    const zone = mood.effectors.find(area => area.effect === effect);
    addSound(landmarkSound(effect), centerOf(zone));
}

const cancelMove = enableDrag(app.view, {
    pick(event) {
        const sprite = hit(event);
        const p = pointer(event);
        select(sprite);
        if (!sprite) {
            const effect = effectAt(mood, p.x, p.y);
            return effect && { effect };
        }
        return { sprite, origin: sprite.pos, offset: { x: sprite.pos.x - p.x, y: sprite.pos.y - p.y } };
    },
    begin({ sprite }) {
        if (!sprite) return;
        audio.beginMove(sprite.arp);
        sprite.alpha = 0.76;
        app.stage.addChild(sprite);
        sprites.splice(sprites.indexOf(sprite), 1);
        sprites.push(sprite);
    },
    move(target, event) {
        if (target.sprite) moveTo(target, event);
    },
    end(target, event, moved, cancelled) {
        if (target.effect) {
            if (!moved && !cancelled) playLandmark(target.effect);
            return;
        }
        if (!moved) return;
        const { sprite, origin } = target;
        if (cancelled) sprite.pos = origin;
        else moveTo(target, event);
        sprite.alpha = 1;
        layout(sprite);
        applyZone(sprite, !cancelled);
        select(sprite);
    },
});

app.view.addEventListener('pointermove', event => {
    const p = pointer(event);
    const landmark = effectAt(mood, p.x, p.y);
    app.view.style.cursor = event.buttons ? 'grabbing' : hit(event) ? 'grab' : landmark ? 'pointer' : 'default';
});
app.view.addEventListener('wheel', event => {
    const sprite = hit(event);
    if (!sprite || event.ctrlKey || selected?.arp.dragging) return;
    event.preventDefault();
    select(sprite);
    sprite.rotation += event.deltaY * 0.003;
}, { passive: false });

byId('scene-selector').onchange = event => loadScene(event.target.value);
byId('play').onclick = togglePlay;
byId('arrange').onclick = togglePlay;
byId('clear').onclick = clearScene;
byId('slower').onclick = () => setTempo(tempo - 5);
byId('faster').onclick = () => setTempo(tempo + 5);
byId('zones').onclick = () => {
    const visible = byId('landscape').classList.toggle('guides');
    byId('zones').setAttribute('aria-pressed', String(visible));
};
byId('smaller').onclick = () => scale(-0.1);
byId('larger').onclick = () => scale(0.1);
byId('rotate').onclick = () => selected.rotation += Math.PI / 8;
byId('remove').onclick = removeSound;
byId('synth').onchange = event => audio.setSynth(selected.arp, event.target.value);

const guide = byId('guide');
function showHelp() {
    guide.showModal();
    guide.scrollTop = 0;
}
byId('help').onclick = showHelp;
guide.onclick = event => {
    if (event.target === guide) guide.close();
};

window.addEventListener('keydown', event => {
    if (guide.open || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === '?' && !event.repeat) {
        event.preventDefault();
        showHelp();
        return;
    }
    if (event.target.matches('select')) return;
    if (event.key.toLowerCase() === 'd') byId('zones').click();
    if (event.code === 'Space' && !event.target.matches('button') && !event.repeat) togglePlay();
    if (!selected) return;
    if (event.key === '+' || event.key === '=') scale(0.1);
    if (event.key === '-') scale(-0.1);
    if (event.key === 'Delete' || event.key === 'Backspace') removeSound();
    if (event.key.toLowerCase() === 's') {
        const synth = byId('synth');
        synth.selectedIndex = (synth.selectedIndex + 1) % synth.length;
        audio.setSynth(selected.arp, synth.value);
    }
});

loadScene(byId('scene-selector').value);
