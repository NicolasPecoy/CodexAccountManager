const { readAccount, findAccountBinary } = require('./accounts.cjs');
const { AppError, validateProfile } = require('./core.cjs');
const fs = require('node:fs/promises');
const path = require('node:path');
function applyWindows(state, windows) {
  const activePid = windows.foregroundWindow === windows.dock?.handle && windows.dock?.visible ? windows.attachedPid : windows.foregroundPid;
  const profiles = Object.fromEntries(Object.entries(state.profiles).map(([id, profile]) => [id, { ...profile,
    windowOpen: windows.windows.some(window => window.pid === profile.pid && window.visible && !window.minimized && window.onScreen !== false) }]));
  const activeProfile = Object.keys(profiles).find(id => profiles[id].pid === activePid) || null;
  return { ...state, profiles, activeProfile, native: windows };
}
class SessionCoordinator {
  constructor(service, windows, { accountReader = readAccount, binaryFinder = findAccountBinary } = {}) {
    this.service = service; this.windows = windows; this.accountReader = accountReader; this.binaryFinder = binaryFinder;
    this.accounts = null; this.accountsChecked = 0; this.current = null;
  }
  inspect(forceAccounts = false) {
    if(this.inspection) return this.inspection;
    this.inspection=this.inspectInner(forceAccounts).finally(()=>{this.inspection=null;});
    return this.inspection;
  }
  async inspectInner(forceAccounts = false) {
    let state = await this.service.inspect(); state.managerPid = process.pid;
    const stamp = JSON.stringify(await Promise.all(['work','personal'].map(async id => {
      try { const stat=await fs.stat(path.join(state.directories[id].home,'auth.json')); return [stat.mtimeMs,stat.size]; } catch { return null; }
    })));
    const retryUnavailable=this.accounts && Object.values(this.accounts).some(account=>account.unavailable) && Date.now()-this.accountsChecked>5000;
    if (state.installed && (forceAccounts || retryUnavailable || !this.accounts || stamp!==this.accountStamp || Date.now()-this.accountsChecked > 60000)) {
      const binary = await this.binaryFinder(state);
      this.accounts = Object.fromEntries(await Promise.all(['work','personal'].map(async id => {
        try { return [id, binary ? await this.accountReader(binary, state.directories[id]) : { unavailable: true }]; }
        catch { return [id, { unavailable: true }]; }
      })));
      this.accountsChecked = Date.now();
      this.accountStamp = stamp;
    }
    for (const id of ['work','personal']) state.profiles[id].identity = this.accounts?.[id] || { unavailable: true };
    if (this.windows) state = applyWindows(state, await this.windows.configure(state));
    this.current = state; return state;
  }
  async heartbeat() {
    if (!this.current || !this.windows) return this.current;
    this.current = applyWindows(this.current, await this.windows.state());
    return this.current;
  }
  async switch(id) {
    validateProfile(id);
    const result = await this.service.launch(id);
    const state = await this.inspect();
    const activeWindow=state.native?.windows.find(window=>window.handle===state.native.foregroundWindow);
    if (!result.focused || state.activeProfile !== id || activeWindow?.inputReady===false || activeWindow?.onScreen===false) throw new AppError('focusFailed', 'The requested account is not ready for keyboard and mouse input.');
    const identity = state.profiles[id].identity;
    const other = state.profiles[id === 'work' ? 'personal' : 'work'].identity;
    if (identity.signedIn && other.signedIn && identity.fingerprint && identity.fingerprint === other.fingerprint) {
      throw new AppError('sameAccount', 'Both profiles are signed into the same account.');
    }
    return { result: { ...result, accountVerified: identity.signedIn === true, requiresSignIn: identity.signedIn === false }, state };
  }
}
module.exports = { SessionCoordinator, applyWindows };
