// All motion runs on the existing Pixi ticker. Keep positions normalized so a
// resize doesn't detach a splash or flight path from its source.
const TAU = 2 * Math.PI;
const mist = 0xbdf6ff;

function star(g, x, y, r, color, alpha) {
    g.beginFill(color, alpha).drawPolygon([
        x, y - r, x + r * .2, y - r * .2, x + r * .72, y, x + r * .2, y + r * .2,
        x, y + r, x - r * .2, y + r * .2, x - r * .72, y, x - r * .2, y - r * .2,
    ]).endFill();
}

function ring(g, x, y, radius, alpha, color) {
    g.lineStyle(1.7, color, alpha).drawEllipse(x, y, radius, radius * .27).lineStyle(0);
}

function leaf(g, x, y, angle, r, color, alpha) {
    const dx = r * Math.cos(angle);
    const dy = r * Math.sin(angle);
    g.beginFill(color, alpha).moveTo(x - dx, y - dy)
        .quadraticCurveTo(x - dy, y + dx, x + dx, y + dy)
        .quadraticCurveTo(x + dy, y - dx, x - dx, y - dy).endFill();
}

function wisp(g, x, y, r, alpha) {
    g.beginFill(0x51ffdb, alpha * .12).drawCircle(x, y, r * 3).endFill();
    g.beginFill(0xb4ffec, alpha * .92).drawCircle(x, y, r).endFill();
}

// An ambient particle follows a complete path in u = 0..1. A note starts the
// same motif at the sound's position, with the spread driven by its velocity.
const motions = {
    happy(g, u, k, burst, water) {
        if (burst && water) {
            g.lineStyle(1.6, 0xf6ffff, 1 - u)
                .drawCircle(k * 65 * u, -95 * u + 48 * u * u, 3 + u * 6).lineStyle(0);
        } else {
            star(g, burst ? k * 85 * u : 0, burst ? -72 * u * (1 - k * k) : 0,
                (burst ? 12 : 6) * Math.sin(u * Math.PI), 0xfffbc1, 1 - u * .6);
        }
    },
    sad(g, u, k, burst) {
        if (u < .78) {
            const fall = burst ? u * 76 : u * 145;
            const left = (burst ? k * 48 : 0) - fall * .25;
            g.lineStyle(burst ? 2 : 1, mist, burst ? .9 : .43)
                .moveTo(left, fall).lineTo(left - 3, fall + 12).lineStyle(0);
        } else {
            const t = (u - .78) / .22;
            ring(g, burst ? k * 48 - 18 : -31, burst ? 70 : 125, 17 * t, 1 - t, mist);
        }
    },
    angry(g, u, k, burst) {
        const dx = k * u * (burst ? 108 : 55);
        const dy = burst ? -218 * u + 260 * u * u : -110 * u;
        leaf(g, dx, dy, Math.atan2(burst ? 520 * u - 218 : -110, k * 90),
            burst ? 8 : 4, u < .45 ? 0xffef96 : 0xff6724, 1 - u);
    },
    nostalgic(g, u, k, burst) {
        const dx = 16 * Math.sin(u * TAU) + (burst ? k * 100 : 90) * u;
        const dy = burst ? -98 * u + 155 * u * u : 145 * u;
        leaf(g, dx, dy, u * TAU + k, burst ? 9 : 5,
            k > 0 ? 0xffcc57 : 0xe77332, Math.sin(Math.PI * u));
    },
    serene(g, u, k, burst) {
        if (burst) {
            ring(g, 0, 0, 12 + u * 92, .9 * (1 - u), 0xfff3d4);
            ring(g, 0, 0, 4 + u * 55, .65 * (1 - u), 0xffcee4);
        } else {
            leaf(g, k * 35 + Math.sin(u * TAU) * 15, u * 125, u * 4 + k,
                6, 0xffd3e4, Math.sin(u * Math.PI));
        }
    },
    spooky(g, u, k, burst) {
        const angle = TAU * (u + k / 2);
        const radius = burst ? 20 + 65 * u : 14;
        wisp(g, Math.cos(angle) * radius, Math.sin(angle) * radius * .55 - u * 70,
            burst ? 4 : 2, Math.sin(u * Math.PI));
    },
};

export function createAtmosphere(app) {
    const g = app.stage.addChild(new PIXI.Graphics());
    const motes = Array.from({ length: 34 }, () => ({
        x: Math.random(), y: Math.random(), phase: Math.random(), k: Math.random() * 2 - 1,
    }));
    const bursts = [];
    let mood;
    let clock = 0;
    return {
        show(name) {
            mood = name;
            bursts.length = 0;
        },
        accent(sprite, note) {
            if (bursts.length >= 32) bursts.shift();
            bursts.push({
                x: sprite.pos.x / 100, y: sprite.pos.y / 100, age: 0,
                water: sprite.effect === 'phaser', strength: note.velocity, duration: .65 + Math.min(note.length, 4) * .12,
            });
        },
        reset() {
            bursts.length = 0;
        },
        draw(dt, enabled) {
            g.clear();
            if (!enabled || !mood) {
                bursts.length = 0;
                return;
            }
            const { width, height } = app.screen;
            const draw = motions[mood];
            clock += dt;
            for (const { x, y, phase, k } of motes) {
                const u = (phase + clock * (mood === 'sad' ? 1.8 : .22) * (1 + k * .3)) % 1;
                const top = mood === 'happy' ? .68 + y * .3 : y;
                g.setMatrix(new PIXI.Matrix().translate(x * width, top * height));
                draw(g, u, k, false);
            }
            for (let i = bursts.length - 1; i >= 0; i--) {
                const b = bursts[i];
                b.age += dt;
                if (b.age >= b.duration) {
                    bursts.splice(i, 1);
                    continue;
                }
                const scale = b.strength * Math.min(1.3, width / 480);
                g.setMatrix(new PIXI.Matrix().scale(scale, scale).translate(b.x * width, b.y * height));
                const count = mood === 'serene' ? 1 : 7;
                for (let j = 0; j < count; j++) {
                    draw(g, b.age / b.duration, j / 3 - 1, true, b.water);
                }
            }
        },
    };
}
