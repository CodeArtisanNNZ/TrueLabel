<div align="center">

<a href="https://truelabel-dhrubo.azurewebsites.net/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/images/logo-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./public/images/logo.png" />
    <img alt="TrueLabel — Food Quality, Safety & Diet" src="./public/images/logo.png" width="320" />
  </picture>
</a>

<h3>Explainable Food Quality, Safety Verification &amp; Personalized Allergen Intelligence</h3>

<p>
  <a href="https://truelabel-dhrubo.azurewebsites.net/"><img src="https://img.shields.io/badge/Live_Demo-Azure-059669?style=for-the-badge&logo=azure&logoColor=white" alt="Live Demo on Azure" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Release-v4.1.0_(Sprint_4)-047857?style=flat-square" alt="Release v4.1.0 Sprint 4" />
  <img src="https://img.shields.io/badge/NestJS-10-E0234E?style=flat-square&logo=nestjs&logoColor=white" alt="NestJS 10" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/PostgreSQL-Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=white" alt="PostgreSQL / Supabase" />
  <img src="https://img.shields.io/badge/TypeORM-0.3-FE0803?style=flat-square" alt="TypeORM" />
  <img src="https://img.shields.io/badge/Handlebars-SSR-F0772B?style=flat-square&logo=handlebarsdotjs&logoColor=white" alt="Handlebars SSR" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-Light%20%2F%20Dark-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Jest-75_unit_%2B_10_E2E_suites-C21325?style=flat-square&logo=jest&logoColor=white" alt="Jest Tests" />
</p>

<p>
  <a href="https://truelabel-dhrubo.azurewebsites.net/">Live App</a> &middot;
  <a href="#core-features">Features</a> &middot;
  <a href="#stakeholder-roles">Roles</a> &middot;
  <a href="#demo-accounts">Demo Accounts</a> &middot;
  <a href="#architecture">Architecture</a> &middot;
  <a href="#getting-started">Getting Started</a> &middot;
  <a href="#database-migrations">Migrations</a> &middot;
  <a href="#testing">Testing</a>
</p>

</div>

---

## Live Deployment & Demonstration

