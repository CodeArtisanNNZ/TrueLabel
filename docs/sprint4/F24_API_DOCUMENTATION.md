# F24 API documentation and local/staging setup

## Browser → NestJS

Routes are under `/catalog/label-ocr`. All require an authenticated session with the consumer or manufacturer role. Use the app's existing CSRF token for all POSTs. The review challenge is separate from CSRF and proves that a matching, unexpired review session was opened. OCR page and responses use no-store cache policy. No public API exposes the Python token.

| Method and path | Request | Response |
| --- | --- | --- |
| GET `/catalog/label-ocr` | Existing session cookie | Server-rendered upload/review HTML with form token, image limit and OCR-enabled state |
| POST `/catalog/label-ocr/extract` | `multipart/form-data`; exactly one image field named `image`; existing CSRF header | JSON review state and text, confidence, message, reviewToken; errors if authorization/image invalid |
| POST `/catalog/label-ocr/confirm` | HTML form body: `reviewToken` (64 hex chars), `confirmed=yes`, `text`, `_csrf` | Rendered label results; validation/permission errors rejected |

Example extraction response (illustrative schema, not claimed fixed OCR output):

```json
{
  "status": "ready",
  "text": "INGREDIENTS: WHEAT, MILK, SUGAR",
  "confidence": 81.31,
  "message": "Compare the extracted text against the package before confirming.",
  "reviewToken": "<server generated token>"
}
```

- `status`: `ready`, `low-confidence`, or `manual`.
- `confidence`: finite number in [0, 100], or `null` when unavailable.
- `text`: editable string, not verified content.
- `reviewToken`: random, user/session-associated and time-limited; do not log it.
- Confirmation text must be nonblank; maximum 12,000 characters; unsupported control characters are rejected. Normalization also enforces 250 lines, at most 60 ingredient entries and 200 characters per ingredient.
- A supplied productId or other non-whitelisted field is not accepted in the confirmation DTO.
- Image controls limit file count, formats and sizes. A disabled OCR feature or unavailable service leaves manual entry available; authentication/role/CSRF violations do not fall back to an unauthorized read.
- Successful analysis renders a provisional read-only view: ingredients, F03 findings (including unknowns), nutrient rows (name/value/unit), basis, unresolved lines and limitations. There is no official score.

## NestJS → private Python service

| Method and path | Meaning |
| --- | --- |
| GET `/health` | Service health, no label content |
| POST `/ocr` | Bearer-authenticated multipart request containing a single JPEG or PNG named `image` |

Successful JSON follows the proposal contract, for example:

```json
{"text":"Extracted label text","confidence":86.4}
```

This is the contract shape, not a guaranteed confidence or hard-coded production response.

The client validates fields using `OcrResponseDto` and limits response size. Connection errors, timeouts, busy response, malformed JSON, disabled config and blank text produce readable manual-fallback state. Invalid/decode-failed images are rejected with a safe message. Python may respond with 400 (malformed/invalid data), 401 (service authorization), 413 (resource limit), 415 (unsupported media), 422 (extraction failure), 429 (busy), 500 (internal failure), 503 (unavailable), 504 (timeout). The Nest endpoint translates these into its safe browser-facing errors/review states. In particular, Python 422 (OCR could not extract text) returns the Nest manual fallback, rather than wrongly claiming the image is invalid. No provider error contains raw label text, credentials, paths or stack traces.

## Configuration

### NestJS `.env` (copy from existing .env.example, never commit actual credentials)

| Name | Default | Purpose |
| --- | --- | --- |
| OCR_ENABLED | false | Photo processing gate; manual workflow remains usable |
| OCR_SERVICE_URL | unset | Base private service URL, e.g. local loopback during testing; path must be root |
| OCR_SERVICE_TOKEN | unset | Strong randomly generated shared secret |
| OCR_TIMEOUT_MS | 15000 | Bounded request timeout, milliseconds |
| OCR_CONFIDENCE_THRESHOLD | 75 | Starting threshold on 0–100 scale |
| OCR_MAX_FILE_SIZE_MB | 5 | Configurable maximum subject to hard 10 MiB ceiling |
| OCR_MAX_PIXELS | 20000000 | Maximum pixel count |

