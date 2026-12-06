const { spawn } = require('node:child_process');
const readline = require('node:readline');
const path = require('node:path');
const { commandArgs } = require('./powershell.cjs');
class NativeWindows {
  constructor(root = path.join(__dirname, '..')) { this.root = root; this.pending = new Map(); this.sequence = 0; }
  start() {
    if (this.child) return;
    const child = spawn('powershell.exe', commandArgs(path.join(this.root, 'native', 'windows-window-host.ps1')), { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    this.child = child;
    const rejectAll = error => { for (const request of this.pending.values()) { clearTimeout(request.timer); request.reject(error); } this.pending.clear(); if(this.child===child) this.child = null; };
    child.on('error', rejectAll); child.on('exit', () => rejectAll(new Error('Window helper exited.')));
    child.stdin.on('error', rejectAll);
    child.stderr.on('data', () => {});
    readline.createInterface({ input: child.stdout }).on('line', line => {
      let message; try { message = JSON.parse(line); } catch { return; }
      const request = this.pending.get(message.id); if (!request) return;
      this.pending.delete(message.id); clearTimeout(request.timer);
      if (message.ok) request.resolve(message.value); else request.reject(new Error(message.error));
    });
  }
  request(operation, args = {}) {
    this.start(); const id = ++this.sequence;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(id); reject(new Error('Window operation timed out.')); }, 15000);
      this.pending.set(id, { resolve, reject, timer });
      this.child.stdin.write(JSON.stringify({ ...args, operation, id }) + '\n');
    });
  }
  async configure(state) { return this.request('configure', { pids: Object.values(state.profiles).filter(profile => profile.running).map(profile => profile.pid) }); }
  focus(pid) { return this.request('focus', { pid }); }
  attach(handle) { return this.request('attach', { handle }); }
  detach() { return this.request('detach'); }
  state() { return this.request('state'); }
  close() { this.child?.stdin.end(); }
}
module.exports = { NativeWindows };
