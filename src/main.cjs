const { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, shell } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const { ProfileService, validateProfile, AppError } = require('./core.cjs');
const { translate, normalizeLanguage } = require('./i18n.js');
const { NativeWindows } = require('./native-windows.cjs');
const { NativeMac } = require('./native-mac.cjs');
const { SessionCoordinator } = require('./session.cjs');
const { Startup } = require('./startup.cjs');
const { ReleaseUpdater, launchInstaller } = require('./updater.cjs');
let win, dockWin, tray, timer, attachmentTimer, updateTimer, updateDelay, updater, quitting = false;
let settings = { theme: 'dark', closeToTray: true, autoCompanion: true, startAtLogin: true, autoUpdate: true, language: 'en', attachmentVersion: 2 };
let writeSettings;
const e2e = process.env.CAM_E2E === '1' && !app.isPackaged;
const startup = new Startup(app, { disabled: e2e });
if (e2e) app.setPath('userData', process.env.CAM_TEST_DATA);
const resourceRoot = app.isPackaged ? path.join(process.resourcesPath, 'app.asar.unpacked') : path.join(__dirname, '..');
const native = e2e ? null : process.platform === 'win32' ? new NativeWindows(resourceRoot) : new NativeMac();
const service = new ProfileService({ script: path.join(resourceRoot, 'launch.ps1'), windowController: native });
const sessions = new SessionCoordinator(service, native);
const fixture = { installed: true, version: null, test: true, platform: process.platform, directories: service.directories, profiles: { work: { running: false }, personal: { running: false } } };
if (process.env.CAM_TEST_NO_INSTALL === '1' && e2e) fixture.installed = false;
const inspect = () => e2e ? Promise.resolve(structuredClone(fixture)) : sessions.inspect();
async function launch(id) {
  validateProfile(id);
  if (e2e) {
    if (!fixture.installed) throw new AppError('notInstalled', 'Codex was not found.');
    fixture.profiles[id] = { running: true, windowOpen: true, pid: id === 'work' ? 100 : 200 };
    fixture.activeProfile = id;
    return { result: { ...fixture.profiles[id], focused: true }, state: structuredClone(fixture) };
  }
  const value = await sessions.switch(id);
  await syncCompanion(value.state);
  broadcast('profiles:changed', value.state);
  return value;
}
function show() { if (win && !win.isDestroyed()) { if(win.isMinimized()) win.restore(); win.show(); win.setSkipTaskbar(true); win.focus(); } }
function broadcast(channel, data) {
  for (const target of [win,dockWin]) if (target && !target.isDestroyed()) target.webContents.send(channel, data);
}
async function ensureDock() {
  if (dockWin && !dockWin.isDestroyed()) return;
  dockWin = new BrowserWindow({ width: 300, height: 34, minWidth: 300, minHeight: 34, frame: false, transparent: true, backgroundColor: '#00000000', show: false, skipTaskbar: true, resizable: false, maximizable: false, minimizable: false, hasShadow: false,
    title: 'Codex Account Switcher', webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  dockWin.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  dockWin.webContents.on('will-navigate', event => event.preventDefault());
  dockWin.on('closed', () => { dockWin = null; });
  await dockWin.loadFile(path.join(__dirname, 'dock.html'));
  // Initialize Chromium's visible/input state through Electron, not a foreign
  // ShowWindow call. The tracker can then position it without taking focus.
  dockWin.showInactive();
}
async function syncCompanion(state) {
  if(e2e) return;
  const hostRunning = !!(state.profiles?.work?.running || state.profiles?.personal?.running);
  {
    if (settings.autoCompanion && hostRunning) {
      await ensureDock();
      if (process.platform === 'win32') {
        const handle = dockWin.getNativeWindowHandle().readBigUInt64LE().toString();
        if (state.native?.dock?.handle !== handle) await native.attach(handle);
      } else {
        const host = state.native?.windows.find(window => window.pid === state.native.foregroundPid && window.visible);
        if (host) {
          dockWin.setAlwaysOnTop(true, 'floating');
          dockWin.setBounds({ x: Math.round(host.x+host.width-316), y: Math.round(host.y+2), width:300, height:34 });
          dockWin.showInactive();
        } else if (state.native?.foregroundPid !== process.pid) dockWin.hide();
      }
    } else if (dockWin && !dockWin.isDestroyed()) { dockWin.hide(); if(process.platform==='win32') await native.detach(); }
    return;
  }

}
async function safeLaunch(id) { try { await launch(id); } catch (error) { show(); broadcast('profiles:changed', { error: error.message, code: error.code }); } }
async function enableAttachment() {
  await writeSettings({...settings,autoCompanion:true});
  const state=await inspect(); await syncCompanion(state);
  const id=state.activeProfile || (state.profiles.work.running?'work':'personal');
  if(state.profiles[id].running) await launch(id);
}
function updateNativeMenus() {
  const t = key => translate(settings.language, key);
  tray?.setContextMenu(Menu.buildFromTemplate([
    { label: t('showAccounts'), click: show },
    { label: t('openWork'), click: () => safeLaunch('work') },
    { label: t('openPersonal'), click: () => safeLaunch('personal') },
    { type: 'separator' },
    { label: t('companion'), click: () => enableAttachment().catch(error => broadcast('profiles:changed',{error:error.message,code:error.code})) },
    { label: t('quit'), click: () => { quitting = true; app.quit(); } }
  ]));
  const quitItem = { label: t('quit'), role: 'quit' };
  const template = [
    { label: t('fileMenu'), submenu: [{ label: t('showAccounts'), click: show }, { label: t('companion'), click: () => enableAttachment().catch(error => broadcast('profiles:changed',{error:error.message,code:error.code})) }, { type: 'separator' }, quitItem] },
    { label: t('editMenu'), submenu: [['undo', 'undo'], ['redo', 'redo'], ['cut', 'cut'], ['copy', 'copy'], ['paste', 'paste'], ['selectAll', 'selectAll']].map(([key, role]) => ({ label: t(key), role })) },
    { label: t('windowMenu'), submenu: [{ label: t('minimize'), role: 'minimize' }, { label: t('zoom'), role: 'zoom' }, { label: t('closeWindow'), role: 'close' }] }
  ];
  if (process.platform === 'darwin') template.unshift({ label: 'Codex Account Manager', submenu: [
    { label: t('aboutApp'), role: 'about' }, { type: 'separator' }, { label: t('hideApp'), role: 'hide' },
    { label: t('hideOthers'), role: 'hideOthers' }, { label: t('showAll'), role: 'unhide' }, { type: 'separator' }, quitItem
  ] });
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
function handle(channel, action) {
  ipcMain.handle(channel, async (event, ...args) => {
    if (![win?.webContents,dockWin?.webContents].includes(event.sender) || event.senderFrame !== event.sender.mainFrame) throw new Error('Untrusted origin.');
    try { return { ok: true, value: await action(...args) }; } catch (error) { return { ok: false, error: error.message || 'The action could not be completed.', code: error.code }; }
  });
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (_event, argv) => { if (!argv.includes('--background')) show(); });
  app.whenReady().then(async () => {
    const settingsFile = path.join(app.getPath('userData'), 'preferences.json');
    let settingsQueue = Promise.resolve();
    try { const saved = JSON.parse(await fs.readFile(settingsFile, 'utf8')); settings.theme = saved.theme === 'light' ? 'light' : 'dark'; settings.closeToTray = saved.closeToTray !== false; settings.autoCompanion = saved.attachmentVersion === 2 ? saved.autoCompanion !== false : true; settings.language = normalizeLanguage(saved.language); } catch {}
    try { const saved = JSON.parse(await fs.readFile(settingsFile, 'utf8')); settings.startAtLogin = saved.startAtLogin !== false; } catch {}
    try { const saved = JSON.parse(await fs.readFile(settingsFile, 'utf8')); settings.autoUpdate = saved.autoUpdate !== false; } catch {}
    if (process.platform === 'darwin') { app.setActivationPolicy('accessory'); app.dock?.hide(); }
    // Only installed copies register login startup; development builds never do.
    settings.startup = await startup.status();
    const registration = path.join(app.getPath('userData'), 'startup-registration.json');
    if (settings.startup.available) {
      let registered; try { registered = JSON.parse(await fs.readFile(registration, 'utf8')); } catch {}
      if (registered?.executable !== process.execPath) {
        settings.startup = await startup.set(settings.startAtLogin);
        await fs.mkdir(app.getPath('userData'), { recursive: true });
        await fs.writeFile(registration, JSON.stringify({ executable: process.execPath }));
      }
    }
    const background = process.argv.includes('--background') || (!e2e && !process.argv.includes('--manager'));
    win = new BrowserWindow({ show: !background, skipTaskbar: true, width: 1140, height: 860, minWidth: 900, minHeight: 650, title: 'Codex Account Manager', backgroundColor: '#212121', autoHideMenuBar: true, titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default', webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); win.webContents.on('will-navigate', event => event.preventDefault());
    handle('profiles:inspect', inspect);
    handle('profiles:launch', launch);
    handle('window:show-manager', show);
    handle('profiles:folder', async id => { validateProfile(id); const target = service.directories[id].home; await fs.access(target); const error = await shell.openPath(target); if (error) throw new Error(error); });
    handle('window:companion', async enabled => { if (typeof enabled !== 'boolean') throw new AppError('invalidMode', 'Invalid mode.'); if(enabled) await enableAttachment(); else await writeSettings({...settings,autoCompanion:false}); return enabled; });
    handle('settings:get', async () => ({ ...settings, startup: await startup.status() }));
    updater = new ReleaseUpdater({ version: app.getVersion(), directory: path.join(app.getPath('userData'),'updates'), notify: state => broadcast('updates:changed',state), install: async file => { await launchInstaller(file); quitting=true; app.quit(); } });
    handle('updates:get', () => ({...updater.state, available: settings.startup.available}));
    handle('updates:check', async () => { if(!settings.startup.available) return {...updater.state,status:'installRequired'}; return updater.check(); });
    writeSettings = value => {
      const pending = settingsQueue.catch(() => {}).then(async () => {
      if (!value || !['dark', 'light'].includes(value.theme) || typeof value.closeToTray !== 'boolean' || (value.language !== undefined && !['en', 'es'].includes(value.language))) throw new AppError('invalidSettings', 'Invalid preferences.');
      if (value.startAtLogin !== undefined && typeof value.startAtLogin !== 'boolean') throw new AppError('invalidSettings', 'Invalid preferences.');
      if (value.autoUpdate !== undefined && typeof value.autoUpdate !== 'boolean') throw new AppError('invalidSettings', 'Invalid preferences.');
      const next = { theme: value.theme, closeToTray: value.closeToTray, autoCompanion: value.autoCompanion === true, startAtLogin: value.startAtLogin ?? settings.startAtLogin, autoUpdate: value.autoUpdate ?? settings.autoUpdate, language: normalizeLanguage(value.language), attachmentVersion: 2 };
      if(next.startAtLogin !== settings.startAtLogin || value.updateStartup === true) await startup.set(next.startAtLogin);
      await fs.mkdir(app.getPath('userData'), { recursive: true }); const temporary = settingsFile + '.tmp'; await fs.writeFile(temporary, JSON.stringify(next), { mode: 0o600 }); await fs.rename(temporary, settingsFile);
      next.startup = await startup.status();
      const newlyEnabled = next.autoCompanion && !settings.autoCompanion; settings = next;
      updateNativeMenus();
      broadcast('settings:changed', settings);
      if (newlyEnabled || !next.autoCompanion) { await syncCompanion(await inspect()); }
      return settings;
      });
      settingsQueue = pending;
      return pending;
    };
    handle('settings:update', writeSettings);
    const pixels = Buffer.alloc(24 * 24 * 4);
    for (const [left, top, right, bottom] of [[3, 4, 17, 16], [7, 8, 21, 20]]) {
      for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
        if (x === left || x === right || y === top || y === bottom) pixels.fill(255, (y * 24 + x) * 4, (y * 24 + x) * 4 + 4);
      }
    }
    const image = nativeImage.createFromBitmap(pixels, { width: 24, height: 24, scaleFactor: 1 });
    if (process.platform === 'darwin') image.setTemplateImage(true);
    tray = new Tray(image); tray.setToolTip('Codex Account Manager');
    updateNativeMenus(); tray.on('click', show);
    win.on('close', event => { if (!quitting && settings.closeToTray && !e2e) { event.preventDefault(); win.hide(); } });
    win.on('closed', () => { if (!quitting && !settings.closeToTray) app.quit(); });
    await win.loadFile(path.join(__dirname, 'index.html'));
    if (settings.autoCompanion) { try {
      const state=await inspect(); await syncCompanion(state);
      // Login startup observes existing windows without opening or focusing Codex.
    } catch(error) { broadcast('profiles:changed',{error:error.message,code:error.code}); } }
    timer = setInterval(async () => { if (!win || win.isDestroyed() || (!win.isVisible() && !settings.autoCompanion)) return; try { const state = await inspect(); await syncCompanion(state); broadcast('profiles:changed', state); } catch {} }, 8000);
    let checkingAttachment=false;
    if(!e2e) attachmentTimer=setInterval(async()=>{if(checkingAttachment || !settings.autoCompanion) return; checkingAttachment=true; try {const state=await sessions.heartbeat(); if(state) {await syncCompanion(state); broadcast('profiles:changed',state);}} catch{} finally{checkingAttachment=false;}},500);
    app.on('activate', show);
    const checkUpdates=()=>{if(settings.autoUpdate && settings.startup.available) updater.check();};
    updateDelay=setTimeout(checkUpdates,30000);updateTimer=setInterval(checkUpdates,6*60*60*1000);
  }).catch(error => { console.error(error); app.exit(1); });
}
app.on('before-quit', () => { quitting = true; clearInterval(timer); clearInterval(attachmentTimer); clearInterval(updateTimer); clearTimeout(updateDelay); native?.close(); if(dockWin&&!dockWin.isDestroyed()) dockWin.destroy(); tray?.destroy(); });
app.on('window-all-closed', () => { if (e2e || quitting || !settings.closeToTray) app.quit(); });
