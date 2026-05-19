from __future__ import annotations

import json
import logging
from logging.handlers import RotatingFileHandler
from typing import Any

from fastapi import FastAPI, Request
from pydantic import ValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from dashboard.models import DashboardConfig, InstallRequest
from dashboard.paths import DASHBOARD_LOG_PATH, STATIC_DIR, TEMPLATES_DIR
from dashboard.services import (
    collect_audit,
    dashboard_status,
    ensure_runtime_dirs,
    install_result,
    load_config,
    load_logs,
    record_runtime_error,
    render_window_preview,
    save_config,
)


def configure_logging() -> None:
    ensure_runtime_dirs()
    root = logging.getLogger()
    if root.handlers:
        return
    root.setLevel(logging.INFO)
    formatter = logging.Formatter("%(asctime)s [%(levelname)s] %(name)s: %(message)s")

    file_handler = RotatingFileHandler(DASHBOARD_LOG_PATH, maxBytes=1_000_000, backupCount=3)
    file_handler.setFormatter(formatter)
    root.addHandler(file_handler)

    stream_handler = logging.StreamHandler()
    stream_handler.setFormatter(formatter)
    root.addHandler(stream_handler)


configure_logging()

app = FastAPI(title="Vivaldi Mods Dashboard", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
templates = Jinja2Templates(directory=str(TEMPLATES_DIR))
logger = logging.getLogger(__name__)


@app.on_event("startup")
def startup() -> None:
    config = load_config()
    logger.info("Dashboard startup complete with %s configured assets.", len(config.assets))


@app.get("/", response_class=HTMLResponse)
def index(request: Request) -> HTMLResponse:
    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={"title": "Vivaldi Mods Dashboard"},
    )


@app.get("/api/status")
def api_status() -> JSONResponse:
    return JSONResponse(dashboard_status())


@app.get("/api/config")
def api_config() -> JSONResponse:
    return JSONResponse(load_config().model_dump(mode="json"))


@app.put("/api/config")
async def api_save_config(request: Request) -> JSONResponse:
    payload: dict[str, Any] = await request.json()
    try:
        config = DashboardConfig.model_validate(payload)
    except ValidationError as error:
        return JSONResponse({"ok": False, "errors": error.errors()}, status_code=422)
    save_config(config)
    return JSONResponse({"ok": True, "config": config.model_dump(mode="json")})


@app.post("/api/install")
def api_install(body: InstallRequest) -> JSONResponse:
    return JSONResponse(install_result(body.target_path))


@app.get("/api/audit")
def api_audit() -> JSONResponse:
    return JSONResponse(collect_audit())


@app.get("/api/logs")
def api_logs() -> JSONResponse:
    return JSONResponse(load_logs())


@app.post("/api/runtime-errors")
async def api_runtime_errors(request: Request) -> JSONResponse:
    try:
        payload = await request.json()
    except json.JSONDecodeError:
        payload = {"source": "unknown", "message": "Invalid JSON runtime error payload."}
    entry = record_runtime_error(payload)
    return JSONResponse({"ok": True, "entry": entry})


@app.get("/api/window-preview", response_class=PlainTextResponse)
def api_window_preview() -> PlainTextResponse:
    return PlainTextResponse(render_window_preview(load_config()))
