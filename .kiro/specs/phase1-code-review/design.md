# Design Document: Phase 1 Code Review & Cleanup

## Overview

This design covers the systematic cleanup and consolidation of the Phase 1 QR Code management application (`qr-code/` directory). The work is a refactoring effort — no new user-facing features are added. The goal is to eliminate technical debt accumulated during Phase 1 development: dead files, hardcoded secrets, field naming inconsistencies, duplicated logic, formatting issues, unused imports, and stub pages.

The cleanup is organized into 17 independent requirements that can be executed in any order, though some have natural dependencies (e.g., removing `computeStatus` depends on extending `deriveEffectiveStatus` first).

### Design Rationale

- **Safety first**: Delete dangerous files (hardcoded API keys) before anything else.
- **Logic consolidation before UI cleanup**: Extend `deriveEffectiveStatus` before removing inline `computeStatus` from grid components, so the replacement is ready.
- **Mechanical changes are low-risk**: Most requirements (field renames, import removal, formatting) are straightforward find-and-replace operations with no behavioral change.
- **Shared layout extraction**: The duplicated layout pattern in `managecodes/layout.tsx` and `generatenew/layout.tsx` is extracted into a reusable component to prevent future drift.

## Architecture

The application architecture remains unchanged. This is a cleanup-only effort within the existing Next.js + Amplify Gen 2 + MUI stack.

```
qr-code/
├── amplify/          # Amplify backend (auth, data schema, functions, storage)
├── app/              # Next.js App Router pages and layouts
├── components/       # Shared React components (grids, nav, auth, etc.)
├── config/           # Static config (error templates)
├── lib/              # Utility functions (validators, status derivation, clients)
├── tests/            # Vitest unit + property tests
│   ├── unit/
│   └── property/
└── public/           # Static assets
```

### Key Architectural Decisions

1. **Single Amplify.configure call**: `ClientProviders.tsx` is the sole location for `Amplify.configure(outputs)`. Print pages that currently call it redundantly will have those calls removed.

2. **Canonical status derivation**: `lib/deriveEffectiveStatus.ts` is the single source of truth for status computation. The function will be extended to support the grid-specific statuses ("Scheduled", "Archived", "Undated", "Invalid") that the inline `computeStatus` functions currently provide.

3. **Shared layout component**: A new `components/AppLayout.tsx` component encapsulates the StagingBar → TopNavBar → Breadcrumb → main → Footer pattern used by multiple page layouts.

## Components and Interfaces

### Modified Components

#### `lib/deriveEffectiveStatus.ts` — Extended Status Derivation

The existing function returns `'active' | 'inactive' | 'not-started' | 'expired'`. The grid components use a richer set of statuses. The function will be extended with a new overload or a companion function to support grid display statuses.

```typescript
// Existing types (unchanged for backward compatibility)
export type QRCodeStatus = 'active' | 'inactive';
export type EffectiveStatus = 'active' | 'inactive' | 'not-started' | 'expired';

// New grid display status type
export type GridDisplayStatus =
  | 'Active'
  | 'Inactive'
  | 'Scheduled'
  | 'Expired'
  | 'Archived'
  | 'Undated'
  | 'Invalid';

// New function for grid display
export function deriveGridDisplayStatus(
  status: QRCodeStatus,
  startDate?: string | null,
  endDate?: string | null,
  now?: Date
): GridDisplayStatus;
```

**Logic (matching existing `computeStatus` behavior in AdminGrid):**
1. If `status === 'inactive'` → `'Inactive'`
2. If neither `startDate` nor `endDate` is set → `'Undated'`
3. If either date is set but unparseable → `'Invalid'`
4. If only `endDate`: now > end → (>30 days? `'Archived'` : `'Expired'`) else `'Active'`
5. If only `startDate`: now < start → `'Scheduled'` else `'Active'`
6. If both dates: now < start → `'Scheduled'`; now > end → (>30 days? `'Archived'` : `'Expired'`); else `'Active'`

The existing `deriveEffectiveStatus` function remains unchanged for backward compatibility (used by `assets/[shortId]/page.tsx`).

#### `components/AppLayout.tsx` — New Shared Layout

```typescript
type AppLayoutProps = {
  children: React.ReactNode;
};

export default function AppLayout({ children }: AppLayoutProps);
```

Renders: `StagingBar` → `TopNavBar` (with auth context) → `Breadcrumb` → `<main>` → `Footer`.

#### `components/AdminGrid.tsx` — Field Rename + Status Consolidation

- `QRCodeRow.text` → `QRCodeRow.targetUrl`
- Column `field: "text"` → `field: "targetUrl"`
- `processRowUpdate` writes `targetUrl` instead of `text`
- Row mapping reads `qr.targetUrl`
- Inline `computeStatus` removed, replaced with `deriveGridDisplayStatus`
- Unused `onSaveClick` / `onCancelClick` removed

#### `components/UserGrid.tsx` — Field Rename + Bug Fix + Status Consolidation

- Same `text` → `targetUrl` rename as AdminGrid
- Bug fix: `access: String(newRow.context ?? ...)` → `access: String(newRow.access ?? ...)`
- Inline `computeStatus` removed, replaced with `deriveGridDisplayStatus`
- Unused `onSaveClick` / `onCancelClick` removed

