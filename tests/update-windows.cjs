const fs=require('node:fs/promises');
const fileStream=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const assert=require('node:assert/strict');
const {Readable}=require('node:stream');
const run=require('node:util').promisify(require('node:child_process').execFile);
const {ReleaseUpdater,launchInstaller,repository}=require('../src/updater.cjs');
const {ProfileService}=require('../src/core.cjs');
const {version}=require('../package.json');
const root=path.resolve(__dirname,'..');
const executable=path.join(process.env.LOCALAPPDATA,'Programs','Codex Account Manager','CodexAccountManager.exe');
const filename=`CodexAccountManager-Setup-${version}-x64.exe`,file=path.join(root,'dist','installers',filename);
async function ps(source){return (await run('powershell.exe',['-NoProfile','-EncodedCommand',Buffer.from(source,'utf16le').toString('base64')],{windowsHide:true})).stdout.trim();}
(async()=>{
  const before=await new ProfileService().inspect();
  const installedVersion=await ps(`(Get-Item -LiteralPath '${executable.replace(/'/g,"''")}').VersionInfo.ProductVersion`);
  assert.notEqual(installedVersion,version,'Install the previous release before running this upgrade test.');
  const hash=crypto.createHash('sha256').update(await fs.readFile(file)).digest('hex');
  const url=name=>`https://github.com/${repository}/releases/download/v${version}/${name}`;
  const release={tag_name:'v'+version,assets:[{name:filename,browser_download_url:url(filename),size:(await fs.stat(file)).size},{name:'SHA256SUMS.txt',browser_download_url:url('SHA256SUMS.txt')}]};
  const statuses=[];
  const updater=new ReleaseUpdater({version:installedVersion,platform:'win32',arch:'x64',directory:path.join(root,'artifacts','update-cache'),notify:s=>{statuses.push(s.status);console.log(s.status);},fetchRelease:async url=>url.includes('/releases/latest')?new Response(JSON.stringify(release)):url.endsWith('SHA256SUMS.txt')?new Response(hash+'  '+filename):new Response(Readable.toWeb(fileStream.createReadStream(file))),install:async installer=>launchInstaller(installer,{executable})});
  assert.equal((await updater.check()).status,'installing');
  const until=Date.now()+90000;let installed;
  while(Date.now()<until){installed=await ps(`(Get-Item -LiteralPath '${executable.replace(/'/g,"''")}').VersionInfo.ProductVersion`);if(installed===version)break;await new Promise(r=>setTimeout(r,500));}
  assert.equal(installed,version);
  const after=await new ProfileService().inspect();
  assert.equal(after.profiles.work.pid,before.profiles.work.pid);assert.equal(after.profiles.personal.pid,before.profiles.personal.pid);
  const untilStart=Date.now()+30000;let command;
  while(Date.now()<untilStart){command=await ps("(Get-ItemProperty -LiteralPath 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' -Name 'Codex Account Manager' -ErrorAction SilentlyContinue).'Codex Account Manager'");if(command===`"${executable}" --background`)break;await new Promise(r=>setTimeout(r,500));}
  assert.equal(command,`"${executable}" --background`);
  const report={date:new Date().toISOString(),result:'PASS',feed:'Controlled GitHub-shaped release response; real installer download stream and installation',from:installedVersion,to:installed,statuses,checks:['Downloaded and SHA-256 verified full installer','Silent upgrade installed the newer executable','Installer restarted background app and retained login startup','Both real Codex account processes preserved'],liveGithubReleaseTested:false};
  await fs.writeFile(path.join(root,'artifacts','update-windows.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
})().catch(error=>{console.error(error);process.exitCode=1;});
