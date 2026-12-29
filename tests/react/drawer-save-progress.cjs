/* The drawer's download control has to show a real count from the first second of a save: pages
   checked while the lesson is prepared, pages saved while its files are stored. This drives the
   real save on the open lesson, records every value the counter takes, screenshots both phases and
   checks the lesson still opens with no network at all. */
const {chromium} = require('playwright');
const assert = require('assert/strict');
const {spawn} = require('child_process');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const PORT = 5215;
const server = spawn(process.execPath, [root + '/node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(PORT)], {cwd: root, stdio: 'inherit'});
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const CUE = '.lnv-rowWrap.cur .lnv-dlCue';
const BUTTON = '.lnv-rowWrap.cur .lnv-dl';
(async () => {
  let browser;
  try {
    for (let i = 0; i < 100; i++) {
      try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch {}
      await wait(200);
    }
    browser = await chromium.launch({executablePath: '/usr/bin/google-chrome-stable', args: ['--no-sandbox']});
    const context = await browser.newContext({viewport: {width: 390, height: 844}});
    await context.addInitScript(() => { try { localStorage.setItem('menschen-ui-language', 'ar'); } catch {} });
    const page = await context.newPage();
    page.on('console', message => { if (/menschen:|could not store/.test(message.text())) console.log('  page[' + message.type() + ']:', message.text().slice(0, 500)); });
    // Lesson 4 of the A1.1 Kursbuch: four lessons share the file, so the count has a real total.
    await page.goto(`http://127.0.0.1:${PORT}/l4-6#25`);
    await page.waitForFunction(() => document.documentElement.dataset.bookReady === 'true', null, {timeout: 60000});
    // A save can only store files once a worker controls the page; the first load registers it.
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, {timeout: 60000}).catch(async () => {
      await page.reload();
      await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, {timeout: 60000});
    });
    await page.locator('.lnv-pill').click();
    await page.locator(BUTTON).waitFor({timeout: 15000});
    assert.equal(await page.locator(CUE).count(), 0, 'no counter before a save starts');
    await page.locator(BUTTON).click();
    await page.locator(CUE).waitFor({timeout: 8000});
    const preparing = (await page.locator(CUE).textContent()).trim();
    console.log('preparing:', preparing);
    assert.match(preparing, /^بنجهّز الدرس · \d+\/4 صفحة$/, 'preparing shows pages checked out of the lesson pages');
    assert.equal(await page.locator(BUTTON).getAttribute('aria-busy'), 'true');
    assert.equal(await page.locator('.lnv-dlRing').count(), 0, 'no ring while the lesson is only being prepared');
    // The counter has to be on screen, not below the fold of the drawer.
    assert.equal(await page.locator(CUE).isVisible(), true, 'the counter is visible');
    // Arabic reads right to left: with an LTR base direction "0 صفحة محفوظة من 4" would put the
    // numbers in the wrong places, so the line carries its own direction.
    assert.equal(await page.locator(CUE).evaluate(el => getComputedStyle(el).direction), 'rtl', 'the Arabic counter runs right to left');
    const panel = await page.locator('.lnv-panelBox').boundingBox();
    const cueBox = await page.locator(CUE).boundingBox();
    assert(cueBox.y + cueBox.height <= panel.y + panel.height - 2, 'the counter sits fully inside the drawer');
    assert(cueBox.y >= panel.y, 'the counter starts inside the drawer');
    await page.screenshot({path: '/downloads/drawer-counter-row.png', clip: {x: panel.x, y: Math.max(panel.y, cueBox.y - 60), width: panel.width, height: Math.min(120, panel.y + panel.height - Math.max(panel.y, cueBox.y - 60))}});
    await page.screenshot({path: '/downloads/drawer-preparing.png'});
    await page.locator('.lnv-panelBox').screenshot({path: '/downloads/drawer-preparing-panel.png'});

    // Watch the counter all the way to the end, keeping every value it shows.
    const seen = [];
    let savingShot = false;
    let firstSaving = null;
    const deadline = Date.now() + 240000;
    while (Date.now() < deadline) {
      const text = await page.locator(CUE).textContent().catch(() => null);
      const value = text && text.trim();
      if (value && seen[seen.length - 1] !== value) {
        seen.push(value);
        console.log('cue:', value);
        if (firstSaving === null && /صفحة محفوظة/.test(value)) firstSaving = value;
        if (!savingShot && /صفحة محفوظة/.test(value)) {
          assert.equal(await page.locator('.lnv-dlRing').count(), 1, 'the saving phase draws the ring');
          assert.equal((await page.locator('.lnv-dlRing').textContent()).trim(), value.match(/^(\d+)/)[1], 'the ring shows the same page count as the line');
          await page.screenshot({path: '/downloads/drawer-saving.png'});
          await page.locator('.lnv-panelBox').screenshot({path: '/downloads/drawer-saving-panel.png'});
          const panelBox = await page.locator('.lnv-panelBox').boundingBox();
          const savingCue = await page.locator(CUE).boundingBox();
          await page.screenshot({path: '/downloads/drawer-counter-saving.png', clip: {x: panelBox.x, y: Math.max(panelBox.y, savingCue.y - 60), width: panelBox.width, height: Math.min(120, panelBox.y + panelBox.height - Math.max(panelBox.y, savingCue.y - 60))}});
          savingShot = true;
        }
      }
      if (await page.locator(BUTTON).evaluate(button => !button.disabled).catch(() => false)) break;
      await wait(40);
    }
    if (!savingShot) {
      console.log('no non-zero saving frame was painted; saving frames seen:', seen.filter(v => /صفحة محفوظة/.test(v)).join(' | '));
    }
    assert(firstSaving !== null, 'the saving phase was reported');
    assert.match(firstSaving, /^\d+ صفحة محفوظة من 4$/, 'saving shows pages saved out of the same total');

    const label = await page.locator(BUTTON).getAttribute('aria-label');
    console.log('final label:', label);
    assert.equal(label, 'محفوظ أوفلاين - امسحه عشان تفضى مساحة', 'the lesson ends saved');
    assert.equal(await page.locator(CUE).count(), 0, 'the counter goes away when the save ends');
    const record = await page.evaluate(() => JSON.parse(localStorage.getItem('menschen-offline-lessons') || '{}'));
    console.log('record keys:', Object.keys(record).join(' '));
    const entry = Object.entries(record).find(([key]) => key.includes('l4-6'))?.[1];
    console.log('record:', JSON.stringify(entry && {urls: entry.urls.length, incomplete: !!entry.incomplete}));
    assert(entry, 'the lesson has a record');
    assert(entry.urls.length > 10, 'the record names the files it stored');
    assert(!entry.incomplete, 'the lesson record is complete');
    await page.screenshot({path: '/downloads/drawer-saved.png'});

    // The saved lesson still opens with no network at all.
    await page.locator('.lnv-close').click();
    await context.setOffline(true);
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.bookReady === 'true', null, {timeout: 60000});
    assert.equal(await page.locator('[data-page="25"]').count(), 1, 'the saved page is there offline');
    await page.screenshot({path: '/downloads/drawer-offline-open.png'});
    console.log('offline open PASS');
    console.log('DRAWER SAVE PROGRESS PASS');
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
