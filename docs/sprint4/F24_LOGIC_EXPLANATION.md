# F24 algorithm and responsibility explanation (Bangla + technical English)

Read alongside [file map](F24_FILE_MAP.md). The `src/areas/food-catalog/services/` prefix is abbreviated in subsections below for readability; the file map has exact paths. Python modules are under `ocr-service/`.

## 1. Controller and MVC request boundary

**File:** `controllers/label-ocr.controller.ts` — `LabelOcrController.open, extract, confirm`.

**বাংলা:** Controller রাস্তার ট্রাফিক পরিচালনার মতো। কোন URL-এ user এসেছে, user-এর role ঠিক আছে কি না, body DTO অনুযায়ী কি না, কোন service ডাকতে হবে আর কোন view দেখাতে হবে, এটুকুই ঠিক করে। এখানে OCR বা score গণনা নেই।

**English:** GET initializes an authenticated view and review challenge, POST extract accepts a single multipart upload, and POST confirm validates a dedicated DTO and delegates to the orchestration service. Handlebars receives a typed view model. Thin controllers avoid duplicate business logic and direct database access.

**Input → output:** session + route/file/DTO → upload view, JSON review, or result view. Invalid requests are rejected. Tests: `label-ocr.controller.spec.ts`, confirmation DTO tests.

## 2. Server authorization and request limits

**Files:** existing `common/guards/authenticated.guard.ts`, `roles.guard.ts`, `csrf.guard.ts`; `interceptors/label-ocr-processing.interceptor.ts`; `ocr-rate-limit.service.ts`; `models/ocr-config.ts`.

**বাংলা:** user login করলেই সব কাজের অনুমতি পায় না; শুধু Consumer ও Manufacturer role F24 খুলতে পারে। CSRF token অন্য site থেকে জোর করে request পাঠানো কঠিন করে। একই account বারবার upload করলে limit কাজ করে। একসঙ্গে বেশি OCR process নিলে memory/CPU বেশি লাগে, তাই concurrent slot আছে।

**English:** Session authentication and role guards reject anonymous or unauthorized callers. Existing global CSRF guard checks POST token; multipart extraction uses the header because file parsing occurs later. The processing interceptor acquires a process-local lease before image parsing, and releases it via RxJS finalization on success or failure; original upload buffers are cleared. Configurable file/pixel bounds and hard maximum prevent unreasonable input. Distributed rate limiting and slow-upload controls should additionally be enforced at the staging reverse proxy.

**Input → output:** session/account and request operation → allowed lease or rejection (429 for excessive activity). Tests: `ocr-rate-limit.service.spec.ts`, role metadata and integration security checks.

## 3. Image validation in two layers

**Nest file:** `label-image-validation.service.ts` — `validate, detectType, pngDimensions, jpegDimensions`.  
**Python file:** `services/image_validation.py` — `identify_format, validate_dimensions, validate_and_decode`.

**বাংলা:** JPEG নাম দিলেই সেটি ছবি হয় না। Buffer-এর প্রথম bytes-এ format signature দেখি, declared MIME-এর সাথে মিলাই, size ও header থেকে width/height পাই; truncated JPEG/PNG reject করি। Python আবার decode করে — ঠিকমতো image খুলতে না পারলে processing বন্ধ। Width × height বেশি হলে ছোট file-ও decompress করার সময় বিশাল memory নিতে পারে।

**English:** Nest rejects absent, empty, oversized, invalid/mismatched types, malformed container headers and excessive pixels before network transmission. PNG IHDR contains width and height; JPEG's Start of Frame marker supplies 16-bit dimensions. Python independently checks the format and bounded pixel count, then performs full image verification/decoding and rejects corrupt/unsupported images. Passing a signature/header test is necessary but not sufficient to establish valid compressed image content.

**Input → output:** raw file bytes and declared MIME → validated image bytes/type or safe error. No reliance solely on extension. Unit tests: `label-image-validation.service.spec.ts`; Python validation and route tests.

## 4. Python upload security

**Files:** `routes/security.py` — `require_service_token`; `routes/upload_reader.py` — `MemoryMultipartParser, limited_stream, check_headers, read_upload`; `routes/ocr_route.py` — `extract`.

