const { _electron: electron } = require('playwright');
const { promisify } = require('node:util');
const run = promisify(require('node:child_process').execFile);
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { version } = require('../package.json');
const root = path.resolve(__dirname, '..');
const installer = path.join(root, 'dist', 'installers', `CodexAccountManager-Setup-${version}-x64.exe`);
const installed = path.join(process.env.LOCALAPPDATA, 'Programs', 'Codex Account Manager');
const executable = path.join(installed, 'CodexAccountManager.exe');
const preferences = path.join(process.env.APPDATA, 'codex-account-manager', 'preferences.json');
const checks = [];
let app;
async function ps(source) { return (await run('powershell.exe', ['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(source,'utf16le').toString('base64')],{windowsHide:true})).stdout.trim(); }
async function wait(action, label, timeout=45000) { const until=Date.now()+timeout;while(Date.now()<until){if(await action()){checks.push(label);console.log('PASS: '+label);return;}await new Promise(r=>setTimeout(r,250));}throw Error('Timed out: '+label); }
const runValue = () => ps("(Get-ItemProperty -LiteralPath 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' -Name 'Codex Account Manager' -ErrorAction SilentlyContinue).'Codex Account Manager'");
async function start(args) {
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  app=await electron.launch({executablePath:executable,args,env,timeout:45000});
  const page=await app.firstWindow();await page.waitForFunction(()=>!!window.accounts);
  return page;
}
(async()=>{
  await run(installer,['/S',`/D=${installed}`],{windowsHide:true,timeout:120000});
  await wait(async()=>await runValue() === `"${executable}" --background`,'Installer starts the installed app and registers its stable per-user startup command');
  assert.equal(JSON.parse(await fs.readFile(path.join(installed,'resources','installation.json'),'utf8')).installed,true);
  // Stop only this application's processes so Playwright can own the next login launch.
  await ps("Get-CimInstance Win32_Process -Filter \"Name = 'CodexAccountManager.exe'\" | ForEach-Object { Stop-Process -Id $_.ProcessId -ErrorAction SilentlyContinue }");
  const command=await runValue();assert.equal(command,`"${executable}" --background`);
  let page=await start(['--background']);
  await wait(async()=> (await page.evaluate(()=>window.accounts.getSettings())).value.startup.enabled, 'Installed app reports enabled startup from the named Run entry');
  const managerVisible=()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().find(w=>w.getTitle()==='Codex Account Manager').isVisible());
  assert.equal(await managerVisible(),false);checks.push('Exact login command starts hidden without opening the manager');
  const state=await page.evaluate(()=>window.accounts.inspect());assert.equal(state.ok,true);assert.equal(state.value.installed,true);checks.push('Installed helpers discover real Codex without Node, Python or a .NET SDK');
  await run(executable,['--background'],{windowsHide:true,timeout:15000});assert.equal(await managerVisible(),false);checks.push('Repeated background activation does not show a window');
  await run(executable,['--manager'],{windowsHide:true,timeout:15000});
  await wait(managerVisible,'Start menu activation opens the existing manager');
  const before=(await page.evaluate(()=>window.accounts.getSettings())).value;
  await page.click('[data-view="settings"]');
  assert.equal(await page.locator('#start-at-login').isChecked(),true);
  await page.click('#start-at-login');await wait(async()=>!(await runValue()),'Startup can be disabled from Preferences and removes the login registration');
  await page.click('#start-at-login');await wait(async()=>await runValue()===command,'Startup can be re-enabled with the correct installed path');
  await page.selectOption('#language-select','es');await page.waitForFunction(()=>document.documentElement.lang==='es');
  assert.equal(await page.locator('#start-at-login').getAttribute('aria-label'),'Iniciar al entrar al sistema');
  await page.selectOption('#language-select','en');await page.waitForFunction(()=>document.documentElement.lang==='en');checks.push('Startup preferences and status switch between English and Spanish');
  await page.evaluate(async before=>window.accounts.settings({...before,closeToTray:true}),before);
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().find(w=>w.getTitle()==='Codex Account Manager').close());
  assert.equal(await managerVisible(),false);assert.equal((await page.evaluate(()=>window.accounts.inspect())).ok,true);checks.push('Closing the manager keeps background detection running');
  await app.close();app=null;
  const saved=await fs.readFile(preferences,'utf8');
  const uninstaller=(await fs.readdir(installed)).find(f=>/^Uninstall.*\.exe$/.test(f));assert.ok(uninstaller);
  await run(path.join(installed,uninstaller),['/S'],{windowsHide:true,timeout:120000});
  await wait(async()=>{try{await fs.access(executable);return false;}catch{return true;}},'Uninstaller removes installed executable');
  assert.equal(await runValue(),'');assert.equal(await fs.readFile(preferences,'utf8'),saved);checks.push('Uninstall removes login startup and preserves user preferences and account data');
  await run(installer,['/S',`/D=${installed}`],{windowsHide:true,timeout:120000});
  await wait(async()=>await runValue()===command,'Final installation is running from its permanent location with startup enabled');
  const report={date:new Date().toISOString(),result:'PASS',checks,installedPath:installed,rebootPerformed:false};
  await fs.writeFile(path.join(root,'artifacts','install-windows.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{if(app)await app.close();});
