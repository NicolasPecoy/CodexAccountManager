const $ = selector => document.querySelector(selector);
const { translate, errorKey, normalizeLanguage } = window.CAMI18n;
let selected = 'work', state, busy = false, currentView = 'accounts';
let preferences = { theme: 'dark', closeToTray: true, autoCompanion: false, language: 'en' };
let feedbackMessage = null, settingsError = null, updateState = {status:'idle'};
function renderUpdates() {
  const key='update.'+updateState.status;
  $('#update-status').setAttribute('data-i18n',key);
  $('#update-status').textContent=t(key);
  $('#app-version').textContent=updateState.version || '';
  $('#check-updates').disabled=['checking','downloading','installing'].includes(updateState.status);
}
const t = (key, parameters) => translate(preferences.language, key, parameters);
function renderFeedback() {
  for (const id of ['#feedback']) {
    $(id).textContent = feedbackMessage ? t(feedbackMessage.key, feedbackMessage.parameters) : '';
    $(id).classList.toggle('error', !!feedbackMessage?.error);
  }
  $('#settings-feedback').textContent = settingsError ? t(settingsError) : '';
}
function feedback(key, error = false, parameters) {
  feedbackMessage = key ? { key, error, parameters } : null;
  renderFeedback();
}
function translateUI() {
  document.documentElement.lang = normalizeLanguage(preferences.language);
  for (const [attribute, target] of [['data-i18n', 'textContent'], ['data-i18n-aria', 'aria-label'], ['data-i18n-title', 'title']]) {
    document.querySelectorAll(`[${attribute}]`).forEach(element => {
      if (target === 'textContent') element.textContent = t(element.getAttribute(attribute));
      else element.setAttribute(target, t(element.getAttribute(attribute)));
    });
  }
  document.querySelectorAll('.language-select').forEach(select => select.value = preferences.language);
  $('#breadcrumb').textContent = t(currentView === 'settings' ? 'preferences' : 'accounts');
  renderFeedback();
  renderUpdates();
  render();
}
function shortPath(value) { return (value || t('unavailable')).replace(/^C:\\Users\\[^\\]+/i, '~').replace(/^\/Users\/[^/]+/, '~'); }
function render() {
  if (!state) return;
  document.body.classList.toggle('mac', state.platform === 'darwin');
  for (const id of ['work', 'personal']) {
    const running = !!state.profiles?.[id]?.running;
    $(`#status-${id}`).textContent = t(state.activeProfile === id ? 'activeAccount' : running ? state.profiles[id].windowOpen === false ? 'windowHidden' : 'windowOpen' : 'notOpen');
    $(`#status-${id}`).classList.toggle('running', running);
    $(`#${id}-dot`).classList.toggle('running', running);
    $(`#card-${id}`).classList.toggle('selected', selected === id);
    $(`#card-${id}`).setAttribute('aria-pressed', String(selected === id));
  }
  const running = !!state.profiles?.[selected]?.running;
  $('#selected-title').textContent = t((running ? 'return' : 'open') + (selected === 'work' ? 'Work' : 'Personal'));
  const identity = state.profiles[selected]?.identity;
  $('#selected-description').textContent = identity?.email ? t('signedInAs',{email:identity.email}) : t(selected === 'work' ? 'workHint' : 'personalHint');
  $('#launch-text').textContent = t(busy ? 'opening' : running ? 'returnCodex' : 'openCodex');
  $('#launch').disabled = busy || !state.installed;
  document.querySelectorAll('[data-quick]').forEach(button => button.disabled = busy || !state.installed);
  for (const [key, id] of [['home', '#home-path'], ['data', '#data-path']]) {
    const value = state.directories?.[selected]?.[key]; $(id).textContent = shortPath(value); $(id).title = value || '';
  }
  $('#profile-note').textContent = t(selected === 'work' ? 'workNote' : 'personalNote');
  $('#installation-title').textContent = t(state.installed ? 'installed' : 'notInstalled');
  $('#installation-detail').textContent = t(state.installed ? 'ready' : 'installHint');
  $('#version').textContent = state.test ? t('testVersion') : state.version || '';
  $('#platform-label').textContent = state.platform === 'darwin' ? 'macOS' : 'Windows';
  $('#shortcut').textContent = t('shortcut', { modifier: state.platform === 'darwin' ? '⌘' : 'Ctrl' });
}
async function refresh() {
  $('#refresh').disabled = true;
  try { const result = await window.accounts.inspect(); if (!result.ok) throw result; state = result.value; render(); }
  catch (error) { feedback(errorKey(error.code, 'inspectFailed'), true); }
  finally { $('#refresh').disabled = false; }
}
function select(id) { selected = id; feedback(null); showView('accounts'); render(); }
async function openProfile(id = selected) {
  if (busy) return;
  selected = id; busy = true; feedback(id === 'work' ? 'openingWork' : 'openingPersonal'); render();
  try {
    const result = await window.accounts.launch(id); if (!result.ok) throw result;
    state = result.value.state;
    feedback(result.value.result.requiresSignIn ? 'signInRequired' : !state.test && !result.value.result.accountVerified ? 'accountUnverified' : id === 'work' ? 'openedWork' : 'openedPersonal');
  } catch (error) { feedback(errorKey(error.code, 'launchFailed'), true); }
  finally { busy = false; render(); }
}
function showView(view) {
  currentView = view;
  $('#accounts-view').classList.toggle('hidden', view !== 'accounts');
  $('#settings-view').classList.toggle('hidden', view !== 'settings');
  $('#breadcrumb').textContent = t(view === 'settings' ? 'preferences' : 'accounts');
  document.querySelectorAll('[data-view]').forEach(button => button.classList.toggle('active', button.dataset.view === view));
}
function applyPreferences() {
  document.body.classList.toggle('light', preferences.theme === 'light');
  $('#theme-select').value = preferences.theme;
  $('#close-tray').checked = preferences.closeToTray;
  $('#auto-update').checked = preferences.autoUpdate !== false;
  $('#start-at-login').checked = preferences.startup?.enabled || false;
  $('#start-at-login').disabled = !preferences.startup?.available;
  $('#startup-status').setAttribute('data-i18n', !preferences.startup?.available ? 'startupInstall' : preferences.startup.enabled ? 'startupEnabled' : 'startupDisabled');
  $('#auto-companion').checked = preferences.autoCompanion;
  translateUI();
}
async function savePreferences(next) {
  try {
    const result = await window.accounts.settings(next); if (!result.ok) throw result;
    preferences = result.value; settingsError = null;
  } catch (error) { settingsError = errorKey(error.code, 'settingsFailed'); feedback(settingsError, true); }
  applyPreferences();
}
async function companion(enabled) {
  try { const result = await window.accounts.companion(enabled); if (!result.ok) throw result; }
  catch (error) { feedback(errorKey(error.code, 'companionFailed'), true); }
}
document.querySelectorAll('[data-select]').forEach(button => button.addEventListener('click', () => select(button.dataset.select)));
document.querySelectorAll('[data-profile]').forEach(button => button.addEventListener('click', () => select(button.dataset.profile)));
document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => showView(button.dataset.view)));
document.querySelectorAll('[data-quick]').forEach(button => button.addEventListener('click', () => openProfile(button.dataset.quick)));
document.querySelectorAll('.language-select').forEach(select => select.addEventListener('change', event => savePreferences({ ...preferences, language: event.target.value })));
$('#launch').addEventListener('click', () => openProfile()); $('#refresh').addEventListener('click', refresh);
$('#theme').addEventListener('click', () => savePreferences({ ...preferences, theme: preferences.theme === 'dark' ? 'light' : 'dark' }));
$('#theme-select').addEventListener('change', event => savePreferences({ ...preferences, theme: event.target.value }));
$('#auto-update').addEventListener('change', event => savePreferences({ ...preferences, autoUpdate:event.target.checked }));
$('#check-updates').addEventListener('click', async () => { const result=await window.accounts.checkUpdates(); if(result.ok) {updateState=result.value;renderUpdates();} });
window.accounts.onUpdates(value => {updateState=value;renderUpdates();});
$('#start-at-login').addEventListener('change', event => savePreferences({ ...preferences, startAtLogin: event.target.checked, updateStartup: true }));
$('#close-tray').addEventListener('change', event => savePreferences({ ...preferences, closeToTray: event.target.checked }));
$('#auto-companion').addEventListener('change', event => savePreferences({ ...preferences, autoCompanion: event.target.checked }));
$('#folder').addEventListener('click', async () => {
  try { const result = await window.accounts.folder(selected); if (!result.ok) throw result; }
  catch (error) { feedback(errorKey(error.code, 'folderFailed'), true); }
});
for (const id of ['#companion', '#settings-companion']) $(id).addEventListener('click', () => companion(true));
window.accounts.onChange(value => { if (value.error) feedback(errorKey(value.code, 'launchFailed'), true); else { state = value; render(); } });
window.accounts.onSettings(value => { preferences=value; applyPreferences(); });
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !$('#launch').disabled) { event.preventDefault(); openProfile(); }
});
(async () => {
  try { const result = await window.accounts.getSettings(); if (!result.ok) throw result; preferences = result.value; }
  catch (error) { settingsError = errorKey(error.code, 'settingsFailed'); }
  const updates=await window.accounts.getUpdates(); if(updates.ok) updateState=updates.value;
  applyPreferences(); await refresh();
})();
