# Codex Account Manager 1.1.1 — distribution

Share exactly one of these installers with each recipient:

- Windows x64: **CodexAccountManager-Setup-1.1.1-x64.exe**
- Mac Apple Silicon (M series): **CodexAccountManager-1.1.1-mac-arm64.pkg**
- Mac Intel: **CodexAccountManager-1.1.1-mac-x64.pkg**

The files are in `dist/installers/`. `SHA256SUMS.txt` is optional. All three installers include the app and Electron runtime. An internet connection is not needed to install the manager. Node.js, npm, Python, Docker, .NET SDK and developer tools are not required on recipient computers. Windows uses the OS-bundled Windows PowerShell 5.1 and .NET Framework. The official Codex app, internet access for Codex and the recipient's own accounts are separate prerequisites. Never send your profile directories, auth.json files or account data.

## Windows installation

1. Run the Setup EXE and complete installation. It uses the current Windows user, with no admin installation required.
2. Find Codex Account Manager in the tray (it may be inside the tray overflow). It starts automatically at login, without a taskbar button.
3. Open it from the tray or Start menu. Choose Work or Personal. Sign in manually to the personal Codex profile on first use.
4. Close the manager. It stays active and attaches its switcher when Codex becomes active. New processes take up to about eight seconds to detect.
5. Change English/Spanish or startup in Preferences. Quit manager from the tray to stop it for this login.

Uninstall from Installed apps. Startup registration is removed; account files and preferences remain. The installer is not digitally signed with a distribution certificate, so Windows may show an unknown-publisher warning. Follow your organization's software policy.

## Mac installation and acceptance checklist

Requires macOS 13 or later (as declared by the bundled runtime).

1. Choose the PKG matching your processor and run it. It installs to `/Applications`; macOS will request installer authorization. These are development packages without Apple distribution signing/notarization. If blocked, explicit approval in macOS Privacy & Security may be required.
2. Confirm the app is in the menu bar with no Dock icon. If it did not start immediately, open `/Applications/Codex Account Manager.app` once.
3. Open Preferences: English should be the initial language and Start at login enabled. Select Español, quit from the menu bar and reopen; confirm Spanish persists. Switch back to English.
4. Open both signed-in profiles. Switch Work → Personal → Work from the attached toolbar. Verify the account identity in each window, then click and type in each composer without sending a message.
5. Move and minimize Codex; verify the toolbar follows/hides and does not appear over another active application.
6. Close the manager; confirm the menu bar item remains. Log out and back in when convenient; confirm the app starts quietly with no Dock icon and detects Codex when opened afterward.
7. Disable Start at login and confirm `~/Library/LaunchAgents/local.codex-account-manager.plist` is removed. Enable it again and confirm it returns.

To remove on Mac: disable Start at login in Preferences, quit from the menu bar and remove the app from Applications. User profile data is preserved.

Mac packages have been built and structurally inspected on Windows. Native macOS installation, signature acceptance, login startup and authenticated switching require the above Mac test; they are not yet certified as passing.

## Compatibility

Supports Codex Desktop, including the unified Codex package whose window is named ChatGPT. The separate consumer ChatGPT Desktop app does not expose this Codex profile mechanism and is not supported. This app follows Codex visually with an independent toolbar; it does not inject code into the official app. Both account processes remain independent. Desktop profile overrides should be rechecked after major Codex updates.

## Automatic GitHub updates

The installed app checks `https://github.com/NicolasPecoy/CodexAccountManager` 30 seconds after startup and every six hours. Preferences also has Automatic updates and Check for updates controls, translated in English and Spanish. Only stable releases with a newer three-part version are eligible. Prereleases and drafts are ignored. The app downloads the matching installer, verifies its exact size and SHA-256 against the release's SHA256SUMS.txt, and only then starts installation. Downloads never contain account files or credentials. Updates restart the manager and leave Codex processes open.

Windows updates run silently in the existing per-user installation folder. Mac updates start the system installer through a macOS administrator authorization prompt; that OS approval cannot be made silent by this user-level app. If authorization is canceled, open the installed manager again. Never change macOS security settings to make unattended installation possible.

At preparation time the public GitHub release endpoint returned 404. The repository must be publicly readable and have a published stable release before recipients can update without GitHub credentials. No private token is embedded in the app. The Windows upgrade pipeline was tested using a controlled release response and a real 1.1.0 → 1.1.1 installer upgrade; a live download from a published release remains unverified.

To publish future updates, change package.json/package-lock.json version together, update RELEASE_NOTES.md, commit the source, and push the matching `vX.Y.Z` tag. `.github/workflows/release.yml` builds the three installers, runs the release checks and creates checksums. It uploads all four assets to a draft, then automatically publishes the stable release after the uploads succeed. A failed run leaves the release unpublished and can retry an existing draft. Published versions are not overwritten; use a new version tag for subsequent changes. The updater ignores newer releases whose matching installer or checksum is missing. The release workflow has been prepared locally; its first tagged run remains pending.
