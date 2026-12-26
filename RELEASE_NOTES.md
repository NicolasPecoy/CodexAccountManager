## Windows account detection and toolbar fix

Version 1.1.3 restores account recognition and the attached switcher for the updated Windows Codex desktop app branded ChatGPT. The manager now ignores hidden helpers that share the main executable. macOS behavior is unchanged.

Verified on Windows with Codex 26.1218.6710.0 and two distinct signed-in accounts. The toolbar followed switches to Personal and back to Work. Both windows passed native input readiness checks. All 34 automated tests and 21 UI checks passed on Windows.

## Installation

Choose the Windows x64 installer, Mac Apple Silicon package, or Mac Intel package. Existing installations with automatic updates enabled check for updates at startup and every six hours. To update sooner, open Preferences and select Check for updates.

The installers include the manager and Electron. Install Codex Desktop separately and sign in with your own accounts. The standalone consumer ChatGPT app does not support this profile mechanism.

Mac requires macOS 13 or later. Native Mac installation and switching remain unverified. These installers are unsigned and have not been notarized. SHA256SUMS.txt covers all three installers.
