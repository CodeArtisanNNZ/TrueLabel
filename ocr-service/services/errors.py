"""F24: error categories independent of the HTTP transport."""


class InvalidImage(Exception):
    """Empty, malformed, corrupted or unsupported multi-frame image."""


class UnsupportedImageFormat(Exception):
    """The content is not an allowed JPEG or PNG."""


class ImageLimitExceeded(Exception):
    """The image exceeds the configured byte or dimensional limit."""


class OcrTimeout(Exception):
    """Tesseract exceeded its execution deadline."""


class OcrUnavailable(Exception):
    """Engine or language data is unavailable."""


class OcrFailure(Exception):
    """OCR failed without a usable result."""
