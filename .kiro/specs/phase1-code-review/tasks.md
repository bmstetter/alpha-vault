# Implementation Plan: Phase 1 Code Review & Cleanup

## Overview

Systematic cleanup of the `qr-code/` directory to eliminate technical debt before Phase 2. Tasks are ordered so that dangerous files are removed first, shared utilities are built before consumers are updated, and formatting/cosmetic changes come last. The only new logic is `deriveGridDisplayStatus` in `lib/deriveEffectiveStatus.ts`, which has property-based tests.

## Tasks

- [x] 1. Delete dangerous and dead files
  - [x] 1.1 Delete `amplify/aws-exports.js`, `lib/FetchQRCodeByShortId.ts`, `lib/amplify-config.ts`, and `app/page.module.css`
    - Remove all four files from the repository
    - Remove any import statements referencing these files (none expected, but verify)
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 11.1_

- [x] 2. Fix tsconfig.json and remove commented-out code
  - [x] 2.1 Fix the `"git "` typo in `tsconfig.json` include array
    - Remove the erroneous `"git "` entry, keep all valid entries
    - _Requirements: 2.1, 2.2_
  - [x] 2.2 Remove commented-out code from `amplify/backend.ts`
    - Remove all commented-out Pinpoint analytics blocks and their associated imports
    - _Requirements: 7.1_
  - [x] 2.3 Remove commented-out `authorizationModes` block from `amplify/data/resource.ts`
    - Remove the commented-out `authorizationModes` configuration at the bottom of the file
    - Also remove the commented-out `createQrCodeFunction` defineFunction block
    - _Requirements: 7.2_
  - [x] 2.4 Remove commented-out navigation links from `components/TopNavBar.tsx`
    - Remove the commented-out "Generate New", "Manage QR Codes", and "Support" links
    - _Requirements: 7.3_
  - [x] 2.5 Remove commented-out analytics code from `app/validate/[id]/page.tsx`
    - Remove the commented-out `record` import and Pinpoint event recording block
    - _Requirements: 7.4_
  - [x] 2.6 Remove commented-out "ALL" ToggleButton from `app/managecodes/page.tsx`
    - Remove the commented-out ToggleButton for "ALL"
    - _Requirements: 7.5_

- [x] 3. Extend deriveEffectiveStatus with deriveGridDisplayStatus
  - [x] 3.1 Add `GridDisplayStatus` type and `deriveGridDisplayStatus` function to `lib/deriveEffectiveStatus.ts`
    - Add the `GridDisplayStatus` type: `'Active' | 'Inactive' | 'Scheduled' | 'Expired' | 'Archived' | 'Undated' | 'Invalid'`
    - Implement `deriveGridDisplayStatus(status, startDate?, endDate?, now?)` matching the logic from AdminGrid's `computeStatus`
    - Keep existing `deriveEffectiveStatus` unchanged for backward compatibility
    - _Requirements: 5.5_
  - [ ]* 3.2 Write property test: Inactive status always returns 'Inactive'
    - **Property 1: Inactive override** — When status is `'inactive'`, result is always `'Inactive'` regardless of dates
    - **Validates: Requirements 5.1, 5.5**
  - [ ]* 3.3 Write property test: No dates returns 'Undated'
    - **Property 2: Undated fallback** — When status is `'active'` and both dates are null/undefined, result is `'Undated'`
    - **Validates: Requirements 5.1, 5.5**
  - [ ]* 3.4 Write property test: Future startDate returns 'Scheduled'
    - **Property 3: Scheduled derivation** — When status is `'active'` and now < startDate, result is `'Scheduled'`
    - **Validates: Requirements 5.1, 5.5**
  - [ ]* 3.5 Write property test: Past endDate within 30 days returns 'Expired', beyond 30 days returns 'Archived'
    - **Property 4: Expired vs Archived threshold** — When endDate is in the past, result is `'Expired'` if within 30 days, `'Archived'` if beyond
    - **Validates: Requirements 5.1, 5.5**
  - [ ]* 3.6 Write property test: Unparseable dates return 'Invalid'
    - **Property 5: Invalid date handling** — When a date string is present but unparseable, result is `'Invalid'`
    - **Validates: Requirements 5.1, 5.5**
  - [ ]* 3.7 Write property test: Result is always a valid GridDisplayStatus member
    - **Property 6: Closed output set** — For any combination of inputs, result is always one of the 7 valid `GridDisplayStatus` values
    - **Validates: Requirements 5.1, 5.5**

