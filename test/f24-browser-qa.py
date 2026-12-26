"""Optional F24 real-browser QA for a locally running TrueLabel + FastAPI service.

Run from the repository root, with Python Pillow and Playwright installed:
  python test/f24-browser-qa.py --base-url http://127.0.0.1:3095
  python test/f24-browser-qa.py --base-url http://127.0.0.1:3095 --expect-service-failure

Provide --browser-executable if using a packaged Chromium binary.
Only use disposable seeded databases; the demo role switch is local-development-only.
No mocked OCR responses, production requests, or real food/identity data.
"""
import argparse
import json
import math
import tempfile
from pathlib import Path
from urllib.parse import urlparse

from PIL import Image, ImageDraw, ImageFilter, ImageFont
from playwright.sync_api import sync_playwright


LOOPBACK = {"localhost", "127.0.0.1", "::1"}
VIEWPORTS = (320, 360, 390, 768, 1280)
CORRECTED_TEXT = (
    "Ingredients: Wheat flour, Milk, Sugar, Salt\n"
    "Nutrition per 100 g\nEnergy 350 kcal\nSugars 12 g"
)


def parse_arguments():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://127.0.0.1:3095")
    parser.add_argument("--browser-executable")
    parser.add_argument("--screenshots", type=Path)
    parser.add_argument("--font", default="/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf")
    parser.add_argument("--expect-service-failure", action="store_true")
    parser.add_argument("--require-low-confidence", action="store_true")
    args = parser.parse_args()
    url = urlparse(args.base_url)
    if url.scheme not in ("http", "https") or url.hostname not in LOOPBACK or url.username or url.password:
        parser.error("Use a loopback-only, disposable local development server.")
    args.base_url = args.base_url.rstrip("/")
    return args


def make_synthetic_labels(directory, font_name):
    """A genuine readable photo-like label, and a deliberately degraded variant."""
    clean_path = directory / "clean-synthetic-label.png"
    blurred_path = directory / "blurred-synthetic-label.png"
    font = ImageFont.truetype(font_name, 38)
    image = Image.new("RGB", (1450, 530), "white")
    lines = "SYNTHETIC LABEL - TEST ONLY\n\n" + CORRECTED_TEXT
    ImageDraw.Draw(image).multiline_text((38, 30), lines, font=font, fill="black", spacing=14)
    image.save(clean_path)
    degraded = image.resize((400, 146), Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(1.25))
    degraded.resize(image.size, Image.Resampling.BILINEAR).save(blurred_path)
    return clean_path, blurred_path


def same_origin_or_block(route):
    """Keep screenshots and demo inputs local; no optional third-party assets."""
    if urlparse(route.request.url).hostname in LOOPBACK:
        route.continue_()
    else:
        route.abort()


def open_label(page, args):
    response = page.goto(args.base_url + "/catalog/label-ocr", wait_until="domcontentloaded")
    assert response and response.ok, "Label screen did not load"
    page.get_by_role("heading", name="Read a food label", exact=True).wait_for()
    page.wait_for_function("!document.querySelector('#label-clear-text').classList.contains('hidden')")
    assert page.locator("#label-review-text").is_editable()


def capture_screenshot(page, path):
    """Capture the genuine page from its top, without altering its contents."""
    page.evaluate("window.scrollTo({top: 0, behavior: 'instant'})")
    page.wait_for_function("window.scrollY === 0")
    page.screenshot(path=str(path), full_page=True)


def assert_responsive(page, screenshot_directory, prefix):
    """Check the actual rendered DOM, not only CSS source, at each required width."""
    for width in VIEWPORTS:
        page.set_viewport_size({"width": width, "height": 900})
        dimensions = page.evaluate(
            """() => ({
              viewport: document.documentElement.clientWidth,
              page: document.documentElement.scrollWidth,
              content: document.querySelector('main').scrollWidth,
              main: document.querySelector('main').clientWidth
            })"""
        )
        assert dimensions["page"] <= dimensions["viewport"] + 1, dimensions
        assert dimensions["content"] <= dimensions["main"] + 1, dimensions
        for selector in ("#label-take-photo", "#label-upload-photo", "#label-manual-entry",
                         "#label-extract", "#label-confirm-submit"):
            control = page.locator(selector)
            if control.count() and control.is_visible():
                assert control.bounding_box()["height"] >= 43.5, (selector, width)
        if screenshot_directory and width in (390, 768, 1280):
            capture_screenshot(page, screenshot_directory / f"{prefix}-{width}.png")
        print(f"PASS {prefix} {width}px: {dimensions}", flush=True)


