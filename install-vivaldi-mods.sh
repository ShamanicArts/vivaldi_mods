#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_PATH="/opt/vivaldi-snapshot/resources/vivaldi"
PROMPT=1
CONFIG_JSON="$SCRIPT_DIR/vivaldi-mod-config.json"
WINDOW_HTML_NAME="window.html"
UNSUPPORTED_FILES=("mod-runtime.js" "mod-config.js")

usage() {
  cat <<'EOF'
Usage: install-vivaldi-mods.sh [--no-prompt] [--target-path <path>]

Copies the configured Vivaldi mods into the chosen resources directory and
patches the ORIGINAL Vivaldi window.html backup instead of overwriting browser
chrome with a custom runtime layer.

Options:
  --no-prompt            Do not wait for Enter before exiting
  --target-path <path>   Target resources/vivaldi directory
  --help                 Show this help
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --no-prompt|--yes)
      PROMPT=0
      shift
      ;;
    --target-path)
      TARGET_PATH="$2"
      shift 2
      ;;
    --help|-h)
      usage
      exit 0
      ;;
    *)
      echo "Unknown argument: $1" >&2
      usage >&2
      exit 1
      ;;
  esac
done

finish() {
  if [[ "$PROMPT" -eq 1 ]]; then
    read -r -p "Press Enter to exit"
  fi
}
trap finish EXIT

WINDOW_HTML="$TARGET_PATH/$WINDOW_HTML_NAME"
BACKUP_FILE="$TARGET_PATH/$WINDOW_HTML_NAME.backup"

echo "================================================"
echo "Vivaldi Mods Installer"
echo "================================================"
echo ""
echo "Source repo: $SCRIPT_DIR"
echo "Target path: $TARGET_PATH"
echo ""

if [[ ! -d "$TARGET_PATH" ]]; then
  echo "ERROR: target directory not found: $TARGET_PATH" >&2
  exit 1
fi

for required in "sidebar-folder.js" "statusbar-folder.js" "discord-statusbar.js" "tidal-statusbar.js" "tabbar.css"; do
  if [[ ! -f "$SCRIPT_DIR/$required" ]]; then
    echo "ERROR: required source file missing: $SCRIPT_DIR/$required" >&2
    exit 1
  fi
done

if [[ -f "$WINDOW_HTML" && ! -f "$BACKUP_FILE" ]]; then
  echo "Creating backup of target window.html..."
  cp "$WINDOW_HTML" "$BACKUP_FILE"
  echo "Backup created: $BACKUP_FILE"
  echo ""
fi

if [[ ! -f "$BACKUP_FILE" ]]; then
  echo "ERROR: original window.html backup not found: $BACKUP_FILE" >&2
  echo "Refusing to patch browser chrome without a clean backup base." >&2
  exit 1
fi

mapfile -t ENABLED_ASSETS < <(python3 - "$CONFIG_JSON" <<'PY'
import json
import sys
from pathlib import Path

config_path = Path(sys.argv[1])
default_assets = [
    {"id": "fluid-tabbar", "file": "tabbar.css", "type": "stylesheet", "enabled": True},
    {"id": "sidebar-folder", "file": "sidebar-folder.js", "type": "script", "enabled": True},
    {"id": "statusbar-folder", "file": "statusbar-folder.js", "type": "script", "enabled": True},
    {"id": "tidal-statusbar", "file": "tidal-statusbar.js", "type": "script", "enabled": True},
    {"id": "discord-statusbar", "file": "discord-statusbar.js", "type": "script", "enabled": True},
]

raw = {}
if config_path.exists():
    raw = json.loads(config_path.read_text())
assets = raw.get("assets") or default_assets
mods = raw.get("mods") or {}
unsupported = {"mod-runtime.js", "mod-config.js"}
mod_switches = {
    "sidebar-folder": mods.get("sidebar_folder", {}).get("enabled", True),
    "statusbar-folder": mods.get("statusbar_folder", {}).get("enabled", True),
    "discord-statusbar": mods.get("discord_statusbar", {}).get("enabled", True),
    "tidal-statusbar": mods.get("tidal_statusbar", {}).get("enabled", True),
}
for asset in assets:
    if not asset.get("enabled", True):
        continue
    if asset.get("file") in unsupported:
        continue
    if asset.get("id") in mod_switches and not mod_switches[asset.get("id")]:
        continue
    print(json.dumps({"file": asset["file"], "type": asset["type"]}))
PY
)

if [[ ${#ENABLED_ASSETS[@]} -eq 0 ]]; then
  echo "ERROR: no enabled assets resolved from config" >&2
  exit 1
fi

echo "Installing enabled asset files..."
for asset_json in "${ENABLED_ASSETS[@]}"; do
  file_name="$(python3 - <<'PY' "$asset_json"
import json, sys
print(json.loads(sys.argv[1])["file"])
PY
)"
  source_path="$SCRIPT_DIR/$file_name"
  if [[ ! -f "$source_path" ]]; then
    echo "ERROR: configured asset missing from repo: $source_path" >&2
    exit 1
  fi
  echo "Copying $file_name"
  cp "$source_path" "$TARGET_PATH/$file_name"
done

# Remove deprecated generated runtime files if they are hanging around from the broken architecture
for deprecated in "${UNSUPPORTED_FILES[@]}"; do
  rm -f "$TARGET_PATH/$deprecated"
done

python3 - "$CONFIG_JSON" "$BACKUP_FILE" "$WINDOW_HTML" <<'PY'
import json
import sys
from pathlib import Path

config_path = Path(sys.argv[1])
backup_path = Path(sys.argv[2])
output_path = Path(sys.argv[3])

default_assets = [
    {"id": "fluid-tabbar", "file": "tabbar.css", "type": "stylesheet", "enabled": True},
    {"id": "sidebar-folder", "file": "sidebar-folder.js", "type": "script", "enabled": True},
    {"id": "statusbar-folder", "file": "statusbar-folder.js", "type": "script", "enabled": True},
    {"id": "tidal-statusbar", "file": "tidal-statusbar.js", "type": "script", "enabled": True},
    {"id": "discord-statusbar", "file": "discord-statusbar.js", "type": "script", "enabled": True},
]

raw = {}
if config_path.exists():
    raw = json.loads(config_path.read_text())
assets = raw.get("assets") or default_assets
mods = raw.get("mods") or {}
mod_switches = {
    "sidebar-folder": mods.get("sidebar_folder", {}).get("enabled", True),
    "statusbar-folder": mods.get("statusbar_folder", {}).get("enabled", True),
    "discord-statusbar": mods.get("discord_statusbar", {}).get("enabled", True),
    "tidal-statusbar": mods.get("tidal_statusbar", {}).get("enabled", True),
}

resolved = []
for asset in assets:
    if not asset.get("enabled", True):
        continue
    if asset.get("file") in {"mod-runtime.js", "mod-config.js"}:
        continue
    if asset.get("id") in mod_switches and not mod_switches[asset.get("id")]:
        continue
    resolved.append(asset)

base_html = backup_path.read_text()
styles = "\n".join(f'  <link rel="stylesheet" href="{asset["file"]}" />' for asset in resolved if asset["type"] == "stylesheet")
scripts = "\n".join(f'  <script src="{asset["file"]}"></script>' for asset in resolved if asset["type"] == "script")
patched = base_html
if styles:
    patched = patched.replace("</head>", styles + "\n</head>", 1)
if scripts:
    patched = patched.replace("</body>", scripts + "\n</body>", 1)
output_path.write_text(patched)
PY

echo ""
echo "Installation complete. Restart Vivaldi completely to pick up changes."
