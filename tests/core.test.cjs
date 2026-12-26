const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { ProfileService, validateProfile, paths, cleanEnvironment, macLaunchArgs } = require('../src/core.cjs');
test('reject arbitrary profile IDs before any process is started', async () => {
  for (const id of ['../work', 'x;open', '', null, undefined, {}, 'WORK']) assert.throws(() => validateProfile(id));
  const service = new ProfileService({ run: () => { throw Error('must not run'); } });
  await assert.rejects(service.launch('other'), /inválido/);
});
test('Windows paths preserve the original home and separate personal data', () => {
  const p = paths('win32', 'C:\\Users\\Person Name', 'D:\\Local Data');
  assert.equal(p.work.home, 'C:\\Users\\Person Name\\.codex');
  assert.equal(p.personal.home, 'D:\\Local Data\\CodexAccountManager\\personal\\codex-home');
  assert.notEqual(p.work.data, p.personal.data);
});
test('macOS paths are independent of Windows environment variables', () => {
  const p = paths('darwin', '/Users/Person Name', 'C:\\incorrect');
  assert.equal(p.work.home, '/Users/Person Name/.codex');
  assert.equal(p.personal.home, '/Users/Person Name/Library/Application Support/CodexAccountManager/personal/codex-home');
});
test('remove inherited account and app-server bindings without mutating the parent environment', () => {
  const env = { PATH: '/bin', HOME: '/Users/test', CODEX_HOME: 'work', CODEX_APP_TOOLS_PIPE_PATH: 'pipe', OPENAI_API_KEY: 'test-fixture', ELECTRON_RUN_AS_NODE: '1', NODE_OPTIONS: 'test', CHATGPT_TOKEN: 'test' };
  assert.deepEqual(cleanEnvironment(env), { PATH: '/bin', HOME: '/Users/test' }); assert.equal(env.CODEX_HOME, 'work');
});
test('macOS launch uses separate arguments, both overrides, and keeps spaces/metacharacters literal', () => {
  const app = '/Applications/My $(App).app'; const dirs = { home: '/Users/A B/personal/home', data: '/Users/A B/personal/data' };
  const args = macLaunchArgs(app, 'personal', dirs);
  assert.ok(args.includes('CODEX_HOME=' + dirs.home)); assert.ok(args.includes('CODEX_ELECTRON_USER_DATA_PATH=' + dirs.data));
  assert.ok(args.includes('CODEX_SQLITE_HOME=' + dirs.home + '/sqlite')); assert.ok(args.includes('--user-data-dir=' + dirs.data)); assert.ok(args.includes(app));
  assert.deepEqual(macLaunchArgs(app, 'work', dirs), ['-a', app]);
});
test('Windows IPC process launch has no shell, hides PowerShell and parses JSON', async () => {
  const calls = []; const service = new ProfileService({ platform: 'win32', run: async (...args) => { calls.push(args); return { stdout: '\ufeff{"running":true,"pid":123}' }; } });
  assert.equal((await service.launch('personal')).pid, 123);
  assert.match(Buffer.from(calls[0][1].at(-1), 'base64').toString('utf16le'), /-Operation 'Launch' -Profile 'personal'/); assert.equal(calls[0][1].includes('-ExecutionPolicy'), false); assert.equal(calls[0][2].windowsHide, true); assert.equal(calls[0][2].shell, undefined);
});
test('launch failures release the lock and permit a retry', async () => {
  let count = 0; const service = new ProfileService({ platform: 'win32', run: async () => { if (++count === 1) throw Error('startup failed'); return { stdout: '{"running":true}' }; } });
  await assert.rejects(service.launch('work'), /startup failed/); assert.equal((await service.launch('work')).running, true);
});
test('Windows launcher errors expose stable codes for either UI language', async () => {
  const service = new ProfileService({ platform: 'win32', run: async () => { throw Object.assign(new Error('localized operating-system message'), { stderr: 'CAM_ERROR:notInstalled\r\n' }); } });
  await assert.rejects(service.launch('personal'), error => error.code === 'notInstalled');
});
test('concurrent requests for the same profile are rejected', async () => {
  let release; const service = new ProfileService({ platform: 'win32', run: () => new Promise(resolve => release = resolve) });
  const first = service.launch('personal'); await assert.rejects(service.launch('personal'), /ya se está/); release({ stdout: '{"running":true}' }); await first;
});
test('macOS running profile is focused by numeric PID without starting another instance', async () => {
  const calls = []; const service = new ProfileService({ platform: 'darwin', run: async (...args) => { calls.push(args); return { stdout: '' }; } });
  service.inspect = async () => ({ installed: true, profiles: { personal: { running: true, pid: 321 } } });
  assert.equal((await service.launch('personal')).focused, true); assert.equal(calls.length, 1); assert.equal(calls[0][0], '/usr/bin/osascript'); assert.match(calls[0][1].at(-1), /Identifier\(321\)/);
});
test('macOS missing install gives actionable error and starts nothing', async () => {
  const service = new ProfileService({ platform: 'darwin', run: () => { throw Error('must not run'); } }); service.inspect = async () => ({ installed: false });
  await assert.rejects(service.launch('personal'), /No se encontró/);
});
test('macOS process inspection distinguishes profiles and ignores helpers and foreign user-data directories', async () => {
  const service = new ProfileService({ platform: 'darwin', home: '/Users/Person Name', run: async () => ({ stdout: '12 /Applications/Codex.app/Contents/MacOS/Codex\n13 /Applications/Codex.app/Contents/MacOS/Codex --user-data-dir=/Users/Person Name/Library/Application Support/CodexAccountManager/personal/user-data\n14 /Applications/Codex.app/Contents/MacOS/Codex --user-data-dir=/other\n15 /Applications/Codex.app/Contents/MacOS/Codex --type=renderer\n16 /Applications/Another.app/Contents/MacOS/Codex' }) });
  service.findMacApp = async () => ({ installed: true, appPath: '/Applications/Codex.app' });
  const result = await service.inspect(); assert.equal(result.profiles.work.pid, 12); assert.equal(result.profiles.personal.pid, 13);
});
test('macOS personal launch creates only personal directories and waits for a real process', async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'cam-core-')); const calls = [];
  try {
    const service = new ProfileService({ platform: 'darwin', run: async (...args) => { calls.push(args); return { stdout: '' }; } });
    service.directories.personal = { home: path.join(temp, 'personal', 'home'), data: path.join(temp, 'personal', 'data') };
    let n = 0; service.inspect = async () => ({ installed: true, appPath: '/Applications/Codex.app', profiles: { personal: { running: ++n > 1, pid: 432 } } });
    assert.equal((await service.launch('personal')).pid, 432); assert.equal(calls[0][0], '/usr/bin/open');
    assert.equal((await fs.stat(service.directories.personal.home)).isDirectory(), true);
    assert.deepEqual(await fs.readdir(temp), ['personal']);
  } finally { await fs.rm(temp, { recursive: true, force: true }); }
});

test('Windows selects the desktop app when Skydive shares ChatGPT.exe', { skip: process.platform !== 'win32' }, async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cam-manifest-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const script = path.join(dir, 'launch.ps1');
  const source = await fs.readFile(path.join(__dirname, '..', 'launch.ps1'), 'utf8');
  const service = new ProfileService({ script });
  async function inspect(visibility) {
    const mocks = `
function Get-AppxPackage { @{PackageFullName='Test';InstallLocation='C:\\Test';Version='1'} }
function Get-AppxPackageManifest {
    [xml]'<Package xmlns:uap="urn:test"><Applications>
      <Application Id="Skydive" Executable="app/ChatGPT.exe"><uap:VisualElements AppListEntry="${visibility}"/></Application>
      <Application Id="App" Executable="app/ChatGPT.exe"><uap:VisualElements/></Application>
    </Applications></Package>'
}
function Get-CimInstance { }
`;
    await fs.writeFile(script, source.replace('function Find-Profiles', mocks + 'function Find-Profiles'));
    return service.inspect();
  }
  assert.equal((await inspect('none')).appPath, 'C:\\Test\\app\\ChatGPT.exe');
  await assert.rejects(inspect('default'), { code: 'invalidManifest' });
});
