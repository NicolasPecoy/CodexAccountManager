# Verification — December 6, 2026

## Account switching and attachment — Windows

The previous tests checked process startup rather than actual window activation. The personal account process was still running with its main window hidden, so its activation could fail while the UI incorrectly reported success. The previous companion was an independent floating window.

The updated implementation restores the specific profile window, brings it to the foreground and verifies that exact native window before reporting success. It preserves the last active window for profiles with multiple windows. Both accounts keep their original authentication and settings directories.

The toolbar follows the active Codex window’s physical position with independent input queues. It has no cross-process owner relationship and never calls AttachThreadInput. Position changes are asynchronous and do not activate the toolbar; no-op updates are skipped. It hides when Codex is minimized or an unrelated application is active. Default startup attaches automatically and leaves the full manager in the tray. The full manager is accessible through the toolbar’s settings button, tray menu, or `--manager`.

Real tests run on Windows x64 with OpenAI.Codex 26.1201.5006.0 and Electron 45.6.1:

- 24 logic/translation/session tests passed, including rejection of failed activation, identical identities, and signed-out profiles.
- The renderer UI test passed for English/Spanish, language persistence, themes, errors, settings and sandboxed IPC. These tests use a simulated launcher and do not prove account switching.
- `npm run test:e2e:live` passed against the real app, from source and from the packaged EXE. It confirmed two distinct signed-in identities using Codex’s `account/read` API with `refreshToken=false`.
- The live test deliberately hid the existing personal window, selected it through the main UI, and verified it became visible and foreground without replacing its process.
- Repeated Work/Personal clicks on the attached toolbar were verified against the actual foreground native window and corresponding account identity.
- Independent ownership, movement with the host, minimizing/restoring, hiding when another app becomes active, and English/Spanish synchronization were tested.
- Both original Codex processes were retained. The test restores window positions and preferences. Tokens and emails are omitted from the evidence report.

Evidence: `artifacts/switch-live-source.json`, `artifacts/switch-live-packaged.json`, `artifacts/e2e-ui.json`. Toolbar captures: `attached-active-work.png`, `attached-active-personal.png`, `attached-switcher-en.png`, `attached-switcher-es.png`.

## Identity checks

Account data is read from a short-lived Codex app-server using each profile’s own home. Only public account metadata is returned to the local UI; no access, refresh or identity tokens are returned. `account/read` reads the configured sign-in state without forcing a token refresh. This is not a backend inference/usage test. The manager neither signs out accounts nor swaps authentication files.

When the requested window cannot become foreground, the switch fails visibly. A signed-out profile is opened for manual sign-in and is not reported as an authenticated switch. If both profiles identify the same account, the UI explains that another account must be signed in.

## macOS

The adapter uses AppKit/CoreGraphics to inspect foreground windows and their geometry, activate the selected profile and follow its position. The same source is packaged for Apple Silicon and Intel; bundles preserve executable permissions and framework symlinks. Cross-built archives include the existing local-signature preparation command.

No Mac is connected. Native macOS activation, attachment, signing and authenticated switching have not been executed or accepted. Cross-building is not macOS end-to-end acceptance.

## Scope

Windows attachment uses a separate visually docked toolbar; it does not patch or inject code into Codex. The unified desktop package that displays the name ChatGPT is supported. The separate consumer ChatGPT app does not use this Codex profile mechanism.

Switching activates the other account’s existing profile window; it does not change the identity of a running chat in place or move a work chat into the personal account. Global user skills and system/project resources may still be shared by the same OS user.

## Mouse and keyboard regression

The old foreground-only checks did not prove that Chromium could accept input. The fix now uses Codex’s own activation/second-instance handler to restore hidden profiles, instead of forcing hidden HWNDs visible. Main-window discovery excludes mouse-transparent, tool and non-activating auxiliary windows. Success requires an enabled, responsive window whose GUI thread has keyboard focus.

The user confirmed that both mouse clicks and typing worked again in the actual personal Codex window after the activation change, with the switcher stopped. A separate native regression test then used Computer Use keyboard/mouse injection in two local Chromium processes with the production window tracker: Work → Personal → Work. Both typed values and mouse-click counters were checked. These are local test windows, not automated chat messages in the user’s accounts. Evidence: `artifacts/native-input.json`, `native-input-work.png`, `native-input-personal.png`.

