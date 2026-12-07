# TrueLabel architecture

NestJS bootstraps an Express application in `src/main.ts` and composes domain modules through `src/app.module.ts`. Controllers handle HTTP input, services apply domain rules, and Handlebars views render the response.

## Components

| Component | Source | Responsibility |
| --- | --- | --- |
| Domain features | `src/areas/` | Identity, catalogue, food safety, diet, personal food, community and administration. |
| Request infrastructure | `src/common/` | Shared guards, session/cache support, filters and interceptors. |
| Presentation | `src/shared/views/`, `public/js/`, `public/css/` | Shared server-rendered templates and browser enhancements. |
| Schema changes | `database/migrations/` | Versioned database changes. |

## Maintenance

For a new feature, follow the controller and service of its owning area, then update the view and tests. Keep user uploads outside the public asset directory. See [project rules](PROJECT_RULES.md) for the MVC boundaries.
