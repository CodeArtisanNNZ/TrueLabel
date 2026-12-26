"""F24: create the original synthetic food label and intentionally blurred copy."""

from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

FIXTURE_DIR = Path(__file__).parent / "fixtures"
FONT_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
LABEL_LINES = (
    "INGREDIENTS: WHEAT, MILK, SUGAR",
    "NUTRITION PER 100 G",
    "Energy 350 kcal",
    "Sugar 12 g",
    "Sodium 80 mg",
)


def generate_label_bytes(blurred: bool = False) -> bytes:
    # Original synthetic fixture, not patient/customer data or a real product.
    try:
        font = ImageFont.truetype(FONT_PATH, 32)
    except OSError:
        font = ImageFont.load_default(size=32)
    with Image.new("RGB", (1100, 450), "white") as image:
        drawing = ImageDraw.Draw(image)
        for index, line in enumerate(LABEL_LINES):
            drawing.text((36, 30 + index * 70), line, fill="black", font=font)
        with BytesIO() as buffer:
            if blurred:
                with image.filter(ImageFilter.GaussianBlur(4)) as degraded:
                    degraded.save(buffer, format="PNG", optimize=True)
            else:
                image.save(buffer, format="PNG")
            return buffer.getvalue()


def write_fixtures():
    FIXTURE_DIR.mkdir(exist_ok=True)
    (FIXTURE_DIR / "synthetic_food_label.png").write_bytes(generate_label_bytes())
    (FIXTURE_DIR / "synthetic_food_label_blurred.png").write_bytes(
        generate_label_bytes(True)
    )


if __name__ == "__main__":
    write_fixtures()
