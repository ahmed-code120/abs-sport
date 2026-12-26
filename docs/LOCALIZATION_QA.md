# Localization and RTL QA

## Current state

The UI is French-first and `html` is fixed to French. Arabic database product fields exist, but there is no complete locale switcher, centralized bilingual message catalog, or locale-driven document direction. Arabic RTL support is **not implemented**.

## Required implementation and QA

- Use the existing localization dependency rather than adding a second translation framework.
- Centralize all customer-facing and admin strings; validate that French and Arabic keys remain complete.
- Persist a validated locale preference and set the document `lang` and `dir` (`fr`/`ltr`, `ar`/`rtl`).
- Localize form validation, checkout and tracking errors, empty states, metadata, accessible labels, and admin actions—not only navigation.
- Review layout direction, icons, numeric/price presentation, mixed Arabic/French product content, focus order, dialogs, tables, and mobile navigation.
- Run browser checks at 320px, 390px, tablet, and desktop sizes for both locales; verify no horizontal overflow or unreadable contrast.

No Arabic locale or RTL browser test was completed. French browser checks from earlier work do not constitute bilingual QA.
