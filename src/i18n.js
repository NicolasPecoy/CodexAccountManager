(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CAMI18n = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  const messages = {
    en: {
      workShort: 'Work', personalShort: 'Personal', switchAccount: 'Switch account', manageAccounts: 'Manage accounts', attached: 'Attached', switching: 'Switching…',
      activeAccount: 'Active account', windowHidden: 'Window hidden', signedInAs: 'Signed in as {email}',
      signInRequired: 'The selected profile is open. Sign in to that account in Codex to finish setup.',
      accountUnverified: 'The window is active, but its account identity could not be checked. Verify your session in Codex.',
      'error.focusFailed': 'The account window could not be activated. The switch was not completed. Try again.',
      'error.sameAccount': 'Both profiles use the same account. Sign in with a different account in the personal profile.',
      brandSubtitle: 'Account Manager', allAccounts: 'All accounts', yourProfiles: 'YOUR PROFILES',
      workAccount: 'Work account', personalAccount: 'Personal account', companion: 'Companion mode',
      preferences: 'Preferences', localProfiles: 'Local profiles on this computer', yourSpace: 'Your space', accounts: 'Accounts',
      changeTheme: 'Change theme', refresh: 'Refresh status', language: 'Language', languageDescription: 'Choose the language used throughout the app.',
      headline: 'Every account, its own space.', intro: 'Your work and personal accounts, open at the same time.',
      yourAccounts: 'Your accounts', chooseProfile: 'Choose a profile to continue', workDescription: 'Your usual Codex installation',
      personalDescription: 'A session for your own projects', originalProfile: 'Original profile', independentProfile: 'Independent profile',
      checking: 'Checking…', windowOpen: 'Window open', notOpen: 'Not open', openCodex: 'Open Codex', returnCodex: 'Return to Codex',
      compactReturn: 'Window open · Return', openWork: 'Open work account', openPersonal: 'Open personal account',
      returnWork: 'Return to work account', returnPersonal: 'Return to personal account',
      workHint: 'Continue with your usual settings.', personalHint: 'Sign in with your personal account on first launch.',
      opening: 'Opening…', openingWork: 'Opening work account…', openingPersonal: 'Opening personal account…',
      openedWork: 'Switched to work account.', openedPersonal: 'Switched to personal account.',
      accountSpace: 'This account’s space', openFolder: 'Open folder', configurationHistory: 'Settings and history', appData: 'Application data',
      workNote: 'The work account uses your usual installation.', personalNote: 'Separate folders for this profile. Global user skills may be shared.',
      findingCodex: 'Looking for Codex…', checkingInstallation: 'Checking the installation on this computer.',
      installed: 'Codex is installed', notInstalled: 'Codex was not found', ready: 'Ready to open your profiles.', installHint: 'Install the official app, then refresh the status.',
      yourWay: 'YOUR WAY', preferencesIntro: 'Your accounts, always within reach.', appearance: 'Appearance', appearanceHint: 'Choose the manager’s theme.', dark: 'Dark', light: 'Light',
      startAtLogin: 'Start at login', startupHint: 'Start quietly in the tray or menu bar. No taskbar or Dock icon.', startupInstall: 'Install the app to enable login startup.', startupEnabled: 'Enabled for your system account.', startupDisabled: 'Disabled. Enable it here or check your system startup settings.',
      closeTray: 'Keep running in the tray when closed', closeTrayHint: 'Reopen the manager from the system tray or menu bar.',
      autoCompanion: 'Attach account switcher to Codex', autoCompanionHint: 'Attach the switcher to the active Codex window and follow it as it moves. Keep the manager running in the tray.',
      companionHint: 'An attached toolbar for switching between your signed-in accounts.', activate: 'Attach',
      twoProfiles: 'Two profiles, one installation',
      aboutSignIn: 'The switcher activates each profile’s actual window and checks its saved account through Codex. Sign in manually on first use. Credentials stay in their original profiles.',
      aboutSharing: 'Global user skills and files on this computer may be shared. Separate folders do not replace separate system users.',
      aboutCompatibility: 'Attaches to Codex Desktop, including the unified app named ChatGPT. The standalone ChatGPT app does not offer this profile mechanism.',
      officialSignIn: 'Sign in through the official app.', shortcut: '{modifier} + Enter to open',
      compactTitle: '· Accounts', expand: 'Expand', exitCompanion: 'Exit companion mode', compactIntro: 'Switch spaces without losing your flow.', onTop: 'Visible above your other windows',
      unavailable: 'Not available', testVersion: 'UI test', showAccounts: 'Show accounts', quit: 'Quit manager',
      fileMenu: 'File', editMenu: 'Edit', windowMenu: 'Window', undo: 'Undo', redo: 'Redo', cut: 'Cut', copy: 'Copy', paste: 'Paste', selectAll: 'Select all',
      minimize: 'Minimize', zoom: 'Zoom', closeWindow: 'Close window', aboutApp: 'About Codex Account Manager', hideApp: 'Hide Codex Account Manager', hideOthers: 'Hide others', showAll: 'Show all',
      'error.invalidProfile': 'Invalid profile. Choose a work or personal account.', 'error.alreadyOpening': 'This profile is already opening. Please wait.',
      'error.notInstalled': 'Codex was not found. Install the official app, then refresh the status.',
      'error.invalidManifest': 'Codex could not be identified in the installed package. Check your installation.',
      'error.unsupportedPlatform': 'This app supports Windows and macOS.',
      'error.launchTimeout': 'Codex did not confirm startup. Check the installation and try again.',
      'error.launchFailed': 'The account could not be opened. Check your Codex installation and try again.',
      'error.inspectFailed': 'The Codex status could not be checked. Refresh to try again.',
      'error.folderFailed': 'The folder does not exist yet or could not be opened. Open this profile first, then try again.',
      'error.invalidMode': 'Invalid companion mode.', 'error.invalidSettings': 'Invalid preferences. Please try again.',
      'error.settingsFailed': 'Preferences could not be saved. Check folder permissions and try again.',
      'error.companionFailed': 'Companion mode could not be changed. Please try again.', 'error.operationFailed': 'The action could not be completed. Please try again.'
    },
    es: {
      workShort: 'Laboral', personalShort: 'Personal', switchAccount: 'Cambiar cuenta', manageAccounts: 'Gestionar cuentas', attached: 'Adjunto', switching: 'Cambiando…',
      activeAccount: 'Cuenta activa', windowHidden: 'Ventana oculta', signedInAs: 'Sesión iniciada como {email}',
      signInRequired: 'El perfil elegido está abierto. Iniciá sesión con esa cuenta en Codex para completar la configuración.',
      accountUnverified: 'La ventana está activa, pero no se pudo comprobar la cuenta. Verificá tu sesión en Codex.',
      'error.focusFailed': 'No se pudo activar la ventana de la cuenta. El cambio no se completó. Volvé a intentar.',
      'error.sameAccount': 'Ambos perfiles usan la misma cuenta. Iniciá sesión con otra cuenta en el perfil personal.',
      brandSubtitle: 'Gestor de cuentas', allAccounts: 'Todas las cuentas', yourProfiles: 'TUS PERFILES',
      workAccount: 'Cuenta laboral', personalAccount: 'Cuenta personal', companion: 'Modo acompañante',
      preferences: 'Preferencias', localProfiles: 'Perfiles locales en este equipo', yourSpace: 'Tu espacio', accounts: 'Cuentas',
      changeTheme: 'Cambiar tema', refresh: 'Actualizar estado', language: 'Idioma', languageDescription: 'Elegí el idioma de toda la aplicación.',
      headline: 'Cada cuenta, su espacio.', intro: 'Tu cuenta laboral y personal, abiertas al mismo tiempo.',
      yourAccounts: 'Tus cuentas', chooseProfile: 'Elegí un perfil para continuar', workDescription: 'Tu instalación habitual de Codex',
      personalDescription: 'Una sesión para tus propios proyectos', originalProfile: 'Perfil original', independentProfile: 'Perfil independiente',
      checking: 'Comprobando…', windowOpen: 'Ventana abierta', notOpen: 'Sin abrir', openCodex: 'Abrir Codex', returnCodex: 'Volver a Codex',
      compactReturn: 'Ventana abierta · Volver', openWork: 'Abrir cuenta laboral', openPersonal: 'Abrir cuenta personal',
      returnWork: 'Volver a cuenta laboral', returnPersonal: 'Volver a cuenta personal',
      workHint: 'Continúa con tu configuración habitual.', personalHint: 'En el primer inicio, ingresá con tu cuenta personal.',
      opening: 'Abriendo…', openingWork: 'Abriendo cuenta laboral…', openingPersonal: 'Abriendo cuenta personal…',
      openedWork: 'Cambiaste a la cuenta laboral.', openedPersonal: 'Cambiaste a la cuenta personal.',
      accountSpace: 'El espacio de esta cuenta', openFolder: 'Abrir carpeta', configurationHistory: 'Configuración e historial', appData: 'Datos de la aplicación',
      workNote: 'La cuenta laboral utiliza su instalación habitual.', personalNote: 'Carpetas propias para este perfil. Las skills globales del usuario pueden compartirse.',
      findingCodex: 'Buscando Codex…', checkingInstallation: 'Comprobando la instalación de este equipo.',
      installed: 'Codex está instalado', notInstalled: 'No se encontró Codex', ready: 'Listo para abrir tus perfiles.', installHint: 'Instalá la aplicación oficial y actualizá el estado.',
      yourWay: 'A TU MANERA', preferencesIntro: 'Un acceso a tus cuentas, siempre a mano.', appearance: 'Apariencia', appearanceHint: 'Elegí el tema del gestor.', dark: 'Oscuro', light: 'Claro',
      startAtLogin: 'Iniciar al entrar al sistema', startupHint: 'Inicia en la bandeja o barra de menús. Sin icono en la barra de tareas ni el Dock.', startupInstall: 'Instalá la aplicación para activar el inicio automático.', startupEnabled: 'Activado para tu usuario del sistema.', startupDisabled: 'Desactivado. Activalo aquí o revisá el inicio automático del sistema.',
      closeTray: 'Seguir en la bandeja al cerrar', closeTrayHint: 'Volvé a abrir el gestor desde la bandeja o barra de menús.',
      autoCompanion: 'Adjuntar selector de cuentas a Codex', autoCompanionHint: 'Adjunta el selector a la ventana activa de Codex y sigue sus movimientos. Mantené el gestor activo en la bandeja.',
      companionHint: 'Una barra adjunta para cambiar entre tus cuentas con sesión iniciada.', activate: 'Adjuntar',
      twoProfiles: 'Dos perfiles, una instalación',
      aboutSignIn: 'El selector activa la ventana real de cada perfil y comprueba la cuenta guardada mediante Codex. Iniciá sesión manualmente la primera vez. Las credenciales permanecen en sus perfiles originales.',
      aboutSharing: 'Las skills globales del usuario y los archivos del equipo pueden compartirse. La separación de carpetas no reemplaza a dos usuarios del sistema.',
      aboutCompatibility: 'Se adjunta a Codex Desktop, incluida la aplicación unificada llamada ChatGPT. La aplicación independiente de ChatGPT no ofrece este mecanismo de perfiles.',
      officialSignIn: 'Tu sesión se inicia en la aplicación oficial.', shortcut: '{modifier} + Enter para abrir',
      compactTitle: '· Cuentas', expand: 'Ampliar', exitCompanion: 'Salir del modo acompañante', compactIntro: 'Cambiá de espacio sin perder el hilo.', onTop: 'Visible sobre tus otras ventanas',
      unavailable: 'No disponible', testVersion: 'Prueba de interfaz', showAccounts: 'Mostrar cuentas', quit: 'Salir del gestor',
      fileMenu: 'Archivo', editMenu: 'Editar', windowMenu: 'Ventana', undo: 'Deshacer', redo: 'Rehacer', cut: 'Cortar', copy: 'Copiar', paste: 'Pegar', selectAll: 'Seleccionar todo',
      minimize: 'Minimizar', zoom: 'Ampliar', closeWindow: 'Cerrar ventana', aboutApp: 'Acerca de Codex Account Manager', hideApp: 'Ocultar Codex Account Manager', hideOthers: 'Ocultar las demás', showAll: 'Mostrar todo',
      'error.invalidProfile': 'Perfil inválido. Elegí la cuenta laboral o personal.', 'error.alreadyOpening': 'Este perfil ya se está abriendo. Esperá un momento.',
      'error.notInstalled': 'No se encontró Codex. Instalá la aplicación oficial y actualizá el estado.',
      'error.invalidManifest': 'No se pudo identificar Codex en el paquete instalado. Revisá la instalación.',
      'error.unsupportedPlatform': 'Esta aplicación funciona en Windows y macOS.',
      'error.launchTimeout': 'Codex no confirmó el inicio. Revisá la instalación y volvé a intentar.',
      'error.launchFailed': 'No se pudo abrir la cuenta. Revisá la instalación de Codex y volvé a intentar.',
      'error.inspectFailed': 'No se pudo comprobar el estado de Codex. Actualizá para volver a intentar.',
      'error.folderFailed': 'La carpeta todavía no existe o no se pudo abrir. Abrí primero este perfil y volvé a intentar.',
      'error.invalidMode': 'Modo acompañante inválido.', 'error.invalidSettings': 'Preferencias inválidas. Volvé a intentar.',
      'error.settingsFailed': 'No se pudieron guardar las preferencias. Revisá los permisos de la carpeta y volvé a intentar.',
      'error.companionFailed': 'No se pudo cambiar el modo acompañante. Volvé a intentar.', 'error.operationFailed': 'No se pudo completar la acción. Volvé a intentar.'
    }
  };
  function normalizeLanguage(language) { return language === 'es' ? 'es' : 'en'; }
  function translate(language, key, parameters = {}) {
    const message = messages[normalizeLanguage(language)][key];
    if (message === undefined) throw new Error(`Unknown translation: ${key}`);
    return message.replace(/\{(\w+)\}/g, (_, name) => String(parameters[name] ?? `{${name}}`));
  }
  function errorKey(code, fallback = 'operationFailed') {
    return Object.hasOwn(messages.en, `error.${code}`) ? `error.${code}` : `error.${fallback}`;
  }
  return { messages, normalizeLanguage, translate, errorKey };
});