**বাংলা:** Python service কেবল secret token সহ request গ্রহণ করে। File field একটাই `image`, multipart body size, file bytes আর upload time check করা হয়। Multipart parser-এ একাধিক বা unexpected file reject হয়; কাজ শেষে form বন্ধ করা হয়।

**English:** A server-to-server bearer token protects the private endpoint; the browser never receives this token. Request headers and streamed bytes are bounded; parsing accepts one image only. An asynchronous semaphore limits expensive image jobs; processing is delegated to a worker. Errors use safe HTTP states rather than traceback content. Python must remain privately networked in staging.

**Input → output:** authorized multipart → image bytes or 4xx/5xx; no image storage for catalog or patient/user history. Tests: Python route and upload validation/concurrency cases.

## 5. Image preprocessing

**File:** `services/image_preprocessing.py` — `bounded_dimensions, composite_grayscale, preprocess_image`.

**বাংলা:** আগে ছবি সোজা করি EXIF orientation অনুযায়ী, transparency থাকলে সাদা background দিই, grayscale করি; খুব ছোট বা বড় হলে নির্ধারিত সীমার মধ্যে resize করি, তারপর হালকা contrast বাড়াই। এতে লেখা পরিষ্কার হওয়ার সুযোগ বাড়ে কিন্তু OCR সবসময় ঠিক হবে এমন নিশ্চয়তা নেই।

**English:** EXIF correction handles rotated input. Transparency is composited onto white before grayscale conversion. Bounded resizing uses a Lanczos filter, with area and axis limits to avoid unreasonable resource use, followed by mild autocontrast (1%). Aggressive destructive thresholding is avoided. This is deterministic classical image processing; it is not training a new AI model.

**Input → output:** decoded PIL image → processed grayscale image; pipeline closes resources if processing fails. Tests: Python preprocessing normalization, image bounds and genuine extraction.

## 6. Optical Character Recognition (OCR)

**File:** `services/text_extraction.py` — `extract_text, reconstruct_lines`; `services/ocr_pipeline.py` — `process_image`.

**বাংলা:** OCR মানে ছবি থেকে লেখা শনাক্ত করা। নিজেরা নতুন recognition model লিখিনি; pytesseract দিয়ে locally installed Tesseract engine-এর `image_to_data` চালাই। এটি recognized word, line/group number এবং confidence দেয়। line grouping দিয়ে নতুন করে text বানাই। কাজ নির্ধারিত সময়ের মধ্যে শেষ না হলে timeout হয়।

**English:** `pytesseract.image_to_data` executes real Tesseract, using the configured language and page segmentation mode (PSM 6, assumed uniform text block). The result contains text, grouping metadata and confidence. Line reconstruction groups the tokens in order; nonword/empty outputs do not create invented text. OCR subprocess timeout limits work; exceptions map to safe states. The pipeline is isolated and does not query database rules or produce a food score. Tesseract can misread stylized, curved, multi-column and blurred packaging; user correction is indispensable.

**Input → output:** prepared image → extracted line text and word-level confidence data. Tests: Python genuine clean/blurred fixtures, no text and timeout behavior.

## 7. Confidence calculation and fallback

**Python:** `services/confidence_calculation.py` — `calculate_confidence`.  
**Nest:** `ocr-confidence-policy.service.ts` — `evaluate, manual`; `label-ocr.service.ts` — `extract`.

**বাংলা:** valid শব্দগুলোর engine confidence যোগ করে সংখ্যা দিয়ে ভাগ করি, invalid/bad entry বাদ দিই। যেমন 80, 90, 70 হলে mean = 80। যদি কোনো valid confidence না থাকে ফল 0; confidence probability বা safety score নয়। 75 বা তার বেশি হলে review-ready, তার নিচে warning সহ edit, blank হলে manual. সবক্ষেত্রেই confirm আবশ্যক।

**English:** Let V be the finite, valid word-level confidence values in [0,100] associated with readable output; confidence is round(sum(V)/len(V),2), or 0 if no entries remain. The policy uses configurable threshold 75 inclusive for nonblank text. Synthetic clean and blurred examples initially returned 81.31 and 47.29 respectively, demonstrating the two branches, not statistical accuracy or clinical validation. Low confidence retains the text for correction; absence or failure returns the manual path. The orchestration service distinguishes invalid-image rejection from network, timeout, busy, unextractable text (Python HTTP 422) and invalid-response fallbacks.

