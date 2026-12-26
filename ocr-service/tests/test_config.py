"""F24: restrict environment configuration to bounded documented values."""

import pytest

from config import OcrSettings


def test_token_not_in_repr():
    assert "private-token" not in repr(OcrSettings(token="private-token"))


@pytest.mark.parametrize(
    "name,value",
    [
        ("OCR_MAX_PIXELS", "0"),
        ("OCR_MAX_FILE_SIZE_MB", "99"),
        ("OCR_PROCESS_TIMEOUT_SECONDS", "nope"),
        ("OCR_LANGUAGE", "eng --evil"),
    ],
)
def test_configuration_rejects_unsafe_values(monkeypatch, name, value):
    monkeypatch.setenv(name, value)
    with pytest.raises(ValueError, match=name):
        OcrSettings.from_env()
