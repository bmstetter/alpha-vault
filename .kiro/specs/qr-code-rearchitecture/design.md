# Design Document: QR Code Rearchitecture

## Overview

This design covers the rearchitecture of the existing monolithic QR code platform into a multi-repo system with clear separation between internal management and public resolution concerns. The current single Amplify Gen 2 + Next.js application combines employee-facing CRUD workflows with public QR code validation in one codebase. The target state splits this into three repositories:

1. **qr-code-shared** — A private TypeScript npm package containing shared types, validators, mappers, and S3 key helpers.
2. **qr-code-manager** (this repo) — The internal employee-facing Amplify Gen 2 + Next.js app for authenticated QR code CRUD, search, and asset management.
3. **qr-code-consumer** — A public-facing Amplify Gen 2 app that resolves QR codes via a Lambda function reading from S3.

The migration is executed in five sequential phases, each independently deployable:

- **Phase 1**: Stabilize the current app (data model evolution, validation, status field, tests)
- **Phase 2**: Extract the shared package
- **Phase 3**: Add S3 projection infrastructure (bucket, writer, backfill)
- **Phase 4**: Build the consumer app
- **Phase 5**: Reconciliation and observability

This design focuses primarily on the work happening in this repo (qr-code-manager) across all phases, while defining the interfaces and contracts that the shared package and consumer app must satisfy.

## Architecture

### Current Architecture

```mermaid
graph TD
    subgraph "Current: Single Amplify App"
        UI[Next.js UI<br/>Management + Public Pages]
        Cognito[Cognito Auth<br/>ADMIN / USER / CREATOR]
        Lambda[createQrCode Lambda]
        DDB[(DynamoDB<br/>QRCode table)]
        Validate["/validate/[id] page<br/>Client-side resolution"]
    end

    UI --> Cognito
    UI --> Lambda
    Lambda --> DDB
    UI --> DDB
    Validate -->|identityPool auth| DDB
```

Key issues with the current architecture:
- Public validation page (`/validate/[id]`) reads DynamoDB directly from the browser using `identityPool` auth mode
- No `status` field — lifecycle is derived purely from date comparisons at read time
- The `text` field holds the destination URL (inconsistent naming)
- No data isolation between public and internal concerns
- No projection layer — public users see the same data store as internal employees

### Target Architecture

```mermaid
graph TD
    subgraph "qr-code-manager (this repo)"
        ManagerUI[Next.js UI<br/>Management Pages]
        ManagerCognito[Cognito Auth<br/>ADMIN / USER / CREATOR]
        CreateLambda[createQrCode Lambda]
        DDB[(DynamoDB<br/>QRCode table)]
        ProjWriter[Projection Writer]
        SSMWriter[SSM Parameter Writer]
    end

    subgraph "qr-code-shared (npm package)"
        Types[Types: QRCodeRecord,<br/>PublicQrCodeDocument]
        Validators[Validators: shortId, targetUrl]
        Mappers[Mappers: record → projection]
        S3Helpers[S3 Key Helpers]
        StatusDerivation[Status Derivation]
    end

    subgraph "qr-code-consumer (separate repo)"
        ConsumerUI[Status Pages<br/>inactive / expired / not-started / not-found / error]
        ResolverLambda[Resolver Lambda]
    end

    subgraph "AWS Infrastructure"
        S3[(S3 Bucket<br/>qr-codes/*.json)]
        SSM[SSM Parameter Store]
    end

    ManagerUI --> ManagerCognito
    ManagerUI --> CreateLambda
    CreateLambda --> DDB
    ManagerUI --> DDB
    ProjWriter --> S3
    SSMWriter --> SSM
    ResolverLambda --> S3
    ConsumerUI --> ResolverLambda
    ResolverLambda -.->|reads bucket name| SSM

    ManagerUI -.-> Types
    ManagerUI -.-> Validators
    ProjWriter -.-> Mappers
    ProjWriter -.-> S3Helpers
    ResolverLambda -.-> Validators
    ResolverLambda -.-> S3Helpers
    ResolverLambda -.-> StatusDerivation
```

### Data Flow: QR Code Create/Update

