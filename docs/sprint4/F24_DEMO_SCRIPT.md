# F24 demo video script and recording checklist

Target duration: approximately 2–4 minutes, depending on faculty rules. Record only an actual verified local or approved staging run. Use synthetic labels and permitted demo accounts; disable OCR again after demonstration. Never show actual secrets, shared production records, or unverified deployment status.

## Before recording

- Checkout the dedicated F24 branch; follow [local setup](F24_API_DOCUMENTATION.md).
- Check running NestJS and Python service health. Use the repository synthetic fixtures `ocr-service/tests/fixtures/synthetic_food_label.png` and `synthetic_food_label_blurred.png`. For the real clean fixture, earlier measured OCR read WHEAT, MILK, SUGAR; 350 kcal, 12g sugar and 80 mg sodium; output and confidence may differ by Tesseract version/host.
- Confirm the test PostgreSQL or existing SQL.js isolated development environment has appropriate seeded rules (do not use production). Do not enable a shared deployment.
- Keep [file map](F24_FILE_MAP.md), [test report](F24_TEST_REPORT.md), Git branch/PR and editor open in different tabs. Check faculty AI/ML exception eligibility; unverified approval must be disclosed. Use manual path if local photo extraction is not permitted.
- Set viewport to phone size and desktop in turn; avoid capturing passwords, personal data, service tokens or other team members' private data.

## Narration and actions

| Time | On screen | Spoken explanation |
| --- | --- | --- |
| 0:00–0:15 | Catalog / Food-label OCR | “I am presenting Sprint 4 F24, food-label OCR. Unlike barcode scanning, this extracts ingredient and nutrition text rather than looking up a product. The feature is modular and requires review.” |
| 0:15–0:35 | Upload photo (clean synthetic fixture), preview, Extract text | “Authenticated consumers and manufacturers can upload a JPEG or PNG. The backend checks file size, signature, MIME and dimensions; Python verifies decoding, preprocesses and uses real local Tesseract.” |
| 0:35–0:50 | Editable extracted text and confidence | “The confidence is calculated from genuine word estimates, not a safety rating. The earlier controlled clean fixture produced about 81.31. The actual visible result is what I report. High confidence does not bypass review.” |
| 0:50–1:10 | Correct spelling, amount or spacing, check confirmation, click Confirm and analyze | “I compared this text with the sample label. The server requires a matching review-session challenge and explicit confirmation. Only the corrected text enters normalization and F03.” |
| 1:10–1:30 | Results | “The existing ingredient/additive/allergen rules are reused. These nutrition values retain their printed units and basis. Unknown values remain unknown. No official score or catalog record is created or altered.” |
| 1:30–1:50 | Upload blurred fixture | “Low confidence preserves a warning and the editable text. A clean fixture and blurred one previously measured 81.31 and 47.29 respectively. This demonstrates fallback, not a broad accuracy claim.” |
| 1:50–2:15 | Stop local OCR service, retry, type sample manually, confirm | “When Python is unavailable, photo extraction fails safely; manual entry still works. The rest of TrueLabel continues without OCR.” |
| 2:15–2:35 | Controller, client, Python extraction/confidence, normalizer, F03 adapter | “Each algorithm has its own named file. MVC controller delegates to services; image processing, confidence, rule analysis and data validation are separate.” |
| 2:35–2:50 | Actual test output and Git branch | “These are the actual automated results and known limitations. I submit the feature branch for team review. Photo OCR is off by default; faculty approval and approved infrastructure are still release dependencies.” |

### Manual sample text

```text
Ingredients: Wheat, Milk, Sugar
Nutrition per 100 g:
Energy 350 kcal
Sugars 12 g
Sodium 80 mg
```

Do not use this sample to misrepresent a failed OCR run as successful. Label it as manual input.

## Screenshot evidence checklist

Capture only what was actually exercised:

- Desk/mobile upload with preview and correct accepted file controls.
- Genuine extraction result with measured confidence; low-confidence warning and editable correction.
- Required confirmation checkbox and result view.
- Read-only F03 findings, nutrition basis and unresolved lines.
- Safe manual fallback after stopping the isolated OCR service.
- A representative invalid-file or unauthorized request rejection.
- Actual automated test summary, build status, branch/PR (not a fabricated mock).

If a screen or integration was not run, label it “not yet verified” and do not insert an invented screenshot. 
