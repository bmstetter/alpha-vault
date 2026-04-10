# Requirements Document

## Introduction

This document captures the requirements for rearchitecting the existing QR Code platform from a single monolithic Amplify Gen 2 + Next.js application into three separate repositories with clear separation of concerns. The current application (this repo) combines internal employee management workflows with public QR code resolution in a single codebase. The target state splits this into: a shared TypeScript package (`qr-code-shared`), an internal employee-facing management app (`qr-code-manager`, this repo), and a public-facing consumer app (`qr-code-consumer`). DynamoDB remains the authoritative data store for management records, S3 stores a sanitized public projection, and a Lambda function mediates all public resolution. This is a planning-only effort covering all five migration phases.

## Glossary

- **Manager_App**: The internal employee-facing Amplify Gen 2 + Next.js application (`qr-code-manager`) used for authenticated QR code CRUD, search, and asset management. This repo becomes the Manager_App.
- **Consumer_App**: The public-facing Amplify Gen 2 application (`qr-code-consumer`) hosted on `qr.eslapp.io` that resolves QR codes for end users via Lambda.
- **Shared_Package**: The shared TypeScript npm package (`qr-code-shared`) containing types, validators, mappers, and S3 key helpers consumed by both apps.
- **QR_Record**: A DynamoDB item representing a QR code's full management data, including fields: shortId, targetUrl, category, context, access, startDate, endDate, owner, ownerUsername, useCase, scanCount, status, createdAt, updatedAt.
- **Public_Projection**: A sanitized JSON object stored in S3 containing only public-safe fields (schemaVersion, shortId, targetUrl, category, context, startDate, endDate, status). Excludes owner, ownerUsername, access, useCase, scanCount, and internal audit fields.
- **Projection_Writer**: A server-side function in the Manager_App that writes the Public_Projection to S3 after create, update, or deactivate operations on a QR_Record.
- **Resolver_Lambda**: A Lambda function in the Consumer_App that reads the Public_Projection from S3 and either redirects the user to targetUrl or renders the appropriate status page.
- **shortId**: A 6-character base-36 opaque identifier used as the primary key for QR_Records and as the URL path segment for public resolution. It is a locator, not an authentication credential.
- **targetUrl**: The canonical field name for the destination URL a QR code resolves to. Replaces the current `text` field.
- **status**: An operator-controlled lifecycle field on the QR_Record with values `active` or `inactive`. The states `not-started` and `expired` are derived at read time from startDate/endDate.
- **DynamoDB**: The authoritative NoSQL data store for all QR_Record management data.
- **S3_Bucket**: The versioned, private S3 bucket (key prefix `qr-codes/`) that stores Public_Projection objects. All public access is blocked; objects are accessed only via IAM-authorized Lambda.
- **SSM_Parameter_Store**: AWS Systems Manager Parameter Store used for cross-app configuration wiring (e.g., S3 bucket name, table ARNs).
- **CalVer**: Calendar Versioning scheme used for release tagging across all three repositories.
- **Backfill_Script**: A one-time migration script that reads all existing QR_Records from DynamoDB, maps `text` to `targetUrl`, and writes corresponding Public_Projection objects to S3.

## Requirements

### Requirement 1: Data Model Evolution

**User Story:** As a platform engineer, I want the QR code data model updated to include explicit lifecycle and audit fields, so that the system supports operator-controlled status and consistent field naming across all apps.

#### Acceptance Criteria

1. WHEN a new QR_Record is created, THE Manager_App SHALL store the destination URL in a field named `targetUrl` instead of the current `text` field.
2. WHEN a new QR_Record is created, THE Manager_App SHALL set the `status` field to `active` by default.
3. THE QR_Record SHALL include the fields: shortId, targetUrl, category, context, access, startDate, endDate, owner, ownerUsername, useCase, scanCount, status, createdAt, updatedAt.
4. WHEN a QR_Record is created, THE Manager_App SHALL set `createdAt` to the current ISO-8601 timestamp.
5. WHEN a QR_Record is updated, THE Manager_App SHALL set `updatedAt` to the current ISO-8601 timestamp.
6. THE Manager_App SHALL accept only `active` or `inactive` as valid values for the `status` field on write operations.
7. WHEN a QR_Record has a `startDate` in the future, THE Manager_App SHALL derive the display status as `not-started` at read time without modifying the stored `status` field.
8. WHEN a QR_Record has an `endDate` in the past, THE Manager_App SHALL derive the display status as `expired` at read time without modifying the stored `status` field.