```mermaid
sequenceDiagram
    participant User as Employee
    participant UI as Manager UI
    participant Lambda as createQrCode Lambda
    participant DDB as DynamoDB
    participant PW as Projection Writer
    participant S3 as S3 Bucket

    User->>UI: Submit QR code form
    UI->>Lambda: createQrCode mutation
    Lambda->>Lambda: Generate shortId (base36, 6 chars)
    Lambda->>Lambda: Validate targetUrl, set status='active'
    Lambda->>DDB: PutItem (ConditionExpression: shortId not exists)
    DDB-->>Lambda: Success
    Lambda->>PW: Write projection
    PW->>PW: Map QRCodeRecord → PublicQrCodeDocument
    PW->>S3: PutObject qr-codes/{shortId}.json
    S3-->>PW: Success
    PW-->>Lambda: Success
    Lambda-->>UI: Return created record
    UI-->>User: Show success + asset page
```

### Data Flow: QR Code Resolution (Consumer App)

```mermaid
sequenceDiagram
    participant Scanner as Public User
    participant Consumer as Consumer App
    participant Resolver as Resolver Lambda
    participant S3 as S3 Bucket

    Scanner->>Consumer: GET /{shortId}
    Consumer->>Resolver: Invoke
    Resolver->>Resolver: Validate shortId format
    alt Invalid shortId
        Resolver-->>Consumer: { state: 'not-found' }
        Consumer-->>Scanner: Not Found page
    else Valid shortId
        Resolver->>S3: GetObject qr-codes/{shortId}.json
        alt Object not found
            Resolver-->>Consumer: { state: 'not-found' }
        else Object found
            Resolver->>Resolver: Parse PublicQrCodeDocument
            Resolver->>Resolver: Derive effective status
            alt status=inactive
                Resolver-->>Consumer: { state: 'inactive' }
            else startDate in future
                Resolver-->>Consumer: { state: 'not-started' }
            else endDate in past
                Resolver-->>Consumer: { state: 'expired' }
            else active
                Resolver-->>Consumer: { state: 'active', targetUrl }
                Consumer-->>Scanner: HTTP 302 → targetUrl
            end
        end
    end
```


## Components and Interfaces

### 1. Shared Package (`qr-code-shared`)

The shared package is a private npm package consumed by both the manager and consumer apps. It contains zero runtime dependencies beyond TypeScript itself.

**Exported Modules:**

| Module | Export | Description |
|--------|--------|-------------|
| `types` | `QRCodeRecord` | Full DynamoDB record interface |
| `types` | `PublicQrCodeDocument` | Sanitized S3 projection interface |
| `types` | `ResolverResponse` | Discriminated union for resolver outcomes |
| `types` | `QRCodeStatus` | `'active' \| 'inactive'` stored status type |
| `types` | `EffectiveStatus` | `'active' \| 'inactive' \| 'not-started' \| 'expired'` derived status type |
| `validators` | `isValidShortId(s: string): boolean` | Validates 6-char base-36 format |
| `validators` | `isValidTargetUrl(s: string): boolean` | Validates HTTP/HTTPS URL |
| `validators` | `isValidStatus(s: string): s is QRCodeStatus` | Validates stored status values |
| `mappers` | `toPublicProjection(record: QRCodeRecord): PublicQrCodeDocument` | Maps full record to public projection |
| `helpers` | `getS3Key(shortId: string): string` | Returns `qr-codes/{shortId}.json` |
| `status` | `deriveEffectiveStatus(status, startDate?, endDate?): EffectiveStatus` | Computes display status from stored fields |

### 2. Manager App Components (this repo)

#### 2a. Data Layer Changes

**Amplify Data Schema** (`amplify/data/resource.ts`):
- Rename `text` field to `targetUrl`
- Add `status` field with default `'active'`
- Add `updatedAt` field (currently only set in Lambda, not in schema)
- Keep existing authorization rules unchanged

**createQrCode Lambda** (`amplify/functions/create-qr-code/handler.ts`):
- Replace `text` parameter with `targetUrl`
- Add `status: 'active'` to the created item
- Add input validation using shared package validators (Phase 2+)
- After DynamoDB write, invoke Projection Writer to write S3 projection (Phase 3+)

