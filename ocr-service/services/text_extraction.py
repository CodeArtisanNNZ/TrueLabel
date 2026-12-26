"""F24: call Tesseract for text and word confidences; preserve line order."""

from collections.abc import Mapping, Sequence
from dataclasses import dataclass

import pytesseract
from PIL import Image

from config import MAX_LABEL_TEXT_LENGTH, OcrSettings
from services.errors import OcrFailure, OcrTimeout, OcrUnavailable

# PSM 6 assumes a uniform block of printed label text.
LABEL_PAGE_SEGMENTATION = "--psm 6"
LINE_ID_FIELDS = ("page_num", "block_num", "par_num", "line_num")


@dataclass(frozen=True)
class ExtractedWords:
    text: str
    confidences: tuple[object, ...]


def reconstruct_lines(data: Mapping[str, Sequence[object]]) -> ExtractedWords:
    """Join nonblank words by their Tesseract line identifiers (not guessed text)."""
    lines: list[str] = []
    current_words: list[str] = []
    confidences: list[object] = []
    previous_line = None
    try:
        words = data["text"]
        for index, candidate in enumerate(words):
            word = candidate.strip() if isinstance(candidate, str) else ""
            if not word:
                continue
            line_id = tuple(data[field][index] for field in LINE_ID_FIELDS)
            if current_words and line_id != previous_line:
                lines.append(" ".join(current_words))
                current_words = []
            current_words.append(word)
            scores = data.get("conf", ())
            confidences.append(scores[index] if index < len(scores) else None)
            previous_line = line_id
        if current_words:
            lines.append(" ".join(current_words))
    except (KeyError, IndexError, TypeError) as exc:
        raise OcrFailure() from exc
    text = "\n".join(lines)
    # A truncated label could hide an allergen. Fail rather than silently truncate.
    if len(text) > MAX_LABEL_TEXT_LENGTH:
        raise OcrFailure()
    return ExtractedWords(text, tuple(confidences))


def extract_text(image: Image.Image, settings: OcrSettings) -> ExtractedWords:
    try:
        data = pytesseract.image_to_data(
            image,
            lang=settings.language,
            config=LABEL_PAGE_SEGMENTATION,
            output_type=pytesseract.Output.DICT,
            timeout=settings.process_timeout_seconds,
        )
    except pytesseract.TesseractNotFoundError as exc:
        raise OcrUnavailable() from exc
    except pytesseract.TesseractError as exc:
        # Never return Tesseract stderr or any path to clients.
        raise OcrUnavailable() from exc
    except RuntimeError as exc:
        # pytesseract raises RuntimeError specifically when it terminates a timed-out process.
        if "timeout" in str(exc).casefold():
            raise OcrTimeout() from exc
        raise OcrFailure() from exc
    except (OSError, ValueError) as exc:
        raise OcrFailure() from exc
    return reconstruct_lines(data)