### Requirement 2: Shared Package Extraction

**User Story:** As a platform engineer, I want shared types, validators, mappers, and S3 key helpers extracted into a standalone TypeScript package, so that both the Manager_App and Consumer_App use identical logic without duplication.

#### Acceptance Criteria

1. THE Shared_Package SHALL export TypeScript interfaces for QR_Record and Public_Projection.
2. THE Shared_Package SHALL export a shortId validator that accepts exactly 6 alphanumeric base-36 characters (0-9, A-Z, case-insensitive).
3. THE Shared_Package SHALL export a targetUrl validator that accepts only valid HTTP or HTTPS URLs.
4. THE Shared_Package SHALL export a mapper function that transforms a QR_Record into a Public_Projection by including only the fields: schemaVersion, shortId, targetUrl, category, context, startDate, endDate, status.
5. THE Shared_Package SHALL export an S3 key helper that generates the object key in the format `qr-codes/{shortId}.json` for a given shortId.
6. THE Shared_Package SHALL export a status derivation function that computes the effective display status (`active`, `inactive`, `not-started`, `expired`) from the stored `status`, `startDate`, and `endDate` fields.
7. FOR ALL valid QR_Record objects, mapping to Public_Projection and then extracting the shortId SHALL produce the same shortId as the original QR_Record (round-trip property).
8. THE Shared_Package SHALL be published as a private npm package consumable by both the Manager_App and Consumer_App.
9. THE Shared_Package SHALL target Node.js 18+ and use TypeScript 5.x in strict mode.

### Requirement 3: S3 Public Projection Infrastructure

**User Story:** As a platform engineer, I want an S3 bucket configured to store sanitized public projections of QR codes, so that the Consumer_App can resolve QR codes without direct access to DynamoDB.

#### Acceptance Criteria

1. THE S3_Bucket SHALL have versioning enabled.
2. THE S3_Bucket SHALL block all public access (BlockPublicAcls, BlockPublicPolicy, IgnorePublicAcls, RestrictPublicBuckets all set to true).
3. THE S3_Bucket SHALL use server-side encryption (SSE-S3 or SSE-KMS).
4. THE S3_Bucket SHALL store Public_Projection objects under the key prefix `qr-codes/`.
5. THE Manager_App SHALL have IAM permissions for `s3:PutObject` and `s3:DeleteObject` on the `qr-codes/*` key prefix.
6. THE Resolver_Lambda SHALL have IAM permissions limited to `s3:GetObject` on the `qr-codes/*` key prefix only.
7. THE Manager_App SHALL publish the S3_Bucket name and ARN to SSM_Parameter_Store so the Consumer_App can reference the bucket without hard-coded values.

### Requirement 4: Projection Writer in Manager App

**User Story:** As a platform engineer, I want the Manager_App to write a sanitized public projection to S3 after every QR code create, update, or deactivate operation, so that the Consumer_App always has current resolution data.

#### Acceptance Criteria

1. WHEN a QR_Record is created in DynamoDB, THE Projection_Writer SHALL write the corresponding Public_Projection to S3 at the key `qr-codes/{shortId}.json`.
2. WHEN a QR_Record is updated in DynamoDB, THE Projection_Writer SHALL overwrite the Public_Projection in S3 at the key `qr-codes/{shortId}.json` with the updated data.
3. WHEN a QR_Record's status is set to `inactive`, THE Projection_Writer SHALL update the Public_Projection in S3 to reflect the `inactive` status.
4. THE Projection_Writer SHALL use the Shared_Package mapper function to generate the Public_Projection from the QR_Record.
5. THE Public_Projection SHALL include a `schemaVersion` field set to `1` to support future schema evolution.
6. IF the S3 write fails, THEN THE Manager_App SHALL log the error and return a failure response to the operator without silently dropping the projection update.
7. THE Public_Projection stored in S3 SHALL exclude the fields: owner, ownerUsername, access, useCase, scanCount, createdAt, updatedAt.