#### 2b. Projection Writer

A server-side module that writes sanitized projections to S3 after every create, update, or deactivate operation.

```typescript
interface ProjectionWriter {
  writeProjection(record: QRCodeRecord): Promise<void>;
  deleteProjection(shortId: string): Promise<void>;
}
```

- Uses the shared package `toPublicProjection()` mapper
- Uses the shared package `getS3Key()` helper
- Writes JSON with `Content-Type: application/json`
- Logs errors and propagates failures (does not silently drop)

#### 2c. S3 Bucket Infrastructure

Defined in `amplify/storage/resource.ts` or as a custom CDK construct in `amplify/backend.ts`:
- Versioning enabled
- Block all public access
- SSE-S3 encryption
- Key prefix: `qr-codes/`

#### 2d. SSM Parameter Writer

A CDK construct in `amplify/backend.ts` that writes:
- `/qr-platform/{env}/s3-bucket-name` — the bucket name
- `/qr-platform/{env}/s3-bucket-arn` — the bucket ARN

#### 2e. Backfill Script

A standalone TypeScript script (`scripts/backfill-projections.ts`) that:
1. Scans all QRCode records from DynamoDB
2. Maps `text` → `targetUrl` for each record
3. Sets `status: 'active'` for records missing the field
4. Sets `createdAt`/`updatedAt` to current timestamp if missing
5. Generates `PublicQrCodeDocument` via the shared mapper
6. Writes each projection to S3 at `qr-codes/{shortId}.json`
7. Logs summary: total processed, successful, failed, skipped
8. Is idempotent (re-running overwrites with same data)

#### 2f. Reconciliation Process

A script or Lambda (`scripts/reconcile.ts`) that:
1. Lists all QRCode records in DynamoDB
2. For each, reads the corresponding S3 projection
3. Compares fields and logs drift (missing projections, stale data)
4. Produces a summary report

#### 2g. UI Changes

**Phase 1 changes to existing pages:**
- `app/edit/[shortId]/page.tsx` — rename `text` references to `targetUrl`, add status toggle (active/inactive)
- `app/assets/[shortId]/page.tsx` — display `targetUrl` instead of `text`, show stored `status` alongside derived display status
- `app/managecodes/page.tsx` — update search/filter to use `targetUrl`, add status column using stored `status` field
- `components/GenerateNew.tsx` — rename `text` to `targetUrl` in mutation call
- `app/validate/[id]/page.tsx` — eventually removed (resolution moves to consumer app), but kept functional during migration

### 3. Consumer App (`qr-code-consumer`)

Built in a separate repo. Key components:
- **Resolver Lambda**: Reads S3 projection, derives status, returns `ResolverResponse`
- **Status Pages**: Renders inactive, expired, not-started, not-found, error pages
- **Routing**: `/{shortId}` → Resolver Lambda → redirect or status page

### 4. Cross-App Wiring

```mermaid
graph LR
    Manager[Manager App<br/>deploys first] -->|writes| SSM[SSM Parameter Store<br/>/qr-platform/{env}/s3-bucket-name<br/>/qr-platform/{env}/s3-bucket-arn]
    Consumer[Consumer App<br/>deploys second] -->|reads| SSM
    Manager -->|s3:PutObject, s3:DeleteObject| S3[(S3 Bucket<br/>qr-codes/*)]
    Consumer -->|s3:GetObject only| S3
```

- Manager deploys before consumer
- Consumer fails fast if SSM parameter is missing
- IAM permissions are scoped to the `qr-codes/*` prefix


## Data Models

### QRCodeRecord (DynamoDB — Full Management Record)

This is the authoritative record stored in DynamoDB, used by the Manager App for all CRUD operations.

