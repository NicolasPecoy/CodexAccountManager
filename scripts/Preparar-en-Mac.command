#!/bin/sh
set -eu
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
# Cross-built archives need a local signature on macOS, especially Apple Silicon.
# This changes only this app bundle. It does not change Gatekeeper or quarantine.
/usr/bin/codesign --force --deep --sign - --entitlements "$HERE/entitlements.mac.plist" "$HERE/Codex Account Manager.app"
/usr/bin/codesign --verify --deep --strict "$HERE/Codex Account Manager.app"
/usr/bin/open "$HERE/Codex Account Manager.app"
