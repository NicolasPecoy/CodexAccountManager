const { translate, errorKey } = window.CAMI18n;
let language = 'en', busy = false, current, message;
const t = key => translate(language, key);
function render() {
  document.documentElement.lang = language;
  for (const id of ['work','personal']) {
    const button = document.getElementById(id);
    button.textContent = t(id === 'work' ? 'workShort' : 'personalShort');
    button.disabled = busy;
    button.classList.toggle('active', current?.activeProfile === id);
    button.title = current?.profiles[id]?.identity?.email || t(id === 'work' ? 'workAccount' : 'personalAccount');
    button.setAttribute('aria-pressed', String(current?.activeProfile === id));
  }
  document.querySelector('.switcher').setAttribute('aria-label', t('switchAccount'));
  const manage = document.getElementById('manage'); manage.title = t('manageAccounts'); manage.setAttribute('aria-label', t('manageAccounts'));
  const status = document.getElementById('state');
  status.textContent = message ? t(message.key) : t('attached');
  status.classList.toggle('error', !!message?.error); status.title = status.textContent;
}
async function update(state) {
  if (state.error) { message = { key: errorKey(state.code, 'launchFailed'), error: true }; }
  else current = state;
  const result = await window.accounts.getSettings(); if (result.ok) language = result.value.language;
  render();
}
for (const button of document.querySelectorAll('[data-profile]')) button.addEventListener('click', async () => {
  if (busy) return; busy = true; message = { key: 'switching' }; render();
  try {
    const result = await window.accounts.launch(button.dataset.profile);
    if (!result.ok) throw result;
    current = result.value.state;
    message = { key: result.value.result.requiresSignIn ? 'signInRequired' : 'attached' };
  } catch (error) { message = { key: errorKey(error.code, 'launchFailed'), error: true }; }
  finally { busy = false; render(); }
});
document.getElementById('manage').addEventListener('click', () => window.accounts.showManager());
window.accounts.onChange(update);
window.accounts.onSettings(value => { language=value.language; render(); });
(async () => { const result=await window.accounts.inspect(); if(result.ok) await update(result.value); })();
