const fs = require('node:fs');
const path = require('node:path');
const quote = text => "'" + text.replace(/'/g, "''") + "'";
// Run our bundled command text without changing the machine's script policy.
// Windows' default Restricted policy blocks .ps1 files, but permits commands.
function commandArgs(file, parameters = {}) {
  const source = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\$PSScriptRoot\b/g, quote(path.dirname(file)));
  const args = Object.entries(parameters).map(([key, value]) => `-${key} ${quote(value)}`).join(' ');
  return ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(`& {\n${source}\n} ${args}`, 'utf16le').toString('base64')];
}
module.exports = { commandArgs };
