# TrueLabel F24 private OCR service

Only label-text extraction; no database, scoring, medical interpretation, catalogue writes or third-party AI/API calls. The upstream proposal calls for the Python/Tesseract AI/ML exception to be confirmed with faculty. No faculty approval evidence was present in the audited repository. Keep NestJS `OCR_ENABLED=false` in production until approval and integration review.

## Local setup

Python 3.12 and Tesseract 5.x are required. The earlier local test environment used Python 3.12.16 and Tesseract 5.5.0 with `eng` installed. Install Tesseract using the supported OS package installer (Debian/Ubuntu: `apt install tesseract-ocr tesseract-ocr-eng fonts-dejavu-core`; optionally install `tesseract-ocr-ben` for Bengali). Verify `tesseract --version` and `tesseract --list-langs`.

```bash
cd ocr-service
python -m venv .venv
source .venv/bin/activate          # Windows PowerShell: .\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
# Privately configure OCR_SERVICE_TOKEN in both services; never commit it.
export TMPDIR=/dev/shm              # Linux RAM-backed temporary files
python -m tests.generate_fixtures  # Creates original synthetic PNGs locally
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --no-access-log
```

For an isolated local demo set `OCR_ENABLED=true`, `OCR_SERVICE_URL=http://127.0.0.1:8000` and the same `OCR_SERVICE_TOKEN` in NestJS. The Python service fails closed when the token is absent.

| Python variable | Default | Bounds/purpose |
| --- | --- | --- |
| OCR_SERVICE_TOKEN | unset | Required private shared bearer secret; generate a long random token. |
| OCR_LANGUAGE | eng | Installed Tesseract language codes, e.g. eng+ben. |
| OCR_MAX_FILE_SIZE_MB | 5 | Integer MiB, 1–10; match NestJS limit. |
| OCR_MAX_PIXELS | 20000000 | 1–25000000 pixels; hard per-axis max 10000. |
| OCR_PROCESS_TIMEOUT_SECONDS | 8 | 1–30 seconds for native Tesseract process. |
| OCR_MAX_CONCURRENT_REQUESTS | 2 | 1–4 per worker; use 1 for memory-constrained hosts until load-tested. |
| OMP_THREAD_LIMIT | 1 | Native engine CPU thread cap. |
| TMPDIR | OS temporary directory | Linux: private tmpfs such as /dev/shm. |

Route bounds total multipart bytes at image limit plus 64 KiB while reading, including chunked traffic. Upload read timeout 10 seconds, independent of native engine timeout. Pixel/resize limits restrict CPU and RAM; native timeout is not a whole-request hard deadline. NestJS additionally applies an end-to-end client timeout. Use one ASGI worker; additional workers multiply concurrency and memory. Use private networking and proxy body/time/rate limits; TLS if traffic crosses machines.

## HTTP API

- GET /health: minimal readiness indicator `{"status":"ok"}` if token and executable exist; not proof every language works.
- POST /ocr: bearer token required. Multipart single binary field `image`; actual JPEG/PNG signatures, dimensions, single-frame status, integrity and successful decode verified. Filename/MIME not trusted; no extra fields or files.
- Success exactly `{"text":"...", "confidence":81.31}` (example confidence observed, not hard-coded). Blank extraction returns both empty text and 0.0. Strict schema rejects extra keys and out-of-range/non-finite confidence. Text limit 12,000 chars; oversized extraction fails rather than silently cutting potential allergen/nutrition data.
- Errors 400 malformed/missing/corrupt image; 401 wrong/missing token; 413 size/pixel limit; 415 unsupported format; 422 extraction failed; 429 capacity busy; 503 unavailable; 504 timeout; 500 unexpected failure. Generic errors only. Manual fallback belongs to NestJS.

```bash
curl --fail http://127.0.0.1:8000/health
curl --fail -H "Authorization: Bearer ${OCR_SERVICE_TOKEN}" \
  -F 'image=@tests/fixtures/synthetic_food_label.png;type=image/png' \
  http://127.0.0.1:8000/ocr
```

## Algorithms

- services/image_validation.py: check signatures and limits, verify then fully decode with Pillow; reject malformed, multi-frame, or oversized images.
- services/image_preprocessing.py: correct EXIF orientation, alpha composite onto white, grayscale, bounded proportional Lanczos resize (2,500 pixels per axis, 4 million total), mild 1% autocontrast. Deliberately avoid hard thresholding that can erase fine print. Labels sideways without EXIF need retaking/rotation.
- services/text_extraction.py: pytesseract.image_to_data invokes Tesseract with PSM 6 (uniform printed block); group recognized words by page/block/paragraph/line IDs. Multi-column labels may be read in unexpected order.
- services/confidence_calculation.py: average finite recognized-word confidence values within [0,100], excluding -1, missing, malformed and out-of-range; round(sum / n, 2), or 0.0 if n=0. Engine estimate, not measured transcription accuracy, safety or diagnosis.
- services/ocr_pipeline.py: orchestrates these steps and closes Pillow images even on failures; no business advice or writes.

The synthetic fixture generator reproduces the exact original controlled text: WHEAT, MILK, SUGAR; per-100-g values; black DejaVu Sans 32; 1100x450 white canvas, plus Gaussian blur radius 4. Before the cloud workspace reset, clean extraction returned **81.31** confidence (missing a space in "Sugar 12g") and blurred extraction returned **47.29**. NestJS initial threshold 75 separates these two examples, but is not a statistically calibrated accuracy threshold. Always require human review regardless of confidence. Different engine builds/fonts and real packaging can change results. The source and fixture generator were restored after an environment reset; rerun all tests on the restored checkout before release.

## Privacy and resource isolation

Bounded in-memory multipart data; forms close after reading. Pillow handles close. **pytesseract internally uses temporary input/output files**, cleaning them in its finally block (actual success and timeout cleanup tests). Use RAM-backed private tmpfs (Docker sets TMPDIR=/dev/shm); never attach persistent volume or public upload directory. A process killed outside Python can bypass normal cleanup, so isolated RAM-backed scratch is required in deployment. No permanent retention, raw image/text logging, external transmissions or database access.

## Tests and lint

```bash
python -m pytest -q
python -m ruff format --check .
python -m ruff check . --select E4,E7,E9,F,B,SIM,C90 --config 'lint.mccabe.max-complexity=10'
```

Before the workspace reset the full Python run observed 56 passing tests; one Starlette warning about httpx TestClient deprecation, no failures. Genuine OCR, blank/blurred label, byte and pixel limits, malformed/multiple uploads, bearer auth, capacity, actual subprocess timeout/temp-file cleanup, contract validation, and generic errors tested. Ruff selected warnings and max complexity 10 passed after flattening nested contexts, naming contrast/height constants, removing unused import and fixing loop variable closure. Restored revision recreated from test source and verified only after a fresh run; do not treat historical results as release evidence. No claim of absolute absence of code smells or medical/food safety accuracy.

## Isolated container/staging

```bash
docker build -t truelabel-f24-ocr .
docker run --rm --env OCR_SERVICE_TOKEN --shm-size=128m --memory=768m \
  --cpus=2 --read-only -p 127.0.0.1:8000:8000 truelabel-f24-ocr
```

Non-root service, default RAM temp path /dev/shm, access logging disabled. Set concurrency to 1 for smaller containers; test max-size labels and measure memory before deployment. Docker image execution and shared team deployment are not implied by local Python tests. Team must approve hosting/networking, secrets, language packs, faculty approval, and end-to-end staging before activation. F24 requires no database migration.