### Requirement 5: Data Migration and Backfill

**User Story:** As a platform engineer, I want existing QR code records migrated to the new data model and backfilled into S3, so that all historical QR codes are resolvable through the new Consumer_App from day one.

#### Acceptance Criteria

1. THE Backfill_Script SHALL read all existing QR_Records from DynamoDB.
2. THE Backfill_Script SHALL map the existing `text` field value to `targetUrl` for each record.
3. THE Backfill_Script SHALL set `status` to `active` for records that do not already have a status field.
4. THE Backfill_Script SHALL set `createdAt` and `updatedAt` to the current timestamp for records missing those fields.
5. THE Backfill_Script SHALL generate a Public_Projection for each record using the Shared_Package mapper and write the projection to S3 at `qr-codes/{shortId}.json`.
6. THE Backfill_Script SHALL log a summary report including: total records processed, successful writes, failed writes, and skipped records.
7. IF a record fails to write to S3, THEN THE Backfill_Script SHALL log the shortId and error details and continue processing remaining records.
8. THE Backfill_Script SHALL be idempotent so that re-running the script does not create duplicate or inconsistent projections.

### Requirement 6: Consumer App QR Resolution

**User Story:** As a public end user, I want to scan a QR code and be redirected to the correct destination URL, so that I can access the linked content without needing authentication.

#### Acceptance Criteria

1. WHEN a request arrives at `https://qr.eslapp.io/{shortId}`, THE Consumer_App SHALL route the request to the Resolver_Lambda.
2. WHEN the Resolver_Lambda receives a valid shortId, THE Resolver_Lambda SHALL read the Public_Projection from S3 at the key `qr-codes/{shortId}.json`.
3. WHEN the Public_Projection has status `active` and the current time is within the startDate/endDate window, THE Resolver_Lambda SHALL return an HTTP 302 redirect to the `targetUrl`.
4. WHEN the Public_Projection has status `inactive`, THE Consumer_App SHALL render an inactive status page.
5. WHEN the Public_Projection has a `startDate` in the future, THE Consumer_App SHALL render a not-started status page.
6. WHEN the Public_Projection has an `endDate` in the past, THE Consumer_App SHALL render an expired status page.
7. WHEN no Public_Projection exists for the given shortId, THE Consumer_App SHALL render a not-found status page.
8. IF the Resolver_Lambda encounters an error reading from S3, THEN THE Consumer_App SHALL render a generic error status page.
9. THE Resolver_Lambda SHALL validate the shortId format using the Shared_Package shortId validator before attempting the S3 read.
10. WHEN the shortId fails format validation, THE Consumer_App SHALL render a not-found status page without making an S3 request.

### Requirement 7: Consumer App Public Domain and Hosting

**User Story:** As a platform engineer, I want the Consumer_App deployed as a separate Amplify Gen 2 application on a public domain, so that public QR resolution is fully decoupled from the internal management app.

#### Acceptance Criteria

1. THE Consumer_App SHALL be hosted as a standalone Amplify Gen 2 application in a separate repository (`qr-code-consumer`).
2. THE Consumer_App SHALL be accessible at the public domain `https://qr.eslapp.io`.
3. THE Consumer_App SHALL NOT require any user authentication for QR code resolution.
4. THE Consumer_App SHALL NOT have direct read or write access to DynamoDB.
5. THE Consumer_App SHALL resolve QR codes exclusively through the Resolver_Lambda reading from S3.
6. THE Consumer_App SHALL reference the S3_Bucket name via SSM_Parameter_Store rather than hard-coded configuration.

### Requirement 8: Manager App Authentication and Authorization

**User Story:** As an internal employee, I want the Manager_App to enforce role-based access control via Cognito, so that only authorized personnel can create, edit, and manage QR codes.

#### Acceptance Criteria

