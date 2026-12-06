const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const readline = require('node:readline');
const { cleanEnvironment } = require('./core.cjs');
function publicIdentity(account) {
  if (!account) return { signedIn: false };
  const email = typeof account.email === 'string' ? account.email.replace(/[\r\n\x00-\x1f]/g, '').slice(0, 254) : null;
  const subject = account.accountId || account.id || email;
  return { signedIn: true, type: account.type, email, plan: account.planType || null,
    fingerprint: subject ? crypto.createHash('sha256').update(String(subject)).digest('hex').slice(0, 24) : null, source: 'app-server' };
}
async function readAccount(binary, directories, { timeout = 12000, spawnProcess = spawn } = {}) {
  const env = { ...cleanEnvironment(process.env), CODEX_HOME: directories.home, CODEX_SQLITE_HOME: path.join(directories.home, 'sqlite') };
  const child = spawnProcess(binary, ['app-server'], { env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error, value) => {
      if (settled) return; settled = true; clearTimeout(timer); child.stdin.end(); child.kill();
      if (error) reject(error); else resolve(value);
    };
    const timer = setTimeout(() => finish(new Error('Account status timed out.')), timeout);
    child.once('error', error => finish(error));
    child.once('exit', () => { if (!settled) finish(new Error('Account status process exited.')); });
    child.stderr.on('data', () => {});
    const send = value => child.stdin.write(JSON.stringify(value) + '\n');
    readline.createInterface({ input: child.stdout }).on('line', line => {
      let message; try { message = JSON.parse(line); } catch { return; }
      if (message.id === 1) {
        if (message.error) return finish(new Error('Account initialization failed.'));
        send({ method: 'initialized' });
        send({ id: 2, method: 'account/read', params: { refreshToken: false } });
      }
      if (message.id === 2) {
        if (message.error) return finish(new Error('Account status is unavailable.'));
        finish(null, publicIdentity(message.result?.account));
      }
    });
    send({ id: 1, method: 'initialize', params: { clientInfo: { name: 'codex_account_manager', version: '1.0.0' }, capabilities: {} } });
  });
}
async function findAccountBinary(state) {
  if (!state.appPath) return null;
  const candidates = process.platform === 'win32'
    ? [path.join(path.dirname(state.appPath), 'resources', 'codex.exe')]
    : [path.join(state.appPath, 'Contents', 'Resources', 'codex')];
  if (process.platform === 'win32' && process.env.LOCALAPPDATA) {
    const directory = path.join(process.env.LOCALAPPDATA, 'OpenAI', 'Codex', 'bin');
    try {
      const installed = await Promise.all((await fs.readdir(directory, { withFileTypes: true })).filter(item => item.isDirectory()).map(async item => {
        const binary = path.join(directory, item.name, 'codex.exe');
        try { return { binary, date: (await fs.stat(binary)).mtimeMs }; } catch { return null; }
      }));
      candidates.unshift(...installed.filter(Boolean).sort((a,b) => b.date-a.date).map(item => item.binary));
    } catch {}
  }
  for (const candidate of candidates) { try { await fs.access(candidate); return candidate; } catch {} }
  return null;
}
module.exports = { readAccount, publicIdentity, findAccountBinary };
