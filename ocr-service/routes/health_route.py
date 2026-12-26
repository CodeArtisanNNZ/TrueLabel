"""F24: minimal liveness/readiness endpoint; no secret or label information."""

import shutil

from fastapi import APIRouter, HTTPException, Request

from config import OcrSettings

router = APIRouter()


@router.get("/health")
def health(request: Request) -> dict[str, str]:
    settings: OcrSettings = request.app.state.settings
    if not settings.token or not shutil.which("tesseract"):
        raise HTTPException(503, "OCR is unavailable")
    return {"status": "ok"}