**Input → output:** confidence values → confidence number; response → review state/message/editable text. Tests: Python confidence tests, `ocr-confidence-policy.service.spec.ts`, orchestration failure tests.

## 8. NestJS–Python API

**File:** `ocr-client.service.ts` — `extract, mapStatus, readBoundedJson, validateResponse`; `models/dto/ocr-response.dto.ts`; `models/ocr-config.ts`.

**বাংলা:** NestJS-এর server image bytes দিয়ে Multipart FormData তৈরি করে Python-এর fixed URL-এ পাঠায়। Bearer token কেবল server থেকে server-এ যায়। Python-এর JSON পেলেই ব্যবহার করি না: response type, size, string length ও confidence range check করি। URL user দিতে পারে না বলে SSRF ঝুঁকি কমে; redirect follow হয় না।

**English:** Operator-owned config supplies the base service URL, derives fixed `/ocr`, requires the token and enable flag, rejects malformed credential-bearing/path URLs and redirects. `fetch` sends authenticated multipart and uses AbortSignal timeout. A bounded JSON reader prevents unbounded responses. `class-validator` validates exact schema without coercing confidence strings; invalid HTTP/JSON is converted to typed errors. This protects the orchestration service from untrusted remote data.

**Input → output:** validated image → validated `OcrResponseDto` or categorized `OcrClientError`. Tests: `ocr-client.service.spec.ts`, `ocr-config.spec.ts`.

## 9. Human review and confirmation

**File:** `label-review-confirmation.service.ts` — `begin, verify`; `models/dto/confirm-label-text.dto.ts`; `label-ocr.service.ts` — `confirm`.

**বাংলা:** OCR ভুল করতে পারে, তাই text editable। Browser checkbox check না করলে form submit হয় না, কিন্তু server-ও check করে, কারণ browser request বদলানো যায়। Session-এ random token, user ID ও expiry থাকে। অন্য session/token বা expired challenge দিয়ে analysis হয় না। Corrected text-টাই পাঠানো হয়, original OCR text নয়।

**English:** The initial GET and successful review path generate/reuse a cryptographically random 32-byte review token bound to account and session with a 30-minute expiration. Confirmation DTO requires literal `yes`, a 64-hex token and bounded nonblank text without unsupported control characters. Session challenge checks account, expiry and token; comparison is timing-safe. The orchestrator only calls analysis after the verify step. A legitimate user can still explicitly affirm manually entered text; the token is a workflow boundary, not proof they have examined the actual package. 

**Input → output:** DTO + session challenge → authorized confirmed text or rejection. Tests: `confirm-label-text.dto.spec.ts`, `label-review-confirmation.service.spec.ts`, `label-ocr.service.spec.ts`.

## 10. Text normalization

**File:** `label-text-normalizer.service.ts` — `normalize, splitSections`. Existing `ingredient-analyzer.service.ts` — `splitRawIngredientList`.

**বাংলা:** পুরো OCR text-এর সব শব্দ ingredient নয়। Ingredients heading, nutrition heading বা basis, অন্য label header দেখে section আলাদা করি। Extra whitespace সরাই; existing F03 delimiter function কমা/semicolon/line break দিয়ে split করে, bracket/parentheses-এর ভেতরের কমা আলাদা করে না। অচেনা অংশ guess না করে unresolved রাখি।

**English:** Explicit headings identify ingredient and nutrition sections; recognized nutrient lines may identify a nutrition section. Allergen statements and other headings are kept distinct; arbitrary label slogans do not turn into ingredients. F03's existing delimiter splitter preserves nested comma-separated terms. The label is bounded to 250 lines, up to 60 ingredients and 200 characters per ingredient. Separate Contains/May contain/allergen declarations remain unresolved and trigger a warning that ingredient rules did not verify them. The user must check the packaging; no missing ingredient is invented.

**Input → output:** confirmed text → ingredient declarations, raw nutrition lines and unresolved content. Tests: `label-text-normalizer.service.spec.ts`.

