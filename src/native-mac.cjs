const { promisify } = require('node:util');
const runFile = promisify(require('node:child_process').execFile);
class NativeMac {
  constructor(run = runFile) { this.run = run; this.pids = []; }
  async configure(state) { this.pids = Object.values(state.profiles).filter(profile => profile.running).map(profile => profile.pid); return this.state(); }
  async script(source) {
    const { stdout } = await this.run('/usr/bin/osascript', ['-l', 'JavaScript', '-e', source], { timeout: 10000 });
    return JSON.parse(stdout.trim());
  }
  async state() {
    const pids = this.pids.filter(Number.isSafeInteger);
    return this.script(`ObjC.import('Cocoa'); ObjC.import('CoreGraphics');
      const pids=${JSON.stringify(pids)};
      const list=ObjC.deepUnwrap($.CGWindowListCopyWindowInfo(0,0));
      const windows=list.filter(w=>pids.includes(Number(w.kCGWindowOwnerPID))&&Number(w.kCGWindowLayer)===0&&w.kCGWindowBounds.Width>100).map(w=>({handle:String(w.kCGWindowNumber),pid:Number(w.kCGWindowOwnerPID),visible:!!w.kCGWindowIsOnscreen,minimized:!w.kCGWindowIsOnscreen,x:w.kCGWindowBounds.X,y:w.kCGWindowBounds.Y,width:w.kCGWindowBounds.Width,height:w.kCGWindowBounds.Height}));
      const foregroundPid=Number($.NSWorkspace.sharedWorkspace.frontmostApplication.processIdentifier);
      JSON.stringify({windows,foregroundPid,foregroundWindow:windows.find(w=>w.pid===foregroundPid)?.handle||'0'});`);
  }
  async focus(pid) {
    if (!Number.isSafeInteger(pid) || !this.pids.includes(pid)) throw new Error('Unknown profile process.');
    await this.script(`ObjC.import('AppKit'); const application=$.NSRunningApplication.runningApplicationWithProcessIdentifier(${pid}); JSON.stringify({activated:!!application.activateWithOptions(2)});`);
    for (let n=0;n<20;n++) {
      const state = await this.state();
      const window = state.windows.find(window => window.pid === pid && window.visible);
      if (state.foregroundPid === pid && window) return window;
      await new Promise(resolve => setTimeout(resolve, 150));
    }
    throw new Error('Profile window could not be activated.');
  }
  close() {}
}
module.exports = { NativeMac };