def extract_photo(page, photo):
    page.locator("#label-file-input").set_input_files(str(photo))
    page.locator("#label-photo-preview").wait_for(state="visible", timeout=10_000)
    with page.expect_response(
        lambda response: urlparse(response.url).path == "/catalog/label-ocr/extract",
        timeout=40_000,
    ) as response_info:
        page.locator("#label-extract").click()
    response = response_info.value
    page.wait_for_function("!document.querySelector('#label-confirm-submit').disabled",
                           timeout=40_000)
    assert response.ok, f"Extract endpoint status {response.status}"
    result = response.json()
    assert result["status"] in {"ready", "low-confidence", "manual"}
    assert isinstance(result["text"], str) and isinstance(result["reviewToken"], str)
    if result["status"] == "manual":
        assert result["confidence"] is None
        assert page.locator("#label-review-warning").is_visible()
    else:
        assert math.isfinite(result["confidence"]) and 0 <= result["confidence"] <= 100
        assert page.locator("#label-review-text").input_value() == result["text"]
        assert page.locator("#label-confidence-panel").is_visible()
        if result["status"] == "low-confidence":
            assert page.locator("#label-review-warning").is_visible()
    print(json.dumps({"status": result["status"], "confidence": result["confidence"],
                      "text_length": len(result["text"])}), flush=True)
    return result


def confirm_corrected_label(page):
    # Any edit clears the acknowledgement. Missing acknowledgement blocks native submit.
    editor = page.locator("#label-review-text")
    checkbox = page.locator("#label-confirmed")
    checkbox.check()
    editor.fill(CORRECTED_TEXT)
    assert not checkbox.is_checked()
    page.locator("#label-confirm-submit").click()
    assert urlparse(page.url).path == "/catalog/label-ocr"
    assert page.evaluate("document.querySelector('#label-confirmed').validity.valueMissing")
    checkbox.check()
    with page.expect_navigation(wait_until="domcontentloaded", timeout=30_000) as submitted:
        page.locator("#label-confirm-submit").click()
    assert submitted.value and submitted.value.ok
    page.get_by_role("heading", name="Your label analysis", exact=True).wait_for()
    assert page.get_by_text("Ingredients identified", exact=True).is_visible()
    assert "Milk" in page.locator("main").inner_text()
    assert "350" in page.locator("main").inner_text()
    assert "not an official product record" in page.locator("main").inner_text()
    # Existing F03 fixture has gluten-allergen rule with generic hazardLevel "safe".
    # It must appear as an allergen warning, never as a standalone safe badge.
    assert page.get_by_text("Allergen identified", exact=True).count() >= 1
    assert page.locator("main").get_by_text("safe", exact=True).count() == 0
    print("PASS corrected text requires confirmation and reaches real analysis", flush=True)


def run(args):
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="f24-browser-") as temp_dir:
        clean, blurred = make_synthetic_labels(Path(temp_dir), args.font)
        with sync_playwright() as playwright:
            launch_options = {
                "headless": True,
                "args": ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
            }
            if args.browser_executable:
                launch_options["executable_path"] = args.browser_executable
            browser = playwright.chromium.launch(**launch_options)
            context = browser.new_context(service_workers="block")
            context.route("**/*", same_origin_or_block)
            page = context.new_page()
            page.set_viewport_size({"width": 390, "height": 844})
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))

            page.goto(args.base_url + "/auth/switch-role/consumer", wait_until="domcontentloaded")
            dock_minimize = page.locator("#viva-dock-minimize-btn")
            if dock_minimize.is_visible():
                dock_minimize.click()
            open_label(page, args)
            assert_responsive(page, args.screenshots, "upload")
            page.set_viewport_size({"width": 390, "height": 844})

            if args.expect_service_failure:
                page.locator("#label-review-text").fill("Existing manual text")
                failed = extract_photo(page, clean)
                assert failed["status"] == "manual", "Expected actual OCR service failure"
                assert page.locator("#label-review-text").input_value() == "Existing manual text"
                if args.screenshots:
                    capture_screenshot(page, args.screenshots / "service-failure-review-390.png")
                page.locator("#label-manual-entry").click()
                confirm_corrected_label(page)
                print("PASS real service-failure response leaves manual workflow usable", flush=True)
            else:
                result = extract_photo(page, clean)
                assert result["status"] != "manual" and "milk" in result["text"].lower(), result
                if args.screenshots:
                    capture_screenshot(page, args.screenshots / "real-ocr-review-390.png")
                confirm_corrected_label(page)
                assert_responsive(page, args.screenshots, "analysis")
                open_label(page, args)
                page.set_viewport_size({"width": 390, "height": 844})
                degraded = extract_photo(page, blurred)
                if args.require_low_confidence:
                    assert degraded["status"] == "low-confidence", degraded
                if args.screenshots:
                    capture_screenshot(page, args.screenshots / "degraded-photo-review-390.png")
                print(f"Actual degraded image status: {degraded['status']}", flush=True)
                page.locator("#label-manual-entry").click()
                confirm_corrected_label(page)
            assert not errors, errors
            context.close()
            browser.close()


if __name__ == "__main__":
    run(parse_arguments())