- [x] 4. Checkpoint
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Complete text→targetUrl migration and fix UserGrid bug
  - [x] 5.1 Rename `text` to `targetUrl` in AdminGrid
    - Update `QRCodeRow` type, column definition, `processRowUpdate`, and row mapping in `useEffect`
    - _Requirements: 3.1, 3.2, 3.3, 3.4_
  - [x] 5.2 Rename `text` to `targetUrl` in UserGrid and fix access field bug
    - Update `QRCodeRow` type, column definition, `processRowUpdate`, and row mapping in `useEffect`
    - Fix `access: String(newRow.context ...)` → `access: String(newRow.access ...)` in `processRowUpdate`
    - _Requirements: 3.5, 3.6, 3.7, 3.8, 4.1_

- [x] 6. Consolidate computeStatus usage across grids and managecodes
  - [x] 6.1 Replace inline `computeStatus` in AdminGrid with `deriveGridDisplayStatus`
    - Import `deriveGridDisplayStatus` from `lib/deriveEffectiveStatus`
    - Remove the inline `computeStatus` function and `THIRTY_DAYS_MS` constant
    - Update the status column `valueGetter` to call `deriveGridDisplayStatus`
    - Remove unused `onSaveClick` and `onCancelClick` functions
    - _Requirements: 5.2, 9.5_
  - [x] 6.2 Replace inline `computeStatus` in UserGrid with `deriveGridDisplayStatus`
    - Import `deriveGridDisplayStatus` from `lib/deriveEffectiveStatus`
    - Remove the inline `computeStatus` function and `THIRTY_DAYS_MS` constant
    - Update the status column `valueGetter` to call `deriveGridDisplayStatus`
    - Remove unused `onSaveClick` and `onCancelClick` functions
    - _Requirements: 5.3, 9.5_
  - [x] 6.3 Replace inline `computeStatus` in `app/managecodes/page.tsx` with `deriveGridDisplayStatus`
    - Import `deriveGridDisplayStatus` from `lib/deriveEffectiveStatus`
    - Remove the inline `computeStatus` function and `THIRTY_DAYS_MS` constant
    - Update the `filtered` memo and `enriched` mapping to use `deriveGridDisplayStatus`
    - _Requirements: 5.4_

- [x] 7. Create shared AppLayout and deduplicate layout files
  - [x] 7.1 Create `components/AppLayout.tsx` shared layout component
    - Renders StagingBar → TopNavBar (with auth context) → Breadcrumb → `<main>` → Footer
    - Accept `children` prop
    - _Requirements: 6.1_
  - [x] 7.2 Replace duplicated code in `managecodes/layout.tsx` and `generatenew/layout.tsx` with AppLayout
    - Both files should import and render `AppLayout` wrapping `{children}`
    - _Requirements: 6.2, 6.3_

- [x] 8. Checkpoint
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Remove unused imports and fix type issues
  - [x] 9.1 Clean up `app/layout.tsx` unused imports
    - Remove unused `Amplify`, `Metadata`, `Inter`, `ReactNode`, `CssBaseline`, `Container` imports
    - Remove the unused `inter` variable
    - _Requirements: 9.1_
  - [x] 9.2 Remove unused `Image` import from `components/GenerateNew.tsx`
    - _Requirements: 9.2_
  - [x] 9.3 Remove unused `ClientProviders` import from `app/page.tsx`
    - _Requirements: 9.3_
  - [x] 9.4 Remove unused imports from `app/print/[shortId]/page.tsx`
    - Remove `Snackbar`, `Alert`, `Chip`, `Stack`, `Button` imports
    - _Requirements: 9.4_
  - [x] 9.5 Fix type issues in `components/GenerateNew.tsx`
    - Remove the duplicate inner `type Category` declaration
    - Change `useCase` state type from `String` (boxed) to `string` (primitive)
    - _Requirements: 10.1, 10.2_