## 11. Nutrition normalization

**File:** `label-nutrition-normalizer.service.ts` — `normalize, detectBases, isNutrientLine, parseRow`.

**বাংলা:** `Sugar 12g` হলে Sugars নাম, 12 value, g unit আলাদা হয়। Per 100 g, per 100 ml ও per serving এক নয়। Basis অনিশ্চিত হলে unknown; একসাথে দুই basis/column থাকলে ভুলভাবে একটা value বেছে নেই না। Unit নাই বা ভুল unit, negative, decimal comma ambiguity, duplicate value—সব unresolved।

**English:** Normalize supported nutrient names to the same vocabulary used in F01, require a real finite nonnegative decimal value with an explicit allowed unit for that nutrient type, and preserve rather than convert units. Recognize explicitly supplied basis; unknown or competing bases and duplicate nutrient values are surfaced. The existing catalog nutrition persistence/form calculation can default absent fields or derive a serving value; that behavior is deliberately not called for uncertain OCR data. F24 does not infer omitted values or compute an official nutrition/food score.

**Input → output:** lines + declared bases → structured nutrient values, explicit basis, unresolved lines. Tests: `label-nutrition-normalizer.service.spec.ts`.

## 12. Read-only analysis and results

**File:** `label-analysis.service.ts` — `analyze`; existing `catalog.service.ts` — `getActiveRules`; existing `ingredient-analyzer.service.ts` — `analyzeDeclaredIngredients`.

**বাংলা:** নতুন food rules বানাইনি। Confirmed ingredients থেকে existing F03 engine ব্যবহার করি। Database থেকে active FoodRule পড়ি, rule match হলে explanation/source, allergen/additive/ingredient type দেখা যায়। match না হলে Unknown. Product ID বা manufacturer তথ্য নেই, তাই official score বা safety claim করি না; কোনো product save/update করি না। Rule database unavailable হলে স্পষ্টভাবে unavailable দেখাই, কোনো warning নেই মানে safe বলি না।

**English:** The service adapts normalized label tokens into F03 input, retrieves active rules using the existing catalog service, passes them to the established pure domain analyzer, and maps analysis to a provisional view model. A matching rule provides an explanation/source and hazard classification; unknown rule coverage is retained. F04 needs verified product context, certification, recall and community evidence, so the OCR feature never creates a score or writes product/version records. Database/rule failure produces a warning and incomplete outcome, not reassurance.

**Input → output:** authorized corrected text → F03 findings, normalized nutrition and notes. Tests: `label-analysis.service.spec.ts`, actual F03 regression tests.

## 13. View and privacy

**Files:** `views/label-ocr-upload.hbs`, `views/label-ocr-results.hbs`, `public/js/truelabel-label-ocr.js`, `public/sw.js`.

**বাংলা:** View দেখায়; business decision নেয় না। Vanilla JS file preview/extraction response/editor manage করে; Handlebars safe escaped output ও accessible labels ব্যবহার করে। Results-এর data confirmed text থেকে, official catalog নয়। ছবি ও extracted label persistent DB-তে রাখা হয় না; review session-এ শুধু token।

**English:** Server-rendered views keep the established visual conventions; client code provides upload feedback and editable review, not food rule or OCR logic. The page keeps manual entry available, explicitly checks confirmation, escapes content and distinguishes unclassified data. OCR is not cached by the service worker, and private responses use no-store. Local browser previews do not imply a permanent photo upload. Python's Tesseract wrapper may use temporary input/output files internally; cleanup is tested, with deployment guidance for ephemeral storage. Any production hosting must complete privacy and access review.

**Failure:** Error messages direct retries/manual use, never display secrets or assume safety. See report for actual responsive verification and gaps.

### Final audit refinements

- Conflicting nutrient rows preserve both original lines; non-canonical/prototype names cannot enter the nutrient dictionary. No missing value is synthesized.
- Multipart cleanup verifies that a buffer still exists before zeroing it; the lease is released even when Multer rejects an unexpected additional file.
- F03's `safe` classification is not a food-safety assurance. F24 presents matched rules as rule findings only, with an explicit allergen badge; unavailable analysis and unclassified findings remain uncertain.
