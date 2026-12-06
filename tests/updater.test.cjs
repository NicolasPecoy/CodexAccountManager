const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const crypto=require('node:crypto');
const {ReleaseUpdater,newer,assetURL,repository}=require('../src/updater.cjs');
test('stable version ordering rejects downgrade and prerelease strings',()=>{assert.ok(newer('v1.10.0','1.9.9'));for(const version of ['1.0.0','0.9.9','v2.0.0-beta','evil'])assert.equal(newer(version,'1.0.0'),false);});
test('update assets must belong to the configured GitHub release',()=>{assert.throws(()=>assetURL('https://evil.example/a','v1.1.1','a'));assert.throws(()=>assetURL(`https://github.com/other/repo/releases/download/v1.1.1/a`,'v1.1.1','a'));assert.throws(()=>assetURL(`https://github.com/${repository}/releases/download/v1.1.1/a?x=1`,'v1.1.1','a'));});
async function scenario({corrupt=false,missing=false,current=false,offline=false}={}) {
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'cam-update-'));const payload=Buffer.from('installer test fixture');let installs=0;const states=[];
  const name='CodexAccountManager-Setup-1.1.1-x64.exe',url=n=>`https://github.com/${repository}/releases/download/v1.1.1/${n}`;
  const release={tag_name:current?'v1.0.0':'v1.1.1',assets:missing?[]:[{name,size:payload.length,browser_download_url:url(name)},{name:'SHA256SUMS.txt',browser_download_url:url('SHA256SUMS.txt')}]};
  const fetchRelease=async u=>{if(offline)throw Error('offline');if(u.includes('/releases/latest'))return new Response(JSON.stringify(release));if(u.endsWith('SHA256SUMS.txt'))return new Response(crypto.createHash('sha256').update(corrupt?'corrupt':payload).digest('hex')+'  '+name);return new Response(payload);};
  const updater=new ReleaseUpdater({version:'1.0.0',platform:'win32',arch:'x64',directory,fetchRelease,notify:state=>states.push(state.status),install:async file=>{assert.deepEqual(await fs.readFile(file),payload);installs++;}});
  try {await Promise.all([updater.check(),updater.check()]);return {state:updater.state.status,installs,states};}finally{await fs.rm(directory,{recursive:true,force:true});}
}
test('one concurrent update downloads, verifies and installs exactly once',async()=>{const value=await scenario();assert.equal(value.installs,1);assert.deepEqual(value.states,['checking','downloading','installing']);});
test('corrupt, missing and offline packages never execute',async()=>{for(const options of [{corrupt:true},{missing:true},{offline:true}]){const value=await scenario(options);assert.equal(value.installs,0);assert.equal(value.state,'failed');}});
test('current release does not download or install',async()=>{assert.deepEqual(await scenario({current:true}),{state:'current',installs:0,states:['checking','current']});});
