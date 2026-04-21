# Phase 1 Session Notes — QR Code Rearchitecture

**Date:** April 10, 2026
**Scope:** Phase 1 stabilization of `qr-code-manager` (this repo)

---

## What Was Done

### 1. Amplify Data Schema Updated
- Renamed `text` field to `targetUrl` in the `QRCode` model (`amplify/data/resource.ts`)
- Added `status: a.string().required()` field
- Formalized `createdAt` and `updatedAt` as `a.datetime()` fields
- Renamed `text` to `targetUrl` in the `createQrCode` mutation arguments

### 2. Lambda Handler Updated
- Updated `amplify/functions/create-qr-code/handler.ts` to destructure `targetUrl` instead of `text`
- Added `status: 'active'` to the DynamoDB item on creation
- Unit tests written in `tests/unit/handler.test.ts` covering field presence, ISO-8601 timestamps, and default status

### 3. Input Validators Added
- Created `lib/validators.ts` with three exported functions:
  - `isValidTargetUrl` — accepts HTTP/HTTPS only, rejects ftp/javascript/empty
  - `isValidStatus` — accepts only `'active'` or `'inactive'`
  - `isValidShortId` — accepts exactly 6 alphanumeric base-36 characters

### 4. Status Derivation Utility Added
- Created `lib/deriveEffectiveStatus.ts` implementing priority-based status derivation:
  - `inactive` (stored) > `not-started` (future startDate) > `expired` (past endDate) > `active`

### 5. Frontend Pages Updated
- `components/GenerateNew.tsx` — renamed `text` to `targetUrl` in mutation call
- `app/validate/[id]/page.tsx` — updated to use `data.targetUrl`, switched auth mode to `userPool`
- `app/assets/[shortId]/page.tsx` — displays `targetUrl`, uses `deriveEffectiveStatus` for status chip
- `app/edit/[shortId]/page.tsx` — renamed field references, updated label to "Destination URL"
- `app/managecodes/page.tsx` — updated search filter to use `targetUrl`, incorporated stored `status` field in status computation

### 6. Testing Infrastructure Set Up
- Installed `vitest` and `fast-check` as dev dependencies
- Created `vitest.config.ts` at project root
- Added `"test": "vitest --run"` script to `package.json`
- Created `tests/unit/` and `tests/property/` directory structure
- All 6 required tests pass

### 7. Bug Fix — Validate Page Auth Mode
- Identified that clicking a QR code from the asset page redirected to `/error`
- Root cause: `app/validate/[id]/page.tsx` was using `identityPool` auth mode, which fails for authenticated users in this app's auth setup
- Fixed by switching to `userPool` auth mode, consistent with the rest of the app
- Removed the now-unused `fetchAuthSession` import

---

## Known Limitations / Deferred to Later Phases

- Public QR scanning (unauthenticated phone scans) does not work yet — this is by design. Phase 4 introduces the `qr-code-consumer` app on `qr.eslapp.io` which handles public resolution via S3 + Lambda with no auth requirement.
- Optional test tasks (3.2, 3.3, 4.2, 4.3) were not implemented — marked with `*` in tasks.md and can be added at any time.
- S3 projection infrastructure, shared package extraction, and consumer app are all Phase 2–5 work.

---

## Files Changed This Session

| File | Change |
|------|--------|
| `amplify/data/resource.ts` | Schema: `text` → `targetUrl`, added `status`, formalized timestamps |
| `amplify/functions/create-qr-code/handler.ts` | `targetUrl`, `status: 'active'`, timestamp fields |
| `lib/validators.ts` | New file — `isValidTargetUrl`, `isValidStatus`, `isValidShortId` |
| `lib/deriveEffectiveStatus.ts` | New file — `deriveEffectiveStatus` utility |
| `components/GenerateNew.tsx` | `text` → `targetUrl` in mutation call |
| `app/validate/[id]/page.tsx` | `data.targetUrl`, auth mode fix |
| `app/assets/[shortId]/page.tsx` | `targetUrl` display, `deriveEffectiveStatus` for status chip |
| `app/edit/[shortId]/page.tsx` | `targetUrl` field references, label update |
| `app/managecodes/page.tsx` | `targetUrl` search filter, stored `status` in computeStatus |
| `tests/unit/handler.test.ts` | New file — Lambda handler unit tests |
| `vitest.config.ts` | New file — Vitest configuration |
| `package.json` | Added `vitest`, `fast-check`, `test` script |
