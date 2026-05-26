# Phase 1: Code Review & Cleanup

## Summary

Systematic cleanup of the QR Code management application to eliminate technical debt before Phase 2 rearchitecture. No new user-facing features — this is a refactoring-only effort that improves code quality, consistency, and maintainability.

## Changes

### Security & Dead Code Removal
- Deleted `amplify/aws-exports.js` (contained hardcoded GraphQL endpoints and API keys)
- Deleted `lib/FetchQRCodeByShortId.ts` (placeholder stub with no implementation)
- Deleted `lib/amplify-config.ts` (no-op re-export of Amplify module)
- Deleted `app/page.module.css` (unused — dashboard uses MUI exclusively)

### Configuration Fix
- Removed erroneous `"git "` entry from `tsconfig.json` include array

### Commented-Out Code Removal
- `amplify/backend.ts` — removed Pinpoint analytics blocks and associated imports
- `amplify/data/resource.ts` — removed commented-out `authorizationModes` and `defineFunction` blocks
- `components/TopNavBar.tsx` — removed commented-out "Generate New", "Manage QR Codes", "Support" nav links
- `app/validate/[id]/page.tsx` — removed commented-out analytics recording code
- `app/managecodes/page.tsx` — removed commented-out "ALL" ToggleButton

### Status Derivation Consolidation
- Added `GridDisplayStatus` type and `deriveGridDisplayStatus()` function to `lib/deriveEffectiveStatus.ts`
  - Supports: Active, Inactive, Scheduled, Expired, Archived, Undated, Invalid
  - Replaces inline `computeStatus` functions that were duplicated across three files
- `components/AdminGrid.tsx` — replaced inline `computeStatus` with shared `deriveGridDisplayStatus`
- `components/UserGrid.tsx` — replaced inline `computeStatus` with shared `deriveGridDisplayStatus`
- `app/managecodes/page.tsx` — replaced inline `computeStatus` with shared `deriveGridDisplayStatus`

### Field Naming & Bug Fixes
- Completed `text` → `targetUrl` migration in AdminGrid and UserGrid (QRCodeRow type, column definitions, processRowUpdate, useEffect mapping)
- Fixed UserGrid `processRowUpdate` bug: `access` field was incorrectly reading from `newRow.context` instead of `newRow.access`
- Fixed `app/validate/[id]/page.tsx` auth mode from `"identityPool"` to `"userPool"`

### Layout Deduplication
- Created `components/AppLayout.tsx` shared layout (StagingBar → TopNavBar → Breadcrumb → main → Footer)
- Simplified `app/managecodes/layout.tsx` and `app/generatenew/layout.tsx` to use AppLayout

### Unused Import & State Cleanup
- `app/layout.tsx` — removed unused `Amplify`, `Metadata`, `Inter`, `ReactNode`, `CssBaseline`, `Container` imports
- `components/GenerateNew.tsx` — removed unused `Image` import, duplicate `type Category`, fixed `String` → `string` for useCase state
- `app/page.tsx` — removed unused `ClientProviders` import
- `app/print/[shortId]/page.tsx` — removed unused `Snackbar`, `Alert`, `Chip`, `Stack`, `Button` imports
- AdminGrid/UserGrid — removed unused `onSaveClick`/`onCancelClick` functions

### Redundant Amplify.configure Removal
- `app/print/[shortId]/page.tsx` — removed redundant `Amplify.configure(outputs)` (handled by ClientProviders)
- `app/print/[shortId]/custom/page.tsx` — removed redundant `Amplify.configure(outputs)`

### Component Cleanup
- `app/generatenew/page.tsx` — removed unused `refreshKey` state
- `components/GenerateNew.tsx` — replaced custom overlay modals with MUI Dialog components

### Stub Page Upgrades
- `app/error/page.tsx` — now uses `ErrorTemplate` component
- `app/notfound/page.tsx` — now uses `ErrorTemplate` with `notFound` template from `errorTemplates.json`
- `app/admin/page.tsx`, `app/account/page.tsx`, `app/report/page.tsx`, `app/support/page.tsx`, `app/support/FAQ/page.tsx` — upgraded from bare `<h1>` to MUI Typography placeholders

### Formatting & CSS Cleanup
- Applied consistent 2-space indentation across `Footer.tsx`, `StagingBar.tsx`, `validate/[id]/page.tsx`, `assets/[shortId]/page.tsx`
- Fixed broken JSX nesting in `assets/[shortId]/page.tsx`
- `app/globals.css` — removed `@media (prefers-color-scheme: dark)` blocks
- `app/app.css` — removed duplicate `.header` rule, 13 unused CSS classes, commented-out properties

## Testing

All 70 tests pass (5 test files):
- `tests/unit/handler.test.ts`
- `tests/unit/status-derivation.test.ts`
- `tests/unit/validators.test.ts`
- `tests/property/status-derivation.property.test.ts`
- `tests/property/validators.property.test.ts`

## Files Deleted
- `amplify/aws-exports.js`
- `lib/FetchQRCodeByShortId.ts`
- `lib/amplify-config.ts`
- `app/page.module.css`

## Files Added
- `components/AppLayout.tsx`

## No Breaking Changes
- Amplify schema unchanged
- All existing functionality preserved
- No data model changes
