const { _electron: electron } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const live = process.argv.includes('--live');
const packaged = process.env.CAM_PACKAGED_EXE;
const root = path.resolve(__dirname, '..');
const artifact = path.join(root, 'artifacts');
const notes = [];
const { messages } = require('../src/i18n.js');
async function changeLanguage(page, language, selector = '#language') {
  await page.selectOption(selector, language);
  await page.waitForFunction(async language => document.documentElement.lang === language && (await window.accounts.getSettings()).value.language === language, language);
}
async function assertTranslations(page, language) {
  const mismatches = await page.evaluate(({ dictionary }) => {
    const dynamic = new Set(['breadcrumb', 'selected-title', 'selected-description', 'launch-text', 'home-path', 'data-path', 'status-work', 'status-personal', 'compact-work', 'compact-personal', 'profile-note', 'installation-title', 'installation-detail', 'shortcut', 'version', 'feedback', 'compact-feedback', 'settings-feedback', 'platform-label', 'app-version']);
    const result = [];
    for (const element of document.querySelectorAll('[data-i18n], [data-i18n-aria], [data-i18n-title]')) {
      for (const [attribute, target] of [['data-i18n', 'textContent'], ['data-i18n-aria', 'aria-label'], ['data-i18n-title', 'title']]) {
        if (!element.hasAttribute(attribute) || (target === 'textContent' && dynamic.has(element.id))) continue;
        const actual = target === 'textContent' ? element.textContent : element.getAttribute(target);
        if (actual !== dictionary[element.getAttribute(attribute)]) result.push({ key: element.getAttribute(attribute), actual });
      }
    }
    const invariant = new Set(['Codex', 'Codex Account Manager', 'c', '›', '/', '2', 'English', 'Español']);
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode());) {
      const text = node.textContent.trim(); const parent = node.parentElement;
      if (!text || invariant.has(text) || parent.closest('svg, script, style, [data-i18n]') || dynamic.has(parent.id)) continue;
      result.push({ unlocalized: text });
    }
    return result;
  }, { dictionary: messages[language] });
  assert.deepEqual(mismatches, []);
}
async function check(page, expression, label) { await page.waitForFunction(expression, null, { timeout: 45000 }); notes.push(label); }
(async () => {
  await fs.mkdir(artifact, { recursive: true });
  const data = await fs.mkdtemp(path.join(os.tmpdir(), 'cam-e2e-'));
  if (!live) await fs.writeFile(path.join(data, 'preferences.json'), JSON.stringify({ theme: 'dark', closeToTray: true, autoCompanion: false, attachmentVersion: 2 }));
  let app;
  const env = { ...process.env, CAM_E2E: live ? '0' : '1', CAM_TEST_DATA: data };
  delete env.ELECTRON_RUN_AS_NODE;
  async function start(extra = {}) {
    app = await electron.launch({ ...(packaged ? { executablePath: packaged, args: ['--manager'] } : { args: [root,'--manager'] }), env: { ...env, ...extra }, timeout: 45000 });
    const page = await app.firstWindow();
    page.on('pageerror', error => { notes.push('PAGE ERROR: ' + error.message); });
    await page.waitForFunction(() => ['Window open', 'Not open', 'Ventana abierta', 'Sin abrir', 'Active account', 'Cuenta activa', 'Window hidden', 'Ventana oculta'].includes(document.querySelector('#status-work').textContent), null, { timeout: 45000 });
    return page;
  }
  try {
    let page = await start();
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    assert.equal((await page.evaluate(() => window.accounts.getSettings())).value.language, 'en');
    const invalidLanguage = await page.evaluate(async () => window.accounts.settings({ ...(await window.accounts.getSettings()).value, language: 'fr' }));
    assert.equal(invalidLanguage.ok, false); assert.equal(invalidLanguage.code, 'invalidSettings');
    await assertTranslations(page, 'en'); notes.push('English is the default throughout the UI, including legacy preferences');
    assert.equal(await app.evaluate(({ Menu }) => Menu.getApplicationMenu().items.some(item => item.label === 'File')), true);
    assert.match(await page.title(), /Codex Account Manager/);
    assert.equal(await page.evaluate(() => typeof require), 'undefined');
    notes.push('Renderer sandboxed; Node.js is not exposed');
    assert.equal((await page.evaluate(() => window.accounts.launch('../invalid'))).ok, false);
    notes.push('Invalid profile rejected through real IPC');
    await page.screenshot({ path: path.join(artifact, live ? 'windows-live-dark.png' : 'ui-dark.png') });
    await page.click('#card-personal');
    await check(page, () => document.querySelector('#home-path').textContent.includes('personal'), 'Personal profile selection updates storage paths');
    await page.click('#launch');
    await check(page, () => document.querySelector('#feedback').textContent.includes('Switched to personal account'), 'Personal launch confirmed through UI → IPC → launcher');
    await page.click('#card-work'); await page.click('#launch');
    await check(page, () => document.querySelector('#feedback').textContent.includes('Switched to work account'), 'Work launch/focus confirmed through UI');
    const state = await page.evaluate(() => window.accounts.inspect());
    assert.equal(state.ok, true); assert.equal(state.value.profiles.work.running, true); assert.equal(state.value.profiles.personal.running, true);
    assert.notEqual(state.value.profiles.work.pid, state.value.profiles.personal.pid);
    notes.push('Both profiles running with different process IDs');
    await page.click('#card-personal'); await page.click('#launch');
    await check(page, () => document.querySelector('#feedback').textContent.includes('Switched to personal account'), 'Reopening existing personal profile succeeds');
    const again = await page.evaluate(() => window.accounts.inspect());
    assert.equal(again.value.profiles.personal.pid, state.value.profiles.personal.pid);
    notes.push('Reopening reuses the same process; no duplicate personal instance');
    await changeLanguage(page, 'es');
    await assertTranslations(page, 'es');
    assert.match(await page.locator('#feedback').textContent(), /cuenta personal/);
    assert.equal(await page.locator('#theme').getAttribute('aria-label'), 'Cambiar tema');
    assert.equal(await app.evaluate(({ Menu }) => Menu.getApplicationMenu().items.some(item => item.label === 'Archivo')), true);
    await page.screenshot({ path: path.join(artifact, 'ui-spanish.png') });
    notes.push('Spanish translates static UI, dynamic feedback, tooltips, accessibility labels and native menus');
    await page.click('[data-view="settings"]');
    await changeLanguage(page, 'en', '#language-select');
    await assertTranslations(page, 'en');
    assert.equal(await page.locator('#breadcrumb').textContent(), 'Preferences');
    assert.match(await page.locator('#feedback').textContent(), /Switched to personal account/);
    await page.click('[data-view="accounts"]');
    notes.push('Preferences language switch updates the current view and existing feedback immediately');
    if (live && process.platform === 'win32') {
      await check(page, async () => { const result = await window.accounts.inspect(); return result.value.profiles.work.windowOpen && result.value.profiles.personal.windowOpen; }, 'Both real Codex processes expose desktop windows');
    }
    await page.click('#theme'); await check(page, () => document.body.classList.contains('light'), 'Light theme works');
    assert.equal(await page.locator('#card-personal').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(250, 250, 250)');
    await page.screenshot({ path: path.join(artifact, live ? 'windows-live-light.png' : 'ui-light.png') });
    await page.click('[data-view="settings"]');
    assert.equal(await page.locator('#settings-view').isVisible(), true);
    if (!live) {
    assert.equal(await page.locator('#start-at-login').isDisabled(),true);
    await page.click('#auto-update');
    await page.waitForFunction(async()=>!(await window.accounts.getSettings()).value.autoUpdate);
    await page.click('#auto-update');
    await page.waitForFunction(async()=>(await window.accounts.getSettings()).value.autoUpdate);
    await page.click('#check-updates');
    await page.waitForFunction(()=>document.querySelector('#update-status').textContent==='Install the app to enable updates.');
    await changeLanguage(page,'es','#language-select');
    assert.equal(await page.locator('#update-status').textContent(),'Instalá la aplicación para activar las actualizaciones.');
    await changeLanguage(page,'en','#language-select');
    notes.push('Update controls save through IPC, prevent development installs and translate update status');
    }
    await page.selectOption('#theme-select', 'dark'); await check(page, () => !document.body.classList.contains('light'), 'Appearance settings save correctly');
    await page.click('#close-tray');
    await page.waitForFunction(async () => !(await window.accounts.getSettings()).value.closeToTray);
    notes.push('Close-to-tray preference persists via IPC');
    await page.click('#auto-companion');
    await page.waitForFunction(async () => (await window.accounts.getSettings()).value.autoCompanion);
    await page.click('#auto-companion');
    await page.waitForFunction(async () => !(await window.accounts.getSettings()).value.autoCompanion);
    notes.push('Attachment preference can be enabled and disabled; native behavior is tested by the live suite');
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(900, 650));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await page.screenshot({ path: path.join(artifact, 'ui-minimum-size.png') }); notes.push('Minimum window size has no horizontal overflow');
    if (!live) {
      await page.click('[data-view="accounts"]');
      await changeLanguage(page, 'es');
      await app.close(); app = null; page = await start();
      assert.equal((await page.evaluate(() => window.accounts.getSettings())).value.closeToTray, false); notes.push('Preferences survive restart');
      assert.equal(await page.locator('html').getAttribute('lang'), 'es');
      await assertTranslations(page, 'es'); notes.push('Spanish language choice survives restart');
      await changeLanguage(page, 'en');
      await app.close(); app = null; page = await start({ CAM_TEST_NO_INSTALL: '1' });
      assert.equal(await page.locator('#launch').isDisabled(), true);
      assert.equal(await page.locator('#installation-title').textContent(), 'Codex was not found');
      const failure = await page.evaluate(() => window.accounts.launch('personal')); assert.equal(failure.ok, false);
      assert.equal(failure.code, 'notInstalled');
      // Exercise launch error rendering despite the normal disabled-button guard.
      await page.locator('#launch').evaluate(element => element.disabled = false);
      await page.click('#launch');
      await page.waitForFunction(() => document.querySelector('#feedback').classList.contains('error'));
      assert.equal(await page.locator('#feedback').textContent(), messages.en['error.notInstalled']);
      await changeLanguage(page, 'es');
      assert.equal(await page.locator('#installation-title').textContent(), messages.es.notInstalled);
      assert.equal(await page.locator('#feedback').textContent(), messages.es['error.notInstalled']);
      await assertTranslations(page, 'es');
      await changeLanguage(page, 'en');
      notes.push('Missing-install status and launch errors switch languages without leaking backend text');
      notes.push('Missing Codex is reported and launch is disabled');
    }
    assert.equal(notes.some(note => note.startsWith('PAGE ERROR')), false);
    const report = { date: new Date().toISOString(), platform: process.platform, live, packaged: !!packaged, checks: notes, result: 'PASS', ...(live ? { version: state.value.version, profiles: state.value.profiles } : {}) };
    await fs.writeFile(path.join(artifact, live ? (packaged ? 'e2e-packaged.json' : 'e2e-live.json') : 'e2e-ui.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally { if (app) await app.close(); await fs.rm(data, { recursive: true, force: true }); }
})().catch(error => { console.error(error); process.exitCode = 1; });
