from __future__ import annotations

import json
import logging
import os
import re
import shutil
import subprocess
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from dashboard.defaults import build_default_config
from dashboard.models import DashboardConfig, JsonDict
from dashboard.paths import (
    ASKPASS_SCRIPT_PATH,
    AUDIT_MD_PATH,
    CONFIG_JSON_PATH,
    DASHBOARD_LOG_PATH,
    DEFAULT_VIVALDI_BACKUP_PATH,
    DEFAULT_VIVALDI_TARGET,
    DEFAULT_VIVALDI_WINDOW_PATH,
    INSTALL_SH_PATH,
    REPO_ROOT,
    RUNTIME_DIR,
    RUNTIME_ERROR_LOG_PATH,
    WINDOW_HTML_PATH,
)

logger = logging.getLogger(__name__)

UNSUPPORTED_LIVE_ASSET_FILES = {"mod-runtime.js", "mod-config.js"}
TEMPLATE_FILES = {
    "sidebar-folder.js",
    "statusbar-folder.js",
    "discord-statusbar.js",
    "tidal-statusbar.js",
    "window.html",
    "install-vivaldi-mods.ps1",
}


def ensure_runtime_dirs() -> None:
    RUNTIME_DIR.mkdir(parents=True, exist_ok=True)


def now_iso() -> str:
    return datetime.now(UTC).isoformat()


def deep_merge(defaults: Any, overrides: Any) -> Any:
    if isinstance(defaults, dict) and isinstance(overrides, dict):
        return {key: deep_merge(defaults.get(key), overrides.get(key)) for key in defaults.keys() | overrides.keys()}
    if isinstance(defaults, list):
        return overrides if isinstance(overrides, list) else defaults
    return defaults if overrides is None else overrides


def default_config() -> DashboardConfig:
    return build_default_config()


def load_template(filename: str) -> str:
    if filename not in TEMPLATE_FILES:
        raise ValueError(f"Unsupported template request: {filename}")
    proc = subprocess.run(
        ["git", "show", f"HEAD:{filename}"],
        cwd=REPO_ROOT,
        capture_output=True,
        text=True,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"Unable to load git template for {filename}: {proc.stderr.strip()}")
    return proc.stdout


def normalize_assets(raw_assets: list[dict[str, Any]] | None, default_assets: list[dict[str, Any]]) -> list[dict[str, Any]]:
    raw_assets = raw_assets or []
    normalized: list[dict[str, Any]] = []
    seen_default_ids: set[str] = set()
    default_by_id = {asset["id"]: asset for asset in default_assets}

    for asset in raw_assets:
        if not isinstance(asset, dict):
            continue
        file_name = asset.get("file")
        asset_id = asset.get("id")
        if file_name in UNSUPPORTED_LIVE_ASSET_FILES or asset_id in {"mod-runtime", "mod-config"}:
            continue

        if asset_id in default_by_id:
            merged = {**default_by_id[asset_id], **asset}
            normalized.append(merged)
            seen_default_ids.add(asset_id)
        else:
            normalized.append(asset)

    for asset in default_assets:
        if asset["id"] not in seen_default_ids and not any(existing.get("id") == asset["id"] for existing in normalized):
            normalized.append(asset)

    return normalized


def normalize_config_dict(raw: dict[str, Any] | None) -> dict[str, Any]:
    raw = raw or {}
    defaults = default_config().model_dump(mode="json")
    merged = deep_merge(defaults, raw)
    merged["assets"] = normalize_assets(raw.get("assets"), defaults["assets"])
    return merged


def load_config() -> DashboardConfig:
    if not CONFIG_JSON_PATH.exists():
        config = default_config()
        save_config(config)
        return config

    raw = json.loads(CONFIG_JSON_PATH.read_text())
    normalized = normalize_config_dict(raw)
    config = DashboardConfig.model_validate(normalized)

    if normalized != raw:
        CONFIG_JSON_PATH.write_text(json.dumps(normalized, indent=2) + "\n")

    sync_source_files(config)
    if not AUDIT_MD_PATH.exists():
        write_audit_markdown(config)
    return config


def save_config(config: DashboardConfig) -> DashboardConfig:
    ensure_runtime_dirs()
    normalized = normalize_config_dict(config.model_dump(mode="json"))
    config = DashboardConfig.model_validate(normalized)
    CONFIG_JSON_PATH.write_text(json.dumps(normalized, indent=2) + "\n")
    sync_source_files(config)
    write_audit_markdown(config)
    logger.info("Config saved and source files synchronized to original-script format.")
    return config


def js_string(value: str) -> str:
    return json.dumps(value)