1. THE Manager_App SHALL authenticate users via Amazon Cognito with Amplify Gen 2 auth integration.
2. THE Manager_App SHALL support the user groups: ADMIN, USER, and CREATOR.
3. WHEN a user in the ADMIN group is authenticated, THE Manager_App SHALL grant full CRUD access to all QR_Records.
4. WHEN a user in the CREATOR group is authenticated, THE Manager_App SHALL grant create, read, and update access to QR_Records.
5. WHEN a user in the USER group is authenticated, THE Manager_App SHALL grant read-only access to QR_Records.
6. THE Manager_App SHALL support optional TOTP-based multi-factor authentication.
7. THE Manager_App SHALL support SAML SSO integration for enterprise identity providers.

### Requirement 9: Manager App CRUD Operations

**User Story:** As an internal employee, I want to create, read, update, and manage QR codes through the Manager_App, so that I can maintain the organization's QR code inventory.

#### Acceptance Criteria

1. WHEN an authorized user submits a new QR code form, THE Manager_App SHALL generate a unique 6-character base-36 shortId and create a QR_Record in DynamoDB.
2. WHEN a shortId collision occurs during creation, THE Manager_App SHALL retry with a new shortId up to 5 times before returning an error.
3. WHEN an authorized user edits a QR_Record, THE Manager_App SHALL update the record in DynamoDB and trigger the Projection_Writer to update S3.
4. WHEN an authorized user sets a QR_Record's status to `inactive`, THE Manager_App SHALL update the record in DynamoDB and trigger the Projection_Writer to update the S3 projection.
5. THE Manager_App SHALL provide search functionality across shortId, targetUrl, category, context, and date fields.
6. THE Manager_App SHALL provide paginated listing of QR_Records.
7. THE Manager_App SHALL provide QR code preview, copy-to-clipboard, download, and printable page features for each QR_Record.

### Requirement 10: Security Model

**User Story:** As a security engineer, I want the platform to enforce strict data isolation between public and internal concerns, so that protected information is never exposed to unauthenticated users.

#### Acceptance Criteria

1. THE S3_Bucket SHALL block all public access at the bucket level.
2. THE Consumer_App SHALL resolve QR codes only through the Resolver_Lambda; the browser SHALL NOT read S3 directly.
3. THE Public_Projection stored in S3 SHALL contain no protected information (owner, ownerUsername, access, useCase, scanCount, or internal audit fields).
4. THE Resolver_Lambda IAM role SHALL have permissions limited to `s3:GetObject` on the `qr-codes/*` prefix; the role SHALL NOT have DynamoDB access.
5. THE Manager_App IAM roles SHALL have DynamoDB read/write permissions and S3 `s3:PutObject`/`s3:DeleteObject` permissions on the `qr-codes/*` prefix.
6. THE shortId SHALL be treated as an opaque locator, not as an authentication credential; possession of a shortId SHALL NOT grant access to protected QR_Record fields.
7. THE Consumer_App SHALL NOT store or cache any data beyond what is in the Public_Projection.

### Requirement 11: Cross-App Configuration Wiring

**User Story:** As a platform engineer, I want cross-app configuration managed through SSM Parameter Store, so that the Consumer_App and Manager_App can reference shared resources without hard-coded values.

#### Acceptance Criteria

1. WHEN the Manager_App deploys, THE Manager_App SHALL write the S3_Bucket name to SSM_Parameter_Store.
2. WHEN the Manager_App deploys, THE Manager_App SHALL write the S3_Bucket ARN to SSM_Parameter_Store.
3. WHEN the Consumer_App deploys, THE Consumer_App SHALL read the S3_Bucket name from SSM_Parameter_Store.
4. THE SSM parameters SHALL use a consistent naming convention (e.g., `/qr-platform/{env}/s3-bucket-name`).
5. THE Manager_App SHALL NOT hard-code the S3_Bucket name in application code; the value SHALL be read from SSM_Parameter_Store or environment variables populated from SSM.

### Requirement 12: Reconciliation and Observability

**User Story:** As a platform engineer, I want reconciliation checks and observability tooling, so that I can detect and resolve drift between DynamoDB and S3 projections.

#### Acceptance Criteria

