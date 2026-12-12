async page => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const check = (passed, message) => {
        if (!passed) throw new Error(message);
    };
    const center = async selector => {
        const box = await (typeof selector === 'string' ? page.locator(selector) : selector).boundingBox();
        return [box.x + box.width / 2, box.y + box.height / 2];
    };
    const drag = async (from, to) => {
        await page.mouse.move(...from);
        await page.mouse.down();
        await page.mouse.move(...to, { steps: 18 });
        await page.mouse.up();
    };
    const selection = async expected => {
        const actual = await page.textContent('#selection');
        check(await page.isVisible('#controls') && actual === expected, `Expected ${expected}, got ${actual}`);
    };
    const checkEmber = async () => {
        const icon = page.locator('[data-name=ember] img');
        await icon.evaluate(img => img.decode());
        const box = await icon.boundingBox();
        const { width, height } = page.viewportSize();
        check(box && box.width > 24 && box.height > 24 && box.x >= 0 && box.y >= 0 &&
            box.x + box.width <= width && box.y + box.height <= height, 'Ember icon clipped');
        await drag(await center(icon), await center('canvas'));
        await selection('Ember · Dry');
        await page.click('#clear');
    };

    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.reload();
    await drag(await center('[data-name=sun]'), [400, 335]);
    await drag(await center('[data-name=fish]'), [640, 335]);
    await selection('Fish · Dry');
    await page.locator('#help').press('Enter');
    check(await page.isVisible('#guide') && await page.locator('#guide button').evaluate(el =>
        el === document.activeElement), 'Help did not take focus');
    await page.keyboard.press('Delete');
    await page.keyboard.press('d');
    await page.keyboard.press('Escape');
    check(await page.isHidden('#guide') && await page.getAttribute('#zones', 'aria-pressed') === 'true' &&
        await page.locator('#help').evaluate(el => el === document.activeElement), 'Help leaked shortcuts or focus');
    await selection('Fish · Dry');
    await page.keyboard.press('?');
    await page.click('#guide button');
    check(await page.isHidden('#guide'), 'Close help failed');
    await page.click('#help');
    await page.mouse.click(5, 5);
    check(await page.isHidden('#guide'), 'Help backdrop failed to dismiss');
    await drag([400, 335], [950, 335]);
    await selection('Sun · Dry');
    await page.mouse.click(640, 335);
    await selection('Fish · Dry');
    await page.click('#larger');
    await page.selectOption('#synth', 'duoSynth');
    await drag([640, 335], await center('[data-effect=chorus]'));
    await selection('Fish · Chorus');
    check(await page.textContent('#volume') === '-22 dB', 'Volume drifted');
    check(await page.inputValue('#synth') === 'duoSynth', 'Instrument reset');
    const from = await center('#ring');
    const water = await center('[data-effect=phaser]');
    await page.click('#zones');
    check(await page.isHidden('.zone span') && await page.isVisible('.zone svg'), 'Zones hid the art');
    await drag(from, water);
    await selection('Fish · Phaser');
    await page.click('#zones');
    await drag(water, await center('[data-effect=delay]'));
    await selection('Fish · Delay');
    await page.click('#faster');

    await page.evaluate(() => {
        window.probe = new Tone.Waveform(2048);
        Tone.getDestination().connect(window.probe);
    });
    await page.waitForFunction(() => window.probe.getValue().some(sample => Math.abs(sample) > 0.001));
    await page.click('#play');
    await page.waitForFunction(() => Tone.getTransport().state === 'stopped');
    await page.waitForFunction(() => window.probe.getValue().every(sample => sample === 0));
    await page.click('#play');
    await page.waitForFunction(() => Tone.getTransport().state === 'started');
    await page.keyboard.press('Delete');
    check(await page.isHidden('#controls'), 'Delete failed');

    await page.selectOption('#scene-selector', 'serene');
    await page.waitForFunction(() => Tone.getTransport().state === 'stopped');
    await page.click('[data-name=lotus]');
    await page.setViewportSize({ width: 360, height: 680 });
    await page.waitForFunction(() => document.querySelector('canvas').clientWidth === 360);
    await page.click('#help');
    await page.locator('#guide .exit').scrollIntoViewIfNeeded();
    check(await page.locator('#guide').evaluate(el =>
        el.querySelector('.exit').getBoundingClientRect().bottom <= el.getBoundingClientRect().bottom),
        'Last help shortcut is inaccessible');
    await page.keyboard.press('Escape');
    check(await page.inputValue('#scene-selector') === 'serene', 'Mood reset on resize');
    await page.mouse.click(...await center('canvas'));
    await selection('Lotus · Dry');
    await page.click('#clear');

    for (const mood of ['sad', 'angry', 'spooky', 'nostalgic', 'serene', 'happy']) {
        await page.selectOption('#scene-selector', mood);
        check(await page.locator('#chords span').count() === 4, 'Missing chord progression');
        check(await page.locator('#sounds button').count() === 4, 'Missing part');
        if (mood === 'angry') await checkEmber();
        await page.click('#arrange');
        await page.waitForFunction(() => document.querySelector('#chords span.current'));
        check(await page.locator('#sounds img').evaluateAll(images => images.length === 4 &&
            images.every(img => img.naturalWidth && img.currentSrc.includes('/prints/'))),
            `Missing paper artwork for ${mood}`);
        check(await page.evaluate(() => Number(document.querySelector('#bpm').textContent) ===
            Math.round(Tone.getTransport().bpm.value)), 'Displayed tempo differs from audio');
        await page.waitForFunction(() => document.querySelector('#chords span:nth-child(2).current'));
        await page.click('#clear');
        for (const button of await page.locator('#sounds button').all()) await button.click();
        await page.waitForFunction(() => window.probe.getValue().some(sample => Math.abs(sample) > 0.001));
        await page.click('#clear');
        await page.waitForFunction(() => window.probe.getValue().every(sample => sample === 0));
    }
    // Move one playing voice through every landmark. No other voice can mask a silent drop.
    await page.setViewportSize({ width: 1280, height: 720 });
    for (const mood of ['happy', 'sad', 'angry', 'nostalgic', 'serene', 'spooky']) {
        await page.selectOption('#scene-selector', mood);
        await page.waitForFunction(() => [...document.querySelectorAll('.zone use')].every(art =>
            art.getBBox().width > 0 && art.parentElement.getAnimations().length > 0));
        for (const zone of await page.locator('.zone').all()) {
            const [effect, part] = (await zone.getAttribute('aria-label')).split(' · ');
            await page.mouse.click(...await center(zone));
            await selection(`${part} · ${effect}`);
            await page.click('#remove');
            check(await page.isDisabled('#clear'), 'Landmark created duplicate sounds');
        }
        const first = page.locator('.zone').first();
        await first.press('Enter');
        check(await page.isVisible('#controls'), 'Keyboard landmark activation failed');
        await page.click('#clear');
        await page.locator('#sounds button').first().click();
        const name = (await page.textContent('#selection')).split(' · ')[0];
        for (const zone of await page.locator('.zone').all()) {
            const effect = await zone.textContent();
            await drag(await center('#ring'), await center(zone));
            await selection(`${name} · ${effect}`);
            await page.waitForFunction(() =>
                document.querySelector('.zone.active use')?.getAnimations().length > 0 &&
                window.probe.getValue().some(sample => Math.abs(sample) > 0.001));
        }
        await page.click('#play');
        check(await page.locator('.zone use').evaluateAll(arts => arts.every(art => !art.getAnimations().length)),
            'Landmark kept pulsing after pause');
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.click('#play');
    await page.waitForFunction(() => window.probe.getValue().some(sample => Math.abs(sample) > 0.001));
    check(await page.locator('#landscape').evaluate(el => !el.getAnimations({ subtree: true }).length),
        'Reduced motion left a background animation running');
    await page.click('#clear');
    await page.emulateMedia({ reducedMotion: null });
    await page.evaluate(() => window.probe.dispose());

    // Start dragging before the print fails, so the tray and preview both need to recover.
    let failPrint;
    const pending = new Promise(resolve => { failPrint = resolve; });
    await page.route('**/prints/ember.webp', async route => {
        await pending;
        await route.abort();
    });
    await page.reload();
    await page.selectOption('#scene-selector', 'angry');
    await page.mouse.move(...await center('[data-name=ember]'));
    await page.mouse.down();
    await page.mouse.move(...await center('canvas'), { steps: 8 });
    await page.waitForSelector('#ghost');
    failPrint();
    await page.waitForFunction(() => {
        return ['[data-name=ember] img', '#ghost'].every(selector => {
            const image = document.querySelector(selector);
            return image?.src.endsWith('/angry/ember.webp') && image.naturalWidth > 0;
        });
    });
    await page.mouse.up();
    await selection('Ember · Dry');
    await page.click('#clear');
    await checkEmber();
    await page.unroute('**/prints/ember.webp');
    check(!errors.length, errors.join('\n'));
    return 'Editor checks passed';
}
