"""F24: prepare a readable grayscale image without guessing label contents."""

import math

from PIL import Image, ImageOps

from config import MAX_PREPROCESSED_AXIS, MAX_PREPROCESSED_PIXELS

TARGET_LABEL_HEIGHT = 1000
CONTRAST_CUTOFF_PERCENT = 1


def bounded_dimensions(width: int, height: int) -> tuple[int, int]:
    """Scale proportionally, within both pixel-area and per-axis caps."""
    desired_scale = max(1.0, TARGET_LABEL_HEIGHT / height)
    scale = min(
        desired_scale,
        MAX_PREPROCESSED_AXIS / max(width, height),
        math.sqrt(MAX_PREPROCESSED_PIXELS / (width * height)),
    )
    return max(1, math.floor(width * scale)), max(1, math.floor(height * scale))


def composite_grayscale(image: Image.Image) -> Image.Image:
    """Apply EXIF orientation and composite alpha onto a fresh white image."""
    with (
        ImageOps.exif_transpose(image) as oriented,
        oriented.convert("RGBA") as rgba,
        Image.new("RGB", rgba.size, "white") as background,
        rgba.getchannel("A") as alpha,
    ):
        background.paste(rgba, mask=alpha)
        return background.convert("L")


def preprocess_image(image: Image.Image) -> Image.Image:
    """Correct orientation, bound size, and gently enhance contrast."""
    with composite_grayscale(image) as grayscale:
        size = bounded_dimensions(*grayscale.size)
        with grayscale.resize(size, Image.Resampling.LANCZOS) as scaled:
            # Preserve thin characters and punctuation; no hard thresholding.
            return ImageOps.autocontrast(scaled, cutoff=CONTRAST_CUTOFF_PERCENT)
