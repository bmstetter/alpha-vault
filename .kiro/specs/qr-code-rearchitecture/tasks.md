# Implementation Plan: QR Code Rearchitecture — Phase 1

## Overview

Stabilize the current management app by evolving the data model (`text` → `targetUrl`, add `status`, formalize timestamps), updating all code that references the old field names, adding input validation, introducing the `deriveEffectiveStatus` utility, and setting up Vitest with unit and property-based tests. Phase 1 is independently deployable and does not touch S3, the shared package, or the consumer app.

## Tasks

- [x] 1. Update Amplify data schema
  - In `amplify/data/resource.ts`, rename `text: a.string().required()` to `targetUrl: a.string().required()`
  - Add `status: a.string().required()` to the QRCode model
  - Add `createdAt: a.datetime()` and `updatedAt: a.datetime()` to the QRCode model
  - In the `createQrCode` mutation arguments, rename `text` to `targetUrl`
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 15.1_

- [-] 2. Update the createQrCode Lambda handler
  - [x] 2.1 Rename `text` to `targetUrl` in `amplify/functions/create-qr-code/handler.ts`
    - Destructure `targetUrl` instead of `text` from `event.arguments`
    - Replace `text` with `targetUrl` in the `item` object written to DynamoDB
    - Add `status: 'active'` to the `item` object
    - _Requirements: 1.1, 1.2, 9.1_

  - [x] 2.2 Write unit tests for the Lambda handler transformation
    - Test that the item written to DynamoDB contains `targetUrl` (not `text`) and `status: 'active'`
    - Test that `createdAt` and `updatedAt` are set to valid ISO-8601 timestamps
    - _Requirements: 1.1, 1.2, 1.4, 14.7_

- [x] 3. Add input validators
  - [x] 3.1 Create `lib/validators.ts` with the following exported functions:
    - `isValidTargetUrl(s: string): boolean` — accepts only HTTP/HTTPS URLs using `URL` constructor; rejects `ftp://`, `javascript:`, empty string
    - `isValidStatus(s: string): s is 'active' | 'inactive'` — accepts only the exact strings `'active'` or `'inactive'`
    - `isValidShortId(s: string): boolean` — accepts exactly 6 alphanumeric base-36 characters `[0-9A-Za-z]`
    - _Requirements: 1.6, 2.2, 2.3, 14.1, 14.5_

  - [ ]* 3.2 Write unit tests for validators in `tests/unit/validators.test.ts`
    - `isValidTargetUrl`: valid http/https URLs pass; ftp/javascript/empty/non-URL strings fail; boundary cases (no scheme, trailing slash)
    - `isValidStatus`: `'active'` and `'inactive'` pass; all other strings fail including `'Active'`, `'INACTIVE'`, empty string
    - `isValidShortId`: 6-char alphanumeric strings pass; 5-char, 7-char, empty, special characters fail
    - _Requirements: 2.2, 2.3, 1.6, 14.1_

  - [ ]* 3.3 Write property-based tests for validators in `tests/property/validators.property.test.ts`
    - **Property 5: ShortId Validation** — generate strings of exactly 6 chars from `[0-9A-Za-z]` and assert `isValidShortId` returns `true`; generate strings with wrong length or invalid chars and assert `false`
    - **Validates: Requirements 2.2**
    - **Property 6: TargetUrl Validation** — generate well-formed HTTP/HTTPS URLs and assert `isValidTargetUrl` returns `true`; generate non-HTTP/HTTPS strings and assert `false`
    - **Validates: Requirements 2.3**
    - **Property 3: Status Validation** — generate arbitrary strings and assert only `'active'` and `'inactive'` return `true`
    - **Validates: Requirements 1.6**