def build_folder_array(folders: list[Any]) -> str:
    enabled_folders = [folder for folder in folders if getattr(folder, "enabled", True)]
    chunks: list[str] = []
    for folder in enabled_folders:
        chunks.append(
            "{\n"
            f"name: {js_string(folder.name)},\n"
            f"icon: {js_string(folder.icon)},\n"
            f"pattern: new RegExp({js_string(folder.pattern)}, {js_string(folder.flags or 'i')})\n"
            "}"
        )
    return "[\n" + ",\n".join(chunks) + "\n]"


def replace_once(text: str, pattern: str, replacement: str, *, flags: int = 0) -> str:
    compiled = re.compile(pattern, flags)
    new_text, count = compiled.subn(lambda _match: replacement, text, count=1)
    if count != 1:
        raise RuntimeError(f"Expected one replacement for pattern: {pattern}")
    return new_text


def render_sidebar_script(config: DashboardConfig) -> str:
    text = load_template("sidebar-folder.js")
    text = replace_once(
        text,
        r"const FOLDERS = \[(?:.|\n)*?\n\];",
        f"const FOLDERS = {build_folder_array(config.mods.sidebar_folder.folders)};",
        flags=re.MULTILINE,
    )
    text = replace_once(
        text,
        r"\},\s*1000\);\s*$",
        f"}}, {config.mods.sidebar_folder.start_delay_ms});",
        flags=re.MULTILINE,
    )
    return text


def render_statusbar_script(config: DashboardConfig) -> str:
    text = load_template("statusbar-folder.js")
    text = replace_once(
        text,
        r"const FOLDERS = \[(?:.|\n)*?\n\];",
        f"const FOLDERS = {build_folder_array(config.mods.statusbar_folder.folders)};",
        flags=re.MULTILINE,
    )
    text = replace_once(
        text,
        r"\},\s*1000\);\s*$",
        f"}}, {config.mods.statusbar_folder.start_delay_ms});",
        flags=re.MULTILINE,
    )
    return text


def render_discord_script(config: DashboardConfig) -> str:
    text = load_template("discord-statusbar.js")
    text = replace_once(text, r"updateInterval:\s*\d+", f"updateInterval: {config.mods.discord_statusbar.update_interval_ms}")
    text = replace_once(
        text,
        r"\},\s*2000\);\s*$",
        f"}}, {config.mods.discord_statusbar.start_delay_ms});",
        flags=re.MULTILINE,
    )
    return text


def render_tidal_script(config: DashboardConfig) -> str:
    text = load_template("tidal-statusbar.js")
    text = replace_once(text, r"updateInterval:\s*\d+", f"updateInterval: {config.mods.tidal_statusbar.update_interval_ms}")
    text = replace_once(text, r"maxTitleLength:\s*\d+", f"maxTitleLength: {config.mods.tidal_statusbar.max_title_length}")
    text = replace_once(
        text,
        r"minSpinnerDuration:\s*\d+",
        f"minSpinnerDuration: {config.mods.tidal_statusbar.min_spinner_duration_ms}",
    )
    text = replace_once(
        text,
        r"\},\s*2000\);\s*$",
        f"}}, {config.mods.tidal_statusbar.start_delay_ms});",
        flags=re.MULTILINE,
    )
    return text


def sync_source_files(config: DashboardConfig) -> None:
    (REPO_ROOT / "sidebar-folder.js").write_text(render_sidebar_script(config))
    (REPO_ROOT / "statusbar-folder.js").write_text(render_statusbar_script(config))
    (REPO_ROOT / "discord-statusbar.js").write_text(render_discord_script(config))
    (REPO_ROOT / "tidal-statusbar.js").write_text(render_tidal_script(config))
    WINDOW_HTML_PATH.write_text(load_template("window.html"))


def mod_enabled_by_id(config: DashboardConfig, asset_id: str) -> bool:
    if asset_id == "sidebar-folder":
        return config.mods.sidebar_folder.enabled
    if asset_id == "statusbar-folder":
        return config.mods.statusbar_folder.enabled
    if asset_id == "discord-statusbar":
        return config.mods.discord_statusbar.enabled
    if asset_id == "tidal-statusbar":
        return config.mods.tidal_statusbar.enabled
    return True


def resolve_enabled_assets(config: DashboardConfig) -> list[Any]:
    assets: list[Any] = []
    for asset in config.assets:
        if asset.file in UNSUPPORTED_LIVE_ASSET_FILES:
            continue
        if not asset.enabled:
            continue
        if not mod_enabled_by_id(config, asset.id):
            continue
        assets.append(asset)
    return assets


