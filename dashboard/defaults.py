from __future__ import annotations

from dashboard.models import DashboardConfig


def build_default_config() -> DashboardConfig:
    return DashboardConfig.model_validate(
        {
            "version": 1,
            "runtime": {
                "enabled": True,
                "error_endpoint": "http://127.0.0.1:4778/api/runtime-errors",
            },
            "assets": [
                {
                    "id": "fluid-tabbar",
                    "label": "Fluid Tabbar",
                    "file": "tabbar.css",
                    "type": "stylesheet",
                    "enabled": True,
                    "description": "Collapsible tab bar CSS mod.",
                },
                {
                    "id": "sidebar-folder",
                    "label": "Sidebar Folders",
                    "file": "sidebar-folder.js",
                    "type": "script",
                    "enabled": True,
                    "description": "Groups sidebar panels into configurable folders.",
                },
                {
                    "id": "statusbar-folder",
                    "label": "Status Bar Folders",
                    "file": "statusbar-folder.js",
                    "type": "script",
                    "enabled": True,
                    "description": "Groups status bar items into configurable folders.",
                },
                {
                    "id": "tidal-statusbar",
                    "label": "TIDAL Status Bar",
                    "file": "tidal-statusbar.js",
                    "type": "script",
                    "enabled": True,
                    "description": "Playback widget for the TIDAL web player.",
                },
                {
                    "id": "discord-statusbar",
                    "label": "Discord Status Bar",
                    "file": "discord-statusbar.js",
                    "type": "script",
                    "enabled": True,
                    "description": "Voice status and quick switcher widget for Discord.",
                },
            ],
            "mods": {
                "sidebar_folder": {
                    "enabled": True,
                    "start_delay_ms": 1000,
                    "folders": [
                        {
                            "id": "ai-tools",
                            "name": "AI Tools",
                            "icon": "✨",
                            "pattern": "AI Studio|gemini|ChatGPT|Claude|kimi|z.ai|deepseek|T3 Chat|aistudio|chatgpt|claude|t3\\.chat",
                            "flags": "i",
                            "default_folded": False,
                        },
                        {
                            "id": "social",
                            "name": "Social",
                            "icon": "💬",
                            "pattern": "twitter|x\\.com|bluesky|bsky|farcaster|warpcast|mastodon",
                            "flags": "i",
                            "default_folded": False,
                        },
                        {
                            "id": "dev-tools",
                            "name": "Dev Tools",
                            "icon": "🌐",
                            "pattern": "replit|localhost|pushbullet|github|gitlab|codepen",
                            "flags": "i",
                            "default_folded": False,
                        },
                        {
                            "id": "vivaldi",
                            "name": "Vivaldi",
                            "icon": "https://vivaldi.com/wp-content/themes/vivaldicom-theme/img/press/icons/vivaldi_icon.png",
                            "pattern": "Downloads|History|Notes|Translate|Feeds|Windows and Tabs|Reading List|Sessions|Bookmarks",
                            "flags": "i",
                            "default_folded": False,
                        },
                    ],
                },
                "statusbar_folder": {
                    "enabled": True,
                    "start_delay_ms": 1000,
                    "folders": [
                        {
                            "id": "system",
                            "name": "System",
                            "icon": "https://cdn.jsdelivr.net/npm/feather-icons@4.29.0/dist/icons/folder.svg",
                            "pattern": "Break Mode|Sync not connected|Mail|Calendar Status",
                            "flags": "i",
                            "default_folded": True,
                            "placement": "after-settings",
                        },
                        {
                            "id": "discord",
                            "name": "Discord",
                            "icon": "https://cdn.jsdelivr.net/npm/feather-icons@4.29.0/dist/icons/message-circle.svg",
                            "pattern": "discord-statusbar-wrapper",
                            "flags": "i",
                            "default_folded": True,
                            "placement": "after-folder:system",
                        },
                        {
                            "id": "extensions",
                            "name": "Extensions",
                            "icon": "🧩",
                            "pattern": "toolbar-extensions|ExtensionIcon|extensionId",
                            "flags": "i",
                            "default_folded": True,
                            "placement": "after-last-matched",
                        },
                        {
                            "id": "tools",
                            "name": "Tools",
                            "icon": "https://cdn.jsdelivr.net/npm/feather-icons@4.29.0/dist/icons/file.svg",
                            "pattern": "Capture Page|Page tiling|Page Actions|Reset Zoom|Clock",
                            "flags": "i",
                            "default_folded": True,
                            "placement": "after-last-matched",
                        },
                        {
                            "id": "music",
                            "name": "Music",
                            "icon": "https://cdn.jsdelivr.net/npm/feather-icons@4.29.0/dist/icons/music.svg",
                            "pattern": "tidal-statusbar-wrapper",
                            "flags": "i",
                            "default_folded": True,
                            "placement": "after-last-matched",
                        },
                    ],
                },
                "discord_statusbar": {
                    "enabled": True,
                    "start_delay_ms": 2000,
                    "update_interval_ms": 2000,
                },
                "tidal_statusbar": {
                    "enabled": True,
                    "start_delay_ms": 2000,
                    "update_interval_ms": 1000,
                    "max_title_length": 40,
                    "min_spinner_duration_ms": 800,
                },
            },
        }
    )
