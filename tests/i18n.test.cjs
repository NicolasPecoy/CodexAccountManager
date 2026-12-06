const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { messages, translate, normalizeLanguage, errorKey } = require('../src/i18n.js');
test('English is the default, including legacy and unsupported preferences', () => {
  for (const value of [undefined, null, '', 'fr', 'en', 'EN']) assert.equal(normalizeLanguage(value), 'en');
  assert.equal(normalizeLanguage('es'), 'es');
  assert.equal(translate(undefined, 'workAccount'), 'Work account');
});
test('Both languages cover all UI strings with matching placeholders', () => {
  assert.deepEqual(Object.keys(messages.en).sort(), Object.keys(messages.es).sort());
  for (const key of Object.keys(messages.en)) {
    assert.ok(messages.en[key].trim()); assert.ok(messages.es[key].trim());
    assert.deepEqual(messages.en[key].match(/\{\w+\}/g), messages.es[key].match(/\{\w+\}/g), key);
  }
  assert.equal(translate('es', 'shortcut', { modifier: 'Ctrl' }), 'Ctrl + Enter para abrir');
});
test('Every HTML translation reference exists in both languages', () => {
  const html = fs.readFileSync(path.join(__dirname, '../src/index.html'), 'utf8');
  for (const match of html.matchAll(/data-i18n(?:-aria|-title)?="([^"]+)"/g)) {
    assert.ok(Object.hasOwn(messages.en, match[1]), match[1]);
    assert.ok(Object.hasOwn(messages.es, match[1]), match[1]);
  }
  assert.match(html, /<html lang="en">/);
});
test('Error codes translate independently of the operating system language', () => {
  assert.equal(translate('en', errorKey('notInstalled')), messages.en['error.notInstalled']);
  assert.equal(translate('es', errorKey('ENOENT', 'folderFailed')), messages.es['error.folderFailed']);
  assert.equal(errorKey('invalidProfile'), 'error.invalidProfile');
  assert.equal(errorKey('unrecognized'), 'error.operationFailed');
});