def render_window_preview(config: DashboardConfig) -> str:
    enabled_assets = resolve_enabled_assets(config)
    stylesheet_tags = "\n".join(
        f'  <link rel="stylesheet" href="{asset.file}" />' for asset in enabled_assets if asset.type == "stylesheet"
    )
    script_tags = "\n".join(
        f'  <script src="{asset.file}"></script>' for asset in enabled_assets if asset.type == "script"
    )
    head_extra = f"\n{stylesheet_tags}" if stylesheet_tags else ""
    body_extra = f"\n{script_tags}" if script_tags else ""
    return f"""<!-- Preview only: installer patches the original Vivaldi window.html backup instead of overwriting browser chrome wholesale. -->
<!DOCTYPE html>
<html>
<head>
  <meta charset=\"UTF-8\" />
  <title>Vivaldi</title>
  <link rel=\"stylesheet\" href=\"style/common.css\" />
  <link rel=\"stylesheet\" href=\"chrome://vivaldi-data/css-mods/css\" />{head_extra}
</head>

<body>{body_extra}
</body>

</html>
"""


def dashboard_status(config: DashboardConfig | None = None) -> JsonDict:
    cfg = config or load_config()
    auth = graphical_auth_status()
    return {
        "repo_root": str(REPO_ROOT),
        "config_json_path": str(CONFIG_JSON_PATH),
        "config_js_path": "not used in live install",
        "window_html_path": str(WINDOW_HTML_PATH),
        "runtime_log_path": str(DASHBOARD_LOG_PATH),
        "runtime_error_log_path": str(RUNTIME_ERROR_LOG_PATH),
        "vivaldi_target_path": str(DEFAULT_VIVALDI_TARGET),
        "vivaldi_target_exists": DEFAULT_VIVALDI_TARGET.exists(),
        "vivaldi_target_writable": DEFAULT_VIVALDI_TARGET.exists() and DEFAULT_VIVALDI_TARGET.is_dir() and os_writable(DEFAULT_VIVALDI_TARGET),
        "vivaldi_window_exists": DEFAULT_VIVALDI_WINDOW_PATH.exists(),
        "vivaldi_backup_exists": DEFAULT_VIVALDI_BACKUP_PATH.exists(),
        "manual_install_command": f"sudo bash {INSTALL_SH_PATH} --no-prompt",
        "graphical_auth_available": auth["available"],
        "graphical_auth_mode": auth["mode"],
        "graphical_auth_message": auth["message"],
        "generated_files": {
            "config_json": CONFIG_JSON_PATH.exists(),
            "config_js": False,
            "window_html": WINDOW_HTML_PATH.exists(),
        },
        "asset_count": len(resolve_enabled_assets(cfg)),
    }


def os_writable(path: Path) -> bool:
    return os.access(path, os.W_OK)


def write_audit_markdown(config: DashboardConfig | None = None) -> None:
    audit = collect_audit(config)
    lines = [
        "# Vivaldi Mods Audit",
        "",
        f"Generated: {audit['generated_at']}",
        "",
        "## Key findings",
        "",
        "- Live install now uses the original browser `window.html` backup as the patch base.",
        "- The dashboard no longer injects `mod-runtime.js` or `mod-config.js` into Vivaldi chrome.",
        "- Sidebar/status bar/widget config is written back into the original mod source files.",
        "- The real Vivaldi install target is root-owned here, so unattended installs still require privilege.",
        "",
        "## Script audit",
        "",
    ]
    for item in audit["scripts"]:
        lines.extend(
            [
                f"### {item['file']}",
                "",
                f"- lines: {item['line_count']}",
                f"- querySelector calls: {item['query_selector_count']}",
                f"- querySelectorAll calls: {item['query_selector_all_count']}",
                f"- MutationObserver usage: {item['mutation_observer_count']}",
                f"- setTimeout usage: {item['set_timeout_count']}",
                "",
            ]
        )
    AUDIT_MD_PATH.write_text("\n".join(lines) + "\n")


def collect_audit(config: DashboardConfig | None = None) -> JsonDict:
    cfg = config or load_config()
    scripts: list[JsonDict] = []
    for filename in [
        "sidebar-folder.js",
        "statusbar-folder.js",
        "discord-statusbar.js",
        "tidal-statusbar.js",
    ]:
        path = REPO_ROOT / filename
        text = path.read_text() if path.exists() else ""
        scripts.append(
            {
                "file": filename,
                "line_count": len(text.splitlines()),
                "query_selector_count": len(re.findall(r"querySelector\(", text)),
                "query_selector_all_count": len(re.findall(r"querySelectorAll\(", text)),
                "mutation_observer_count": len(re.findall(r"MutationObserver", text)),
                "set_timeout_count": len(re.findall(r"setTimeout\(", text)),
            }
        )

    return {
        "generated_at": now_iso(),
        "scripts": scripts,
        "asset_order": [asset.model_dump(mode="json") for asset in resolve_enabled_assets(cfg)],
    }


def tail_file(path: Path, max_lines: int = 200) -> str:
    if not path.exists():
        return ""
    lines = path.read_text(errors="ignore").splitlines()
    return "\n".join(lines[-max_lines:])


