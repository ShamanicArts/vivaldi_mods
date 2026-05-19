from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


class DashboardModel(BaseModel):
    model_config = ConfigDict(extra="allow")


class AssetConfig(DashboardModel):
    id: str
    label: str
    file: str
    type: Literal["script", "stylesheet"]
    enabled: bool = True
    managed: bool = False
    description: str | None = None


class FolderConfig(DashboardModel):
    id: str
    name: str
    icon: str = "📁"
    pattern: str
    flags: str = "i"
    enabled: bool = True
    default_folded: bool = False
    placement: str | None = None


class SidebarFolderSettings(DashboardModel):
    enabled: bool = True
    start_delay_ms: int = 1000
    folders: list[FolderConfig] = Field(default_factory=list)


class StatusbarFolderSettings(DashboardModel):
    enabled: bool = True
    start_delay_ms: int = 1000
    folders: list[FolderConfig] = Field(default_factory=list)


class DiscordStatusbarSettings(DashboardModel):
    enabled: bool = True
    start_delay_ms: int = 2000
    update_interval_ms: int = 2000


class TidalStatusbarSettings(DashboardModel):
    enabled: bool = True
    start_delay_ms: int = 2000
    update_interval_ms: int = 1000
    max_title_length: int = 40
    min_spinner_duration_ms: int = 800


class ModSettings(DashboardModel):
    sidebar_folder: SidebarFolderSettings
    statusbar_folder: StatusbarFolderSettings
    discord_statusbar: DiscordStatusbarSettings
    tidal_statusbar: TidalStatusbarSettings


class RuntimeSettings(DashboardModel):
    enabled: bool = True
    error_endpoint: str = "http://127.0.0.1:4778/api/runtime-errors"


class DashboardConfig(DashboardModel):
    version: int = 1
    runtime: RuntimeSettings
    assets: list[AssetConfig] = Field(default_factory=list)
    mods: ModSettings


class InstallRequest(DashboardModel):
    target_path: str | None = None


JsonDict = dict[str, Any]