1. THE Manager_App SHALL provide a reconciliation process that compares all QR_Records in DynamoDB against their corresponding Public_Projections in S3.
2. WHEN the reconciliation process detects a missing S3 projection for an existing QR_Record, THE reconciliation process SHALL log the shortId as a drift item.
3. WHEN the reconciliation process detects a stale S3 projection (where the S3 data does not match the current DynamoDB record), THE reconciliation process SHALL log the shortId and the mismatched fields.
4. THE reconciliation process SHALL produce a summary report including: total records checked, records in sync, missing projections, and stale projections.
5. THE Resolver_Lambda SHALL log each resolution attempt including: shortId, resolution outcome (redirect, inactive, not-started, expired, not-found, error), and response latency.

### Requirement 13: Engineering Standards

**User Story:** As a platform engineer, I want consistent engineering standards enforced across all three repositories, so that the codebase remains maintainable and high quality.

#### Acceptance Criteria

1. THE Shared_Package, Manager_App, and Consumer_App SHALL use Node.js 18 or later.
2. THE Shared_Package, Manager_App, and Consumer_App SHALL use TypeScript 5.x in strict mode.
3. THE Shared_Package, Manager_App, and Consumer_App SHALL enforce ESLint with a zero-warnings policy.
4. THE Shared_Package, Manager_App, and Consumer_App SHALL use Prettier for code formatting.
5. THE Shared_Package, Manager_App, and Consumer_App SHALL use Husky with lint-staged for pre-commit checks.
6. THE Shared_Package, Manager_App, and Consumer_App SHALL use Commitlint for conventional commit message enforcement.
7. THE Shared_Package, Manager_App, and Consumer_App SHALL use CalVer for release tagging.

### Requirement 14: Testing Standards

**User Story:** As a platform engineer, I want comprehensive testing across all repositories, so that regressions are caught before deployment.

#### Acceptance Criteria

1. THE Shared_Package SHALL have unit tests for all exported validator functions.
2. THE Shared_Package SHALL have unit tests for all exported mapper functions.
3. THE Shared_Package SHALL have property-based tests for shortId validation (verifying that all valid shortIds pass and all invalid shortIds fail).
4. THE Shared_Package SHALL have round-trip tests verifying that mapping a QR_Record to a Public_Projection and extracting fields produces consistent results.
5. THE Manager_App SHALL have unit tests for QR_Record validation logic.
6. THE Manager_App SHALL have unit tests for lifecycle status derivation.
7. THE Manager_App SHALL have tests for the DynamoDB write path (create, update, deactivate).
8. THE Manager_App SHALL have tests for the S3 Projection_Writer (verifying correct projection content and S3 key).
9. THE Consumer_App SHALL have unit tests for the Resolver_Lambda covering all resolution states: active redirect, inactive, not-started, expired, not-found, and error.
10. THE Consumer_App SHALL have unit tests for invalid shortId handling (verifying rejection before S3 read).
11. THE Consumer_App SHALL have tests for redirect and status-page routing.

### Requirement 15: Migration Phase Sequencing

**User Story:** As a project lead, I want the migration executed in five sequential phases with clear boundaries, so that each phase can be validated independently before proceeding.

#### Acceptance Criteria

1. WHEN Phase 1 (Stabilize Current App) begins, THE Manager_App SHALL retain the existing shortId format, retain DynamoDB as the data store, add input validation, add lifecycle structure (status field, derived states), and add initial tests.
2. WHEN Phase 2 (Introduce Shared Package) begins, THE Shared_Package SHALL be created as a separate repository containing extracted types, validators, mappers, and S3 key helpers, and the Manager_App SHALL consume the Shared_Package as a dependency.
3. WHEN Phase 3 (Add S3 Public Projection) begins, THE Manager_App SHALL create the S3_Bucket, implement the Projection_Writer, execute the Backfill_Script to populate S3 from existing DynamoDB records, and map the `text` field to `targetUrl`.
4. WHEN Phase 4 (Build Consumer App) begins, THE Consumer_App SHALL be created as a new Amplify Gen 2 application with the Resolver_Lambda, status pages, and `/{shortId}` routing on the public domain.
5. WHEN Phase 5 (Add Reconciliation and Observability) begins, THE Manager_App SHALL implement the reconciliation process and the Consumer_App SHALL implement resolution logging.
6. EACH migration phase SHALL be completable and deployable independently without breaking the functionality delivered by previous phases.