- [x] 4. Add status derivation utility
  - [x] 4.1 Create `lib/deriveEffectiveStatus.ts` implementing:
    ```ts
    export type QRCodeStatus = 'active' | 'inactive';
    export type EffectiveStatus = 'active' | 'inactive' | 'not-started' | 'expired';

    export function deriveEffectiveStatus(
      status: QRCodeStatus,
      startDate?: string | null,
      endDate?: string | null,
      now: Date = new Date()
    ): EffectiveStatus
    ```
    - Priority: `inactive` (stored) > `not-started` (future startDate) > `expired` (past endDate) > `active`
    - _Requirements: 1.7, 1.8, 2.6, 14.6_

  - [ ]* 4.2 Write unit tests for `deriveEffectiveStatus` in `tests/unit/status-derivation.test.ts`
    - `inactive` stored status always returns `'inactive'` regardless of dates
    - `active` with no dates returns `'active'`
    - `active` with future startDate returns `'not-started'`
    - `active` with past endDate returns `'expired'`
    - `active` with past startDate and future endDate returns `'active'`
    - `inactive` with future startDate still returns `'inactive'` (priority check)
    - Boundary: startDate exactly equal to `now` returns `'active'` (not `'not-started'`)
    - Boundary: endDate exactly equal to `now` returns `'expired'`
    - _Requirements: 1.7, 1.8, 14.6_

  - [ ]* 4.3 Write property-based tests for `deriveEffectiveStatus` in `tests/property/status-derivation.property.test.ts`
    - **Property 4: Effective Status Derivation** — generate random `(status, startDate, endDate, now)` tuples and assert the priority rules hold for all combinations
    - **Validates: Requirements 1.7, 1.8, 2.6**

- [x] 5. Checkpoint — Ensure all tests pass
  - Run `npx vitest --run` and confirm all tests pass before proceeding. Ask the user if any questions arise.

- [x] 6. Update frontend pages and components to use `targetUrl`
  - [x] 6.1 Update `components/GenerateNew.tsx`
    - Rename the `text: url.trim()` argument in the `createQrCode` mutation call to `targetUrl: url.trim()`
    - _Requirements: 1.1, 9.1_

  - [x] 6.2 Update `app/validate/[id]/page.tsx`
    - Replace `data.text` with `data.targetUrl` in the `window.location.replace(...)` call
    - _Requirements: 1.1_

  - [x] 6.3 Update `app/assets/[shortId]/page.tsx`
    - Replace `record.text` with `record.targetUrl` in the "Destination URL" display
    - Update the status chip computation to use `deriveEffectiveStatus` from `lib/deriveEffectiveStatus.ts` using the stored `record.status` field alongside `record.startDate` and `record.endDate`
    - _Requirements: 1.1, 1.7, 1.8_

  - [x] 6.4 Update `app/edit/[shortId]/page.tsx`
    - Replace `form.text` with `form.targetUrl` in the TextField `value` prop
    - Update the TextField label from `"Text (URL)"` to `"Destination URL"`
    - Update the `handleChange` call to use `"targetUrl"` as the field key
    - _Requirements: 1.1_

  - [x] 6.5 Update `app/managecodes/page.tsx`
    - Replace `item.text` with `item.targetUrl` in the search filter inside the `filtered` memo
    - Update the `computeStatus` function to incorporate the stored `status` field: if `item.status === 'inactive'` return `'Inactive'` before the date-based checks
    - _Requirements: 1.1, 1.7, 1.8, 9.5_

- [x] 7. Set up Vitest testing infrastructure
  - Install `vitest` and `fast-check` as dev dependencies: `npm install --save-dev vitest fast-check`
  - Create `vitest.config.ts` at the project root with environment set to `node` and include pattern `tests/**/*.test.ts`
  - Add `"test": "vitest --run"` to the `scripts` section of `package.json`
  - Create the directory structure: `tests/unit/` and `tests/property/`
  - _Requirements: 14.1, 14.3, 14.5, 14.6_

- [x] 8. Final checkpoint — Ensure all tests pass
  - Run `npx vitest --run` and confirm all unit and property-based tests pass. Ask the user if any questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- All property-based tests use `fast-check` with a minimum of 100 iterations
- The `deriveEffectiveStatus` function is the single source of truth for status display across all pages
- Phase 1 does not introduce S3, the shared package, or the consumer app — those are Phases 2–5
- After Phase 1 deploys, the DynamoDB schema will have `targetUrl` and `status` fields; existing records without `status` will need the backfill script (Phase 3)
