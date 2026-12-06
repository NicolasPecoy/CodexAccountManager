const { spawnSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '..');
const { version } = require('../package.json');
fs.mkdirSync(path.join(root, 'dist', 'installers'), { recursive: true });
for (const arch of ['arm64', 'x64']) {
  if(process.platform==='darwin') {
    const temporary=fs.mkdtempSync(require('node:os').tmpdir()+'/cam-pkg-');
    const payload=path.join(temporary,'payload','Applications');fs.mkdirSync(payload,{recursive:true});
    const app=path.join(payload,'Codex Account Manager.app');
    fs.cpSync(path.join(root,'dist',`Codex Account Manager-darwin-${arch}`,'Codex Account Manager.app'),app,{recursive:true,dereference:false,verbatimSymlinks:true});
    fs.copyFileSync(path.join(root,'scripts','entitlements.mac.plist'),path.join(app,'Contents','Resources','entitlements.mac.plist'));
    const scripts=path.join(temporary,'scripts');fs.mkdirSync(scripts);fs.copyFileSync(path.join(__dirname,'installer','mac-postinstall'),path.join(scripts,'postinstall'));fs.chmodSync(path.join(scripts,'postinstall'),0o755);
    const result=spawnSync('/usr/bin/pkgbuild',['--root',path.join(temporary,'payload'),'--scripts',scripts,'--identifier',`local.codex-account-manager.${arch}`,'--version',version,'--install-location','/',path.join(root,'dist','installers',`CodexAccountManager-${version}-mac-${arch}.pkg`)],{stdio:'inherit'});
    if(result.status!==0)throw Error('Native Mac installer creation failed.');
    fs.rmSync(temporary,{recursive:true,force:true});continue;
  }
  const result = spawnSync('docker', ['run', '--rm', '--mount', `type=bind,source=${root},target=/project`, '-e', `CAM_ARCH=${arch}`, '-e', `CAM_VERSION=${version}`, 'fleetdm/bomutils:latest', 'sh', '-ec', `
    apt-get update -qq && apt-get install -y -qq cpio >/dev/null
    mkdir -p /stage/payload/Applications /stage/pkg/Scripts
    tar -xzf /project/dist/CodexAccountManager-mac-$CAM_ARCH.tar.gz -C /stage/payload/Applications 'Codex Account Manager.app'
    app='/stage/payload/Applications/Codex Account Manager.app'
    cp /project/scripts/entitlements.mac.plist "$app/Contents/Resources/entitlements.mac.plist"
    chmod +x "$app/Contents/MacOS/CodexAccountManager"
    cp /project/scripts/installer/mac-postinstall /stage/pkg/Scripts/postinstall
    chmod 755 /stage/pkg/Scripts/postinstall
    cd /stage/payload
    find . -print0 | cpio --null -o --format odc 2>/dev/null | gzip -9 > /stage/pkg/Payload
    mkbom -u 0 -g 80 . /stage/pkg/Bom
    count=$(find . | wc -l); size=$(du -sk . | cut -f1)
    printf '<?xml version="1.0"?><pkg-info format-version="2" identifier="local.codex-account-manager.%s" version="%s" install-location="/" auth="root"><payload numberOfFiles="%s" installKBytes="%s"/><scripts><postinstall file="./postinstall"/></scripts></pkg-info>' "$CAM_ARCH" "$CAM_VERSION" "$count" "$size" > /stage/pkg/PackageInfo
    cd /stage/pkg/Scripts; find . -print0 | cpio --null -o --format odc 2>/dev/null | gzip -9 > /stage/pkg/Scripts.gz
    cd /stage/pkg; rm Scripts/postinstall; rmdir Scripts; mv Scripts.gz Scripts
    xar --compression none -cf /project/dist/installers/CodexAccountManager-$CAM_VERSION-mac-$CAM_ARCH.pkg Bom PackageInfo Payload Scripts
    xar -tf /project/dist/installers/CodexAccountManager-$CAM_VERSION-mac-$CAM_ARCH.pkg
  `], { stdio: 'inherit', windowsHide: true });
  if (result.status !== 0) throw new Error('macOS package build failed: ' + arch);
}
