from __future__ import annotations

from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[1]
DASHBOARD_DIR = REPO_ROOT / "dashboard"
STATIC_DIR = DASHBOARD_DIR / "static"
TEMPLATES_DIR = DASHBOARD_DIR / "templates"
RUNTIME_DIR = DASHBOARD_DIR / "runtime"

CONFIG_JSON_PATH = REPO_ROOT / "vivaldi-mod-config.json"
CONFIG_JS_PATH = REPO_ROOT / "mod-config.js"
RUNTIME_JS_PATH = REPO_ROOT / "mod-runtime.js"
WINDOW_HTML_PATH = REPO_ROOT / "window.html"
AUDIT_MD_PATH = REPO_ROOT / "AUDIT.md"
INSTALL_SH_PATH = REPO_ROOT / "install-vivaldi-mods.sh"
INSTALL_PS1_PATH = REPO_ROOT / "install-vivaldi-mods.ps1"

DASHBOARD_LOG_PATH = RUNTIME_DIR / "dashboard.log"
RUNTIME_ERROR_LOG_PATH = RUNTIME_DIR / "runtime-errors.jsonl"
ASKPASS_SCRIPT_PATH = DASHBOARD_DIR / "askpass-zenity.sh"

DEFAULT_VIVALDI_TARGET = Path("/opt/vivaldi-snapshot/resources/vivaldi")
DEFAULT_VIVALDI_WINDOW_PATH = DEFAULT_VIVALDI_TARGET / "window.html"
DEFAULT_VIVALDI_BACKUP_PATH = DEFAULT_VIVALDI_TARGET / "window.html.backup"
