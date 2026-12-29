/* The drawer's download control has to show a real count from the first second of a save: pages
   checked while the lesson is prepared, pages saved while its files are stored. This drives the
   real save on the open lesson and screenshots both phases. */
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
    page.on('console', message => { console.log('  page[' + message.type() + ']:', message.text().slice(0, 400)); });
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
    await page.screenshot({path: '/downloads/drawer-preparing.png'});
    await page.locator('.lnv-panelBox').screenshot({path: '/downloads/drawer-preparing-panel.png'});

    await page.waitForFunction(selector => {
      const el = document.querySelector(selector);
      return !!el && /صفحة محفوظة/.test(el.textContent);
    }, CUE, {timeout: 180000});
    await page.waitForFunction(selector => {
      const el = document.querySelector(selector);
      const m = el && el.textContent.match(/^(\d+) صفحة محفوظة/);
      return !!m && Number(m[1]) > 0;
    }, CUE, {timeout: 30000}).catch(() => {});
    const saving = (await page.locator(CUE).textContent()).trim();
    console.log('saving:', saving);
    assert.match(saving, /^\d+ صفحة محفوظة من 4$/, 'saving shows pages saved out of the same total');
    assert.match(await page.locator(BUTTON).getAttribute('aria-label'), /صفحة محفوظة من 4/);
    assert.equal(await page.locator('.lnv-dlRing').count(), 1, 'the saving phase draws the ring');
    await page.screenshot({path: '/downloads/drawer-saving.png'});
    await page.locator('.lnv-panelBox').screenshot({path: '/downloads/drawer-saving-panel.png'});

    await page.waitForFunction(selector => {
      const button = document.querySelector(selector);
      return !!button && !button.disabled;
    }, BUTTON, {timeout: 240000});
    const label = await page.locator(BUTTON).getAttribute('aria-label');
    console.log('final label:', label);
    assert.equal(label, 'محفوظ أوفلاين - امسحه عشان تفضى مساحة', 'the lesson ends saved');
    assert.equal(await page.locator(CUE).count(), 0, 'the counter goes away when the save ends');
    const record = await page.evaluate(() => JSON.parse(localStorage.getItem('menschen-offline-lessons') || '{}'));
    const entry = record['/l4-6'];
    console.log('record:', JSON.stringify(entry).slice(0, 700));
    assert(entry && !entry.incomplete, 'the lesson record is complete');
    assert(entry.urls.length > 10, 'the record names the files it stored');
    console.log('stored files:', entry.urls.length);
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