- [x] 10. Remove redundant Amplify.configure and fix validate page auth mode
  - [x] 10.1 Remove redundant `Amplify.configure(outputs)` from `app/print/[shortId]/page.tsx`
    - Remove the `Amplify.configure(outputs)` call and its `Amplify` and `outputs` imports
    - _Requirements: 12.1_
  - [x] 10.2 Remove redundant `Amplify.configure(outputs)` from `app/print/[shortId]/custom/page.tsx`
    - Remove the `Amplify.configure(outputs)` call and its `Amplify` and `outputs` imports
    - _Requirements: 12.2_
  - [x] 10.3 Fix validate page auth mode from `"identityPool"` to `"userPool"`
    - Change `authMode: "identityPool"` to `authMode: "userPool"` in `app/validate/[id]/page.tsx`
    - _Requirements: 13.1_

- [x] 11. Remove unused state and replace custom modals
  - [x] 11.1 Remove unused `refreshKey` state from `app/generatenew/page.tsx`
    - Remove `refreshKey` and `setRefreshKey` state
    - Simplify or remove the `onQRCodeCreated` callback
    - _Requirements: 14.1, 14.2_
  - [x] 11.2 Replace custom modals with MUI Dialog in `components/GenerateNew.tsx`
    - Replace the custom message modal (overlay Box pattern) with MUI `Dialog`
    - Replace the custom success modal with MUI `Dialog`
    - Import `Dialog`, `DialogTitle`, `DialogContent`, `DialogActions` from MUI
    - _Requirements: 15.1, 15.2_

- [x] 12. Upgrade stub pages
  - [x] 12.1 Upgrade `app/error/page.tsx` to use ErrorTemplate
    - Use `ErrorTemplate` with appropriate generic error props
    - _Requirements: 16.1_
  - [x] 12.2 Upgrade `app/notfound/page.tsx` to use ErrorTemplate with `notFound` template
    - Use `ErrorTemplate` with props from `config/errorTemplates.json` `notFound` entry
    - _Requirements: 16.2_
  - [x] 12.3 Upgrade `app/admin/page.tsx`, `app/account/page.tsx`, `app/report/page.tsx`, `app/support/page.tsx`, and `app/support/FAQ/page.tsx` to use MUI Typography
    - Replace bare `<h1>` stubs with properly structured placeholder pages using MUI Typography
    - _Requirements: 16.3, 16.4, 16.5, 16.6, 16.7_

- [x] 13. Fix formatting and clean up CSS
  - [x] 13.1 Fix formatting in `components/Footer.tsx`, `components/StagingBar.tsx`
    - Apply consistent 2-space indentation to all JSX elements
    - _Requirements: 8.1, 8.3_
  - [x] 13.2 Fix formatting and broken JSX nesting in `app/assets/[shortId]/page.tsx`
    - Fix the buttons Stack that is improperly nested outside the parent Stack
    - Normalize inconsistent spacing around `sx` props and `variant` props
    - Apply consistent 2-space indentation
    - _Requirements: 8.4, 8.5_
  - [x] 13.3 Fix formatting in `app/validate/[id]/page.tsx`
    - Apply consistent 2-space indentation to all JSX elements and code blocks
    - _Requirements: 8.2_
  - [x] 13.4 Clean up `app/globals.css`
    - Remove the `@media (prefers-color-scheme: dark)` blocks
    - _Requirements: 11.2_
  - [x] 13.5 Clean up `app/app.css`
    - Remove the duplicate `.header` rule
    - Remove unused CSS classes: `.qr-output`, `.generate-btn`, `.copy-btn`, `.message-box`, `.message-content`, `.message-close-btn`, `.url-input`, `.input-section`, `.placeholder-text`, `.qr-code`, `.url-display`, `.footer-spacer`
    - Remove commented-out CSS properties within rules
    - Apply consistent 2-space indentation
    - _Requirements: 11.3, 11.4, 17.1, 17.2_

- [x] 14. Final checkpoint
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate the `deriveGridDisplayStatus` correctness properties
- The existing `deriveEffectiveStatus` unit and property tests remain unchanged
- All code is TypeScript/TSX within the `qr-code/` directory