#### `components/GenerateNew.tsx` — Type Fix + Modal Replacement

- Remove duplicate inner `type Category` declaration
- Change `useCase` state from `String` (boxed) to `string` (primitive)
- Remove unused `Image` import
- Replace custom message modal (overlay Box pattern) with `MUI Dialog`
- Replace custom success modal with `MUI Dialog`

#### `app/managecodes/page.tsx` — Status Consolidation + Cleanup

- Remove inline `computeStatus`, use `deriveGridDisplayStatus`
- Remove commented-out "ALL" ToggleButton

### Deleted Files

| File | Reason |
|------|--------|
| `amplify/aws-exports.js` | Hardcoded API keys and endpoints |
| `lib/FetchQRCodeByShortId.ts` | Placeholder comment only |
| `lib/amplify-config.ts` | No-op re-export of Amplify |
| `app/page.module.css` | Unused — dashboard uses MUI exclusively |

### Stub Page Upgrades

| Page | Current | Target |
|------|---------|--------|
| `app/error/page.tsx` | `<h1>Error Template</h1>` | `ErrorTemplate` with generic error props |
| `app/notfound/page.tsx` | `<h1>Not Found Template</h1>` | `ErrorTemplate` with `notFound` template from `errorTemplates.json` |
| `app/admin/page.tsx` | `<h1>Admin Controls...</h1>` | MUI Typography placeholder |
| `app/account/page.tsx` | `<h1>User Settings</h1>` | MUI Typography placeholder |
| `app/report/page.tsx` | `<h1>Report Page</h1>` | MUI Typography placeholder |
| `app/support/page.tsx` | `<h1>Support Page</h1>` | MUI Typography placeholder |
| `app/support/FAQ/page.tsx` | `<h1>FAQ</h1>` | MUI Typography placeholder |

## Data Models

No data model changes. The Amplify schema (`amplify/data/resource.ts`) already uses `targetUrl`. This cleanup aligns the frontend components with the existing schema.

The `QRCode` model fields remain:
- `shortId` (string, required, identifier)
- `targetUrl` (string, required)
- `category` (string, required)
- `context` (string, optional)
- `access` (string, optional)
- `startDate` (datetime, optional)
- `endDate` (datetime, optional)
- `owner` (string, optional)
- `ownerUsername` (string, optional)
- `useCase` (string, optional)
- `scanCount` (integer, optional)
- `status` (string, required)
- `createdAt` / `updatedAt` (datetime, optional)

## Correctness Properties

The only requirement with meaningful property-based testing applicability is Requirement 5: consolidating `computeStatus` into `deriveEffectiveStatus`. The extended `deriveGridDisplayStatus` function is a pure function with a large input space (status × startDate × endDate × now) where input variation reveals edge cases.

### Property 1: Inactive status always returns "Inactive" regardless of dates

*For any* combination of startDate, endDate, and reference time, if the stored status is `'inactive'`, then `deriveGridDisplayStatus` SHALL return `'Inactive'`.

### Property 2: No-date records return "Undated"

*For any* reference time, if the stored status is `'active'` and both startDate and endDate are null/undefined, then `deriveGridDisplayStatus` SHALL return `'Undated'`.

### Property 3: Future startDate returns "Scheduled"

*For any* reference time `now` and any startDate strictly after `now`, if the stored status is `'active'`, then `deriveGridDisplayStatus` SHALL return `'Scheduled'`.

### Property 4: Past endDate within 30 days returns "Expired", beyond 30 days returns "Archived"

*For any* reference time `now` and any endDate before `now`, if the stored status is `'active'` and startDate is null or before `now`, then `deriveGridDisplayStatus` SHALL return `'Expired'` when `now - endDate ≤ 30 days`, and `'Archived'` when `now - endDate > 30 days`.

### Property 5: Active window returns "Active"

*For any* reference time `now`, startDate before or equal to `now`, and endDate after `now`, if the stored status is `'active'`, then `deriveGridDisplayStatus` SHALL return `'Active'`.

### Property 6: Result is always a valid GridDisplayStatus

*For any* combination of stored status, startDate, endDate, and reference time, `deriveGridDisplayStatus` SHALL return one of: `'Active'`, `'Inactive'`, `'Scheduled'`, `'Expired'`, `'Archived'`, `'Undated'`, `'Invalid'`.

## Error Handling

This cleanup effort does not introduce new error handling patterns. Existing error handling remains unchanged:

- **Grid processRowUpdate**: Continues to reject invalid URLs and categories via `Promise.reject()`. The access field bug fix (Req 4) corrects a silent data corruption issue.
- **deriveGridDisplayStatus**: Returns `'Invalid'` for unparseable date strings rather than throwing, matching the existing `computeStatus` behavior.

## Testing Strategy

### Property-Based Tests (Requirement 5 only)

- **Test file**: `tests/property/grid-status-derivation.property.test.ts`
- **Minimum iterations**: 100 per property
- Each of the 6 correctness properties maps to one property-based test

### Smoke / Manual Verification

Most requirements (1–4, 6–17) are mechanical changes verified by TypeScript compilation and visual review.