```typescript
interface QRCodeRecord {
  /** Primary key. 6-character base-36 opaque identifier. */
  shortId: string;

  /** Destination URL. Replaces the current `text` field. Must be a valid HTTP/HTTPS URL. */
  targetUrl: string;

  /** Classification category: 'url', 'form', 'document/video', etc. */
  category: string;

  /** Community/context identifier (e.g., 'ACH', 'APL'). Optional. */
  context?: string;

  /** Access level: 'Public' or 'Private'. Optional. */
  access?: string;

  /** ISO-8601 datetime. QR code is not active before this date. Optional. */
  startDate?: string;

  /** ISO-8601 datetime. QR code expires after this date. Optional. */
  endDate?: string;

  /** Cognito user sub of the creator. */
  owner?: string;

  /** Email/username of the creator. */
  ownerUsername?: string;

  /** Free-text description of the QR code's intended use. Optional. */
  useCase?: string;

  /** Number of times this QR code has been scanned. Defaults to 0. */
  scanCount?: number;

  /**
   * Operator-controlled lifecycle status. Only 'active' or 'inactive' are valid stored values.
   * Derived states ('not-started', 'expired') are computed at read time from startDate/endDate.
   * Defaults to 'active' on creation.
   */
  status: 'active' | 'inactive';

  /** ISO-8601 timestamp of record creation. Set once on create. */
  createdAt: string;

  /** ISO-8601 timestamp of last update. Updated on every write. */
  updatedAt: string;
}
```

**Changes from current schema:**
| Current | New | Change Type |
|---------|-----|-------------|
| `text: string` | `targetUrl: string` | Rename |
| *(missing)* | `status: 'active' \| 'inactive'` | New field, default `'active'` |
| `createdAt` (Lambda-only) | `createdAt: string` | Formalize in schema |
| `updatedAt` (Lambda-only) | `updatedAt: string` | Formalize in schema |

### PublicQrCodeDocument (S3 — Sanitized Projection)

This is the sanitized document stored in S3, readable only by the Resolver Lambda. It excludes all internal/protected fields.

```typescript
interface PublicQrCodeDocument {
  /** Schema version for forward compatibility. Always '1' for now. */
  schemaVersion: '1';

  /** The shortId, matching the S3 key. */
  shortId: string;

  /** Destination URL for redirect. */
  targetUrl: string;

  /** Category, if present. */
  category?: string;

  /** Context/community, if present. */
  context?: string;

  /** ISO-8601 start date, if present. */
  startDate?: string;

  /** ISO-8601 end date, if present. */
  endDate?: string;

  /** Operator-controlled status: 'active' or 'inactive'. */
  status: 'active' | 'inactive';
}
```

**Excluded fields** (never written to S3): `owner`, `ownerUsername`, `access`, `useCase`, `scanCount`, `createdAt`, `updatedAt`.

**S3 key format**: `qr-codes/{shortId}.json`

### ResolverResponse (Discriminated Union)

Used by the Resolver Lambda to communicate resolution outcomes:

```typescript
type ResolverResponse =
  | { state: 'active'; targetUrl: string }
  | { state: 'not-started' }
  | { state: 'expired' }
  | { state: 'inactive' }
  | { state: 'not-found' }
  | { state: 'error'; correlationId: string };
```

### EffectiveStatus Derivation Logic

The `deriveEffectiveStatus` function computes the display status from stored fields:

```typescript
function deriveEffectiveStatus(
  status: 'active' | 'inactive',
  startDate?: string,
  endDate?: string,
  now: Date = new Date()
): 'active' | 'inactive' | 'not-started' | 'expired' {
  if (status === 'inactive') return 'inactive';
  if (startDate && now < new Date(startDate)) return 'not-started';
  if (endDate && now >= new Date(endDate)) return 'expired';
  return 'active';
}
```

Priority order: `inactive` (explicit) > `not-started` (future start) > `expired` (past end) > `active` (default).

### Amplify Schema Update

The Amplify data schema (`amplify/data/resource.ts`) will be updated:

