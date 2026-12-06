const fs=require('node:fs/promises');
const path=require('node:path');
const crypto=require('node:crypto');
(async()=>{const directory=path.join(__dirname,'..','dist','installers');const version=require('../package.json').version;const names=(await fs.readdir(directory)).filter(name=>name.includes(version)&&/\.(exe|pkg)$/.test(name)).sort();if(names.length!==3)throw Error('Expected Windows and both Mac installers.');const lines=await Promise.all(names.map(async name=>crypto.createHash('sha256').update(await fs.readFile(path.join(directory,name))).digest('hex')+'  '+name));await fs.writeFile(path.join(directory,'SHA256SUMS.txt'),lines.join('\n')+'\n');console.log(lines.join('\n'));})().catch(error=>{console.error(error);process.exitCode=1;});
