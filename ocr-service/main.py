"""F24: assemble the private OCR-only service; no database or scoring access."""

import asyncio
import os

from fastapi import FastAPI

from config import OcrSettings
from routes.health_route import router as health_router
from routes.ocr_route import router as ocr_router

# Bound CPU threads per subprocess (deployment may explicitly lower this).
os.environ.setdefault("OMP_THREAD_LIMIT", "1")


def create_app(settings: OcrSettings | None = None) -> FastAPI:
    settings = settings or OcrSettings.from_env()
    app = FastAPI(
        title="TrueLabel F24 OCR", docs_url=None, redoc_url=None, openapi_url=None
    )
    app.state.settings = settings
    app.state.ocr_slots = asyncio.Semaphore(settings.max_concurrent_requests)
    app.include_router(health_router)
    app.include_router(ocr_router)
    return app


app = create_app()