The updated real-profile suite checks native input readiness after activation and after the toolbar has tracked the host for several timer cycles. Its foreground/readiness checks do not replace a user’s manual composer test inside Codex. Older reports that only checked foreground PIDs are superseded by the current input regression evidence.

## Version 1.1.1 — startup, installers, off-screen recovery and updates

- Windows login startup was tested by running the exact registered `--background` command. No reboot or logoff was performed. The manager remains hidden, the installed helpers detect Codex, repeated background activation remains hidden, Start menu activation reuses the manager, and closing keeps monitoring active.
- Startup toggle, English/Spanish status, silent installation, uninstall cleanup, preserved preferences and final reinstall were verified with `tests/install-windows.cjs`. Startup uses the permanent per-user installation path. Development copies do not modify login startup. The manager and toolbar set Electron skipTaskbar; Mac declares LSUIElement and accessory activation with Dock hidden.
- Reproduced the user's inaccessible window: the personal account HWND was open at Y=-2360. Normal activation alone did not make it reachable. The Windows adapter now checks display work areas and recovers an off-screen window before reporting input readiness. It still uses normal Codex activation and independent input queues. The packaged live suite deliberately moved a real account window to (-32000,-32000), recovered it, restored a hidden window, switched repeatedly, and verified both identities and native input readiness. Evidence: artifacts/switch-live-packaged.json.
- GitHub updater checks a fixed repository over HTTPS, selects newer stable versions, requires the exact platform installer and SHA256SUMS.txt, verifies full size/hash before executing, rejects corrupt/missing/offline updates, and deduplicates concurrent checks. A controlled GitHub-shaped release response plus actual full installer successfully upgraded the installed Windows app from 1.1.0 to 1.1.1; startup registration and both real Codex processes survived. Evidence: artifacts/update-windows.json. This is not a live GitHub release download: the public endpoint currently returns 404.
- Windows uses built-in PowerShell commands without modifying execution policy, so default Restricted .ps1 policy does not require another setup step. Electron is bundled. No developer runtime is needed on recipient PCs. The official Codex installation and accounts remain separate prerequisites.
- Both Mac flat PKG installers contain Electron, the app, executable postinstall, entitlements and intact framework symlinks. Header/TOC/BOM/payload/architecture/version/Dock-hidden metadata were structurally verified. Native installation, local signing, login startup, permission prompts, switching and update installation remain pending the user's Mac test.
- Installers lack distribution code-signing/notarization certificates. Windows may show unknown publisher; macOS may require explicit approval. No Gatekeeper, quarantine or OS execution-policy settings are weakened. The app's Mac update invokes the authorized system installer and may prompt for administrator authorization.

Final checks: 33 logic/translation/session/startup/updater tests and 21 UI checks passed. The final installed Windows 1.1.1 copy also passed 33 live switching checks, including off-screen recovery. Windows install/uninstall/reinstall/startup checks passed; a reboot was not performed. Mac runtime declares macOS 13.0 minimum. Distribution files and final SHA-256 checksums are copied to dist/share/1.1.1.

## Version 1.1.2 — tagged release packaging and landing page

The failed Windows GitHub Actions job built the NSIS installer successfully, then Electron Builder implicitly attempted publishing because it detected a version tag. The packaging command now explicitly passes `--publish never`. A local build with CI=true, GITHUB_REF=refs/tags/v1.1.2 and no GH_TOKEN completed successfully; publishing remains confined to the final workflow job with its repository token.

The new GitHub Pages site uses actual app screenshots with test profiles and contains English/Spanish copy, platform downloads, setup tabs and compatibility answers. Twelve browser checks passed, including exact latest-release asset URLs, mobile widths down to 320px, loading every image, language persistence, keyboard tab navigation, missing-release fallback and offline behavior. Evidence: artifacts/landing-tests.json and landing-1440.png / landing-390.png. The live GitHub Pages source was saved as GitHub Actions in repository settings. Deployment and the new release remain pending the user's push of this commit and v1.1.2.
