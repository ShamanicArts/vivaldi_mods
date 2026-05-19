# Vivaldi Mods Dashboard

Local FastAPI dashboard for managing the `vivaldi_mods` repo config, source scripts, install workflow, and service lifecycle.

## Run manually

```bash
cd /mnt/data/Dev/vivaldi_mods
uv sync
uv run uvicorn dashboard.main:app --host 127.0.0.1 --port 4778
```

Open:

- http://127.0.0.1:4778/

## Install to Vivaldi

The live Vivaldi resources directory is root-owned, so the dashboard uses a graphical sudo prompt when available.

Current behavior:

- the **Install to Vivaldi** button tries `sudo -A` with a `zenity` askpass prompt
- if that GUI auth path is not available, the dashboard falls back to a manual command
- the installer patches the **original `window.html.backup`** instead of relying on a generated browser-chrome runtime layer

Manual fallback:

```bash
sudo bash /mnt/data/Dev/vivaldi_mods/install-vivaldi-mods.sh --no-prompt
```

## Systemd user service

Committed unit template:

- `dashboard/systemd/vivaldi-mods-dashboard.service`

Installed user unit:

- `~/.config/systemd/user/vivaldi-mods-dashboard.service`

Display env file used by the service for graphical auth prompts:

- `~/.config/vivaldi-mods-dashboard.env`

## What it manages

- `vivaldi-mod-config.json` as the dashboard source of truth
- the existing standalone Vivaldi mod scripts by rewriting their config blocks
- install order and enable/disable state
- sidebar/statusbar folder definitions
- widget polling settings
- audit output and server logs
