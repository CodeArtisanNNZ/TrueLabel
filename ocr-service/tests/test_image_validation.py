"""F24: byte signatures, full decode, resource limits, and format restrictions."""

from dataclasses import replace
from io import BytesIO

import pytest
from PIL import Image

from services.errors import ImageLimitExceeded, InvalidImage, UnsupportedImageFormat
from services.image_validation import validate_and_decode, validate_dimensions


@pytest.mark.parametrize("format_name", ["PNG", "JPEG"])
def test_decode_supported_format(format_name, settings):
    # Arrange
    with Image.new("RGB", (40, 50), "white") as image, BytesIO() as buffer:
        image.save(buffer, format=format_name)
        raw = buffer.getvalue()
    # Act and assert
    with validate_and_decode(raw, settings) as decoded:
        assert decoded.size == (40, 50)


def test_reject_empty(settings):
    with pytest.raises(InvalidImage):
        validate_and_decode(b"", settings)


@pytest.mark.parametrize("raw", [b"<svg></svg>", b"GIF89a", b"RIFFxxxxWEBP"])
def test_reject_spoofed_or_unsupported_signature(raw, settings):
    with pytest.raises(UnsupportedImageFormat):
        validate_and_decode(raw, settings)


def test_reject_corrupted_png_even_with_valid_signature(png, settings):
    with pytest.raises(InvalidImage):
        validate_and_decode(png[:20], settings)


def test_reject_corrupted_jpeg_even_with_valid_signature(settings):
    with pytest.raises(InvalidImage):
        validate_and_decode(b"\xff\xd8\xff\x00", settings)


def test_limit_bytes_before_decoding(png, settings):
    with pytest.raises(ImageLimitExceeded):
        validate_and_decode(png, replace(settings, max_image_bytes=len(png) - 1))


def test_limit_pixel_count_before_decoding(png, settings):
    with pytest.raises(ImageLimitExceeded):
        validate_and_decode(png, replace(settings, max_pixels=1000))


def test_axis_bound():
    with pytest.raises(ImageLimitExceeded):
        validate_dimensions(10_001, 1, 20_000_000)


def test_reject_animated_png(settings):
    with (
        Image.new("RGB", (10, 10), "white") as first,
        Image.new("RGB", (10, 10), "black") as second,
        BytesIO() as buffer,
    ):
        first.save(
            buffer, format="PNG", save_all=True, append_images=[second], duration=50
        )
        with pytest.raises(InvalidImage):
            validate_and_decode(buffer.getvalue(), settings)
