Windows packaging now explicitly disables Electron Builder publishing. This fixes tagged GitHub Actions builds failing with a missing GH_TOKEN; the final release job alone uploads and publishes installers.

A GitHub Pages landing page introduces the app, shows real interface screenshots, links to the latest published installers, and explains Windows and Mac setup in English and Spanish.

Account switching now recovers hidden, minimized, and off-screen Codex windows while preserving both account processes and independent input queues.

- Start quietly at login and keep the switcher available from the Windows tray or macOS menu bar, without a taskbar or Dock icon.
- Automatically check this repository for newer stable releases, verify installer checksums, and install updates. Windows updates run silently; macOS may require installer authorization.
- English is the default; the UI supports English and Spanish.
- Self-contained installers include Electron and the manager files. Official Codex Desktop and your own sign-in remain separate prerequisites.

Download the installer matching your computer: Windows x64, Mac Apple Silicon, or Mac Intel. `SHA256SUMS.txt` covers all three installers.

Validation: 33 automated tests, 21 UI checks, 33 live Windows switching checks, installation/startup/uninstall/reinstall checks, and an actual Windows 1.1.0 to 1.1.1 upgrade passed. Login startup was tested without rebooting. Mac packages were structurally inspected; native Mac installation and account switching are pending user testing. Mac requires macOS 13 or later. These development installers are not distribution-signed or notarized.

Supports Codex Desktop, including the unified app named ChatGPT. The separate consumer ChatGPT app does not expose this profile mechanism.
