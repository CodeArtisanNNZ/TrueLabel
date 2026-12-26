"""F24: validate the versioned API response without coercion or extra keys."""

import pytest
from pydantic import ValidationError

from models.ocr_response import OcrResponse


@pytest.mark.parametrize("value", [-0.01, 100.01, float("nan"), float("inf"), "91.2"])
def test_invalid_confidence_rejected(value):
    with pytest.raises(ValidationError):
        OcrResponse(text="label", confidence=value)


def test_truncation_prevented_by_response_limit():
    with pytest.raises(ValidationError):
        OcrResponse(text="a" * 12_001, confidence=85.0)
