const { packager } = require('@electron/packager');
const path = require('node:path');
const platform = process.argv[2] || process.platform;
const architectures = process.argv.slice(3).length ? process.argv.slice(3) : [process.arch];
if (!['win32', 'darwin', 'linux'].includes(platform) || architectures.some(arch => !['x64', 'arm64'].includes(arch))) {
  throw new Error('Plataforma o arquitectura de compilación inválida.');
}
(async () => {
  if (platform === 'darwin' && process.platform === 'win32') {
    const { spawnSync } = require('node:child_process');
    const root = path.join(__dirname, '..');
    // Build on a Linux filesystem so macOS framework symlinks survive Windows.
    const script = `mkdir -p /build /project/dist; cp /project/package.json /project/package-lock.json /project/launch.ps1 /build/; cp -r /project/src /project/scripts /project/native /build/; cd /build; ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm ci --no-audit --no-fund; node scripts/build.cjs darwin ${architectures.join(' ')}; ` + architectures.map(arch => `cp scripts/Preparar-en-Mac.command scripts/entitlements.mac.plist '/build/dist/Codex Account Manager-darwin-${arch}/'; chmod +x '/build/dist/Codex Account Manager-darwin-${arch}/Preparar-en-Mac.command'; tar -czf /project/dist/CodexAccountManager-mac-${arch}.tar.gz -C '/build/dist/Codex Account Manager-darwin-${arch}' 'Codex Account Manager.app' Preparar-en-Mac.command entitlements.mac.plist`).join('; ');
    const result = spawnSync('docker', ['run', '--rm', '--mount', `type=bind,source=${root},target=/project`, 'node:22-alpine', '/bin/sh', '-ec', script], { stdio: 'inherit', windowsHide: true });
    if (result.error) throw new Error('Para compilar macOS desde Windows se necesita Docker Desktop: ' + result.error.message);
    if (result.status !== 0) throw new Error('Falló la compilación macOS en Docker.');
    return;
  }
  for (const arch of architectures) {
    const output = await packager({ dir: path.join(__dirname, '..'), out: path.join(__dirname, '..', 'dist'), name: 'Codex Account Manager', executableName: 'CodexAccountManager', platform, arch, appBundleId: 'local.codex-account-manager', appCategoryType: 'public.app-category.developer-tools', extendInfo: platform === 'darwin' ? { LSUIElement: true } : undefined, asar: { unpack: '{**/*.ps1,**/windows-window-host.cs}' }, overwrite: true, prune: true, ignore: [/^\/(dist|artifacts|tests|scripts|website|__pycache__|\.git|\.github)(\/|$)/, /\.(pdf|py|pyc|txt|lnk)$/i], ...(platform === 'darwin' ? { osxSign: process.platform === 'darwin' ? { identity: '-', preAutoEntitlements: false, optionsForFile: () => ({ hardenedRuntime: false, entitlements: path.join(__dirname, 'entitlements.mac.plist') }) } : false } : {}) });
    if (!output.length) throw new Error(`No se generó el paquete ${platform}/${arch}.`);
    console.log(output.join('\n'));
    if (platform === 'darwin' && process.platform === 'linux') {
      const result = require('node:child_process').spawnSync('tar', ['-czf', path.join(__dirname,'..','dist',`CodexAccountManager-mac-${arch}.tar.gz`), '-C', output[0], 'Codex Account Manager.app'], {stdio:'inherit'});
      if(result.status!==0) throw new Error('Mac update archive creation failed.');
    }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
