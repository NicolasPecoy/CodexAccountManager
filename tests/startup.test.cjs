const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { Startup } = require('../src/startup.cjs');
test('development and uninstalled copies never change login startup', async () => {
  const startup = new Startup({ isPackaged:false }, { platform:'win32', resources:os.tmpdir() });
  assert.deepEqual(await startup.set(true), { available:false, enabled:false });
  startup.app.isPackaged=true;
  assert.deepEqual(await startup.set(true), { available:false, enabled:false });
});
test('Windows registers the installed path with background arguments and respects OS-disabled state', async () => {
  const resources = await fs.mkdtemp(path.join(os.tmpdir(),'cam-startup-'));
  try {
    await fs.writeFile(path.join(resources,'installation.json'),'{"installed":true}');
    let options, enabled=true;
    const app={isPackaged:true,setLoginItemSettings:value=>options=value,getLoginItemSettings:value=>{assert.deepEqual(value,{path:'C:\\App Space\\App.exe',args:['--background']});return {openAtLogin:false,launchItems:options?.openAtLogin?[{name:options.name,args:[],scope:'user',enabled}]:[]};}};
    const startup=new Startup(app,{platform:'win32',executable:'C:\\App Space\\App.exe',resources});
    assert.equal((await startup.set(true)).enabled,true);
    assert.equal(options.name,'Codex Account Manager');
    assert.equal((await startup.set(false)).enabled,false);
    await startup.set(true);enabled=false;assert.equal((await startup.status()).enabled,false);
  } finally {await fs.rm(resources,{recursive:true,force:true});}
});
test('Mac startup writes a user LaunchAgent with literal escaped paths and removes it on opt-out', async () => {
  const home=await fs.mkdtemp(path.join(os.tmpdir(),'cam-mac-startup-'));
  try {
    const startup=new Startup({isPackaged:true},{platform:'darwin',home,executable:'/Applications/Account & Co.app/Contents/MacOS/App'});
    assert.equal((await startup.set(true)).enabled,true);
    const plist=await fs.readFile(startup.file,'utf8');
    assert.match(plist,/Account &amp; Co/);assert.match(plist,/<string>--background<\/string>/);assert.match(plist,/<key>RunAtLoad<\/key><true\/>/);
    assert.equal((await startup.set(false)).enabled,false);
  } finally {await fs.rm(home,{recursive:true,force:true});}
});
