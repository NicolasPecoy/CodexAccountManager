"""Compatibility entry point. The interface now runs in Electron on Windows/macOS."""
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def command(profile):
    if profile not in ("work", "personal"):
        raise ValueError("Perfil inválido")
    return ["powershell.exe", "-NoProfile", "-NonInteractive", "-File", str(ROOT / "launch.ps1"), "-Profile", profile]


def launch(profile, runner=subprocess.run):
    return runner(command(profile), capture_output=True, text=True, timeout=60,
                  creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))


def main():
    if sys.platform not in ("win32", "darwin"):
        raise SystemExit("Esta aplicación requiere Windows o macOS.")
    executable = ROOT / "dist" / "Codex Account Manager-win32-x64" / "CodexAccountManager.exe"
    if sys.platform == "win32" and executable.exists():
        subprocess.Popen([str(executable)], cwd=ROOT)
        return
    node = shutil.which("node")
    cli = ROOT / "node_modules" / "electron" / "cli.js"
    if not node or not cli.exists():
        raise SystemExit("Ejecutá el paquete de dist o instalá Node.js y ejecutá npm ci y npm start.")
    env = {k: v for k, v in os.environ.items() if k != "ELECTRON_RUN_AS_NODE"}
    raise SystemExit(subprocess.call([node, str(cli), str(ROOT)], cwd=ROOT, env=env))


if __name__ == "__main__":
    main()
