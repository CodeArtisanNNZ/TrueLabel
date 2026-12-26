"""F24: thin authenticated OCR HTTP endpoint; delegates processing to services."""

import asyncio
import logging

from fastapi import APIRouter, HTTPException, Request, Response
from starlette.concurrency import run_in_threadpool

from config import OcrSettings
from models.ocr_response import OcrResponse
from routes.security import require_service_token
from routes.upload_reader import read_upload
from services.errors import (
    ImageLimitExceeded,
    InvalidImage,
    OcrFailure,
    OcrTimeout,
    OcrUnavailable,
    UnsupportedImageFormat,
)
from services.ocr_pipeline import process_image

router = APIRouter()
logger = logging.getLogger(__name__)

# Deliberate domain-to-HTTP mapping; no exception text, image, or OCR text in errors.
ERROR_RESPONSES = {
    InvalidImage: (400, "The image is empty or corrupted"),
    UnsupportedImageFormat: (415, "Only JPEG and PNG images are supported"),
    ImageLimitExceeded: (413, "The image exceeds the allowed size or dimensions"),
    OcrTimeout: (504, "Text extraction timed out"),
    OcrUnavailable: (503, "OCR is unavailable"),
    OcrFailure: (422, "Text extraction failed"),
}


@router.post("/ocr", response_model=OcrResponse)
async def extract(request: Request, response: Response) -> OcrResponse:
    settings: OcrSettings = request.app.state.settings
    require_service_token(request, settings.token)
    response.headers["Cache-Control"] = "no-store"
    slots: asyncio.Semaphore = request.app.state.ocr_slots
    if slots.locked():
        raise HTTPException(429, "OCR is busy; try again", headers={"Retry-After": "2"})
    async with slots:
        raw = await read_upload(request, settings.max_image_bytes)
        try:
            # Native OCR is CPU-intensive and must not block the async server loop.
            return await run_in_threadpool(process_image, raw, settings)
        except tuple(ERROR_RESPONSES) as exc:
            status, message = ERROR_RESPONSES[type(exc)]
            raise HTTPException(status, message) from exc
        except Exception as exc:
            # Internal exception details may contain native paths or label data.
            logger.error("OCR processing failed (%s)", type(exc).__name__)
            raise HTTPException(500, "Text extraction failed") from exc
