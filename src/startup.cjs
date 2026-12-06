const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const name = 'Codex Account Manager';
const label = 'local.codex-account-manager';
const xml = value => String(value).replace(/[<>&"']/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
class Startup {
  constructor(app, { platform = process.platform, executable = process.execPath, home = os.homedir(), resources = process.resourcesPath, disabled = false } = {}) {
    Object.assign(this, { app, platform, executable, home, resources, disabled });
    this.file = path.join(home, 'Library', 'LaunchAgents', label + '.plist');
  }
  async available() {
    if (this.disabled || !this.app.isPackaged) return false;
    if (this.platform === 'darwin') return this.executable.startsWith('/Applications/') || this.executable.startsWith(path.join(this.home, 'Applications') + '/');
    if (this.platform !== 'win32') return false;
    try { return JSON.parse(await fs.readFile(path.join(this.resources, 'installation.json'), 'utf8')).installed === true; } catch { return false; }
  }
  async status() {
    if (!await this.available()) return { available: false, enabled: false };
    if (this.platform === 'win32') {
      const info = this.app.getLoginItemSettings({ path: this.executable, args: ['--background'] });
      // Electron's launchItems.args omits switches such as --background.
      // openAtLogin only checks its default AppUserModelID, not our named item.
      return { available: true, enabled: (info.launchItems || []).some(item => item.name === name && item.scope === 'user' && item.enabled) };
    }
    try { return { available: true, enabled: (await fs.readFile(this.file, 'utf8')).includes('<string>' + xml(this.executable) + '</string>') }; }
    catch (error) { if(error.code !== 'ENOENT') throw error; return { available: true, enabled: false }; }
  }
  async set(enabled) {
    if (!await this.available()) return this.status();
    if (this.platform === 'win32') this.app.setLoginItemSettings({ name, openAtLogin: enabled, enabled, path: this.executable, args: ['--background'] });
    else if (enabled) {
      const content = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict><key>Label</key><string>${label}</string><key>ProgramArguments</key><array><string>${xml(this.executable)}</string><string>--background</string></array><key>RunAtLoad</key><true/><key>ProcessType</key><string>Interactive</string></dict></plist>\n`;
      await fs.mkdir(path.dirname(this.file), { recursive: true, mode: 0o700 });
      await fs.writeFile(this.file + '.tmp', content, { mode: 0o600 });
      await fs.rename(this.file + '.tmp', this.file);
    } else await fs.rm(this.file, { force: true });
    return this.status();
  }
}
module.exports = { Startup };
