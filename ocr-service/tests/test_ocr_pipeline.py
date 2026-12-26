"""F24: actual OCR and cleanup on success, low confidence, blank, and timeout."""

import tempfile
from dataclasses import replace

import pytest
import pytesseract

from services.errors import OcrTimeout
from services.ocr_pipeline import process_image
from tests.generate_fixtures import generate_label_bytes


def test_genuine_label_processing_and_temp_cleanup(
    synthetic_label, settings, monkeypatch, tmp_path
):
    monkeypatch.setattr(tempfile, "tempdir", str(tmp_path))
    result = process_image(synthetic_label, settings)
    assert "WHEAT" in result.text and "MILK" in result.text
    assert "350" in result.text and "80" in result.text
    assert 0 < result.confidence <= 100
    assert list(tmp_path.iterdir()) == []  # pytesseract cleans all ephemeral files.


def test_blurred_label_low_confidence_is_not_fake(settings):
    result = process_image(generate_label_bytes(blurred=True), settings)
    # On tested engine 5.5.0 this is nonempty and below 75. Other engine builds
    # may detect no words at all; both cases must produce a bounded low confidence.
    assert 0 <= result.confidence < 75


def test_empty_image_recognition_allows_manual_entry(png, settings):
    result = process_image(png, settings)
    assert result.text == ""
    assert result.confidence == 0.0


def test_native_subprocess_timeout_cleans_temp_files(
    synthetic_label, settings, monkeypatch, tmp_path
):
    # Actual pytesseract subprocess timeout: a harmless, sleeping executable
    # simulates a stuck native worker (real Tesseract used in other tests).
    executable = tmp_path / "slow-ocr"
    executable.write_text("#!/usr/bin/env python3\nimport time\ntime.sleep(20)\n")
    executable.chmod(0o700)
    work = tmp_path / "work"
    work.mkdir()
    monkeypatch.setattr(tempfile, "tempdir", str(work))
    monkeypatch.setattr(pytesseract.pytesseract, "tesseract_cmd", str(executable))
    with pytest.raises(OcrTimeout):
        process_image(synthetic_label, replace(settings, process_timeout_seconds=1))
    assert list(work.iterdir()) == []