- **Live Application URL:** [https://truelabel-dhrubo.azurewebsites.net/](https://truelabel-dhrubo.azurewebsites.net/)
- **Release:** `v4.1.0` (Sprint 4 in progress)
- **Sprint 1 Video Walkthrough:** [https://ogsubmission.vercel.app/watch/T1Nv1JtUjvK](https://ogsubmission.vercel.app/watch/T1Nv1JtUjvK)
- **Sprint 2 Video Walkthrough:** [https://ogsubmission.vercel.app/watch/KL-vlpaJzjt](https://ogsubmission.vercel.app/watch/KL-vlpaJzjt)

| Resource | Link | Description |
| :--- | :--- | :--- |
| **Live Platform** | [`truelabel-dhrubo.azurewebsites.net`](https://truelabel-dhrubo.azurewebsites.net/) | Live production deployment hosted on Azure |
| **Food Catalog** | [`/catalog`](https://truelabel-dhrubo.azurewebsites.net/catalog) | Search packaged foods, inspect nutrition facts, and view 0–100 quality scores |
| **Camera Barcode Scanner (OCR)** | [`/catalog/scan`](https://truelabel-dhrubo.azurewebsites.net/catalog/scan) | Public live camera & photo OCR barcode scanner opening food catalog dossiers |
| **Food-label OCR (F24)** | `/catalog/label-ocr` (feature branch / local staging) | Consumer / manufacturer reviews label text before read-only F03 analysis; photo extraction disabled until faculty approval and private OCR service configuration |
| **Food Comparison** | [`/catalog/compare`](https://truelabel-dhrubo.azurewebsites.net/catalog/compare) | Compare up to 3 same-category foods side by side per 100g/100ml |
| **Personal Dietary Profile** | [`/personal/profile`](https://truelabel-dhrubo.azurewebsites.net/personal/profile) | Consumer allergen & dietary preference profile (Big-9 allergens, 7 lifestyles, nutrition thresholds) |
| **Compatibility Checker** | [`/personal/compatibility`](https://truelabel-dhrubo.azurewebsites.net/personal/compatibility) | Dual-basis nutrition & dietary compatibility checker (per-serving / per-100g) |
| **Better-Fit Recommendations** | [`/personal/recommendations`](https://truelabel-dhrubo.azurewebsites.net/personal/recommendations) | Same-category, conflict-free food alternatives with transparent ranking |
| **Watchlist** | [`/personal/watchlist`](https://truelabel-dhrubo.azurewebsites.net/personal/watchlist) | Saved foods with per-item mute and alert preferences |
| **Scan History** | [`/personal/history`](https://truelabel-dhrubo.azurewebsites.net/personal/history) | Timestamped barcode and batch safety checks |
| **Notifications** | [`/personal/notifications`](https://truelabel-dhrubo.azurewebsites.net/personal/notifications) | Score changes, label updates, recalls, status bans, certificate expiries & weekly digests |
| **Weekly Diet Plans** | [`/diet/plans`](https://truelabel-dhrubo.azurewebsites.net/diet/plans) | Personalized 7-day × 4-meal weekly diet plans with swaps & adherence |
| **Recovery Diet Plans** | [`/diet/recovery`](https://truelabel-dhrubo.azurewebsites.net/diet/recovery) | 1–3 day corrective recovery plans with medical-help triage gate |
| **Batch & Expiry Checker** | [`/safety/batches`](https://truelabel-dhrubo.azurewebsites.net/safety/batches) | Check batch codes, manufacturing dates, expiry & flagged status |
| **Recalls & Safety Alerts** | [`/safety/alerts`](https://truelabel-dhrubo.azurewebsites.net/safety/alerts) | Active food recalls, advisories & audit history |
| **Safety Documents Registry** | [`/safety/documents`](https://truelabel-dhrubo.azurewebsites.net/safety/documents) | Verified lab reports and compliance certificates |
| **Verify Manufacturer Licence** | [`/safety/licence/verify`](https://truelabel-dhrubo.azurewebsites.net/safety/licence/verify) | Cross-check BSTI, BFSA, FDA, and Halal licences |
| **Community Portal** | [`/community`](https://truelabel-dhrubo.azurewebsites.net/community) | Consumer experiences, reactions & verified expert Q&A |
| **TrueLabel Journal (Blog/Vlog)** | [`/blog`](https://truelabel-dhrubo.azurewebsites.net/blog) | Medium-style editorial guides & embedded YouTube/Vimeo video vlogs |
| **Standards & Methodology** | [`/about`](https://truelabel-dhrubo.azurewebsites.net/about) | Platform scoring methodology and transparency standards (`v4.1`) |
| **Sign In** | [`/auth/login`](https://truelabel-dhrubo.azurewebsites.net/auth/login) | Access role-specific dashboards using the [demo accounts](#demo-accounts) |

---

<p align="center">
  <img alt="TrueLabel landing page" src="./public/images/hero-landing.jpeg" width="760" style="max-width: 100%; border-radius: 10px;" />
</p>

**Home page**

---

## Sprint Status

| Sprint | Status | Features |
| :---- | :---- | :---- |
| **Sprint 1** | Done | F01 (food catalog discovery & management), F06 (certification & licence verification), F11 (credibility-weighted reviews), F13 (complaint & counterfeit reporting), F16 (food preference & allergen profile) |
| **Sprint 2** | Done | F03 (ingredient, additive & allergen analysis), F04 (explainable 0–100 food quality score), F07 (batch, manufacturing & expiry checker), F17 (better-fit recommendations), F18 (compatibility checker), N5 (community portal & expert Q&A) |
| **Sprint 3** | Done | F05 (same-category comparison), F08 (recalls & safety alerts), F12 (moderation workflow), F14 (report investigation & tracking), F20 (watchlist, scan history & change alerts), F21 (formulation & label version tracking), N4 (weekly diet plan generator), N6 (health & food blog/vlog) |
| **Sprint 4** | In Progress | **Done:** N3 (recovery diet plan + medical-help gate), Admin/Inspector `DietTemplate` governance (`/admin/diet-templates`), F20 scheduled cron jobs (`@nestjs/schedule`), Medium-style Journal UI, PostgreSQL migration CLI.<br/>**Remaining:** F10 (safety analytics dashboard), F24 (label OCR service), N1 (intake log), N2 (harmful-intake detection) |

> **Note:** N5, F17, and F18 were planned for Sprint 3 in the project proposal but completed in Sprint 2; F11 and F13 were completed in Sprint 1. N3 ships with a typed `HarmfulIntakeAlertEvent` hook so Member B's N2 plugs in directly once merged.

---

## Overview

Packaged food labels are often hard to interpret, conceal harmful additives behind technical codes, and leave families guessing about allergens and manufacturer legitimacy. **TrueLabel** bridges the gap between everyday consumers, compliant food brands, and regulatory safety inspectors on a single verifiable platform.

Built with **NestJS**, **TypeORM**, **Handlebars (SSR)**, and **PostgreSQL (Supabase)** following a strict **Model-View-Controller (MVC) Areas** architecture, TrueLabel combines explainable food quality scoring, automated Big-9 allergen warnings, batch/recall tracking, accredited document auditing, credibility-weighted community feedback, and rule-based weekly & recovery diet planning.

---

## Core Features

### 1. Food Catalog, Camera OCR Scanner, Scoring, Comparison & Versioning (`food-catalog` & `admin`)
- **Multi-Facet Discovery (`F01`)**: Filter packaged products by keyword, category, brand, dietary tags, quality score tier (`minScore`), or direct barcode lookup (`/catalog/barcode/:barcode`).
- **Public Camera OCR Barcode Scanner (`/catalog/scan`)**: Accessible without login; scans package barcodes via live camera or uploaded label photos using client-side **Tesseract.js OCR** (with optional native `BarcodeDetector`), GS1 check-digit validation (`BarcodeOcrParser`), UPC-A/EAN-13 fallback, and direct navigation to the matched dossier.
- **Rule-Based Ingredient, Additive & Allergen Analysis (`F03`)**: Matches declared ingredients and `E-code`/`INS`/`CI` additives against an admin-maintained `FoodRule` registry (`/admin/rules`), separating verified ingredients from unknown/unclassified items (never assumed safe).
- **Explainable 0–100 Quality Score (`F04`)**: Computes a reproducible 5-pillar weighted score with admin-configurable weights (`/admin/scoring`), `FoodScoreSnapshot` audit history, provisional labels, and statutory quarantine caps on banned foods.
- **Same-Category Food Comparison (`F05`)**: Compares up to three foods in the same category (`/catalog/compare` + floating comparison tray) across score pillars, standardized per-100g/100ml nutrition, ingredients, allergens, and certifications.
- **Formulation & Label Change Tracking (`F21`)**: Stores versioned snapshots (`FoodProductVersion`) of ingredient lists and nutrition panels with diffs highlighting added/removed allergens and flagged additives.

### 2. Personalized Allergen Profiling, Compatibility, Recommendations & Watchlist (`personal-food`)
- **Saved Health, Allergen & Metabolic Profiles (`F16` & `N4` Foundation)**: Consumers configure Big-9 allergens, **7 dietary lifestyles** (`Vegan`, `Vegetarian`, `Gluten-Free`, `Dairy-Free`, `Halal`, `Kosher`, `Keto`), custom avoided ingredients, per-serving nutrient thresholds (`maxSugarPerServing`, `maxSodiumPerServing`, `maxSaturatedFatPerServing`, `minProteinPerServing`, `minFiberPerServing`), and body metrics (Mifflin-St Jeor BMR/TDEE, macro splits, WHO daily ceilings, and clinical safe-floor/pediatric advisories). Contradicting ingredients are flagged even when a product claims a conflicting dietary tag.
- **Dual-Basis Compatibility Checker (`F18`)**: Evaluates any catalog food on `per_serving` or `per_100g` basis (`/personal/compatibility`), marking missing nutrients explicitly as `Unknown` and auditing declared `dietaryTags` for ingredient contradictions.
- **Better-Fit Food Recommendations (`F17`)**: Finds higher-scoring, conflict-free alternatives strictly within the same category and subcategory (`/personal/recommendations`) with transparent ranking explanations and a SQL-backed search combobox (`/personal/recommendations/search`).
- **Watchlist, Scan History, Change Alerts & Cron Jobs (`F20`)**: Consumers save foods with per-item mute/event rules (`/personal/watchlist`), revisit timestamped barcode and batch checks (`/personal/history`), receive alerts (`/personal/notifications`) for score changes, label edits, recalls (`F08`), status bans, and consolidated certificate expiries (`F06`), opt into OneSignal web push, and receive optional weekly digests. Powered by **`F20AlertSchedulerService` (`@nestjs/schedule`)** running daily expiry sweeps (`08:00`) and Monday weekly digests (`09:00`), sending nothing on empty weeks (disable via `DISABLE_CRON=true`).

### 3. Weekly & Recovery Diet Plans + Template Governance (`diet` & `admin`)
- **Weekly Diet Plan Generator (`N4`)**: Builds 7-day × 4-meal plans (`/diet/plans`) from active, conflict-free catalog foods calibrated to Mifflin-St Jeor targets, with `<18` / safe-floor blocking advisories, swaps within `±15%` daily tolerance, clamped pagination, and meal check-off adherence tracking (extensible hook ready for `N1`).
- **Recovery Diet Plan (`N3`)**: Generates short **1–3 day** corrective meal schedules (`/diet/recovery`) from approved, cited recovery templates after nutrient-overload alerts (sodium, sugar, saturated fat, calories). **Safety gate:** `allergen_reaction`, `recall_contamination`, and `expired_or_flagged_batch` alerts strictly block plan generation and render urgent **"Seek medical help"** guidance instead. Includes an `@OnEvent(DOMAIN_EVENTS.HARMFUL_INTAKE_ALERT_CREATED)` hook ready for Member B's `N2`.
- **Admin & Inspector `DietTemplate` Governance (`/admin/diet-templates`)**: Admins create/pause sourced weekly and recovery templates (macro splits must sum to `100%`, recovery durations `1–3` days); Inspectors and Admins review and approve/return templates with audit timestamps. Only approved, active templates are used to generate plans.

### 4. Food Safety Documents, Batches, Recalls & Licence Verification (`food-safety`)
- **Compliance Accreditation Uploads (`F06`)**: Manufacturers submit lab reports, ISO/Halal certificates, and statutory filings (`/safety/documents/upload`); inspectors record approved/rejected decisions with mandatory audit reasons.
- **Public Licence Lookup (`F06`)**: Cross-check BSTI, BFSA, FDA, and Halal manufacturer licences (`/safety/licence/verify`).
- **Batch, Manufacturing Date & Expiry Checker (`F07`)**: Checks batch codes and dates (`/safety/batches`) returning valid, expired, recalled, suspicious, or cannot confirm — automatically saved to consumer scan history (`batch_check`).
- **Food Recalls & Safety Alerts (`F08`)**: Inspectors issue recalls/advisories with severity, reason, and affected dates (`/safety/alerts`), displaying warning banners on product pages and notifying watchers via `F20`.

### 5. Community Reviews, Moderation, Reports & Expert Q&A (`community`)
- **Credibility-Weighted Reviews (`F11`)**: Consumers post structured ratings with server-computed credibility weighting; manufacturers can reply officially.
- **Audited Moderation Workflow (`F12`)**: Flagged reviews, posts, and comments enter `/community/content-flags` where admins hide or restore content with documented reasons.
- **Complaint Reporting & Investigation (`F13` & `F14`)**: Consumers report counterfeit/spoiled/mislabelled food with private photo evidence (Supabase Storage + local fallback); inspectors assign, track transitions, and resolve complaints.
- **Community Portal & Expert Q&A (`N5`)**: Separate feed (`/community`) for experiences, reactions, nested comments, and tagged questions with verified expert badges.

### 6. TrueLabel Journal — Health & Food Blog/Vlog (`content`)
- **Medium-Style Editorial Publication (`N6`)**: Calm, distraction-free reading experience at `/blog` and `/blog/post/:slug` featuring horizontal underline topic tabs, hairline-separated story rows, serif editorial prose (`680px` reader), scroll progress bar, embedded YouTube/Vimeo video vlogs (allowed-host validated), and linked catalog foods below each story.
- **Admin Editorial Workflow (`/blog/admin`)**: Draft, schedule, publish, and archive posts with automatic host validation and XSS-safe HTML rendering.

### 7. Role-Tailored Navigation, Security & Offline PWA (`identity` & `common`)
- **Four Dedicated Role Workspaces**: Tailored dashboards and menus for **Consumers**, **Food Manufacturers**, **Safety Inspectors**, and **System Administrators**.
- **Defense-in-Depth Security**: Session auth (`bcryptjs`), `@Roles(...)` RBAC guards, CSRF protection, auth rate limiting, and friendly 401/403/404/400 views.
- **Offline Grocery-Aisle PWA & Dark Mode**: Service worker (`public/sw.js`), offline product snapshots, and instant Light/Dark switching without FOUC.

---

## Stakeholder Roles

| Role | Primary Capabilities | Access Boundaries |
| :--- | :--- | :--- |
| **Guest** | Browse catalog, scanner, comparisons, verified documents, licences, recalls, community feed & blog | Read-only; cannot review, report, watch, or save profiles |
| **Consumer** | All guest capabilities + dietary profile, compatibility, recommendations, watchlist, scan history, change alerts, weekly & recovery diet plans, reviews, reports, community posts/Q&A | Cannot edit catalog products, upload certificates, or moderate content |
| **Food Manufacturer** | Register & manage own products/versions/batches, upload compliance certificates, post official review replies | Cannot edit another brand's products or approve own documents |
| **Safety Inspector** | Audit safety certificates, investigate complaints, issue/close recalls, answer Q&A with expert badge, review/approve diet templates | Cannot manage users or alter scoring weights |
| **Administrator** | Full system governance, user/role management, food rule base (`/admin/rules`), scoring weights (`/admin/scoring`), diet template CRUD (`/admin/diet-templates`), moderation queue (`/community/content-flags`), blog publishing (`/blog/admin`), product ban/reinstate/delete | Full platform administration with enforced validation & CSRF controls |

---

## Demo Accounts

The database seed (`npm run seed`) provisions demo accounts for every role. All demo accounts use the password **`password123`**:

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Consumer** | Sharah Consumer | `consumer@truelabel.demo` | `password123` |
| **Manufacturer** | PureHarvest & Aarong Dairy | `manufacturer@truelabel.demo` | `password123` |
| **Safety Inspector** | Dr. Marcus Vance (Inspector) | `inspector@truelabel.demo` | `password123` |
| **Administrator** | Lead System Admin | `admin@truelabel.demo` | `password123` |

> Additional seeded manufacturer accounts (`pran@truelabel.demo`, `nestle@truelabel.demo`, `oatly@truelabel.demo`, `heinz@truelabel.demo`) and a secondary consumer (`tariq.consumer@truelabel.demo`) are included in [`src/config/seeds/users.seed.ts`](./src/config/seeds/users.seed.ts).

---

## Architecture

TrueLabel enforces strict **Model-View-Controller (MVC)** separation organized by **Domain Areas**:

```mermaid
flowchart TD
    subgraph Client ["Browser / Client"]
        User(["User / Stakeholder"])
        VP["Mock Viewport<br/>Rendered UI · Forms · Links · Interactive Controls"]
        Req["HTTPS Request<br/>(GET / POST / Form Submit)"]
        Res["Rendered HTML Response"]
    end

    subgraph Area_Module ["Area Module (e.g. diet.module.ts)"]
        subgraph Controller_Layer ["Controller Layer — thin"]
            Ctrl["Area Controller<br/>Route mapping · DTO validation<br/>Guards / RBAC · Service call<br/>ViewModel or redirect"]
        end

        subgraph Service_Layer ["Model Layer — Domain Services (thick)"]
            Svc["Domain Service & Pure Engines<br/>Business rules · Algorithms<br/>Transactions · Events / Cron<br/>TypeORM repository calls"]
        end

        subgraph Model_Layer ["Model Layer — Entities & DTOs"]
            Model["TypeORM Entities<br/>class-validator DTOs<br/>Schema constraints"]
        end

        subgraph View_Layer ["View Layer"]
            View["Handlebars (.hbs) templates<br/>Semantic HTML · Tailwind CSS<br/>Registered HBS helpers only"]
        end
    end

    DB[("PostgreSQL / Supabase<br/>(sql.js fallback in dev)")]

    User -->|"Interacts with UI"| VP
    VP -->|"Triggers action"| Req
    Req --> Ctrl
    Ctrl -->|"Validated DTO"| Svc
    Svc <--> Model
    Model <--> DB
    Svc -->|"Domain data"| Ctrl
    Ctrl -->|"ViewModel"| View
    View --> Res
    Res -->|"Renders updated view"| VP
```

### Project Structure

```text
TrueLabel/
├── src/
│   ├── main.ts                         # NestJS bootstrap, sessions, CSRF middleware & HBS helpers
│   ├── app.module.ts                   # Root module (EventEmitter, ScheduleModule, Cache, Areas)
│   ├── config/                         # TypeORM (PostgreSQL / sql.js fallback), Supabase & SeedService
│   ├── common/
│   │   ├── cache/                      # AppCacheService & Redis session store
│   │   ├── decorators/                 # @Roles(), @CurrentUser()
│   │   ├── events/                     # Domain event contracts (incl. Recall & HarmfulIntakeAlert)
│   │   ├── filters/                    # AuthExceptionFilter (friendly 401/403/404/400 handling)
│   │   ├── guards/                     # AuthenticatedGuard, RolesGuard, CsrfGuard, AuthThrottlerGuard
│   │   └── interceptors/               # CacheHeadersInterceptor
│   ├── areas/
│   │   ├── home/                       # Landing page, About (v4.1), Contact, Terms, Privacy, Cache Policy
│   │   ├── identity/                   # Auth (login/register/logout) & role-specific Dashboards
│   │   ├── food-catalog/               # F01 catalog, OCR scanner, F03 analysis, F04 scoring, F05 comparison, F21 versions
│   │   ├── personal-food/              # F16 profile, F17 recommendations, F18 compatibility, F20 watchlist/alerts/cron
│   │   ├── diet/                       # N4 weekly diet plan generator & N3 recovery diet plan + medical-help gate
│   │   ├── food-safety/                # F06 documents & licences, F07 batches, F08 recalls & alerts
│   │   ├── community/                  # F11 reviews, F12 moderation, F13/F14 reports, N5 portal & Q&A
│   │   ├── content/                    # N6 TrueLabel Journal (Medium-style blog/vlog)
│   │   └── admin/                      # F03 rules, F04 scoring weights, N3/N4 diet template governance
│   ├── shared/views/                   # Main layout, navbar, footer, pagination, 403 & 404 pages
│   └── scripts/
│       ├── seed.ts                     # Standalone CLI database seeder
│       └── migrate.ts                  # PostgreSQL migration generator & runner CLI
├── database/migrations/                # Versioned idempotent SQL migrations (incl. N3/diet templates)
├── docs/
│   ├── guides/                         # GIT_WORKFLOW_GUIDE.md, IMPLEMENTATION_PLAN.md, README_F11_F13.md
│   └── CODEBASE_GUIDE.pdf / .tex       # Architecture documentation & feature guides
├── public/
│   ├── css/style.css                   # Custom editorial typography, FDA panel, scanner animations & dark mode
│   ├── js/                             # Barcode OCR scanner, food picker, serving scaler, compare tray, offline & push
│   ├── images/                         # Brand logos, emblem marks & hero media
│   ├── push/onesignal/                 # OneSignal push service worker
│   ├── sw.js                           # Offline resilience service worker
│   └── favicon.png                     # Site favicon
└── test/                               # End-to-end integration test suites (10 E2E suites)
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend Framework** | NestJS 10, Express, TypeScript 5.7, `@nestjs/schedule`, `@nestjs/event-emitter` |
| **Server-Side Views** | Handlebars (`hbs`) with custom domain helpers |
| **Styling & Design** | Pre-compiled Tailwind CSS + custom editorial, scanner & dark-mode CSS (`public/css/style.css`) |
| **Barcode OCR & PWA** | Client-side Tesseract.js OCR + native `BarcodeDetector` fallback, Service Worker (`public/sw.js`), OneSignal Web Push |
| **Database & ORM** | PostgreSQL (Supabase) via TypeORM 0.3, with zero-config `sql.js` (SQLite) offline fallback |
| **File Storage** | Supabase Private Storage Bucket (`report-evidence`) with local private fallback |
| **Authentication & Security** | `express-session`, `bcryptjs`, `class-validator`, CSRF Guard, RBAC RolesGuard |
| **Testing** | Jest, `@nestjs/testing`, Supertest |
| **Hosting** | Azure ([truelabel-dhrubo.azurewebsites.net](https://truelabel-dhrubo.azurewebsites.net/)) |

---

## Getting Started

### Prerequisites

- **Node.js** `>= 18.x` and **npm** `>= 9.x`
- *(Optional)* A **PostgreSQL** or **Supabase** database — if `DATABASE_URL` is omitted, TrueLabel automatically runs with a local `sql.js` SQLite database for offline development.

### 1. Clone & Install

```bash
git clone https://github.com/heisenberg-611/TrueLabel.git
cd TrueLabel
npm install
```

### 2. Configure Environment Variables

```bash
cp .env.example .env
```

| Variable | Required | Description |
| :--- | :---: | :--- |
| `PORT` | No | Server port (default: `3000`) |
| `SESSION_SECRET` | Yes | Long random string used to sign session cookies |
| `DATABASE_URL` | Optional | PostgreSQL / Supabase connection URI (falls back to local `sql.js` if omitted) |
| `DB_SYNC` | No | Set `false` in production to rely on SQL migrations in `database/migrations/` |
| `DISABLE_CRON` | No | Set `true` to disable F20 scheduled cron jobs (`f20-cert-expiry-sync`, `f20-weekly-digest`) |
| `SUPABASE_URL` | Optional | Supabase project URL |
| `SUPABASE_ANON_KEY` | Optional | Supabase anonymous public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Server-only key for private `report-evidence` photo uploads (never exposed to browser) |

### 3. Migrate & Seed the Database

```bash
npm run db:migrate
npm run seed
```

### 4. Run the Application

```bash
# Development mode (watch)
npm run start:dev

# Production build & start
npm run build
npm run start:prod
```

Visit **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## Database Migrations

TrueLabel includes a built-in PostgreSQL migration generator and runner CLI ([`src/scripts/migrate.ts`](./src/scripts/migrate.ts)) that tracks applied files in `schema_migrations` and automatically comments out destructive `DROP` statements for manual review.

```bash
# Generate SQL diff from TypeORM entities AND apply immediately
npm run db:migrate:sync -- add_my_change

# Generate SQL diff file only (review before applying)
npm run db:migrate:generate -- add_my_change

# Apply pending migrations in database/migrations/
npm run db:migrate
npm run db:migrate:dry-run      # Preview pending files without executing
npm run db:migrate:prod         # Compiled dist/scripts/migrate.js

# Baseline an existing migrated DB once
npm run db:migrate -- --baseline
```

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run start:dev` | Start NestJS in watch mode for local development |
| `npm run build:css` | Compile and minify Tailwind CSS to `public/css/tailwind.min.css` |
| `npm run build` | Build minified Tailwind CSS, compile TypeScript, and copy view assets to `dist/` |
| `npm run start:prod` | Run the compiled production server (`node dist/main`) |
| `npm run seed` | Seed the database with demo users, products, licences, safety records, and 7 diet templates |
| `npm run seed:prod` | Run the compiled seeder against the production build |
| `npm run db:migrate` | Apply pending PostgreSQL SQL migrations |
| `npm run db:migrate:dry-run` | Preview pending SQL migrations without executing |
| `npm run db:migrate:generate` | Generate a timestamped SQL migration diff from TypeORM entities |
| `npm run db:migrate:sync` | Generate a SQL diff and apply safe statements immediately |
| `npm test` | Run the full Jest unit test suite |
| `npm run test:cov` | Generate code coverage report |
| `npm run test:e2e` | Run end-to-end integration tests |
| `npm run format` | Format source and test files with Prettier |

---

## Testing

TrueLabel maintains collocated unit test suites and end-to-end integration specs covering controllers, pure domain engines, orchestrator services, schedulers, DTO validation, migration helpers, security guards, exception filters, and dark-mode integrity.

```bash
# Run all unit test suites
npm test

# Run all E2E integration suites (requires DB reachability)
npm run test:e2e
```

- **75 unit test suites** (`660` unit tests in `src/**/*.spec.ts`)
- **10 E2E integration test suites** (`test/catalog.e2e-spec.ts`, `test/community-workflows.e2e-spec.ts`, `test/f17-recommendations.e2e-spec.ts`, `test/f18-compatibility.e2e-spec.ts`, `test/f21-n6-sprint3.e2e-spec.ts`, `test/n3-recovery-diet.e2e-spec.ts`, `test/n4-diet-plan.e2e-spec.ts`, `test/n5-community.e2e-spec.ts`, `test/personal-food.e2e-spec.ts`, `test/safety.e2e-spec.ts`)

---

<details>
<summary><strong>Route Reference (Click to expand)</strong></summary>

| Area | Method & Route | Access | Purpose |
| :--- | :--- | :--- | :--- |
| **Home** | `GET /`, `/about`, `/contact`, `/terms`, `/privacy`, `/cache-policy` | Public | Landing page & standards documentation (`v4.1`) |
| **Auth** | `GET/POST /auth/login`, `GET/POST /auth/register`, `POST /auth/logout` | Public / Auth | Session authentication |
| **Dashboards** | `GET /dashboard` (`consumer`, `manufacturer`, `inspector`, `admin`) | Role-gated | Role-tailored workspaces & admin user CRUD |
| **Catalog** | `GET /catalog`, `/catalog/scan`, `/catalog/compare`, `/catalog/product/:id`, `/catalog/product/:id/versions`, `/catalog/barcode/:barcode` | Public | Food discovery, OCR scanner, comparison, scoring, nutrition & version history |
| **Catalog Manage** | `GET/POST /catalog/manage/create`, `/:id/edit`, `/:id/archive`, `/:id/ban`, `/:id/unban`, `/:id/delete` | Manufacturer, Admin | Product lifecycle & regulatory ban governance |
| **Personal Food** | `GET/POST /personal/profile`, `GET /personal/compatibility`, `GET /personal/recommendations`, `GET/POST /personal/watchlist*`, `GET/POST /personal/history*`, `GET/POST /personal/notifications*` | Consumer, Admin | Dietary profile, compatibility checker, recommendations, watchlist, scan history & change alerts |
| **Weekly Diet Plans** | `GET /diet/plans`, `POST /diet/plans/generate`, `GET /diet/plans/:id`, `GET/POST /diet/plans/:id/items/:itemId/swap`, `POST .../toggle`, `POST .../archive` | Consumer | Personalized 7-day × 4-meal diet plans, swaps & adherence |
| **Recovery Diet Plans** | `GET /diet/recovery`, `POST /diet/recovery/generate`, `GET /diet/recovery/:id` | Consumer | 1–3 day recovery plans citing approved templates & urgent medical-help triage |
| **Admin Governance** | `GET/POST /admin/rules*`, `GET/POST /admin/scoring*`, `GET/POST /admin/diet-templates*` | Admin (Inspector reviews templates) | F03 food rules, F04 scoring weights & N3/N4 diet template governance |
| **Food Safety** | `GET /safety/documents`, `/safety/licence/verify`, `/safety/batches`, `/safety/alerts` | Public | Safety registry, licence lookup, batch checker & recalls |
| **Safety Actions** | `GET/POST /safety/documents/upload`, `POST /safety/documents/:id/review`, `GET/POST /safety/batches/register`, `GET/POST /safety/alerts*` | Role-gated | Certificate uploads/reviews, batch registration & recall issuance |
| **Community** | `GET /community`, `/community/products/:id/reviews`, `/community/expert-queue`, `/community/content-flags`, `/community/reports/*` | Public / Role-gated | Reviews, moderation queue, incident reports & expert Q&A |
| **Journal (Blog/Vlog)** | `GET /blog`, `GET /blog/post/:slug`, `GET/POST /blog/admin*` | Public / Admin | Medium-style articles, YouTube/Vimeo vlogs & editorial management |

</details>

---

## Academic Context

Developed as part of **CSE470 — Software Engineering** at **BRAC University (Group 7)**, strictly adhering to MVC architectural discipline, role-based access boundaries, and automated verification.

- **Sprint 1 Video Walkthrough:** [https://ogsubmission.vercel.app/watch/T1Nv1JtUjvK](https://ogsubmission.vercel.app/watch/T1Nv1JtUjvK)
- **Sprint 2 Video Walkthrough:** [https://ogsubmission.vercel.app/watch/KL-vlpaJzjt](https://ogsubmission.vercel.app/watch/KL-vlpaJzjt)
- **Live Deployment:** [https://truelabel-dhrubo.azurewebsites.net/](https://truelabel-dhrubo.azurewebsites.net/)

<div align="center">
  <br />
  <sub>Built with care by Team TrueLabel &middot; <a href="https://truelabel-dhrubo.azurewebsites.net/">truelabel-dhrubo.azurewebsites.net</a></sub>
</div>

## F24 Food-label OCR — Member C, Sprint 4

For local/staging configuration and the Python service, see [OCR service setup](ocr-service/README.md). For the code walkthrough, start with [F24 File Map](docs/sprint4/F24_FILE_MAP.md), [bilingual logic guide](docs/sprint4/F24_LOGIC_EXPLANATION.md), and [viva questions](docs/sprint4/F24_VIVA_PREPARATION.md). [API documentation](docs/sprint4/F24_API_DOCUMENTATION.md), [test evidence](docs/sprint4/F24_TEST_REPORT.md), [code quality report](docs/sprint4/F24_CODE_QUALITY_REPORT.md), and [demo script](docs/sprint4/F24_DEMO_SCRIPT.md) describe the feature and outstanding approval/deployment gates. This feature does not modify verified catalog records or produce an official food-quality score.