```typescript
const schema = a.schema({
  QRCode: a.model({
    shortId: a.string().required(),
    targetUrl: a.string().required(),    // renamed from 'text'
    category: a.string().required(),
    context: a.string(),
    access: a.string(),
    startDate: a.datetime(),
    endDate: a.datetime(),
    owner: a.string(),
    ownerUsername: a.string(),
    useCase: a.string(),
    scanCount: a.integer(),
    status: a.string().required(),       // new: 'active' | 'inactive'
    createdAt: a.datetime(),             // formalized
    updatedAt: a.datetime(),             // formalized
  })
    .identifier(['shortId'])
    .authorization((allow) => [
      allow.owner(),
      allow.groups(["ADMIN"]).to(["create", "read", "delete", "update"]),
      allow.groups(["CREATOR"]).to(["create", "read", "update"]),
      allow.authenticated().to(['read']),
      allow.guest().to(["read"]),
    ]),

  createQrCode: a
    .mutation()
    .arguments({
      targetUrl: a.string().required(),  // renamed from 'text'
      category: a.string().required(),
      context: a.string(),
      access: a.string(),
      startDate: a.datetime(),
      endDate: a.datetime(),
      useCase: a.string(),
    })
    .returns(a.ref("QRCode"))
    .authorization((allow) => [allow.groups(["CREATOR", "ADMIN"])])
    .handler(a.handler.function(createQrCodeFunction)),
});
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: QR Record Creation Invariants

*For any* valid targetUrl, category, and optional fields, when a QR_Record is created, the resulting record SHALL have: a 6-character base-36 shortId, the destination stored in a `targetUrl` field (not `text`), `status` set to `'active'`, and `createdAt` set to a valid ISO-8601 timestamp within a reasonable tolerance of the creation time.

**Validates: Requirements 1.1, 1.2, 1.3, 1.4, 9.1**

### Property 2: Update Timestamp Invariant

*For any* QR_Record and any valid update operation, the `updatedAt` field on the resulting record SHALL be a valid ISO-8601 timestamp that is greater than or equal to the previous `updatedAt` value.

**Validates: Requirements 1.5**

### Property 3: Status Field Validation

*For any* string value, the status validator SHALL accept only `'active'` or `'inactive'` and reject all other values. Equivalently, for any string that is not exactly `'active'` or `'inactive'`, a write operation specifying that string as the status SHALL be rejected.

**Validates: Requirements 1.6**

### Property 4: Effective Status Derivation

*For any* combination of stored status (`'active'` or `'inactive'`), optional startDate, and optional endDate, the `deriveEffectiveStatus` function SHALL return:
- `'inactive'` if the stored status is `'inactive'` (regardless of dates)
- `'not-started'` if the stored status is `'active'` and startDate is in the future
- `'expired'` if the stored status is `'active'` and endDate is in the past
- `'active'` otherwise

The priority order SHALL be: inactive > not-started > expired > active.

**Validates: Requirements 1.7, 1.8, 2.6, 6.3, 6.4, 6.5, 6.6**

### Property 5: ShortId Validation

*For any* string of exactly 6 characters where each character is in `[0-9A-Za-z]`, the shortId validator SHALL return `true`. *For any* string that does not match this pattern (wrong length, invalid characters, empty string), the validator SHALL return `false`.

**Validates: Requirements 2.2**

### Property 6: TargetUrl Validation

*For any* string that is a well-formed HTTP or HTTPS URL, the targetUrl validator SHALL return `true`. *For any* string that is not a valid URL or uses a scheme other than HTTP/HTTPS (e.g., `ftp://`, `javascript:`, empty string), the validator SHALL return `false`.

**Validates: Requirements 2.3**

### Property 7: Mapper Produces Correct Projection

*For any* valid QR_Record, the `toPublicProjection` mapper SHALL produce a `PublicQrCodeDocument` containing exactly the fields: `schemaVersion` (set to `'1'`), `shortId`, `targetUrl`, `category`, `context`, `startDate`, `endDate`, and `status`. The output SHALL NOT contain any of: `owner`, `ownerUsername`, `access`, `useCase`, `scanCount`, `createdAt`, `updatedAt`.

**Validates: Requirements 2.4, 4.5, 4.7, 10.3**

### Property 8: S3 Key Format

*For any* valid shortId, the `getS3Key` helper SHALL return a string equal to `'qr-codes/' + shortId + '.json'`.

**Validates: Requirements 2.5**

### Property 9: Mapper Round-Trip Consistency