Invalid NestJS settings are bounded/defaulted or disable extraction; Python rejects unsafe configuration values at startup. service URL and token are both required to enable it. Server-derived fixed `/ocr` URL rejects user-supplied alternatives and HTTP redirects.

### Python environment

See [OCR service README](../../ocr-service/README.md) and `ocr-service/config.py` for exact variables and bounds. OCR_LANGUAGE defaults to eng; OCR_PROCESS_TIMEOUT_SECONDS defaults to 8; OCR_MAX_CONCURRENT_REQUESTS defaults to 2. Python defaults to a 10-second multipart upload timeout, independent of native OCR subprocess timeout. Both services must use the same secret and compatible size/pixel settings. The default OCR language is English; other installed Tesseract language packs may be configured only after validation.

## Reproducible local demo

1. Checkout the F24 branch; use Node.js compatible with the upstream repository and run `npm ci`. Use an isolated database (never point F24 verification to shared production). Construct `.env` from `.env.example`, with local credentials only, and make sure any database synchronization flags are safe for that isolated database.
2. Install Tesseract and the required language pack on the host. Ubuntu/Debian example: `sudo apt-get install tesseract-ocr tesseract-ocr-eng`. Verify with `tesseract --version`.
3. In a terminal, from `ocr-service/`, install pinned Python dependencies in a virtual environment (see OCR README):

```bash
python -m venv .venv
# POSIX
source .venv/bin/activate
# Windows PowerShell alternative: .venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
# Set a strong shared secret in the process environment first.
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --no-access-log
```

4. For authorized local photo testing only: set `OCR_ENABLED=true`, `OCR_SERVICE_URL=http://127.0.0.1:8000`, and the same `OCR_SERVICE_TOKEN` in Nest's local environment. Otherwise leave photo processing off. 
5. From root, run `npm run build`, then `npm run start:dev`; sign in with a seeded, permitted local role and open `/catalog/label-ocr`. The repository's normal isolated DB setup/seed instructions apply. Test the fixtures from `ocr-service/tests/fixtures/`.
6. Stop Python or return `OCR_ENABLED=false`, restart Nest as needed, and prove that manual entry still works. See [demo script](F24_DEMO_SCRIPT.md).

The independent health endpoint can be checked while Python is running:

```bash
curl --fail http://127.0.0.1:8000/health
```

An authorized direct API test (local only; environment contains the token):

```bash
curl --fail -X POST http://127.0.0.1:8000/ocr \
  -H "Authorization: Bearer $OCR_SERVICE_TOKEN" \
  -F "image=@tests/fixtures/synthetic_food_label.png;type=image/png"
```

Never place a real token in commit history, screenshots, scripts or docs.

## Verification commands (isolated database)

The real HTTP suite enables the genuine Python service when you supply the loopback URL and local shared token to `OCR_E2E_URL` and `OCR_E2E_TOKEN`. Use a seeded isolated database, such as a disposable SQL.js file created via the existing seed command with DB_TYPE=sqljs and DB_DATABASE pointed to the disposable file. Unset any shared-production DB credentials.

```bash
# With OCR_E2E_URL and OCR_E2E_TOKEN set privately:
npm run test:e2e -- --runInBand f24-label-ocr
node --test test/f24-client-ui.test.cjs
# To exercise the real browser path, install Playwright and Pillow as local test tools:
python test/f24-browser-qa.py --base-url http://127.0.0.1:3095
# The harness accepts --screenshots <directory>, --browser-executable <path>,
# and --expect-service-failure for the failure/fallback scenario.
```

The browser harness refuses a non-loopback destination. The [test report](F24_TEST_REPORT.md) records what actually ran; these are reproducibility instructions, not a claim of passing results.

## Staging / release preparation

The upstream team declares Azure App Service hosting. Its shared environment and credentials have not been changed. Use the repository's Dockerfile for the OCR service and an approved private service/container network in isolated staging. Supply secrets server-side, restrict network exposure, use secure transport in deployment, configure timeouts/resource/body size limits, and confirm data-handling terms. Test /health, real extraction, error fallback, role/CSRF protections and read-only behavior without production records. Enforce additional proxy request timeout and global rate/concurrency controls for multi-instance deployment (Nest limits are process-local). Do not publish the Python endpoint openly. Do not turn on shared production OCR without faculty exception eligibility and team authorization, approved capacity and verified staging. No new F24 database migration is needed; existing migrations remain separately governed.
