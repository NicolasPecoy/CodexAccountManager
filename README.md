# Codex Account Manager

Aplicación de escritorio para Windows y macOS. Abre el perfil habitual de Codex y un perfil personal con carpetas propias, sin cerrar la cuenta habitual. Interfaz inspirada en Codex/ChatGPT, con temas oscuro y claro, bandeja/barra de menús y modo acompañante.

## Language / Idioma

English is the default UI language. Use the **English / Español** selector in the top toolbar, **Preferences → Language**, to switch instantly. The attached toolbar follows that choice. The choice is saved across restarts and applies to all screens, feedback, errors, tooltips, accessibility labels and native menus. Existing preferences without a language choice also default to English.

El selector **English / Español** permite cambiar el idioma sin reiniciar. También está disponible en **Preferencias → Idioma** ; la barra adjunta se actualiza automáticamente. La elección se conserva al volver a abrir el gestor. El idioma inicial es inglés.

## Install and share / Instalar y distribuir

Give recipients **one installer for their operating system**, from `dist/installers`:

| System | File |
|---|---|
| Windows 10/11 x64 | `CodexAccountManager-Setup-1.1.2-x64.exe` |
| Mac Apple Silicon | `CodexAccountManager-1.1.2-mac-arm64.pkg` |
| Mac Intel | `CodexAccountManager-1.1.2-mac-x64.pkg` |

Installed copies automatically check the configured GitHub repository for new stable releases at startup and every six hours. Preferences includes an update toggle and manual check. Windows installs verified updates silently; macOS requires system installer authorization. See [DISTRIBUTION.md](DISTRIBUTION.md) for installation steps and Mac acceptance checks. Do not distribute profile folders, authentication files, the source tree, `.lnk` files, or the old portable ZIP/tar archives. `SHA256SUMS.txt` is optional for integrity checking. The installer contains Electron and all manager files. Recipients do not need Node.js, npm, Python, Docker, a .NET SDK, or PowerShell 7. Windows uses the built-in Windows PowerShell 5.1 / .NET Framework; it does not change execution policy. Managed computers must permit the bundled app and built-in commands.

The official **Codex Desktop** app is a separate prerequisite. Sign in to each profile manually on first use. The unified Codex application named ChatGPT is supported; the separate consumer ChatGPT app is not supported by this profile mechanism.

### Windows

Run the Setup EXE. It installs for the current user without administrator privileges, creates a Start menu shortcut, registers login startup, and starts quietly in the tray. Use the tray icon, attached toolbar's manage button, or Start menu to open the manager. Neither the manager nor toolbar appears in the taskbar. Closing the manager keeps it running by default. Quit manager from the tray to stop until the next login.

**Preferences → Start at login** controls startup; **Attach account switcher to Codex** controls automatic detection. Detection continues while the manager is hidden. New Codex processes are detected within roughly eight seconds. Background startup does not open Codex or change its foreground account. Only installed copies register startup, so running a development/portable copy does not register its temporary path.

Uninstall from Windows Installed apps. Startup registration is removed. User preferences and Codex account folders are preserved. Installing again restores startup unless it was disabled in Preferences. The full source/portable entry point accepts `--manager`; `--background` starts silently.

### macOS

Open the PKG matching your Mac architecture. It installs into `/Applications` and uses the macOS installer authorization prompt. The postinstall script applies and verifies a local ad hoc signature, then opens the menu bar app for the logged-in user. There is no Dock icon. A per-user LaunchAgent in `~/Library/LaunchAgents/local.codex-account-manager.plist` starts it quietly at the next login. Other users can open the installed app once to enable startup for their own login.

Codex must be installed as `/Applications/Codex.app` or `~/Applications/Codex.app` (or `ChatGPT.app` with bundle identifier `com.openai.codex`). The packages are unsigned by a distribution certificate and are not notarized. macOS may require explicit approval through System Settings → Privacy & Security; these builds do not disable Gatekeeper or remove quarantine. Native install, signing, menu bar behavior, startup and account switching are pending the user's Mac test.

Para distribuir, enviá únicamente el instalador de la tabla correspondiente. Incluye las dependencias del gestor. Codex oficial se instala por separado. El gestor inicia en segundo plano al entrar al sistema y permanece en la bandeja/barra de menús, sin icono en barra de tareas ni Dock. El idioma inicial es inglés y se puede cambiar a español en Preferencias.

## Alcance del acompañante

En Windows es una barra independiente que sigue visualmente a la ventana activa de Codex y se oculta al minimizarla o activar otra aplicación. No crea una relación de propietario entre procesos ni une sus colas de entrada. El seguimiento usa movimientos asíncronos sin activar la barra. No inyecta código ni modifica la instalación oficial. La detección de nuevos procesos funciona cada ocho segundos. Las ventanas ocultas se restauran mediante la activación normal de Codex, y se descartan sus ventanas auxiliares transparentes al mouse.

