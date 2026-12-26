"""F24: safe proportional resizing, orientation, contrast, transparency."""

from PIL import Image

from config import MAX_PREPROCESSED_AXIS, MAX_PREPROCESSED_PIXELS
from services.image_preprocessing import bounded_dimensions, preprocess_image


def test_bounded_dimensions_preserve_shape():
    width, height = bounded_dimensions(9000, 6000)
    assert abs(width / height - 1.5) < 0.01
    assert max(width, height) <= MAX_PREPROCESSED_AXIS
    assert width * height <= MAX_PREPROCESSED_PIXELS


def test_transparent_pixels_are_white():
    with (
        Image.new("RGBA", (20, 40), (0, 0, 0, 0)) as image,
        preprocess_image(image) as processed,
    ):
        assert processed.mode == "L"
        assert processed.getpixel((0, 0)) == 255


def test_orientation_is_corrected():
    with Image.new("RGB", (80, 40), "white") as image:
        exif = image.getexif()
        exif[274] = 6  # Rotate 90° clockwise (EXIF orientation).
        image.info["exif"] = exif.tobytes()
        with preprocess_image(image) as processed:
            assert processed.height > processed.width


def test_contrast_expands_readable_range():
    with Image.new("L", (20, 20), 180) as image:
        image.paste(100, (0, 0, 10, 20))
        with preprocess_image(image) as processed:
            assert processed.getextrema() == (0, 255)
