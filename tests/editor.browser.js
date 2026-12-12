async page => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const check = (passed, message) => {
        if (!passed) throw new Error(message);
    };
    const center = async selector => {
        const box = await page.locator(selector).boundingBox();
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

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.reload();
    await drag(await center('[data-name=sun]'), [400, 335]);
    await drag(await center('[data-name=fish]'), [640, 335]);
    await selection('Fish · Dry');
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
    check(await page.inputValue('#scene-selector') === 'serene', 'Mood reset on resize');
    await page.mouse.click(...await center('canvas'));
    await selection('Lotus · Dry');
    await page.click('#clear');

    for (const mood of ['sad', 'angry', 'spooky', 'nostalgic', 'serene', 'happy']) {
        await page.selectOption('#scene-selector', mood);
        for (const button of await page.locator('#sounds button').all()) await button.click();
        await page.waitForFunction(() => window.probe.getValue().some(sample => Math.abs(sample) > 0.001));
        await page.click('#clear');
        await page.waitForFunction(() => window.probe.getValue().every(sample => sample === 0));
    }
    await page.evaluate(() => window.probe.dispose());
    check(!errors.length, errors.join('\n'));
    return 'Editor checks passed';
}