En macOS el adaptador usa AppKit/CoreGraphics para detectar y activar ventanas y seguir sus posiciones. La ejecución y el seguimiento reales siguen pendientes de verificar en una Mac.

El paquete de Codex instalado puede mostrar el nombre ChatGPT; está incluido en esta integración. La aplicación independiente de ChatGPT tiene otro sistema de autenticación y no se admite para cambiar perfiles mediante estos overrides.

Cambiar de cuenta activa la ventana correspondiente a ese perfil; mantiene ambas instancias y sus sesiones. No sustituye las credenciales del proceso de trabajo. El gestor muestra la identidad guardada obtenida mediante `account/read` de Codex, sin solicitar ni devolver tokens. Si falta el login, lo indica; si los dos perfiles usan la misma cuenta, no informa un cambio correcto.

## Datos de cada perfil

| Perfil | Configuración e historial | Datos de escritorio |
|---|---|---|
| Laboral | `~/.codex` habitual | Directorio habitual de Codex |
| Personal en Windows | `%LOCALAPPDATA%/CodexAccountManager/personal/codex-home` | `%LOCALAPPDATA%/CodexAccountManager/personal/user-data` |
| Personal en macOS | `~/Library/Application Support/CodexAccountManager/personal/codex-home` | `~/Library/Application Support/CodexAccountManager/personal/user-data` |

El launcher personal configura `CODEX_HOME`, `CODEX_SQLITE_HOME`, `CODEX_ELECTRON_USER_DATA_PATH` y `--user-data-dir` sólo en el proceso hijo. Filtra variables heredadas de la sesión que pudieran conectar el perfil personal con el app-server laboral. En Windows conserva el contexto MSIX mediante `Invoke-CommandInDesktopPackage`; en macOS usa `open -n --env`.

No copia credenciales, no realiza login y no mueve, elimina ni sobrescribe las skills, plugins o configuración laboral. Las skills globales de `~/.agents`, recursos del sistema y archivos de proyectos pueden compartirse; no es una frontera de seguridad entre usuarios. El mecanismo de perfiles de escritorio debe volver a comprobarse tras actualizaciones de Codex.

## Desarrollo y pruebas

Node.js 22.12 o posterior:

```sh
npm ci
npm start
npm run check
npm test
npm run test:e2e
npm run test:e2e:live
npm run installer:win
npm run installer:mac
node tests/install-windows.cjs
```

`test:e2e` abre Electron y ejercita la UI con un servicio de perfiles simulado, sin abrir Codex. `test:e2e:live` requiere Windows y dos perfiles de Codex con identidades distintas ya iniciadas. Reproduce una ventana personal oculta, prueba restauración y cambios reales desde ambos controles, comprueba primer plano, disponibilidad de entrada nativa, cuentas mediante `account/read`, independencia de colas de entrada, movimiento, minimización e idioma. La comprobación de apertura del gestor desde la barra incluye un clic nativo de Computer Use cuando Windows exige una interacción real. Restaura posiciones y preferencias y conserva ambos procesos. No realiza login. Para probar el EXE empaquetado, establecer `CAM_PACKAGED_EXE` a su ruta antes de ejecutar esa prueba. La simulación está deshabilitada en los paquetes de distribución.

La compilación macOS desde Windows usa Docker Desktop con contenedores Linux para conservar los enlaces simbólicos y permisos del bundle; conserva archivos tar.gz intermedios y genera instaladores PKG. La compilación nativa usa Electron Packager y firma local. El workflow `.github/workflows/build.yml` prepara builds y E2E en runners Windows/macOS cuando el proyecto se publique en GitHub; no se ha ejecutado desde este entorno.

Los resultados y capturas están en `artifacts/`. La verificación detallada está en `VERIFICATION.md`. `manager.py` se conserva como entrada de compatibilidad y abre la nueva aplicación; ya no muestra Tkinter.

La prueba interactiva `node tests/input-probe.cjs` crea dos ventanas locales de Chromium y usa el mismo controlador nativo. Computer Use introduce texto y hace clics reales en Work → Personal → Work; no envía mensajes ni accede a las cuentas del usuario. Evidencia: `artifacts/native-input.json`.

## Landing page / GitHub Pages

The static landing page lives in `website/`, with real app screenshots, English/Spanish copy, setup instructions, platform-specific release downloads and compatibility details. Download buttons resolve the latest public stable GitHub release; before a release exists or when the API is unavailable, they link to the Releases page without claiming an installer is available.

GitHub Pages is configured for **GitHub Actions**. Pushing `main` runs `.github/workflows/pages.yml`, tests the site and deploys it to https://nicolaspecoy.github.io/CodexAccountManager/ . The first deployment requires these new files to be pushed. See [PAGES.md](PAGES.md) for setup and local preview.

Windows packaging uses `--publish never`. This prevents Electron Builder from attempting implicit publishing when GitHub Actions checks out a version tag. Only the final release job receives a publishing token; packaging itself requires no GH_TOKEN.
