const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { promisify } = require('node:util');
const runFile = promisify(require('node:child_process').execFile);
const { commandArgs } = require('./powershell.cjs');
class AppError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}
function validateProfile(id) {
  if (!['work', 'personal'].includes(id)) throw new AppError('invalidProfile', 'Perfil inválido.');
  return id;
}
function paths(platform = process.platform, home = os.homedir(), local = process.env.LOCALAPPDATA) {
  const p = platform === 'win32' ? path.win32 : path.posix;
  const base = platform === 'win32' ? p.join(local || p.join(home, 'AppData', 'Local'), 'CodexAccountManager') : p.join(home, 'Library', 'Application Support', 'CodexAccountManager');
  return { base, work: { home: p.join(home, '.codex'), data: platform === 'win32' ? p.join(home, 'AppData', 'Roaming', 'Codex') : p.join(home, 'Library', 'Application Support', 'Codex') }, personal: { home: p.join(base, 'personal', 'codex-home'), data: p.join(base, 'personal', 'user-data') } };
}
function cleanEnvironment(env) {
  return Object.fromEntries(Object.entries(env).filter(([key]) => !/^(CODEX_|OPENAI_|ELECTRON_|NODE_OPTIONS$|NODE_EXTRA_CA_CERTS$|CHATGPT_)/i.test(key)));
}
function macLaunchArgs(appPath, profile, directories) {
  validateProfile(profile);
  if (profile === 'work') return ['-a', appPath];
  return ['-n', '--env', `CODEX_HOME=${directories.home}`, '--env', `CODEX_SQLITE_HOME=${path.posix.join(directories.home, 'sqlite')}`, '--env', `CODEX_ELECTRON_USER_DATA_PATH=${directories.data}`, appPath, '--args', `--user-data-dir=${directories.data}`];
}
async function exists(p) { try { await fs.access(p); return true; } catch { return false; } }
class ProfileService {
  constructor({ platform = process.platform, home = os.homedir(), local = process.env.LOCALAPPDATA, run = runFile, script = path.join(__dirname, '..', 'launch.ps1'), windowController = null } = {}) {
    this.platform = platform; this.home = home; this.run = run; this.script = script; this.directories = paths(platform, home, local); this.inFlight = new Set();
    this.windows = windowController;
  }
  async powershell(operation, profile) {
    const args = commandArgs(this.script, { Operation: operation, ...(profile ? { Profile: validateProfile(profile) } : {}) });
    try {
      const { stdout } = await this.run('powershell.exe', args, { windowsHide: true, timeout: 45000, maxBuffer: 1024 * 1024, env: cleanEnvironment(process.env) });
      return JSON.parse(stdout.replace(/^\uFEFF/, '').trim());
    } catch (error) {
      const code = error.stderr?.match(/CAM_ERROR:(\w+)/)?.[1];
      if (code) throw new AppError(code, error.message);
      throw error;
    }
  }
  async findMacApp() {
    for (const dir of ['/Applications', path.posix.join(this.home, 'Applications')]) for (const name of ['Codex.app', 'ChatGPT.app']) {
      const candidate = path.posix.join(dir, name);
      if (!await exists(path.posix.join(candidate, 'Contents', 'Info.plist'))) continue;
      const { stdout } = await this.run('/usr/libexec/PlistBuddy', ['-c', 'Print :CFBundleIdentifier', path.posix.join(candidate, 'Contents', 'Info.plist')]);
      if (stdout.trim() !== 'com.openai.codex') continue;
      const version = await this.run('/usr/libexec/PlistBuddy', ['-c', 'Print :CFBundleShortVersionString', path.posix.join(candidate, 'Contents', 'Info.plist')]);
      return { installed: true, appPath: candidate, version: version.stdout.trim() };
    }
    return { installed: false, version: null };
  }
  async inspect() {
    if (this.platform === 'win32') return { ...(await this.powershell('Inspect')), platform: this.platform, directories: this.directories };
    if (this.platform !== 'darwin') throw new AppError('unsupportedPlatform', 'Esta aplicación funciona en Windows y macOS.');
    const app = await this.findMacApp();
    const { stdout } = await this.run('/bin/ps', ['-axo', 'pid=,command='], { timeout: 10000 });
    const profiles = { work: { running: false }, personal: { running: false } };
    if (app.installed) for (const line of stdout.split('\n')) {
      const match = line.trim().match(/^(\d+)\s+(.+)$/);
      if (!match || !match[2].startsWith(`${app.appPath}/Contents/MacOS/`) || / --type=/.test(match[2])) continue;
      const dataArg = match[2].match(/--user-data-dir=(?:"([^"]+)"|(.+?))(?= --|$)/);
      const data = dataArg && (dataArg[1] || dataArg[2]);
      const id = data === this.directories.personal.data ? 'personal' : !data ? 'work' : null;
      if (id) profiles[id] = { running: true, pid: Number(match[1]) };
    }
    return { ...app, profiles, platform: this.platform, directories: this.directories };
  }
  async launch(id) {
    validateProfile(id);
    if (this.inFlight.has(id)) throw new AppError('alreadyOpening', 'Este perfil ya se está abriendo.');
    this.inFlight.add(id);
    try {
      if (this.platform === 'win32') {
        const result = await this.powershell('Launch', id);
        return this.activate(result, this.windows ? await this.inspect() : null);
      }
      const before = await this.inspect();
      if (!before.installed) throw new AppError('notInstalled', 'No se encontró Codex. Instalalo en Aplicaciones y volvé a comprobar.');
      if (before.profiles[id].running) {
        const pid = Number(before.profiles[id].pid);
        if (this.windows) return this.activate({ running: true, pid }, before);
        await this.run('/usr/bin/osascript', ['-l', 'JavaScript', '-e', `ObjC.import('AppKit'); $.NSRunningApplication.runningApplicationWithProcessIdentifier(${pid}).activateWithOptions(2);`], { timeout: 10000 });
        return { running: true, pid, focused: true };
      }
      if (id === 'personal') { await fs.mkdir(this.directories.personal.home, { recursive: true, mode: 0o700 }); await fs.mkdir(this.directories.personal.data, { recursive: true, mode: 0o700 }); }
      await this.run('/usr/bin/open', macLaunchArgs(before.appPath, id, this.directories[id]), { env: cleanEnvironment(process.env), timeout: 15000 });
      for (let n = 0; n < 40; n++) { await new Promise(resolve => setTimeout(resolve, 500)); const after = await this.inspect(); if (after.profiles[id].running) return this.activate({ ...after.profiles[id], focused: false }, after); }
      throw new AppError('launchTimeout', 'Codex no confirmó el inicio. Revisá la instalación y volvé a intentar.');
    } finally { this.inFlight.delete(id); }
  }
  async activate(result, state) {
    if (!this.windows) return result;
    await this.windows.configure(state);
    for (let n = 0; n < 35; n++) {
      try {
        const window = await this.windows.focus(result.pid);
        if (!window.visible || window.minimized || window.pid !== result.pid || window.inputReady === false || window.onScreen === false) throw new Error('Account window is not ready for input.');
        return { ...result, focused: true, window: window.handle };
      } catch (error) {
        if (n === 34) throw new AppError('focusFailed', 'The requested account window could not be activated.');
        await new Promise(resolve => setTimeout(resolve, 250));
      }
    }
  }
}
module.exports = { ProfileService, validateProfile, paths, cleanEnvironment, macLaunchArgs, AppError };
