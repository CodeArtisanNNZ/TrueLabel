# F24 request flows and architecture

## 1. Complete user workflow

```mermaid
flowchart TD
  A["Consumer/manufacturer: open Food-label OCR"] --> B["Session + role guards"]
  B --> C["Issue/reuse timed review challenge"]
  C --> D{"Choose input"}
  D -->|Photo| E["Upload JPEG/PNG"]
  D -->|Manual| J["Editable label textarea"]
  E --> F["Server image validation"]
  F -->|Rejected| G["Safe error message / retry / manual"]
  F -->|Valid| H["Private FastAPI service via NestJS"]
  H --> I["Text + genuine confidence or fallback"]
  I --> J
  G --> J
  J --> K["Human checks ingredients, numbers, units, basis"]
  K --> L["Explicit confirmation"]
  L --> M["DTO + session review challenge verification"]
  M -->|Invalid| N["Reject request"]
  M -->|Valid| O["Normalize confirmed label"]
  O --> P["F03 active rules + read-only analysis"]
  P --> Q["Render provisional results; no official score or product mutation"]
```

## 2. MVC and isolated service

```mermaid
flowchart LR
  Browser["Browser: HBS and vanilla JS"] <--> Controller["LabelOcrController"]
  Controller --> Guards["Auth / role / CSRF"]
  Controller --> DTO["DTO validation"]
  Controller --> Orchestrator["LabelOcrService"]
  Orchestrator --> Validator["LabelImageValidationService"]
  Orchestrator --> Client["OcrClientService"]
  Orchestrator --> Policy["OcrConfidencePolicyService"]
  Orchestrator --> Confirmation["LabelReviewConfirmationService"]
  Orchestrator --> Analysis["LabelAnalysisService"]
  Analysis --> Normalizer["LabelTextNormalizerService"]
  Normalizer --> Nutrition["LabelNutritionNormalizerService"]
  Analysis --> F03["Existing IngredientAnalyzerService"]
  Analysis --> Catalog["Existing CatalogService"]
  Catalog --> DB[("Existing FoodRule records, read only")]
  Client --> Python["FastAPI image pipeline + Tesseract"]
  Controller --> View["Handlebars upload/results"]
  View --> Browser
```

## 3. Private NestJS–Python communication

```mermaid
sequenceDiagram
  actor User
  participant Nest as NestJS MVC
  participant API as FastAPI service
  participant Engine as Tesseract process
  User->>Nest: POST /catalog/label-ocr/extract (multipart image)
  Note over User,Nest: Session cookie + CSRF header
  Nest->>Nest: Guards, rate/concurrency limit, size, format, dimensions
  Nest->>API: POST /ocr (image; Bearer service token)
  API->>API: Authenticate, bounded multipart and image decode
  API->>Engine: Preprocessed image; configured OCR language and timeout
  Engine-->>API: Word text + word confidence
  API->>API: Aggregate confidence, discard temporary bytes
  API-->>Nest: {text, confidence} or safe HTTP error
  Nest->>Nest: Bounded JSON, typed DTO, confidence policy
  Nest-->>User: Editable text, review state, challenge / fallback
```

## 4. Confidence-based decision

```mermaid
flowchart TD
  A["Valid service JSON"] --> B{"Nonblank text?"}
  B -->|No| C["Manual / retry"]
  B -->|Yes| D{"Confidence >= configured threshold?"}
  D -->|Yes| E["ready: review every detail"]
  D -->|No| F["low-confidence: warning + editable text"]
  E --> G["Explicit human confirmation required"]
  F --> G
  C --> H["Enter text manually"]
  H --> G
```

Confidence is an OCR estimate, calculated from Tesseract word confidence, not a correctness probability or a food quality score. The initial threshold is a configurable conservative starting point (75 by default), illustrated by controlled synthetic clean and blurred fixture results. A high-confidence mistake remains possible.

## 5. Manual fallback and errors

```mermaid
flowchart TD
  A["Photo extraction attempted"] --> B{"Feature enabled and service reachable?"}
  B -->|No| C["Manual state; keep editor accessible"]
  B -->|Yes| D{"Image valid and text available?"}
  D -->|Bad image| E["Reject image, choose another or type"]
  D -->|Timeout / busy / invalid JSON / blank output| C
  D -->|Yes| F["Editable OCR text"]
  E --> G["Manual entry or retry"]
  C --> G
  F --> H["Review and confirm"]
  G --> H
  H --> I["Verified challenge + DTO → analysis"]
```

Authorization or CSRF failures are rejections, not permission bypasses. A retry or manual option never bypasses the confirmation boundary.

## 6. Validation and analysis flow

```mermaid
flowchart LR
  A["Confirmed text only"] --> B["Validate text length, type, confirmation"]
  B --> C["Verify session-bound challenge"]
  C --> D["Extract explicit section headings"]
  D --> E["F03 splitRawIngredientList: delimiters"]
  D --> F["Nutrition row parser: name, amount, unit, basis"]
  D --> G["Other/ambiguous lines"]
  E --> H["Existing analyzeDeclaredIngredients + active FoodRules"]
  F --> I["Known quantities, unknowns and conflicts"]
  H --> J["Render provisional result"]
  I --> J
  G --> J
  K["Official catalog products, versions, score snapshots"] -. "No writes" .- J
```

### Why no new table?

The feature reads rules from existing catalog services and displays user-confirmed information for a single request. It is neither product creation nor version modification. Keeping a new OCR history table or storing images would add privacy risk without a proposal requirement.
