# TrueLabel — Sprint 2 individual record

Nusaiba Nusrat Zaman | CSE470 | Section 05 | Group 07

## Sprint goals and attainment

- F11: one review per consumer/product, four rating dimensions, account-age credibility weighting, visible-review aggregation, author edit/delete, manufacturer responses.
- F13: food complaint submission, reference numbers, batch grouping, validated optional image evidence, private reporter/staff access.
- Both core features were merged upstream in [PR #4](https://github.com/shovon05/TrueLabel/pull/4) on 18 November 2026. The personal fork was fast-forwarded on 7 December 2026.
- Full acceptance is not yet confirmed: verified purchase/batch credibility bonuses are not awarded until trusted evidence infrastructure exists; no self-reported evidence is treated as verified. Cloud photo storage requires a private bucket and server-only service role key; the application supports private local storage for demonstrations.

## Test plan and evidence

Automated test files exist for ReviewController, ReviewService, CredibilityCalculator, ReportController, ReportService, and ReportEvidenceService. Test execution is not claimed here. The verification workflow uses a separate SQLite/sql.js test environment, with no live database credentials.

Manual demo: create a review, reject a duplicate, edit/delete a review, submit a complaint, check its reference, confirm same-batch grouping, and verify that another consumer cannot access private evidence.

## AI usage disclosure

ChatGPT assisted with repository/SRS comparison, fork synchronization, identifying verification gaps, drafting this record and configuring automated verification. Earlier AI-assisted development must also be disclosed accurately by the student. The student's ability to explain every code path has not been confirmed; no claim of independent implementation or test success is made.

## SRS update text (individual contribution only)

Sprint 2 goal: F11 and F13 community features.
Attainment: Core source merged in PR #4; verification pending; evidence-based bonus awaits trusted batch/purchase data.
Features: F11 and F13 core implementation merged; do not mark fully Done until acceptance and tests are confirmed.