*For any* valid QR_Record, mapping to a `PublicQrCodeDocument` via `toPublicProjection` and then extracting the `shortId` SHALL produce the same `shortId` as the original record. Additionally, the `targetUrl`, `status`, `startDate`, `endDate`, `category`, and `context` fields in the projection SHALL match the corresponding fields in the original record.

**Validates: Requirements 2.7**

### Property 10: Projection Writer Correctness

*For any* valid QR_Record, when the Projection Writer is invoked (on create, update, or deactivate), the S3 PutObject call SHALL target the key `qr-codes/{shortId}.json` and the body SHALL be the JSON serialization of `toPublicProjection(record)`.

**Validates: Requirements 4.1, 4.2, 4.3**

### Property 11: Backfill Transformation

*For any* legacy QR_Record that has a `text` field but no `targetUrl`, no `status`, and no `createdAt`/`updatedAt`, the backfill transformation SHALL produce a record where: `targetUrl` equals the original `text` value, `status` is `'active'`, and `createdAt`/`updatedAt` are valid ISO-8601 timestamps.

**Validates: Requirements 5.2, 5.3, 5.4**

### Property 12: Backfill Idempotence

*For any* set of QR_Records, running the backfill script twice SHALL produce the same S3 state as running it once. Formally: `backfill(backfill(records)) === backfill(records)` in terms of the resulting S3 objects.

**Validates: Requirements 5.8**

### Property 13: Invalid ShortId Rejection

*For any* string that fails the shortId format validation, the Resolver Lambda SHALL return `{ state: 'not-found' }` without making any S3 GetObject request.

**Validates: Requirements 6.10**

### Property 14: Reconciliation Correctness

*For any* set of QR_Records in DynamoDB and corresponding S3 projections, the reconciliation process SHALL: (a) report every shortId that exists in DynamoDB but is missing from S3 as a "missing projection", (b) report every shortId where the S3 projection differs from the expected mapper output as a "stale projection", and (c) produce a summary where `total = in_sync + missing + stale`.

**Validates: Requirements 12.2, 12.3, 12.4**


## Error Handling

### Projection Writer Failures

- If the S3 PutObject call fails, the Projection Writer SHALL propagate the error to the caller (createQrCode Lambda or update handler).
- The caller SHALL log the error with the shortId and S3 key, then return a failure response to the UI.
- The DynamoDB write is NOT rolled back — the record exists in DDB but the projection is missing. This drift is detected by the reconciliation process.
- Rationale: DynamoDB is the authoritative store. A missing projection is a recoverable state (re-trigger the writer or run reconciliation). Rolling back the DDB write would be more complex and could lose data.

### Backfill Script Failures

- If a single record fails to write to S3, the script logs the shortId and error, then continues processing remaining records.
- The script produces a summary report at the end with counts of successes, failures, and skipped records.
- The script is idempotent, so re-running after fixing the underlying issue will correct any missed projections.

### ShortId Collision

- The createQrCode Lambda retries up to 5 times on `ConditionalCheckFailedException` (shortId already exists in DDB).
- After 5 failures, it throws an error that propagates to the UI as a creation failure.
- This is the existing behavior and is retained.

### Resolver Lambda Errors

- If S3 GetObject fails with a non-404 error (e.g., network timeout, permission issue), the Resolver Lambda returns `{ state: 'error', correlationId }`.
- The correlationId is a UUID generated per request for log correlation.
- The Consumer App renders a generic error page with the correlationId for support reference.

### Invalid Input Handling

- Invalid shortId format → Resolver returns `not-found` without S3 call.
- Invalid targetUrl on create/update → Manager App rejects the mutation with a validation error.
- Invalid status value on write → Manager App rejects with a validation error.
- Missing required fields (targetUrl, category) → Amplify schema validation rejects the mutation.

### Reconciliation Drift

