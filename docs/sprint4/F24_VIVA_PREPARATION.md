# F24 viva preparation — 65 project-specific questions

Member C — Nusaiba Nusrat Zaman.  
**Practice method:** প্রথমে প্রশ্ন দেখে নিজে মুখে উত্তর দাও, তারপর উত্তর মেলাও। যেখানে file/method আছে, editor-এ খুলে ২–৩টি গুরুত্বপূর্ণ line নিজের ভাষায় বোঝাও। শুধু definition মুখস্থ করো না।

### 1. F24-এর মূল কাজ কী?

**উত্তর:** খাবারের প্যাকেটের ছবি থেকে ingredient ও nutrition text তোলা, user দিয়ে যাচাই করানো এবং existing F03 engine-এ read-only analysis করা।

**Code:** [`src/areas/food-catalog/controllers/label-ocr.controller.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/controllers/label-ocr.controller.ts#L21-L62) → `open(), extract(), confirm()`

### 2. Barcode scanning আর OCR-এর পার্থক্য কী?

**উত্তর:** Barcode দিয়ে একটি product identifier মেলে, কিন্তু label OCR ছবির ভিতরের লেখা শনাক্ত করে; দুটো আলাদা workflow।

**Code:** [`src/areas/food-catalog/controllers/label-ocr.controller.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/controllers/label-ocr.controller.ts#L21-L62) → `extract()`

### 3. MVC কেন ব্যবহার করেছি?

**উত্তর:** Model/DTO domain data define ও validate করে, Controller request route করে, Service logic চালায়, আর View ফল দেখায়। এতে UI ও business logic আলাদা থাকে।

**Code:** [`src/areas/food-catalog/food-catalog.module.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/food-catalog.module.ts#L60-L80) → `FoodCatalogModule`

### 4. Controller thin বলতে কী বুঝায়?

**উত্তর:** Controller route, validation ও guard handle করে service call করবে। সেখানে image algorithm, confidence বা food-rule calculation থাকবে না।

**Code:** [`src/areas/food-catalog/controllers/label-ocr.controller.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/controllers/label-ocr.controller.ts#L21-L62) → `extract(), confirm()`

### 5. Service কী করে?

**উত্তর:** LabelOcrService validation, private OCR client, policy ও confirmation-এর কাজ সঠিক order-এ চালায়; নিজে সব algorithm লিখে না।

**Code:** [`src/areas/food-catalog/services/label-ocr.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/label-ocr.service.ts#L25-L56) → `extract(), confirm()`

### 6. Model কী?

**উত্তর:** TypeScript interfaces/DTO দিয়ে input-output shape ঠিক করি; existing FoodRule entity থেকে তথ্য পড়ি। OCR-এর জন্য নতুন database entity বানাইনি।

**Code:** [`src/areas/food-catalog/models/label-ocr.types.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/models/label-ocr.types.ts#L4-L54) → `OcrReview, LabelAnalysis`

### 7. View কী?

**উত্তর:** Handlebars HTML-এ form, preview, editable text ও results দেখায়। F03 বা OCR calculation view-তে নেই।

**Code:** [`src/areas/food-catalog/views/label-ocr-upload.hbs`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/views/label-ocr-upload.hbs#L20-L125) → `label-confirm-form`

### 8. DTO কেন ব্যবহার করেছি?

**উত্তর:** DTO server-এ parameter type, size, required fields যাচাই করে। Browser-side check bypass হলেও invalid confirmation আটকাতে পারে।

**Code:** [`src/areas/food-catalog/models/dto/confirm-label-text.dto.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/models/dto/confirm-label-text.dto.ts#L5-L25) → `ConfirmLabelTextDto`

### 9. Dependency Injection কী করতে সাহায্য করেছে?

**উত্তর:** Nest provider constructor দিয়ে inject হয়; controller/service নিজে new করে dependency তৈরি করে না। তাই mock দিয়ে unit test বা implementation বদল সহজ।

**Code:** [`src/areas/food-catalog/food-catalog.module.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/food-catalog.module.ts#L60-L80) → `providers`

### 10. FastAPI কে কেন আলাদা রাখলাম?

**উত্তর:** Python/Tesseract AI/ML exception-এর অংশ modular রাখতে FastAPI image processing করে; NestJS app score/DB/authorization নিয়ন্ত্রণ করে।

**Code:** [`ocr-service/main.py`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/ocr-service/main.py#L16-L25) → `create_app()`

### 11. OCR কী?

**উত্তর:** Optical Character Recognition হলো image-এর অক্ষর/শব্দকে machine-readable text-এ রূপান্তর করা।

**Code:** [`ocr-service/services/text_extraction.py`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/ocr-service/services/text_extraction.py#L23-L73) → `extract_text()`

### 12. আমি কি নিজে OCR neural network train করেছি?

**উত্তর:** না। Locally installed Tesseract-এর engine pretrained; pytesseract wrapper দিয়ে genuine OCR চালাই। আমাদের algorithm আছে preprocessing, line reconstruction, confidence aggregation, fallback ও normalization-এ।

**Code:** [`ocr-service/services/text_extraction.py`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/ocr-service/services/text_extraction.py#L23-L73) → `extract_text(), reconstruct_lines()`

### 13. pytesseract কেন?

**উত্তর:** এটি Python থেকে Tesseract চালিয়ে recognized word, grouping metadata এবং confidence ফেরত দেয়। তাই image_to_string-এর বদলে image_to_data ব্যবহার করার কারণ confidence ও structure পাওয়া।

**Code:** [`ocr-service/services/text_extraction.py`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/ocr-service/services/text_extraction.py#L23-L73) → `extract_text()`

### 14. PSM 6 কী?

**উত্তর:** Tesseract page segmentation mode 6 image-কে সাধারণভাবে এক uniform text block ধরে। অতি জটিল multi-column label-এ ভুল হতে পারে।

**Code:** [`ocr-service/services/text_extraction.py`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/ocr-service/services/text_extraction.py#L23-L73) → `extract_text()`

### 15. OCR language কীভাবে নিয়ন্ত্রণ হয়?

**উত্তর:** Python environment-configured language দিয়ে Tesseract চলে; default English। অন্য pack install ও test না করলে multilingual accuracy দাবি করি না।

**Code:** [`ocr-service/config.py`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/ocr-service/config.py#L18-L58) → `OcrSettings.from_env()`

### 16. EXIF orientation কেন লাগবে?

**উত্তর:** Phone ছবি rotated metadata সহ save করতে পারে। EXIF অনুযায়ী ছবিটা সোজা করলে OCR উল্টো/বাঁকা text পড়ার ঝুঁকি কমে।

**Code:** [`ocr-service/services/image_preprocessing.py`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/ocr-service/services/image_preprocessing.py#L13-L42) → `composite_grayscale()`

### 17. Transparency এবং grayscale কী?

**উত্তর:** Transparent অংশ white background-এ composite করি; RGB কে grayscale-এ এনে visible brightness variation রাখি, যাতে text/পেপারের contrast সহজে ধরা যায়।

**Code:** [`ocr-service/services/image_preprocessing.py`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/ocr-service/services/image_preprocessing.py#L13-L42) → `composite_grayscale()`

### 18. Resize কেন bounded?

**উত্তর:** ছোট ছবিতে text detail সীমিত, অতি বড় ছবি memory/CPU খায়। নির্ধারিত maximum area/axis রেখে Lanczos resizing করা হয়।

**Code:** [`ocr-service/services/image_preprocessing.py`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/ocr-service/services/image_preprocessing.py#L13-L42) → `bounded_dimensions(), preprocess_image()`

### 19. Contrast enhancement কেন অল্প?

**উত্তর:** মৃদু autocontrast text/পটভূমি আলাদা করতে সাহায্য করে। Aggressive thresholding-এ মিহি digit বা ingredient label মুছে যেতে পারে।

**Code:** [`ocr-service/services/image_preprocessing.py`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/ocr-service/services/image_preprocessing.py#L13-L42) → `preprocess_image()`

### 20. Processing pipeline-এর order কী?

**উত্তর:** Image validate/decode → preprocessing → Tesseract extraction → reconstructed text ও confidence, শেষে resources release।

**Code:** [`ocr-service/services/ocr_pipeline.py`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/ocr-service/services/ocr_pipeline.py#L11-L21) → `process_image()`

### 21. File extension কেন বিশ্বাস করি না?

**উত্তর:** একটি nonimage file-কে .png নাম দেওয়া যায়। Actual signature ও MIME mismatch check, container structure এবং Python decode দিয়ে validation করি।

**Code:** [`src/areas/food-catalog/services/label-image-validation.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/label-image-validation.service.ts#L15-L68) → `validate(), detectType()`

### 22. PNG/JPEG dimension check কীভাবে হয়?

**উত্তর:** PNG-এর IHDR width-height bytes দেয়; JPEG segment parser Start of Frame marker-এর dimensions পড়ে। Header invalid বা truncated হলে reject করি।

**Code:** [`src/areas/food-catalog/services/label-image-validation.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/label-image-validation.service.ts#L15-L68) → `pngDimensions(), jpegDimensions()`

### 23. Decompression bomb কী?

**উত্তর:** Compressed file ছোট, কিন্তু decode হলে অনেক pixel ধরে memory খেতে পারে। Decode-এর আগে pixel area max check; Python-ও independently bound করে।

**Code:** [`ocr-service/services/image_validation.py`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/ocr-service/services/image_validation.py#L14-L54) → `validate_dimensions(), validate_and_decode()`

### 24. Corrupted image কি NestJS বুঝতে পারে?

**উত্তর:** Nest signature, header ও truncated container detect করে; পুরো compressed image validity trusted Python/Pillow-এ decode/verify হয়। Header-only valid মানেই image valid নয়।

**Code:** [`ocr-service/services/image_validation.py`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/ocr-service/services/image_validation.py#L14-L54) → `validate_and_decode()`

### 25. একাধিক file কীভাবে reject হয়?

**উত্তর:** Nest FileInterceptor-এর multipart limit field image একটাই রাখে। Python read_upload আবার one-file constraint এবং unexpected field check করে।

**Code:** [`ocr-service/routes/upload_reader.py`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/ocr-service/routes/upload_reader.py#L19-L94) → `read_upload()`

### 26. Confidence কোথা থেকে আসে?

**উত্তর:** Tesseract-এর word-level confidence engine estimate; এটি কোনো hardcoded guess না।

**Code:** [`ocr-service/services/text_extraction.py`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/ocr-service/services/text_extraction.py#L23-L73) → `extract_text()`

### 27. Confidence formula কী?

**উত্তর:** Valid finite 0–100 word estimates-এর arithmetic mean দুই decimal পর্যন্ত round করি; invalid entry বাদ, কোনো valid entry না থাকলে 0। 80+90+70 ভাগ 3 = 80।

**Code:** [`ocr-service/services/confidence_calculation.py`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/ocr-service/services/confidence_calculation.py#L7-L22) → `calculate_confidence()`

### 28. Confidence কেন accuracy নয়?

**উত্তর:** Engine বড় confidence দিয়েও ভুল digit পড়তে পারে; confidence একটি internal estimate। Ground truth comparison ছাড়া OCR accuracy জানা যায় না।

**Code:** [`src/areas/food-catalog/services/ocr-confidence-policy.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/ocr-confidence-policy.service.ts#L12-L27) → `evaluate()`

### 29. Threshold 75 কেন?

**উত্তর:** একটি configurable initial boundary। Clean synthetic sample 81.31 ও blurred sample 47.29 দিয়ে দুই path পাওয়া গেছে; বড় representative dataset দিয়ে calibration এখনও করা হয়নি।

**Code:** [`src/areas/food-catalog/models/ocr-config.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/models/ocr-config.ts#L18-L49) → `readOcrConfig()`

### 30. High confidence-এ কী হয়?

**উত্তর:** Text nonblank ও confidence threshold বা বেশি হলে ready। তবু human review ও explicit confirm প্রয়োজন।

**Code:** [`src/areas/food-catalog/services/ocr-confidence-policy.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/ocr-confidence-policy.service.ts#L12-L27) → `evaluate()`

### 31. Low confidence-এ কী হয়?

**উত্তর:** Warning দেখাই, text ফেলে দিই না; user edit করতে পারে অথবা manual input দিতে পারে।

**Code:** [`src/areas/food-catalog/services/ocr-confidence-policy.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/ocr-confidence-policy.service.ts#L12-L27) → `evaluate()`

### 32. Empty text বা service unavailable হলে কী হয়?

**উত্তর:** Manual state, retry নির্দেশনা; analysis automatically হয় না। Invalid image হলে reject করে another image/manual-এর সুযোগ।

**Code:** [`src/areas/food-catalog/services/label-ocr.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/label-ocr.service.ts#L25-L56) → `extract()`

### 33. NestJS Python-এর সাথে কীভাবে কথা বলে?

**উত্তর:** Configured server-only /ocr URL-এ POST Multipart FormData-তে validated image এবং bearer token পাঠায়; JSON text/confidence নেয়।

**Code:** [`src/areas/food-catalog/services/ocr-client.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/ocr-client.service.ts#L23-L88) → `extract()`

### 34. Multipart আর JSON কখন ব্যবহার হয়?

**উত্তর:** Image binary upload-এর জন্য multipart; OCR result text + number হওয়ায় JSON। Confirmation সাধারণ form payload।

**Code:** [`src/areas/food-catalog/controllers/label-ocr.controller.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/controllers/label-ocr.controller.ts#L21-L62) → `extract(), confirm()`

### 35. GET, POST কেন আলাদা?

**উত্তর:** GET form/health read করতে; POST image processing/confirmed text submit করতে। Input data query string-এ দেওয়া হয় না।

**Code:** [`src/areas/food-catalog/controllers/label-ocr.controller.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/controllers/label-ocr.controller.ts#L21-L62) → `open(), extract(), confirm()`

### 36. HTTP status code-এর উদাহরণ?

**উত্তর:** 400 malformed input, 401 authentication, 403 role/CSRF, 413 too large, 415 unsupported, 429 rate/busy, 422 extraction failure, 503 unavailable, 504 timeout। Nest-এর 422-তে manual fallback হয়, invalid image নয়। Nest OCR service errors-কে safe review state বা image rejection-এ map করে।

**Code:** [`src/areas/food-catalog/services/ocr-client.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/ocr-client.service.ts#L23-L88) → `mapStatus()`

### 37. Python ভুল JSON ফেরালে কী হয়?

**উত্তর:** JSON response-এর bytes bound করি, DTO validation-এ string text ও finite 0–100 number enforce করি। ভুল schema/response হলে manual fallback।

**Code:** [`src/areas/food-catalog/services/ocr-client.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/ocr-client.service.ts#L23-L88) → `readBoundedJson(), validateResponse()`

### 38. Timeout কীভাবে কাজ করে?

**উত্তর:** Nest fetch AbortSignal timeout দিয়ে request বন্ধ করে; Python Tesseract timeout দিয়ে long-running OCR process থামায়। Upload timeout-ও আলাদা।

**Code:** [`src/areas/food-catalog/services/ocr-client.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/ocr-client.service.ts#L23-L88) → `extract()`

### 39. Authentication ও authorization-এর পার্থক্য?

**উত্তর:** Authentication user কে তা যাচাই; authorization কী করার অনুমতি আছে তা যাচাই। Consumer/Manufacturer F24 অনুমোদিত roles।

**Code:** [`src/areas/food-catalog/controllers/label-ocr.controller.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/controllers/label-ocr.controller.ts#L21-L62) → `@UseGuards, @Roles`

### 40. CSRF কী?

**উত্তর:** Authenticated browser session ব্যবহার করে অন্য site থেকে unwanted POST চালানো আটকাতে session-derived token check করি; multipart fetch-এ header যায়।

**Code:** [`src/common/guards/csrf.guard.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/common/guards/csrf.guard.ts#L6-L36) → `canActivate()`

### 41. Bearer token-এর কাজ কী?

**উত্তর:** Nest থেকে Python-এর private API authorized request কিনা তা check করে। Browser বা GitHub-এ secret দিই না।

**Code:** [`ocr-service/routes/security.py`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/ocr-service/routes/security.py#L8-L16) → `require_service_token()`

### 42. SSRF ঝুঁকি কীভাবে কমিয়েছি?

**উত্তর:** User যেন arbitrary server URL না পাঠাতে পারে; operator environment base URL থেকে fixed /ocr তৈরি করি, user-controlled target/redirect reject করি।

**Code:** [`src/areas/food-catalog/models/ocr-config.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/models/ocr-config.ts#L18-L49) → `parseEndpoint()`

### 43. Rate limiting আর concurrency limit কি একই?

**উত্তর:** Rate একটি account নির্দিষ্ট সময় কত request দিতে পারে সীমা দেয়; concurrency একসাথে OCR processing slot কতটি, তা সীমাবদ্ধ করে।

**Code:** [`src/areas/food-catalog/services/ocr-rate-limit.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/ocr-rate-limit.service.ts#L23-L56) → `acquire()`

### 44. File memory কীভাবে পরিষ্কার হয়?

**উত্তর:** Nest interceptor শেষে release ও buffer clear করে; Python form/image context এবং Tesseract temporary data cleanup করে। স্থায়ী catalog/DB image storage নেই।

**Code:** [`src/areas/food-catalog/interceptors/label-ocr-processing.interceptor.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/interceptors/label-ocr-processing.interceptor.ts#L12-L20) → `intercept()`

### 45. Review token-এর প্রয়োজন কী?

**উত্তর:** এটি matching logged-in session-এর unexpired review challenge ছাড়া direct confirm request ঠেকায়। এটি প্রমাণ করে না user আসল প্যাকেট কতটা ভালো দেখে পড়েছে—সেটা explicit human confirmation।

**Code:** [`src/areas/food-catalog/services/label-review-confirmation.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/label-review-confirmation.service.ts#L11-L23) → `begin(), verify()`

### 46. CSRF আর review token আলাদা কেন?

**উত্তর:** CSRF cross-site unwanted request আটকায়; review token review workflow/session-bound authorization enforce করে। দুটি check-এর উদ্দেশ্য আলাদা।

**Code:** [`src/areas/food-catalog/services/label-review-confirmation.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/label-review-confirmation.service.ts#L11-L23) → `verify()`

### 47. Explicit confirmation কোথায় বাধ্যতামূলক?

**উত্তর:** DTO-তে confirmed=yes, reviewToken ও bounded nonempty text required; verify ব্যর্থ হলে LabelOcrService.confirm analysis ডাকে না।

**Code:** [`src/areas/food-catalog/services/label-ocr.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/label-ocr.service.ts#L25-L56) → `confirm()`

### 48. XSS থেকে কিভাবে রক্ষা করি?

**উত্তর:** OCR output untrusted text, HTML নয়। Handlebars escaped data ব্যবহার করি ও textarea/text UI-তে রাখি; control characters ও length server-এ validate করি।

**Code:** [`src/areas/food-catalog/views/label-ocr-results.hbs`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/views/label-ocr-results.hbs#L18-L91) → `escaped analysis fields`

### 49. Normalization কী?

**উত্তর:** Confirmed label-এর messy text পরিষ্কার করে explicit Ingredients এবং Nutrition অংশ আলাদা করি; machine-readable item list বানাই। সর্বোচ্চ 250 lines, 60 ingredients ও প্রতিটির সর্বোচ্চ 200 characters।

**Code:** [`src/areas/food-catalog/services/label-text-normalizer.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/label-text-normalizer.service.ts#L31-L82) → `normalize(), splitSections()`

### 50. Parentheses-এর ভিতরে comma কেন split করা উচিত নয়?

**উত্তর:** একটি compound ingredient-এর bracketed subingredients তার অংশ। Existing F03 splitRawIngredientList nesting ধরে comma আলাদা করে। নতুন duplicate parser লিখিনি।

**Code:** [`src/areas/food-catalog/services/ingredient-analyzer.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/ingredient-analyzer.service.ts#L103-L314) → `splitRawIngredientList()`

### 51. Sugar 12g থেকে কী বের হয়?

**উত্তর:** Canonical nutrient Sugars, amount 12, unit g; per-100g basis heading থাকলে তা রাখি। Basis নেই তো unknown, guessed তথ্য দেয় না।

**Code:** [`src/areas/food-catalog/services/label-nutrition-normalizer.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/label-nutrition-normalizer.service.ts#L26-L78) → `parseRow(), detectBases()`

### 52. Multiple bases, duplicate row কীভাবে handle হয়?

**উত্তর:** ভিন্ন denominator বা repeated value conflicting হলে unparsed হিসেবে রাখি, কোনটি সত্য guess করি না।

**Code:** [`src/areas/food-catalog/services/label-nutrition-normalizer.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/label-nutrition-normalizer.service.ts#L26-L78) → `normalize()`

### 53. Missing nutrition value zero করলাম না কেন?

**উত্তর:** Not declared এবং 0 আলাদা। F24 অসম্পূর্ণ তথ্যকে unknown রাখে; catalog form default logic দিয়ে OCR-এ false zero বানায় না।

**Code:** [`src/areas/food-catalog/services/label-nutrition-normalizer.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/label-nutrition-normalizer.service.ts#L26-L78) → `normalize()`

### 54. F03 reuse কীভাবে হয়েছে?

**উত্তর:** Confirmed ingredients F03 input আকারে existing analyzer-এ দিই; CatalogService.getActiveRules থেকে active FoodRule আনি। নতুন rule engine বানাইনি।

**Code:** [`src/areas/food-catalog/services/label-analysis.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/label-analysis.service.ts#L19-L44) → `analyze()`

### 55. Unknown ingredient হলে কী দেখাব?

**উত্তর:** Unknown বা unclassified; কোনো matched rule নেই মানে safe বা allergen-free নয়। আলাদা Contains/May contain/allergen label declaration unresolved থাকে এবং warning দেখায়, তাই আসল label দেখতে হবে।

**Code:** [`src/areas/food-catalog/services/label-analysis.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/label-analysis.service.ts#L19-L44) → `analyze()`

### 56. Allergen ও additive কীভাবে identify হয়?

**উত্তর:** Existing F03 engine-এর rule matching result (isAllergen, additiveCode, matched rule source/explanation) থেকে view mapping হয়; F24 নতুন medical rule invent করে না।

**Code:** [`src/areas/food-catalog/services/ingredient-analyzer.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/ingredient-analyzer.service.ts#L103-L314) → `analyzeSingleIngredient()`

### 57. Official score কেন দিচ্ছি না?

**উত্তর:** F04 verified product records, category, source, recall, certification এবং community data চায়। OCR text alone incomplete; তাই read-only provisional analysis, score নেই।

**Code:** [`src/areas/food-catalog/services/label-analysis.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/label-analysis.service.ts#L19-L44) → `analyze()`

### 58. Database migration দরকার হয়নি কেন?

**উত্তর:** F24 uploaded image বা label record save করে না; existing FoodRule পড়ি। Manufacturer product edit/versioning unchanged।

**Code:** [`src/areas/food-catalog/services/label-analysis.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/label-analysis.service.ts#L19-L44) → `analyze()`

### 59. SRP কীভাবে মানা হয়েছে?

**উত্তর:** Image validation, preprocessing, extraction, confidence, client, policy, confirmation, normalization ও analysis পৃথক file; এক service-এর এক primary responsibility।

**Code:** [`src/areas/food-catalog/food-catalog.module.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/food-catalog.module.ts#L60-L80) → `providers`

### 60. DRY কীভাবে মানা হয়েছে?

**উত্তর:** Existing F03 ingredient splitting ও rule evaluator আবার নকল না করে ব্যবহার করি; authentication/roles/CSRF existing guards।

**Code:** [`src/areas/food-catalog/services/label-analysis.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/label-analysis.service.ts#L19-L44) → `analyze()`

### 61. SOLID-এর DIP ও OCP কীভাবে বোঝাব?

**উত্তর:** Nest constructor-injected dependencies দিয়ে mocking/replaceability আসে; confidence policy আলাদা হওয়ায় threshold change করে controller না বদলিয়েও behavior adjust হয়। OCP ব্যবহারিক, সব future extension দাবি করছি না।

**Code:** [`src/areas/food-catalog/services/label-ocr.service.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/label-ocr.service.ts#L25-L56) → `constructor, extract()`

### 62. Unit test, integration test, E2E test-এর পার্থক্য?

**উত্তর:** Unit test এক class/algorithm isolated; integration real components একসাথে; E2E browser/HTTP flow থেকে result যাচাই। Mock pass মানেই real OCR বা production সফল নয়।

**Code:** [`src/areas/food-catalog/services/label-ocr.service.spec.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/label-ocr.service.spec.ts) → `orchestration tests`

### 63. AAA test pattern কী?

**উত্তর:** Arrange input/mocks, Act method call, Assert expected result/exception; independent edge cases থাকে।

**Code:** [`src/areas/food-catalog/services/label-image-validation.service.spec.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/services/label-image-validation.service.spec.ts) → `JPEG/PNG tests`

### 64. Actual OCR evidence কী?

**উত্তর:** Controlled synthetic image-এ real Tesseract চালানো হয়েছে। Clean ও blurred confidence আলাদা হয়েছে; exact test evidence report-এ আছে। Synthetic fixture দিয়ে বাস্তব সব label accuracy দাবি করা যাবে না।

**Code:** [`ocr-service/services/text_extraction.py`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/ocr-service/services/text_extraction.py#L23-L73) → `extract_text()`

### 65. Faculty approval ও deploy status কী?

**উত্তর:** Proposal AI/ML exception eligibility confirm করতে বলেছে; documented approval evidence নেই। OCR default disabled, manual works. Shared Azure deployment পরিবর্তন বা production enable করা হয়নি।

**Code:** [`src/areas/food-catalog/models/ocr-config.ts`](https://github.com/CodeArtisanNNZ/TrueLabel/blob/ae87491a68a21756fb7adab24a0a6ca109090c87/src/areas/food-catalog/models/ocr-config.ts#L18-L49) → `readOcrConfig()`

## If my faculty asks where I implemented this logic

| Faculty question | Open immediately |
| --- | --- |
| Where did you write image validation? | `label-image-validation.service.ts → validate()` and Python `image_validation.py → validate_and_decode()`. |
| Where is preprocessing? | `ocr-service/services/image_preprocessing.py → preprocess_image()`. |
| Where is the OCR algorithm? | `ocr-service/services/text_extraction.py → extract_text()`, the Tesseract call and `reconstruct_lines()`; not a custom-trained neural network. |
| Where is confidence calculated? | `ocr-service/services/confidence_calculation.py → calculate_confidence()`. |
| Where is the fallback decision? | `ocr-confidence-policy.service.ts → evaluate()`; failures handled by `label-ocr.service.ts → extract()`. |
| How does NestJS communicate with Python? | `ocr-client.service.ts → extract(), readBoundedJson(), validateResponse()` and `ocr-service/routes/ocr_route.py → extract()`. |
| Where is correction/confirmation enforced? | `label-ocr-upload.hbs`, `confirm-label-text.dto.ts`, `label-review-confirmation.service.ts → verify()`. |
| Where does text become structured data? | `label-text-normalizer.service.ts → splitSections(), normalize()`; `label-nutrition-normalizer.service.ts → normalize(), parseRow()`. |
| Where is ingredient analysis performed? | `label-analysis.service.ts → analyze()`, delegating to existing F03 `IngredientAnalyzerService.analyzeDeclaredIngredients()`. |
| Where are the security checks? | Existing AuthenticatedGuard/RolesGuard/CsrfGuard; `ocr-rate-limit.service.ts`, processing interceptor, image validator, private client, Python security/upload_reader. |
| Where is persistent database write? | There is none in F24; only active F03 rules are read. Existing F01/F21 product workflows do not change. |
| Where is test proof? | Collocated specs, Python tests, [test report](F24_TEST_REPORT.md); run actual commands and explain remaining gaps. |

For complete clickable file paths see [F24_FILE_MAP.md](F24_FILE_MAP.md).
