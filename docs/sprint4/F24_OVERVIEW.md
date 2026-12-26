# F24 — Food-label OCR | Sprint 4 | Member C

**Contributor:** Nusaiba Nusrat Zaman (Member C).  
**Official project:** [TrueLabel](https://github.com/shovon05/TrueLabel).  
**Feature branch:** [F24-food-label-ocr-nusaiba](https://github.com/CodeArtisanNNZ/TrueLabel/tree/F24-food-label-ocr-nusaiba).  
**Scope:** F24 only. F10, N1 and N2, and shared production configuration are not part of this change.

## What this feature does

A signed-in consumer or manufacturer opens **Food-label OCR** from the catalog, supplies a JPEG/PNG photo of a package label or types the visible text manually, checks and corrects the text, explicitly confirms it, and reads a provisional, read-only ingredient and nutrition analysis. The camera option requests the native rear-camera file picker on devices that support it; it is not an independent camera scanning system. This differs from the existing barcode scanner, which recognizes an identifier and looks up a catalog product. A printed label is not proof of certification or food safety.

```
GET /catalog/label-ocr
  ├─ Choose photo → POST /extract → Nest validation → FastAPI/Tesseract
  │                                  → real text + estimated confidence
  └─ Manual entry (also available on error, low confidence or disabled OCR)
                 ↓
         Review & correct text
                 ↓
        POST /confirm (explicit confirmation + review token)
                 ↓
        Normalize label + reuse existing F03 FoodRule analysis
                 ↓
        Read-only provisional result
```

## Architecture and restrictions

- NestJS owns the MVC feature area: thin route controller, DTO validation, independent services, dependency injection, typed contracts, Handlebars and vanilla JavaScript. Existing PostgreSQL/TypeORM entities remain intact.
- FastAPI handles only image validation, bounded preprocessing, text extraction with local Tesseract/pytesseract, and word-confidence aggregation. It has no food-rule or database code.
- NestJS sends only a validated image to its configured private OCR service. No arbitrary destination, third-party AI API, or product identifier is provided by the browser.
- An editable textarea is populated by OCR, not submitted directly to analysis. Both the server-side review challenge and explicit confirmation are needed.
- The existing F03 ingredient/additive/allergen engine and active FoodRule data are reused; category-dependent rules cannot be asserted without a known product category, and unknown entries stay unknown.
- Recognized nutrient names, amounts and units are structured only when unambiguous. Basis can be per 100 g, per 100 ml, per serving or unknown. Missing quantities stay missing. Unresolved rows are disclosed. Separate allergen statements such as Contains/May contain are explicitly noted as unverified and preserved for the user to read. No guessed unit, conversion or missing-value zero is produced.
- F24 creates **no** official product score (F04), writes no catalog product, ingredient, nutrition or version records, and requires no new migration. Manufacturer changes remain in the existing ownership-controlled F01/F21 workflow.
- Uploaded image bytes and OCR text are not durably retained. The session retains only a time-limited random review challenge. OCR output is uncertain and is not medical advice, a certification, or a safe-to-eat determination.

## Approval and release boundary

The project proposal assigns F24 to Member C and describes a Python/Tesseract OCR API. It expressly says eligibility of the AI/ML exception must be confirmed. No written faculty approval was available as evidence for this implementation. This means **faculty approval remains a release dependency**, not an established fact. The implementation is modular; `OCR_ENABLED=false` is the default, with an operational manual entry workflow. Python may be run locally for a controlled engineering demo only where permitted. Do not enable photo extraction in shared production before approval and deployment review.

The upstream README and deployment workflow identify Azure App Service (`truelabel-dhrubo`) as the team's declared host. F24 has not been deployed there. Staging needs an approved private OCR host, authenticated service connectivity, secrets and resource controls. See [API documentation](F24_API_DOCUMENTATION.md) and [test report](F24_TEST_REPORT.md) for the actual verification limits.

## Acceptance map

| Proposal/brief requirement | Implementation |
| --- | --- |
| Consumer and manufacturer photo/manual workflows | Protected catalog page + POST endpoints |
| JSON text + OCR confidence | FastAPI `POST /ocr`, validated response DTO |
| Low-confidence and unavailable cases | Explicit review state, warnings, retry/manual |
| Correct text before analysis | Confirmation DTO + session challenge |
| Existing ingredient analysis | F03 engine and active rules via read-only service |
| Nutrition extraction | Conservative section and row normalization, unknowns surfaced |
| Separation of responsibilities | File-by-file services, typed contracts, independent Python modules |
| Tests and verification | [Test report](F24_TEST_REPORT.md) and [code quality report](F24_CODE_QUALITY_REPORT.md) |
| Faculty/production approval | Unverified; photo processing disabled by default |

## Start studying here

1. [Request flow](F24_REQUEST_FLOW.md) — follow the full sequence.
2. [File map](F24_FILE_MAP.md) — locate exactly where each logic is written.
3. [Logic explanation](F24_LOGIC_EXPLANATION.md) — input, algorithm, rationale and failure paths.
4. [Viva questions](F24_VIVA_PREPARATION.md) — explain the implementation yourself.
5. [Demo script](F24_DEMO_SCRIPT.md) — show actual behavior, not fabricated output.
6. [AI usage disclosure](F24_AI_USAGE_DISCLOSURE.md) — accurate attribution and review responsibilities.
