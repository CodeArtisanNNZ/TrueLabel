"""F24: validated, server-side configuration for OCR resource limits."""

import os
import re
from dataclasses import dataclass, field

BYTES_PER_MIB = 1024 * 1024
DEFAULT_MAX_IMAGE_BYTES = 5 * BYTES_PER_MIB
DEFAULT_MAX_PIXELS = 20_000_000
MAX_IMAGE_AXIS = 10_000
MAX_PREPROCESSED_PIXELS = 4_000_000
MAX_PREPROCESSED_AXIS = 2500
MAX_LABEL_TEXT_LENGTH = 12_000
MULTIPART_OVERHEAD_BYTES = 64 * 1024
UPLOAD_TIMEOUT_SECONDS = 10


def bounded_env_int(name: str, default: int, minimum: int, maximum: int) -> int:
    """Fail explicitly at startup rather than silently accepting unsafe limits."""
    try:
        value = int(os.environ.get(name, str(default)))
    except ValueError as exc:
        raise ValueError(f"{name} must be an integer") from exc
    if not minimum <= value <= maximum:
        raise ValueError(f"{name} must be between {minimum} and {maximum}")
    return value


@dataclass(frozen=True)
class OcrSettings:
    token: str = field(default="", repr=False)
    language: str = "eng"
    max_image_bytes: int = DEFAULT_MAX_IMAGE_BYTES
    max_pixels: int = DEFAULT_MAX_PIXELS
    process_timeout_seconds: int = 8
    max_concurrent_requests: int = 2

    @classmethod
    def from_env(cls) -> "OcrSettings":
        language = os.environ.get("OCR_LANGUAGE", "eng")
        # Language codes are operator configuration, not user-supplied CLI options.
        if not re.fullmatch(r"[a-zA-Z0-9_]+(?:\+[a-zA-Z0-9_]+)*", language):
            raise ValueError("OCR_LANGUAGE must contain Tesseract language codes")
        return cls(
            token=os.environ.get("OCR_SERVICE_TOKEN", ""),
            language=language,
            max_image_bytes=bounded_env_int("OCR_MAX_FILE_SIZE_MB", 5, 1, 10)
            * BYTES_PER_MIB,
            max_pixels=bounded_env_int(
                "OCR_MAX_PIXELS", DEFAULT_MAX_PIXELS, 1, 25_000_000
            ),
            process_timeout_seconds=bounded_env_int(
                "OCR_PROCESS_TIMEOUT_SECONDS", 8, 1, 30
            ),
            max_concurrent_requests=bounded_env_int(
                "OCR_MAX_CONCURRENT_REQUESTS", 2, 1, 4
            ),
        )
