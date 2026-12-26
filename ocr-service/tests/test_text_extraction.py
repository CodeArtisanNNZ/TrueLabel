"""F24: line grouping, missing confidences, genuine OCR, and engine errors."""

from io import BytesIO

import pytest
import pytesseract
from PIL import Image

from services.errors import OcrFailure, OcrTimeout, OcrUnavailable
from services.text_extraction import extract_text, reconstruct_lines


def test_reconstruct_lines_preserves_words_and_order():
    data = {
        "text": ["", "Ingredients:", "Milk", "Sugar", "12g"],
        "page_num": [1] * 5,
        "block_num": [1] * 5,
        "par_num": [1] * 5,
        "line_num": [0, 1, 1, 2, 2],
        "conf": [-1, 92, 86, 76],
    }
    result = reconstruct_lines(data)
    assert result.text == "Ingredients: Milk\nSugar 12g"
    assert result.confidences == (92, 86, 76, None)


def test_empty_tesseract_words_are_not_fabricated():
    result = reconstruct_lines({"text": ["", " "]})
    assert result.text == ""
    assert result.confidences == ()


def test_invalid_engine_data_is_rejected():
    with pytest.raises(OcrFailure):
        reconstruct_lines({"text": ["milk"]})


def test_real_tesseract_reads_fixture(synthetic_label, settings):
    with Image.open(BytesIO(synthetic_label)) as image:
        result = extract_text(image, settings)
    assert "WHEAT" in result.text
    assert "MILK" in result.text
    assert "350" in result.text
    assert result.confidences


@pytest.mark.parametrize(
    "exception,error",
    [
        (RuntimeError("Tesseract process timeout"), OcrTimeout),
        (RuntimeError("engine crashed"), OcrFailure),
        (pytesseract.TesseractNotFoundError(), OcrUnavailable),
        (pytesseract.TesseractError(1, "private internal path"), OcrUnavailable),
    ],
)
def test_engine_failures_are_classified(monkeypatch, settings, exception, error):
    def fail(*_, **__):
        raise exception

    monkeypatch.setattr(pytesseract, "image_to_data", fail)
    with Image.new("RGB", (20, 20)) as image, pytest.raises(error):
        extract_text(image, settings)
