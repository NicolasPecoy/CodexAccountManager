const { _electron: electron }=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const { NativeWindows }=require('../src/native-windows.cjs');
const root=path.resolve(__dirname,'..');
const packaged=process.env.CAM_PACKAGED_EXE;
const checks=[];
let app, helper, originalSettings, personalWindow, originalPosition, main, dock;
const inspect=()=>main.evaluate(()=>window.accounts.inspect()).then(result=>{assert.equal(result.ok,true);return result.value;});
async function wait(check,label,timeout=45000) {
  const deadline=Date.now()+timeout;
  while(Date.now()<deadline) { const value=await check(); if(value) {if(label){checks.push(label);console.log('PASS: '+label);}return value;} await new Promise(resolve=>setTimeout(resolve,150)); }
  throw new Error('Timed out: '+label);
}
async function active(id) {
  return wait(async()=>{const state=await inspect(); const profile=state.profiles[id];return state.activeProfile===id&&state.native.foregroundPid===profile.pid&&state.native.windows.some(w=>w.pid===profile.pid&&w.visible&&!w.minimized&&w.enabled&&w.responsive&&w.inputReady)&&state;},'Foreground and native input readiness verified for '+id);
}
(async()=>{
  if(process.platform!=='win32')throw new Error('This live attachment test requires Windows and two signed-in Codex profiles.');
  const env={...process.env,CAM_E2E:'0'};delete env.ELECTRON_RUN_AS_NODE;
  app=await electron.launch({...(packaged?{executablePath:packaged,args:['--manager']}:{args:[root,'--manager']}),env,timeout:45000});
  main=await app.firstWindow();
  await main.waitForFunction(()=>document.querySelector('#status-work').textContent!=='Checking…',null,{timeout:45000});
  originalSettings=(await main.evaluate(()=>window.accounts.getSettings())).value;
  await main.evaluate(async()=>window.accounts.settings({...((await window.accounts.getSettings()).value),language:'en',autoCompanion:true}));
  await wait(()=>{dock=app.windows().find(page=>page.url().endsWith('/dock.html'));return dock;},'Attached toolbar created');
  await dock.waitForLoadState();
  const before=await wait(async()=>{const state=await inspect();return state.profiles.work.identity?.signedIn&&state.profiles.personal.identity?.signedIn&&state;},'Both signed-in account identities are available',90000);
  assert.equal(before.profiles.work.identity.signedIn,true);assert.equal(before.profiles.personal.identity.signedIn,true);
  assert.equal(before.profiles.work.identity.source,'app-server');assert.equal(before.profiles.personal.identity.source,'app-server');
  assert.notEqual(before.profiles.work.identity.fingerprint,before.profiles.personal.identity.fingerprint);
  checks.push('Two distinct signed-in accounts confirmed through Codex account/read');
  helper=new NativeWindows(root);await helper.configure(before);
  personalWindow=before.native.windows.find(window=>window.pid===before.profiles.personal.pid);
  assert.ok(personalWindow);originalPosition={x:personalWindow.x,y:personalWindow.y};
  await helper.request('move',{handle:personalWindow.handle,x:-32000,y:-32000});
  await wait(async()=>!(await helper.state()).windows.find(window=>window.handle===personalWindow.handle).onScreen,'Reproduced an open personal account outside all displays');
  await main.click('#card-personal');await main.click('#launch');
  await active('personal');
  assert.equal((await inspect()).native.windows.find(window=>window.handle===personalWindow.handle).onScreen,true);
  checks.push('Switch recovers the off-screen account onto a usable display');
  await helper.request('hide',{handle:personalWindow.handle});
  await wait(async()=>!(await helper.state()).windows.find(window=>window.handle===personalWindow.handle).visible,'Reproduced a running personal profile with a hidden window');
  await main.click('#card-personal');await main.click('#launch');
  await main.waitForFunction(()=>document.querySelector('#feedback').textContent==='Switched to personal account.',null,{timeout:45000});
  const personal=await active('personal');
  assert.equal(personal.profiles.personal.pid,before.profiles.personal.pid);
  checks.push('Main UI restores hidden personal window without creating another process');
  await wait(async()=>{const state=await inspect();return state.native.dock?.visible&&state.native.ownerWindow==='0'&&state.native.attachedPid===state.profiles.personal.pid;},'Toolbar follows the personal window with independent input queues');
  for(const id of ['work','personal','work','personal']) {
    await dock.click('#'+id);
    const state=await active(id);
    assert.equal(state.profiles[id].identity.fingerprint,before.profiles[id].identity.fingerprint);
    await wait(async()=>{const s=await inspect();return s.native.dock?.visible&&s.native.ownerWindow==='0'&&s.native.attachedPid===s.profiles[id].pid;},'Independent toolbar follows the selected '+id+' account');
    await new Promise(resolve=>setTimeout(resolve,650));
    const stable=await inspect();assert.equal(stable.native.windows.find(window=>window.handle===stable.native.foregroundWindow)?.inputReady,true);
    checks.push('Keyboard focus remains in '+id+' while toolbar tracking is running');
    await dock.screenshot({path:path.join(root,'artifacts','attached-active-'+id+'.png')});
  }
  const initial=await inspect();
  // The app's normal activation handler can replace a closed/hidden HWND while
  // retaining its profile process. Follow the currently active real window.
  personalWindow=initial.native.windows.find(window=>window.handle===initial.native.foregroundWindow);
  assert.ok(personalWindow);originalPosition={x:personalWindow.x,y:personalWindow.y};
  await helper.request('move',{handle:personalWindow.handle,x:originalPosition.x+42,y:originalPosition.y+26});
  await wait(async()=>{const state=await inspect();return state.native.dock.x===initial.native.dock.x+42&&state.native.dock.y===initial.native.dock.y+26;},'Attached toolbar follows real host-window movement');
  await helper.request('move',{handle:personalWindow.handle,...originalPosition});
  await helper.request('minimize',{handle:personalWindow.handle});
  await wait(async()=>{const state=await inspect();return !state.native.dock?.visible||state.native.attachedWindow!==personalWindow.handle;},'Toolbar does not remain over a minimized host window');
  await main.click('#card-personal');await main.click('#launch');await active('personal');
  checks.push('Minimized personal account restored and focused through the UI');
  console.log('Native management input stage: open the manager from the attached toolbar.');
  await dock.click('#manage');
  await wait(async()=>{const state=await inspect();return !state.native.dock?.visible;},'Toolbar hides when the manager or an unrelated window is active',180000);
  await main.selectOption('#language','es');
  await main.waitForFunction(()=>document.documentElement.lang==='es');
  await wait(async()=>await dock.locator('#work').textContent()==='Laboral','Attached toolbar uses the selected Spanish UI language');
  await dock.screenshot({path:path.join(root,'artifacts','attached-switcher-es.png')});
  await main.selectOption('#language','en');
  await wait(async()=>await dock.locator('#work').textContent()==='Work','Attached toolbar switches back to English');
  await dock.screenshot({path:path.join(root,'artifacts','attached-switcher-en.png')});
  await app.close(); app=null;
  app=await electron.launch({...(packaged?{executablePath:packaged,args:[]}:{args:[root]}),env,timeout:45000});
  main=await app.firstWindow();
  await wait(()=>{dock=app.windows().find(page=>page.url().endsWith('/dock.html'));return dock;},'Normal startup creates the attached switcher automatically');
  await helper.focus(before.profiles.work.pid);
  await wait(async()=>{const state=await inspect();return state.native.dock?.visible&&state.native.ownerWindow==='0'&&state.activeProfile;},'Normal startup docks beside Codex without joining its input queue');
  assert.equal(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().find(window=>window.getTitle()==='Codex Account Manager').isVisible()),false);
  checks.push('Normal startup keeps the full manager in the tray instead of showing a standalone panel');
  const after=await inspect();
  assert.equal(after.profiles.work.pid,before.profiles.work.pid);assert.equal(after.profiles.personal.pid,before.profiles.personal.pid);
  checks.push('Both account processes preserved across all switches');
  const report={date:new Date().toISOString(),platform:process.platform,packaged:!!packaged,version:after.version,twoDistinctSignedInAccounts:true,authenticationSource:'Codex account/read (refreshToken=false)',checks,result:'PASS'};
  await fs.writeFile(path.join(root,'artifacts',packaged?'switch-live-packaged.json':'switch-live-source.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{
  try {if(helper&&personalWindow&&originalPosition)await helper.request('move',{handle:personalWindow.handle,...originalPosition});}catch{}
  try {if(main&&originalSettings)await main.evaluate(value=>window.accounts.settings(value),originalSettings);}catch{}
  try {if(helper){const state=await helper.state();const work=state.windows.find(window=>window.pid!==personalWindow?.pid);if(work)await helper.focus(work.pid);}}catch{}
  helper?.close();if(app)await app.close();
});
