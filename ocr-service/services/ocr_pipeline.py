"""F24: orchestrate independent image, OCR, and confidence responsibilities."""

from config import OcrSettings
from models.ocr_response import OcrResponse
from services.confidence_calculation import calculate_confidence
from services.image_preprocessing import preprocess_image
from services.image_validation import validate_and_decode
from services.text_extraction import extract_text


def process_image(raw: bytes, settings: OcrSettings) -> OcrResponse:
    # All image handles close even on validation, preprocessing, or engine failures.
    with (
        validate_and_decode(raw, settings) as image,
        preprocess_image(image) as processed,
    ):
        words = extract_text(processed, settings)
    return OcrResponse(
        text=words.text,
        confidence=calculate_confidence(words.confidences),
    )
