#!/usr/bin/env bash
set -euo pipefail

TITLE="${VIVALDI_MODS_ASKPASS_TITLE:-Vivaldi Mods Dashboard}"
TEXT="${VIVALDI_MODS_ASKPASS_TEXT:-Enter your sudo password to install the Vivaldi mods bundle.}"

exec zenity \
  --password \
  --title="$TITLE" \
  --text="$TEXT" \
  --width=420