- Missing projection (DDB record exists, S3 object missing) → logged as drift, can be repaired by re-running the projection writer for that record.
- Stale projection (S3 data doesn't match current DDB record) → logged with mismatched fields, can be repaired by re-writing the projection.
- Orphaned projection (S3 object exists, no DDB record) → not currently detected. Could be added as a future enhancement.

## Testing Strategy

### Testing Framework

- **Unit tests**: Vitest (already compatible with the Next.js + TypeScript stack)
- **Property-based tests**: [fast-check](https://github.com/dubzzz/fast-check) — the standard PBT library for TypeScript/JavaScript
- **Configuration**: Each property-based test runs a minimum of 100 iterations

### Dual Testing Approach

Unit tests and property-based tests are complementary:
- **Unit tests** verify specific examples, edge cases, integration points, and error conditions
- **Property tests** verify universal properties across randomly generated inputs
- Together they provide comprehensive coverage

### Property-Based Test Plan

Each correctness property maps to a single property-based test. Tests are tagged with the format:
`Feature: qr-code-rearchitecture, Property {number}: {property_text}`

| Property | Test Description | Generator Strategy |
|----------|-----------------|-------------------|
| 1 | Creation invariants | Generate random valid targetUrls, categories, optional fields. Create record, assert field presence and defaults. |
| 2 | Update timestamp | Generate random records and update payloads. Assert updatedAt advances. |
| 3 | Status validation | Generate arbitrary strings. Assert only 'active'/'inactive' pass. |
| 4 | Effective status derivation | Generate random (status, startDate, endDate, now) tuples. Assert correct derivation per priority rules. |
| 5 | ShortId validation | Generate random strings of varying lengths and character sets. Assert correct accept/reject. |
| 6 | TargetUrl validation | Generate random strings including valid URLs, invalid URLs, other schemes. Assert correct accept/reject. |
| 7 | Mapper output shape | Generate random QR_Records. Assert projection has exactly the allowed fields and none of the excluded fields. |
| 8 | S3 key format | Generate random valid shortIds. Assert key matches `qr-codes/{shortId}.json`. |
| 9 | Mapper round-trip | Generate random QR_Records. Map to projection, assert all shared fields match original. |
| 10 | Projection writer | Generate random QR_Records, mock S3 client. Assert PutObject called with correct key and body. |
| 11 | Backfill transformation | Generate random legacy records (with `text`, missing `status`/timestamps). Assert correct transformation. |
| 12 | Backfill idempotence | Generate random record sets. Run backfill twice, assert same S3 state. |
| 13 | Invalid shortId rejection | Generate random invalid shortIds. Assert resolver returns not-found without S3 call. |
| 14 | Reconciliation correctness | Generate random DDB/S3 state pairs (some in sync, some missing, some stale). Assert correct detection and summary counts. |

### Unit Test Plan

| Area | Tests |
|------|-------|
| ShortId generator | Generates 6-char base-36 strings; retries on collision up to 5 times |
| Status derivation | Specific examples: active with no dates, inactive overrides dates, future start, past end, boundary timestamps |
| Mapper | Specific record → projection examples; verify schemaVersion is '1' |
| Projection Writer | S3 write failure → error propagated; success → correct key and body |
| Backfill | Empty DDB scan; records with missing fields; S3 write failure continues processing |
| Reconciliation | All in sync; one missing; one stale; mixed states; summary counts correct |
| Resolver Lambda | Each resolution state (active, inactive, not-started, expired, not-found, error); invalid shortId |
| Validators | Boundary cases: empty string, 5 chars, 7 chars, special characters, case insensitivity |

### Test Organization

```
tests/
├── unit/
│   ├── validators.test.ts        # shortId, targetUrl, status validators
│   ├── mappers.test.ts           # toPublicProjection mapper
│   ├── status-derivation.test.ts # deriveEffectiveStatus
│   ├── s3-key.test.ts            # getS3Key helper
│   ├── projection-writer.test.ts # ProjectionWriter with mocked S3
│   ├── backfill.test.ts          # Backfill transformation logic
│   ├── reconciliation.test.ts    # Reconciliation detection logic
│   └── resolver.test.ts          # Resolver Lambda logic
├── property/
│   ├── validators.property.test.ts
│   ├── mappers.property.test.ts
│   ├── status-derivation.property.test.ts
│   ├── projection-writer.property.test.ts
│   ├── backfill.property.test.ts
│   ├── reconciliation.property.test.ts
│   └── resolver.property.test.ts
```

