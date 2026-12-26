# F24 AI-assisted development disclosure

**Member C — Nusaiba Nusrat Zaman**

The feature was developed with substantial assistance from ChatGPT/Codex/Dot during Sprint 4, including repository/requirements inspection, architecture and implementation suggestions, source-code generation and editing (Python, TypeScript, Handlebars and JavaScript), test design and execution, defect investigation, documentation drafting, and preparation of this contribution for review. The assistant work on separate components was coordinated and integrated in a feature branch. This is not a claim of independent hand-written authorship.

## Developer accountability

- Review the entire diff, each logic file, the test evidence and documentation yourself before presenting or submitting under your name. Explain every key decision using the file map and viva practice, and independently reproduce the demo.
- Correct generated mistakes, identify limitations, and disclose assistance in the form required by the faculty. Do not use the generated questions/answers to imply that you personally implemented work without assistance.
- Use actual logs, screenshots and Git history; do not represent mocked output as genuine OCR, or technical tests as safety guarantees.
- Faculty eligibility of the proposal's AI/ML exception for Python/Tesseract is not verified. The feature stays photo-disabled by default until approval. No claim of faculty authorization, medical validation or production deployment is made.
- Runtime photo extraction is local Tesseract via the modular private FastAPI service, not a call to ChatGPT or a paid/third-party generative AI API. Synthetic test images are non-sensitive controlled fixtures. Neither those fixtures nor OCR confidence establish real-world accuracy across package designs, languages or lighting.

The intended academic goal of this documentation is understanding and defendability, not disguising AI assistance. See [test report](F24_TEST_REPORT.md) for factual test evidence and [code quality report](F24_CODE_QUALITY_REPORT.md) for review findings and checks.
