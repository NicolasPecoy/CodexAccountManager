const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { cleanEnvironment } = require('./core.cjs');
const repository = 'NicolasPecoy/CodexAccountManager';
function versionParts(value) { const match = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(value); return match && match.slice(1).map(Number); }
function newer(next, current) {
  const a=versionParts(next), b=versionParts(current); if(!a||!b)return false;
  for(let i=0;i<3;i++){if(a[i]!==b[i])return a[i]>b[i];}return false;
}
function assetURL(value, tag, name) {
  const url=new URL(value);
  if(url.protocol!=='https:' || url.hostname!=='github.com' || url.username || url.password || url.search || url.hash || decodeURIComponent(url.pathname)!==`/${repository}/releases/download/${tag}/${name}`) throw Error('Unexpected release asset location.');
  return url.href;
}
async function githubFetch(url) {
  for(let redirects=0;redirects<5;redirects++) {
    const parsed=new URL(url);
    if(parsed.protocol!=='https:' || !['api.github.com','github.com','release-assets.githubusercontent.com','objects.githubusercontent.com'].includes(parsed.hostname))throw Error('Unexpected update host.');
    const result=await fetch(url,{redirect:'manual',headers:{'User-Agent':'CodexAccountManager-Updater','Accept':'application/vnd.github+json'},signal:AbortSignal.timeout(120000)});
    if([301,302,303,307,308].includes(result.status)){url=new URL(result.headers.get('location'),url).href;await result.body?.cancel();continue;}
    return result;
  }
  throw Error('Too many release redirects.');
}
class ReleaseUpdater {
  constructor({version, platform=process.platform, arch=process.arch, directory, fetchRelease=githubFetch, install, notify=()=>{}}) {
    Object.assign(this,{version,platform,arch,directory,fetchRelease,install,notify});this.state={status:'idle',version,repository};
  }
  publish(status, extra={}) {this.state={status,version:this.version,repository,...extra};this.notify(this.state);return this.state;}
  async check() {
    if(this.pending)return this.pending;
    this.pending=this.checkInner().finally(()=>{this.pending=null;});return this.pending;
  }
  async checkInner() {
    try {
      this.publish('checking');
      const response=await this.fetchRelease(`https://api.github.com/repos/${repository}/releases/latest`);
      if(response.status===404)return this.publish('unavailable');
      if(!response.ok)throw Error('Release lookup failed.');
      const release=await response.json();
      if(release.draft || release.prerelease || !versionParts(release.tag_name))throw Error('Invalid stable release.');
      if(!newer(release.tag_name,this.version))return this.publish('current');
      const version=release.tag_name.replace(/^v/,'');
      const filename=this.platform==='win32'?`CodexAccountManager-Setup-${version}-${this.arch}.exe`:`CodexAccountManager-${version}-mac-${this.arch}.pkg`;
      const asset=release.assets?.find(item=>item.name===filename);
      const sums=release.assets?.find(item=>item.name==='SHA256SUMS.txt');
      if(!asset || !sums || !['win32','darwin'].includes(this.platform))throw Error('Update package is missing.');
      const sumsResponse=await this.fetchRelease(assetURL(sums.browser_download_url,release.tag_name,sums.name));
      if(!sumsResponse.ok)throw Error('Update checksum is unavailable.');
      const hashes=await sumsResponse.text();if(hashes.length>65536)throw Error('Checksum list too large.');
      const hash=hashes.split(/\r?\n/).map(line=>/^([a-fA-F0-9]{64})\s+\*?(.+)$/.exec(line)).find(match=>match?.[2]===filename)?.[1]?.toLowerCase();
      if(!hash || !Number.isSafeInteger(asset.size) || asset.size<1 || asset.size>1024*1024*1024)throw Error('Invalid update metadata.');
      this.publish('downloading',{nextVersion:version});
      const download=await this.fetchRelease(assetURL(asset.browser_download_url,release.tag_name,filename));
      if(!download.ok || !download.body)throw Error('Update download failed.');
      const folder=path.join(this.directory,version);await fs.mkdir(folder,{recursive:true,mode:0o700});
      const file=path.join(folder,filename), temporary=file+'.partial';
      const handle=await fs.open(temporary,'w',0o600);const digest=crypto.createHash('sha256');let size=0;
      try {
        for await(const chunk of download.body){size+=chunk.length;if(size>asset.size)throw Error('Update exceeds expected size.');digest.update(chunk);await handle.write(chunk);}
      } finally {await handle.close();}
      if(size!==asset.size || digest.digest('hex')!==hash){await fs.rm(temporary,{force:true});throw Error('Update integrity check failed.');}
      await fs.rename(temporary,file);
      this.publish('installing',{nextVersion:version});
      await this.install(file);
      return this.state;
    } catch {return this.publish('failed');}
  }
}
function launchInstaller(file, {platform=process.platform, executable=process.execPath, spawnProcess=spawn}={}) {
  const quote=value=>"'"+value.replace(/'/g,"'\\''")+"'";
  const script=`/usr/sbin/installer -pkg ${quote(file)} -target /`;
  const program=platform==='win32'?file:'/usr/bin/osascript';
  const args=platform==='win32'?['/S',`/D=${path.dirname(executable)}`]:['-e',`do shell script ${JSON.stringify(script)} with administrator privileges`];
  return new Promise((resolve,reject)=>{const child=spawnProcess(program,args,{detached:true,stdio:'ignore',windowsHide:true,env:cleanEnvironment(process.env)});child.once('error',reject);child.once('spawn',()=>{child.unref();resolve();});});
}
module.exports={ReleaseUpdater,launchInstaller,newer,assetURL,repository};
