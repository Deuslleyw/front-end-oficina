---
name: angular-dashboard-chartjs
description: Plan and evolve Angular 17 dashboards that use REST APIs and Chart.js, preserving the host application's architecture, data contracts, and visual system.
---

# Angular Dashboard with Chart.js

Use this skill when analyzing, planning, implementing, or reviewing an Angular 17 dashboard backed by REST data.

## Workflow

1. Inspect the Angular version, standalone/module architecture, routes, existing dashboard, services, models, styling conventions, and tests before proposing changes.
2. Inspect available API contracts and DTOs before deciding which indicators are possible. Never infer endpoint paths, response properties, date semantics, or business meanings from names alone.
3. Separate verified capabilities from assumptions and backend gaps. If the requested workflow requires approval before implementation, present a concrete diagnosis and proposal first, then wait.
4. Reuse the project's services, models, layout, icon set, theme, and component conventions. Keep data acquisition and aggregation easy to understand and avoid duplicating HTTP calls.
5. Use real API data only. Represent unavailable or insufficient data explicitly; do not create fake metrics to fill a chart. Compute comparisons only for equivalent intervals and meaningful nonzero baselines.
6. Add Chart.js and an Angular wrapper only after checking existing dependencies and the simplest integration compatible with the app. Keep chart instances and subscriptions under lifecycle control; update chart data when filters change.
7. Keep global filters consistent across metrics and charts. Handle loading, partial failures, empty intervals, and retry behavior. Avoid redundant requests when loaded data can safely support local filtering.
8. Preserve the existing visual identity and responsive patterns. Charts need readable labels, useful tooltips, accessible summaries, and layouts that work on small screens.
9. Validate only as requested by the task. When implementation is authorized, use the project's available build and test scripts and report exactly what ran and what remains unverified.

## Dashboard design rules

- Prefer indicators supported directly by verified API fields. For example, a date-based new-client metric requires a trustworthy client creation date; order volume by period requires a trustworthy order date.
- An order description is not a service catalog. Do not rank “most used services” by description unless the API contract confirms descriptions represent stable, comparable service categories.
- Status counts describe current order state, not necessarily completed work within a historical period.
- Treat missing dates separately from zero counts. Do not silently assign undated records to the selected interval.
- Centralize period-boundary and comparison logic, document whether bounds are inclusive, and use the application's locale for labels.
- Prefer declarative data/configuration for charts and keep formatting consistent across cards, axes, tooltips, and empty states.

## Future update standards

- Re-check this application's architecture and the live API contract for every new indicator; do not assume backend capabilities remain unchanged.
- Keep existing endpoint semantics, authentication, and status handling intact. Any backend change must be separately scoped and supported by backend code evidence.
- Keep components focused, types explicit, errors visible, and period calculations reusable.
- Update relevant tests for date boundaries, empty/partial data, comparisons, and chart updates when those behaviors are changed.
- Record limitations and the exact source endpoints/fields used so future maintainers can trace every displayed value.
