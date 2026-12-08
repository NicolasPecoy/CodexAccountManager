const en = {};
for (const element of document.querySelectorAll('[data-text]')) en[element.dataset.text] = Array.from(element.childNodes).map(node => node.nodeName === 'BR' ? '\n' : node.textContent).join('');
for (const [attribute, target] of [['label', 'aria-label'], ['alt', 'alt']]) for (const element of document.querySelectorAll(`[data-${attribute}]`)) en[element.dataset[attribute]] = element.getAttribute(target);
Object.assign(en, {
  managerDarkAlt: 'Codex Account Manager showing work and personal account controls in dark mode', managerLightAlt: 'Codex Account Manager showing work and personal account controls in light mode',
  releaseChecking: 'Checking GitHub Releases…', releaseReady: 'Latest stable release: {version}', releaseMissing: 'Installers are being prepared. The release page will list downloads when publishing finishes.', releaseFailed: 'Release information is temporarily unavailable. Open the release page to check downloads.',
  downloadWindows: 'Download for Windows', downloadMac: 'Download for Mac'
});
const es = {
  skip:'Ir al contenido', navigation:'Navegación principal', navHow:'Cómo funciona', navSetup:'Instalación', navFaq:'Preguntas', navComments:'Comentarios', source:'GitHub', language:'Idioma',
  commentsEyebrow:'Opiniones de la comunidad', commentsTitle:'Sumate a la conversación.', commentsIntro:'Compartí un consejo de instalación, hacé una pregunta o contanos cómo te funciona la app.', commentsPost:'Dejar un comentario en GitHub', commentsPublic:'Los comentarios son públicos. Necesitás una cuenta de GitHub para publicar; cualquiera puede leerlos aquí.', commentsThread:'Ver la conversación completa', commentsRefresh:'Actualizar comentarios', commentsMore:'Cargar más comentarios',
  eyebrow:'Una herramienta independiente para Codex Desktop', heroWork:'Cuenta laboral.', heroPersonal:'Cuenta personal.', heroSwitch:'Un cambio fácil.',
  intro:'Mantené ambas cuentas abiertas. Cambiá entre sus ventanas con una pequeña barra que acompaña a Codex.', getApp:'Descargar la app', seeSetup:'Ver cómo instalar', bundled:'Windows y Mac. Incluye el entorno de ejecución. Requiere Codex oficial.',
  preview:'Dentro de la app', screenshotTheme:'Tema de la captura', dark:'Oscuro', light:'Claro', previewCaption:'Interfaz real de la app con perfiles de prueba.',
  managerDarkAlt:'Codex Account Manager con controles de cuenta laboral y personal en tema oscuro', managerLightAlt:'Codex Account Manager con controles de cuenta laboral y personal en tema claro',
  background:'Bandeja o barra de menús. Sin icono en barra de tareas ni Dock.', howEyebrow:'Dos perfiles. Una instalación.', howTitle:'Tus cuentas siguen abiertas.\nVos elegís cuál está al frente.',
  originalTitle:'Conservá tu configuración habitual', originalBody:'La cuenta laboral abre tu perfil actual de Codex. La personal tiene sus propias carpetas de configuración, historial y datos de escritorio. Iniciá sesión una vez con tu otra cuenta.',
  switchTitle:'Cambiá desde la ventana', switchBody:'La barra adjunta sigue a la ventana activa de Codex. Elegí Laboral o Personal para traer esa ventana al frente. Ambas sesiones siguen abiertas.',
  windowCaption:'Junto a tu ventana activa de Codex', toolbarAlt:'Barra real para cambiar entre cuentas con botones Work, Personal y gestionar cuentas', toolbarCaption:'La barra real. Sigue a la ventana sin modificar Codex.',
  backgroundTitle:'Lista cuando la necesitás', backgroundBody:'Inicia al entrar al sistema. Cerrá el gestor y seguí cambiando desde la bandeja, barra de menús o barra adjunta.',
  languageTitle:'English o Español', languageBody:'El idioma inicial es inglés. Cambialo en Preferencias; el gestor, los menús y la barra se actualizan juntos.',
  updatesTitle:'Actualizaciones desde GitHub', updatesBody:'Busca al iniciar y cada seis horas. Verifica el checksum antes de instalar. macOS puede pedir autorización.',
  downloadEyebrow:'Elegí tu equipo', downloadTitle:'Un pequeño agregado\na tu configuración diaria.', viewDownloads:'Ver descargas', windowsDownload:'Instalador EXE · Sin instalación como administrador', macDownload:'Instalador PKG · Requiere autorización del sistema',
  runtime:'Cada instalador incluye Electron y el gestor. No necesitás Node.js, Python, Docker ni herramientas de desarrollo.',
  releaseNote:'Versiones de desarrollo: Windows puede mostrar un editor desconocido. Los paquetes Mac no están notarizados; la prueba nativa en Mac sigue pendiente.', releaseFiles:'Notas de la versión y checksums',
  setupEyebrow:'De la descarga al primer cambio', setupTitle:'Configuralo una vez.\nTené ambas cuentas a mano.', setupIntro:'El inicio de sesión se hace en la app oficial. El gestor nunca pide tu contraseña ni copia tus archivos de autenticación.', officialApp:'Descargar Codex Desktop oficial', installationPlatform:'Plataforma de instalación',
  winStep1Title:'Instalá Codex y después el gestor', winStep1:'Instalá Codex Desktop oficial desde Microsoft Store. Descargá y ejecutá el instalador del gestor para Windows. Se inicia en la bandeja del sistema.',
  winStep2Title:'Iniciá sesión en Personal', winStep2:'Abrí el gestor desde la bandeja o el menú Inicio. Elegí Personal e iniciá sesión manualmente con tu otra cuenta en la ventana de Codex que se abre.',
  winStep3Title:'Cambiá y seguí trabajando', winStep3:'Elegí Laboral o Personal en la barra adjunta. Al cerrar el gestor sigue ejecutándose. En Preferencias, revisá Iniciar al entrar al sistema y Adjuntar selector de cuentas a Codex.',
  macStep1Title:'Elegí el instalador para tu Mac', macStep1:'Instalá Codex oficial en Aplicaciones. Elegí Apple Silicon para chips M, o Intel para Mac Intel. Ejecutá el PKG y autorizá el instalador del sistema.',
  macStep2Title:'Abrí desde la barra de menús', macStep2:'El gestor se instala en Aplicaciones e inicia en la barra de menús, sin icono en el Dock. Si no inicia, abrí Codex Account Manager desde Aplicaciones una vez.',
  macStep3Title:'Iniciá sesión y revisá el inicio automático', macStep3:'Abrí Personal e iniciá sesión manualmente. Activá Iniciar al entrar al sistema en Preferencias. Comprobá que ambas cuentas acepten clics y escritura; la prueba nativa de Mac sigue pendiente.',
  macApproval:'Estas versiones Mac no están notarizadas. Si macOS bloquea la apertura, revisá el mensaje en Ajustes del Sistema → Privacidad y seguridad. No desactives Gatekeeper.',
  faqEyebrow:'Algunos detalles útiles', faqTitle:'Antes de instalar.',
  faq1Title:'¿Funciona con ChatGPT Desktop?', faq1:'Admite Codex Desktop, incluida la app unificada de Codex cuya ventana se llama ChatGPT. La app independiente de ChatGPT no ofrece este mecanismo de perfiles y no es compatible.',
  faq2Title:'¿Mueve un chat de una cuenta a otra?', faq2:'No. Al cambiar, activa la ventana propia de esa cuenta. Ambos procesos y sesiones siguen abiertos; los chats permanecen en su cuenta original.',
  faq3Title:'¿Los dos perfiles están completamente aislados?', faq3:'Personal usa carpetas independientes para configuración y datos de escritorio. Las skills globales y los archivos del equipo pueden compartirse. Para una separación de seguridad, usá usuarios distintos del sistema operativo.',
  faq4Title:'¿Dónde está el gestor después de cerrarlo?', faq4:'En la bandeja de Windows (a veces en el menú de iconos ocultos) o en la barra de menús de Mac. Hacé clic en el icono para abrirlo. Usá Salir del gestor para detenerlo hasta el próximo inicio de sesión. Detectar procesos nuevos de Codex puede demorar unos ocho segundos.',
  faq5Title:'¿Qué pasa al desinstalar?', faq5:'En Windows se quitan la app y el inicio automático, conservando los perfiles y las preferencias. En Mac, desactivá primero el inicio automático en Preferencias, salí desde la barra de menús y eliminá la app de Aplicaciones.',
  independent:'Un proyecto independiente. Sin afiliación con OpenAI.', reportIssue:'Informar un problema',
  releaseChecking:'Consultando GitHub Releases…', releaseReady:'Última versión estable: {version}', releaseMissing:'Los instaladores se están preparando. Las descargas aparecerán en la página de versiones al terminar la publicación.', releaseFailed:'La información de versiones no está disponible. Abrí la página de versiones para ver las descargas.', downloadWindows:'Descargar para Windows', downloadMac:'Descargar para Mac'
};
const dictionary = {en, es};
let language = 'en', theme = 'dark', release = null, releaseState = 'releaseChecking';
try { if (localStorage.getItem('cam-site-language') === 'es') language = 'es'; } catch {}
const t = (key, values = {}) => (dictionary[language][key] || en[key] || key).replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
function previewTheme(value) {
  theme = value;
  const image = document.getElementById('manager-image'); image.src = `assets/manager-${theme}.png`; image.alt = t(theme === 'dark' ? 'managerDarkAlt' : 'managerLightAlt');
  document.querySelectorAll('[data-theme]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.theme === theme)));
}
function updateDownloads() {
  document.getElementById('release-status').textContent = t(releaseState, {version:release?.tag_name});
  const version = release?.tag_name.replace(/^v/, '');
  for (const button of document.querySelectorAll('[data-download]')) {
    const platform = button.dataset.download;
    const name = platform === 'win32-x64' ? `CodexAccountManager-Setup-${version}-x64.exe` : `CodexAccountManager-${version}-mac-${platform.split('-')[1]}.pkg`;
    const asset = release?.assets.find(asset => asset.name === name && safeAsset(asset.browser_download_url, release.tag_name, name));
    button.href = asset?.browser_download_url || 'https://github.com/NicolasPecoy/CodexAccountManager/releases';
    button.textContent = t(asset ? platform === 'win32-x64' ? 'downloadWindows' : 'downloadMac' : 'viewDownloads');
  }
  document.getElementById('checksums').href = release ? `https://github.com/NicolasPecoy/CodexAccountManager/releases/tag/${encodeURIComponent(release.tag_name)}` : 'https://github.com/NicolasPecoy/CodexAccountManager/releases';
}
function translatePage() {
  document.documentElement.lang = language;
  document.querySelectorAll('[data-text]').forEach(element => element.textContent = t(element.dataset.text));
  document.querySelectorAll('[data-label]').forEach(element => element.setAttribute('aria-label', t(element.dataset.label)));
  document.querySelectorAll('[data-alt]').forEach(element => element.alt = t(element.dataset.alt));
  document.getElementById('language').value = language;
  previewTheme(theme); updateDownloads();
  window.dispatchEvent(new Event('cam-language-changed'));
}
function platformTab(platform, focus = false) {
  document.querySelectorAll('[data-platform]').forEach(button => {
    const active = button.dataset.platform === platform;
    button.setAttribute('aria-selected', String(active)); button.tabIndex = active ? 0 : -1;
    document.getElementById('setup-' + button.dataset.platform).hidden = !active;
    if(active && focus) button.focus();
  });
}
function safeAsset(value, tag, name) {
  try { const url = new URL(value); return url.protocol === 'https:' && url.hostname === 'github.com' && !url.search && !url.hash && !url.username && !url.password && decodeURIComponent(url.pathname) === `/NicolasPecoy/CodexAccountManager/releases/download/${tag}/${name}`; } catch { return false; }
}
document.getElementById('language').addEventListener('change', event => { language = event.target.value === 'es' ? 'es' : 'en'; try { localStorage.setItem('cam-site-language',language); } catch {} translatePage(); });
document.querySelectorAll('[data-theme]').forEach(button => button.addEventListener('click', () => previewTheme(button.dataset.theme)));
document.querySelectorAll('[data-platform]').forEach(button => {
  button.addEventListener('click', () => platformTab(button.dataset.platform));
  button.addEventListener('keydown', event => { if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) { event.preventDefault(); platformTab(event.key === 'Home' ? 'windows' : event.key === 'End' ? 'mac' : button.dataset.platform === 'windows' ? 'mac' : 'windows', true); } });
});
translatePage();
(async () => {
  try {
    const response = await fetch('https://api.github.com/repos/NicolasPecoy/CodexAccountManager/releases/latest', {headers:{Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(8000)});
    if(response.status === 404) releaseState = 'releaseMissing';
    else {
      if(!response.ok) throw Error('Release lookup failed');
      const value = await response.json();
      if(value.draft || value.prerelease || !/^v?\d+\.\d+\.\d+$/.test(value.tag_name) || !Array.isArray(value.assets)) throw Error('Invalid release');
      release = value; releaseState = 'releaseReady';
    }
  } catch { releaseState = 'releaseFailed'; }
  updateDownloads();
})();