def load_logs() -> JsonDict:
    return {
        "dashboard_log": tail_file(DASHBOARD_LOG_PATH),
        "runtime_errors": tail_file(RUNTIME_ERROR_LOG_PATH),
    }


def record_runtime_error(payload: JsonDict) -> JsonDict:
    ensure_runtime_dirs()
    entry = {
        "recorded_at": now_iso(),
        **payload,
    }
    with RUNTIME_ERROR_LOG_PATH.open("a") as handle:
        handle.write(json.dumps(entry) + "\n")
    logger.warning("Runtime error recorded from %s", entry.get("source", "unknown"))
    return entry


def graphical_auth_status() -> JsonDict:
    has_display = bool(os.environ.get("DISPLAY") or os.environ.get("WAYLAND_DISPLAY"))
    has_sudo = shutil.which("sudo") is not None
    has_zenity = shutil.which("zenity") is not None
    helper_exists = ASKPASS_SCRIPT_PATH.exists() and os.access(ASKPASS_SCRIPT_PATH, os.X_OK)
    available = has_display and has_sudo and has_zenity and helper_exists

    if available:
        return {
            "available": True,
            "mode": "sudo-askpass-zenity",
            "message": "Graphical sudo prompt available through zenity askpass.",
        }

    missing = []
    if not has_display:
        missing.append("display session")
    if not has_sudo:
        missing.append("sudo")
    if not has_zenity:
        missing.append("zenity")
    if not helper_exists:
        missing.append("askpass helper")
    return {
        "available": False,
        "mode": "manual-only",
        "message": "Missing: " + ", ".join(missing) if missing else "Graphical sudo prompt unavailable.",
    }


def installer_env_for_gui() -> dict[str, str]:
    env = os.environ.copy()
    env["SUDO_ASKPASS"] = str(ASKPASS_SCRIPT_PATH)
    env.setdefault("VIVALDI_MODS_ASKPASS_TITLE", "Vivaldi Mods Dashboard")
    env.setdefault(
        "VIVALDI_MODS_ASKPASS_TEXT",
        "Enter your sudo password to install the Vivaldi mods into the browser resources directory.",
    )
    return env


def run_installer(command: list[str], env: dict[str, str] | None = None) -> JsonDict:
    logger.info("Running installer: %s", " ".join(command))
    proc = subprocess.run(command, cwd=REPO_ROOT, capture_output=True, text=True, env=env)
    return {
        "ok": proc.returncode == 0,
        "returncode": proc.returncode,
        "stdout": proc.stdout,
        "stderr": proc.stderr,
    }


def install_result(target_path: str | None = None) -> JsonDict:
    target = Path(target_path).expanduser() if target_path else DEFAULT_VIVALDI_TARGET
    manual_command = f"sudo bash {INSTALL_SH_PATH} --no-prompt"
    target_writable = target.exists() and target.is_dir() and os_writable(target)

    if not target_writable:
        auth = graphical_auth_status()
        if auth["available"]:
            env = installer_env_for_gui()
            env["VIVALDI_MODS_ASKPASS_TEXT"] = f"Enter your sudo password to install the Vivaldi mods into\n{target}"
            result = run_installer(
                ["sudo", "-A", "bash", str(INSTALL_SH_PATH), "--no-prompt", "--target-path", str(target)],
                env=env,
            )
            result.update(
                {
                    "target_path": str(target),
                    "manual_install_command": manual_command,
                    "auth_mode": auth["mode"],
                    "prompt_expected": True,
                }
            )
            if not result["ok"]:
                stderr = (result.get("stderr") or "").lower()
                if "no password was provided" in stderr or "a password is required" in stderr:
                    result["reason"] = "authentication-cancelled"
                    result["message"] = "Authentication was cancelled before the install could run."
                elif "incorrect password" in stderr or "authentication failure" in stderr:
                    result["reason"] = "authentication-failed"
                    result["message"] = "Authentication failed."
                else:
                    result["reason"] = "install-failed"
                    result["message"] = result.get("stderr") or result.get("stdout") or "Install failed."
            return result

        return {
            "ok": False,
            "reason": "requires-sudo",
            "target_path": str(target),
            "message": "The install target is not writable and no graphical sudo prompt is available from the dashboard process.",
            "manual_install_command": manual_command,
            "auth_mode": auth["mode"],
            "prompt_expected": False,
        }

    result = run_installer(["bash", str(INSTALL_SH_PATH), "--no-prompt", "--target-path", str(target)])
    result.update(
        {
            "target_path": str(target),
            "manual_install_command": manual_command,
            "auth_mode": "direct",
            "prompt_expected": False,
        }
    )
    if not result["ok"]:
        result["reason"] = "install-failed"
        result["message"] = result.get("stderr") or result.get("stdout") or "Install failed."
    return result
