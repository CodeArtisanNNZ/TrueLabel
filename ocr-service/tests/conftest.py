"""Only synthetic labels; no user images and no production services."""

from io import BytesIO

import pytest
from PIL import Image

from config import OcrSettings
from tests.generate_fixtures import generate_label_bytes

DEV_TOKEN = "not-a-real-secret-test-fixture"


@pytest.fixture
def settings():
    return OcrSettings(token=DEV_TOKEN)


@pytest.fixture
def synthetic_label():
    return generate_label_bytes()


@pytest.fixture
def png():
    with Image.new("RGB", (30, 40), "white") as image, BytesIO() as buffer:
        image.save(buffer, format="PNG")
        return buffer.getvalue()
