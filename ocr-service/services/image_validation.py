"""F24: inspect/validate real encoded image contents before decoding pixels."""

from io import BytesIO

from PIL import Image, UnidentifiedImageError

from config import MAX_IMAGE_AXIS, OcrSettings
from services.errors import ImageLimitExceeded, InvalidImage, UnsupportedImageFormat

PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
JPEG_SIGNATURE = b"\xff\xd8\xff"


def identify_format(raw: bytes) -> str:
    if raw.startswith(PNG_SIGNATURE):
        return "PNG"
    if raw.startswith(JPEG_SIGNATURE):
        return "JPEG"
    raise UnsupportedImageFormat()


def validate_dimensions(width: int, height: int, max_pixels: int) -> None:
    if width <= 0 or height <= 0:
        raise InvalidImage()
    if width > MAX_IMAGE_AXIS or height > MAX_IMAGE_AXIS or width * height > max_pixels:
        raise ImageLimitExceeded()


def validate_and_decode(raw: bytes, settings: OcrSettings) -> Image.Image:
    """Return an owned decoded PIL image; caller must close it when finished."""
    if not raw:
        raise InvalidImage()
    if len(raw) > settings.max_image_bytes:
        raise ImageLimitExceeded()
    expected_format = identify_format(raw)
    try:
        # Read metadata and verify the compressed stream before loading pixels.
        with Image.open(BytesIO(raw), formats=[expected_format]) as encoded:
            if (
                encoded.format != expected_format
                or getattr(encoded, "n_frames", 1) != 1
            ):
                raise InvalidImage()
            validate_dimensions(*encoded.size, settings.max_pixels)
            encoded.verify()
        # verify() invalidates the decoder, so reopen and force a full decode.
        with Image.open(BytesIO(raw), formats=[expected_format]) as decoded:
            validate_dimensions(*decoded.size, settings.max_pixels)
            decoded.load()
            return decoded.copy()
    except Image.DecompressionBombError as exc:
        raise ImageLimitExceeded() from exc
    except (UnidentifiedImageError, OSError, ValueError, SyntaxError) as exc:
        raise InvalidImage() from exc
